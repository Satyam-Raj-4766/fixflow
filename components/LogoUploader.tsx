'use client'

import { useRef, useState } from 'react'
import toast from 'react-hot-toast'

export default function LogoUploader({ initialLogoUrl }: { initialLogoUrl: string | null }) {
  const [logoUrl, setLogoUrl] = useState<string | null>(initialLogoUrl)
  const [uploading, setUploading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = async (file: File | null) => {
    if (!file) return
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('bucket', 'logos')
      fd.append('subfolder', 'logos')
      const upRes = await fetch('/api/v1/upload', { method: 'POST', body: fd })
      const upData = await upRes.json()
      if (!upRes.ok) throw new Error(upData.error || 'Upload failed')

      const base = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '')
      const publicUrl = `${base}/storage/v1/object/public/logos/${upData.path}`

      const updRes = await fetch('/api/v1/tenants/current', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logo_url: publicUrl }),
      })
      if (!updRes.ok) throw new Error('Failed to save logo URL')

      setLogoUrl(publicUrl)
      toast.success('Logo updated')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
      <div style={{ width: '80px', height: '80px', borderRadius: '12px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt="Shop logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        ) : (
          <span style={{ color: '#cbd5e1', fontSize: '0.75rem' }}>No logo</span>
        )}
      </div>
      <div>
        <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" style={{ display: 'none' }} onChange={e => handleFile(e.target.files?.[0] || null)} />
        <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading} style={{ padding: '0.5rem 0.875rem', border: '1px solid #0f766e', borderRadius: '8px', background: 'white', color: '#0f766e', fontSize: '0.8125rem', fontWeight: 600, cursor: uploading ? 'wait' : 'pointer' }}>
          {uploading ? 'Uploading…' : logoUrl ? 'Replace Logo' : 'Upload Logo'}
        </button>
        <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: '0.375rem 0 0' }}>PNG / SVG, recommended 200×200</p>
      </div>
    </div>
  )
}
