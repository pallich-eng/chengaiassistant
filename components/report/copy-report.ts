import { toast } from 'sonner'
import { reportToText } from '@/lib/report'
import type { GeneratedReport } from '@/lib/types'

function fallbackCopy(text: string): boolean {
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  document.body.removeChild(textarea)
  return ok
}

export async function copyReport(report: GeneratedReport) {
  const text = reportToText(report)
  try {
    await navigator.clipboard.writeText(text)
    toast.success('Report copied to clipboard.')
  } catch {
    if (fallbackCopy(text)) toast.success('Report copied to clipboard.')
    else toast.error('Could not access the clipboard. Select the report text and copy it manually.')
  }
}
