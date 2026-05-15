'use client'

import { useRef, useState } from 'react'
import toast from 'react-hot-toast'

interface ImageUploaderProps {
  endpoint: string
  fieldName?: string
  multiple?: boolean
  accept?: string
  label?: string
  extraFields?: Record<string, string>
  onUploaded?: (data: unknown) => void
  buttonStyle?: React.CSSProperties
}

export default function ImageUploader({
  endpoint,
  fieldName = 'files',
  multiple = true,
  accept = 'image/*',
  label = 'Upload Photos',
  extraFields = {},
  onUploaded,
  buttonStyle,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)

  const handleFiles = async (files: FileList) => {
    if (!files || files.length === 0) return
    setUploading(true)
    setProgress(0)

    const formData = new FormData()
    for (const file of Array.from(files)) {
      formData.append(fieldName, file)
    }
    for (const [k, v] of Object.entries(extraFields)) {
      formData.append(k, v)
    }

    try {
      const res = await fetch(endpoint, { method: 'POST', body: formData })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Upload failed')
      toast.success(`Uploaded ${files.length} file${files.length > 1 ? 's' : ''}`)
      onUploaded?.(data)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed'
      toast.error(msg)
    } finally {
      setUploading(false)
      setProgress(0)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        capture="environment"
        style={{ display: 'none' }}
        onChange={e => e.target.files && handleFiles(e.target.files)}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        style={buttonStyle || {
          display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
          padding: '0.5rem 0.875rem', borderRadius: '8px',
          border: '1px solid #0f766e', background: uploading ? '#f0fdfa' : 'white',
          color: '#0f766e', fontSize: '0.8125rem', fontWeight: 600, cursor: uploading ? 'wait' : 'pointer',
        }}
      >
        {uploading ? (
          <>
            <span style={{ display: 'inline-block', width: '12px', height: '12px', border: '2px solid #0f766e30', borderTopColor: '#0f766e', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
            Uploading{progress ? ` ${progress}%` : '…'}
          </>
        ) : (
          <>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
            {label}
          </>
        )}
      </button>
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </>
  )
}
