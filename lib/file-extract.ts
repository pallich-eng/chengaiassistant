// Leave room under Firestore's 1 MiB document limit even when most characters use 4 UTF-8 bytes.
const MAX_EXTRACT_CHARS = 150_000

function clean(value: string) {
  return value.replace(/\u0000/g, '').replace(/\r\n?/g, '\n').trim().slice(0, MAX_EXTRACT_CHARS)
}

async function readLimited(stream: ReadableStream<Uint8Array>, limit = 5_000_000) {
  const reader=stream.getReader()
  const chunks:Uint8Array[]=[]
  let total=0
  while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel();throw new Error('Extracted text exceeds the 5 MB safety limit.')}chunks.push(value)}
  const result=new Uint8Array(total);let offset=0
  for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.byteLength}
  return result
}

async function unzipTextEntry(file: File, targetPath: string): Promise<string | null> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let eocd = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65_557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break }
  }
  if (eocd < 0) throw new Error('The Office file is not a valid ZIP document.')
  const count = view.getUint16(eocd + 10, true)
  let cursor = view.getUint32(eocd + 16, true)
  for (let i = 0; i < count; i++) {
    if (view.getUint32(cursor, true) !== 0x02014b50) break
    const method = view.getUint16(cursor + 10, true)
    const compressedSize = view.getUint32(cursor + 20, true)
    const nameLength = view.getUint16(cursor + 28, true)
    const extraLength = view.getUint16(cursor + 30, true)
    const commentLength = view.getUint16(cursor + 32, true)
    const localOffset = view.getUint32(cursor + 42, true)
    const name = new TextDecoder().decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength))
    if (name === targetPath) {
      const localNameLength = view.getUint16(localOffset + 26, true)
      const localExtraLength = view.getUint16(localOffset + 28, true)
      const start = localOffset + 30 + localNameLength + localExtraLength
      const payload = bytes.slice(start, start + compressedSize)
      if (method === 0) return new TextDecoder().decode(payload)
      if (method !== 8 || typeof DecompressionStream === 'undefined') {
        throw new Error('This browser cannot extract compressed Office documents.')
      }
      const stream = new Blob([payload.buffer as ArrayBuffer]).stream().pipeThrough(new DecompressionStream('deflate-raw' as CompressionFormat))
      return new TextDecoder().decode(await readLimited(stream))
    }
    cursor += 46 + nameLength + extraLength + commentLength
  }
  return null
}

function xmlDocument(value: string) {
  const parsed = new DOMParser().parseFromString(value, 'application/xml')
  if (parsed.querySelector('parsererror')) throw new Error('The Office document contains invalid XML.')
  return parsed
}

async function extractDocx(file: File) {
  const xml = await unzipTextEntry(file, 'word/document.xml')
  if (!xml) throw new Error('No document text was found in this Word file.')
  const doc = xmlDocument(xml)
  return clean(Array.from(doc.getElementsByTagNameNS('*', 'p')).map((p) => p.textContent ?? '').join('\n'))
}

async function extractXlsx(file: File) {
  const sharedXml = await unzipTextEntry(file, 'xl/sharedStrings.xml')
  const shared = sharedXml ? Array.from(xmlDocument(sharedXml).getElementsByTagNameNS('*', 'si')).map((item) => item.textContent ?? '') : []
  const bytes = new Uint8Array(await file.arrayBuffer())
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let eocd = -1
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65_557); i--) if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break }
  if (eocd < 0) throw new Error('The Excel file is not a valid ZIP document.')
  const count = view.getUint16(eocd + 10, true)
  let cursor = view.getUint32(eocd + 16, true)
  const sheets: string[] = []
  for (let i = 0; i < count; i++) {
    if (view.getUint32(cursor, true) !== 0x02014b50) break
    const nameLength=view.getUint16(cursor+28,true), extraLength=view.getUint16(cursor+30,true), commentLength=view.getUint16(cursor+32,true)
    const name=new TextDecoder().decode(bytes.subarray(cursor+46,cursor+46+nameLength))
    if (/^xl\/worksheets\/sheet\d+\.xml$/.test(name)) sheets.push(name)
    cursor+=46+nameLength+extraLength+commentLength
  }
  const output: string[]=[]
  for (const [sheetIndex,name] of sheets.sort().entries()) {
    const xml=await unzipTextEntry(file,name)
    if(!xml) continue
    const doc=xmlDocument(xml)
    output.push('Sheet '+(sheetIndex+1))
    for(const row of Array.from(doc.getElementsByTagNameNS('*','row'))) {
      const cells=Array.from(row.getElementsByTagNameNS('*','c')).map((cell)=>{
        const type=cell.getAttribute('t')
        const value=cell.getElementsByTagNameNS('*','v')[0]?.textContent ?? ''
        if(type==='s') return shared[Number(value)] ?? value
        if(type==='inlineStr') return cell.getElementsByTagNameNS('*','is')[0]?.textContent ?? ''
        return value
      })
      if(cells.some(Boolean)) output.push(cells.join('\t'))
    }
  }
  if(!sheets.length) throw new Error('No worksheet data was found in this Excel file.')
  return clean(output.join('\n'))
}

