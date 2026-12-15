'use client'

import { createContext,useCallback,useContext,useEffect,useMemo,useState } from 'react'
import { clearState,loadState,saveState,type StorageStatus } from '@/lib/storage'
import { createInitialState } from '@/lib/sample-data'
import { getEffectiveStatus } from '@/lib/issues'
import { extractFileText,supportedFile } from '@/lib/file-extract'
import type { DemoState,GeneratedReport,IssueStatus,UploadedFile } from '@/lib/types'

export type UploadResult={kind:'added';file:UploadedFile}|{kind:'duplicate';existing:UploadedFile}|{kind:'rejected';message:string}
interface DemoStoreValue { state:DemoState|null;storageStatus:StorageStatus;addClarification:(issueId:string,newStatus:IssueStatus,explanation:string)=>void;saveReport:(report:GeneratedReport)=>'saved'|'duplicate';resetDemo:()=>void;uploads:UploadedFile[];addUpload:(file:File)=>Promise<UploadResult>;removeUpload:(id:string)=>void }
const DemoStoreContext=createContext<DemoStoreValue|null>(null)
const MAX_UPLOAD_BYTES=20*1024*1024
function mimeFromName(name:string){const ext=name.split('.').pop()?.toLowerCase();const map:Record<string,string>={txt:'text/plain',eml:'message/rfc822',msg:'application/vnd.ms-outlook',pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xls:'application/vnd.ms-excel',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};return map[ext??'']??'application/octet-stream'}
function makeId(prefix:string){const random=typeof crypto!=='undefined'&&'randomUUID'in crypto?crypto.randomUUID().slice(0,8):Math.random().toString(16).slice(2,10);return prefix+'-'+random}
async function hashFile(file:File){try{const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());return Array.from(new Uint8Array(digest)).map(b=>b.toString(16).padStart(2,'0')).join('')}catch{return 'fallback-'+file.name+'-'+file.size+'-'+file.lastModified}}
export function DemoStoreProvider({children}:{children:React.ReactNode}){
 const [state,setState]=useState<DemoState|null>(null);const [storageStatus,setStorageStatus]=useState<StorageStatus>('ok');const [uploads,setUploads]=useState<UploadedFile[]>([])
 useEffect(()=>{const loaded=loadState();setState(loaded.state);setStorageStatus(loaded.status)},[])
 const commit=useCallback((updater:(prev:DemoState)=>DemoState)=>{setState(prev=>{if(!prev)return prev;const next=updater(prev);if(!saveState(next))setStorageStatus('unavailable');return next})},[])
 const addClarification=useCallback((issueId:string,newStatus:IssueStatus,explanation:string)=>{commit(prev=>{const issue=prev.issues.find(i=>i.id===issueId);if(!issue)return prev;return {...prev,clarifications:[...prev.clarifications,{id:makeId('UC'),issueId,recordedAt:new Date().toISOString(),previousStatus:getEffectiveStatus(prev,issue),newStatus,explanation}]}})},[commit])
 const saveReport=useCallback((report:GeneratedReport):'saved'|'duplicate'=>{if(state?.reports.some(r=>r.fingerprint===report.fingerprint))return'duplicate';const snapshot=structuredClone({...report,id:makeId('RPT'),savedAt:new Date().toISOString()});commit(prev=>prev.reports.some(r=>r.fingerprint===report.fingerprint)?prev:{...prev,reports:[snapshot,...prev.reports]});return'saved'},[commit,state])
 const resetDemo=useCallback(()=>{clearState();const fresh=createInitialState();setStorageStatus(saveState(fresh)?'ok':'unavailable');setState(fresh);setUploads([])},[])
 const addUpload=useCallback(async(file:File):Promise<UploadResult>=>{
   if(!supportedFile(file))return{kind:'rejected',message:'Unsupported file type. Add Word (.doc/.docx), Excel (.xls/.xlsx), Outlook email (.msg/.eml), PDF, JPEG, or TXT.'}
   if(file.size>MAX_UPLOAD_BYTES)return{kind:'rejected',message:'File is larger than 20 MB. Please choose a smaller file.'}
   if(file.size===0)return{kind:'rejected',message:'This file is empty.'}
   const hash=await hashFile(file);const existing=uploads.find(u=>u.hash===hash);if(existing)return{kind:'duplicate',existing}
   try{
     const extracted=await extractFileText(file)
     const uploaded:UploadedFile={id:makeId('UP'),name:file.name,size:file.size,uploadedAt:new Date().toISOString(),text:extracted.text,hash,mimeType:file.type||mimeFromName(file.name),extractionStatus:extracted.status,extractionNote:extracted.note,file}
     setUploads(prev=>[uploaded,...prev]);return{kind:'added',file:uploaded}
   }catch(error){return{kind:'rejected',message:'Could not read this file: '+(error instanceof Error?error.message:'unknown format or damaged file')}}
 },[uploads])
 const removeUpload=useCallback((id:string)=>setUploads(prev=>prev.filter(u=>u.id!==id)),[])
 const value=useMemo<DemoStoreValue>(()=>({state,storageStatus,addClarification,saveReport,resetDemo,uploads,addUpload,removeUpload}),[state,storageStatus,addClarification,saveReport,resetDemo,uploads,addUpload,removeUpload])
 return <DemoStoreContext.Provider value={value}>{children}</DemoStoreContext.Provider>
}
export function useDemoStore(){const ctx=useContext(DemoStoreContext);if(!ctx)throw new Error('useDemoStore must be used within DemoStoreProvider');return ctx}
