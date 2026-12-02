import { adminFetch } from '@/lib/admin-api'

export const MAX_RESUME_BYTES = 5 * 1024 * 1024

export interface ResumeVersion {
  id: string
  label: string
  original_filename: string
  size_bytes: number
  mime_type: string
  uploaded_at: string
  uploaded_by: string
  is_active: boolean
}

export interface ResumeVersions {
  items: ResumeVersion[]
  active_version_id: string | null
  max_versions: number
  max_upload_bytes: number
}

export type ResumeAction = 'activate' | 'deactivate' | 'delete'
const BASE = '/admin/api/resume/versions'

export async function getResumeVersions(): Promise<ResumeVersions> {
  return (await adminFetch(BASE)).json() as Promise<ResumeVersions>
}

export async function uploadResumeVersion(file: File, label: string): Promise<ResumeVersion> {
  const response = await adminFetch(BASE, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/pdf',
      'X-Resume-Metadata': encodeURIComponent(
        JSON.stringify({ label: label.trim(), filename: file.name }),
      ),
    },
    body: file,
  })
  return response.json() as Promise<ResumeVersion>
}

export async function changeResumeVersion(id: string, action: ResumeAction): Promise<void> {
  await adminFetch(`${BASE}/${encodeURIComponent(id)}${action === 'delete' ? '' : '/' + action}`, {
    method: action === 'delete' ? 'DELETE' : 'PATCH',
  })
}

export async function downloadResumeVersion(id: string): Promise<void> {
  const response = await adminFetch(`${BASE}/${encodeURIComponent(id)}/download`, {
    headers: { Accept: 'application/pdf' },
  })
  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = `resume-${id}.pdf`
  document.body.append(link)
  link.click()
  link.remove()
  // Allow browsers to start consuming the object URL before releasing it.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function validateResumeUpload(file: File | null, label: string): string | null {
  if (!label.trim() || label.trim().length > 100)
    return 'Enter a version label of 1–100 characters.'
  if (!file) return 'Choose a PDF file.'
  if (!file.name.toLowerCase().endsWith('.pdf') || (file.type && file.type !== 'application/pdf')) {
    return 'Choose a PDF file with a .pdf extension.'
  }
  if (!file.size) return 'The PDF is empty.'
  if (file.size > MAX_RESUME_BYTES) return 'The PDF must be no larger than 5 MiB.'
  return null
}