function decodeQuotedPrintable(value: string) {
  const normalized=value.replace(/=\r?\n/g,'')
  const bytes:number[]=[]
  for(let i=0;i<normalized.length;i++) {
    if(normalized[i]==='='&&/^[0-9a-f]{2}$/i.test(normalized.slice(i+1,i+3))) { bytes.push(parseInt(normalized.slice(i+1,i+3),16));i+=2 }
    else bytes.push(normalized.charCodeAt(i)&255)
  }
  return new TextDecoder().decode(new Uint8Array(bytes))
}

function decodeMimePart(body: string, encoding: string, charset: string) {
  if(encoding.toLowerCase()==='quoted-printable') return decodeQuotedPrintable(body)
  if(encoding.toLowerCase()==='base64') {
    try { const binary=atob(body.replace(/\s/g,''));const bytes=Uint8Array.from(binary,(c)=>c.charCodeAt(0));return new TextDecoder(charset,{fatal:false}).decode(bytes) } catch { return '' }
  }
  return body
}

function extractEml(raw: string) {
  const split=raw.search(/\r?\n\r?\n/)
  if(split<0) return clean(raw)
  const headerText=raw.slice(0,split)
  const body=raw.slice(split).replace(/^\r?\n\r?\n/,'')
  const headers=new Map<string,string>()
  for(const line of headerText.replace(/\r?\n[ \t]+/g,' ').split(/\r?\n/)){const idx=line.indexOf(':');if(idx>0)headers.set(line.slice(0,idx).toLowerCase(),line.slice(idx+1).trim())}
  const rootType=headers.get('content-type')??'text/plain'
  let partHeaders=new Map<string,string>(),textBody=body
  if(/multipart\//i.test(rootType)){
    const boundary=rootType.match(/boundary="?([^";]+)"?/i)?.[1]
    const parts=boundary?body.split('--'+boundary):[]
    const plain=parts.find(part=>/content-type:\s*text\/plain/i.test(part))
    if(plain){const partSplit=plain.search(/\r?\n\r?\n/);const rawHeaders=partSplit>=0?plain.slice(0,partSplit):'';for(const line of rawHeaders.replace(/\r?\n[ \t]+/g,' ').split(/\r?\n/)){const idx=line.indexOf(':');if(idx>0)partHeaders.set(line.slice(0,idx).toLowerCase(),line.slice(idx+1).trim())}textBody=partSplit>=0?plain.slice(partSplit).replace(/^\r?\n\r?\n/,''):''}
    else textBody=body.replace(/<[^>]+>/g,' ')
  }
  const type=partHeaders.get('content-type')??rootType
  const transfer=partHeaders.get('content-transfer-encoding')??headers.get('content-transfer-encoding')??''
  const charset=type.match(/charset="?([^";]+)"?/i)?.[1]??'utf-8'
  textBody=decodeMimePart(textBody,transfer,charset)
  const fields=['from','to','cc','date','subject'].map(key=>{const v=headers.get(key);return v?key[0].toUpperCase()+key.slice(1)+': '+v:''}).filter(Boolean)
  return clean(fields.join('\n')+'\n\n'+textBody)
}
export type ExtractionResult = { text: string; status: 'extracted' | 'preview-only'; note?: string }

export async function extractFileText(file: File): Promise<ExtractionResult> {
  const ext=file.name.split('.').pop()?.toLowerCase() ?? ''
  if(ext==='txt') return {text:clean(await file.text()),status:'extracted'}
  if(ext==='eml') return {text:extractEml(await file.text()),status:'extracted'}
  if(ext==='docx') return {text:await extractDocx(file),status:'extracted'}
  if(ext==='xlsx') return {text:await extractXlsx(file),status:'extracted'}
  const notes:Record<string,string> = {
    msg:'Outlook MSG is accepted and stored. Message text extraction is not available in this prototype.',
    pdf:'PDF is accepted and stored. Text extraction and preview are not enabled in this prototype.',
    jpg:'JPEG is accepted and stored. Image preview and OCR are not enabled in this prototype.',
    jpeg:'JPEG is accepted and stored. Image preview and OCR are not enabled in this prototype.',
    doc:'Legacy Word .doc is accepted. Text extraction is not enabled in this prototype.',
    xls:'Legacy Excel .xls is accepted. Text extraction is not enabled in this prototype.',
  }
  return {text:'',status:'preview-only',note:notes[ext]??'This file is accepted for preview, but text extraction is not available.'}
}

export function supportedFile(file: File) {
  const ext=file.name.split('.').pop()?.toLowerCase() ?? ''
  return ['txt','eml','msg','pdf','jpg','jpeg','doc','docx','xls','xlsx'].includes(ext)
}
