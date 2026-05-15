'use client'

import { useState, useRef } from 'react'
import toast from 'react-hot-toast'

export default function CheckinPage() {
  const [tenantSubdomain, setTenantSubdomain] = useState('')
  const [form, setForm] = useState({ full_name: '', phone: '', email: '', device_brand: '', device_model: '', problem: '' })
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<{ ticket_number: string; portal_url: string } | null>(null)
  const [photos, setPhotos] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])
  const photoRef = useRef<HTMLInputElement>(null)

  const onPickPhotos = (files: FileList | null) => {
    if (!files) return
    const arr = Array.from(files)
    setPhotos(prev => [...prev, ...arr])
    arr.forEach(f => {
      const r = new FileReader()
      r.onload = () => setPreviews(prev => [...prev, r.result as string])
      r.readAsDataURL(f)
    })
  }
  const removePhoto = (i: number) => {
    setPhotos(prev => prev.filter((_, idx) => idx !== i))
    setPreviews(prev => prev.filter((_, idx) => idx !== i))
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!tenantSubdomain) { toast.error('Shop code is required'); return }
    setSubmitting(true)

    const fd = new FormData()
    fd.append('tenant_subdomain', tenantSubdomain)
    Object.entries(form).forEach(([k, v]) => fd.append(k, v))
    photos.forEach(f => fd.append('photos', f))

    const res = await fetch('/api/v1/checkin', { method: 'POST', body: fd })
    const data = await res.json()
    if (res.ok) {
      setResult(data)
      toast.success('Check-in successful')
    } else {
      toast.error(data.error || 'Failed')
    }
    setSubmitting(false)
  }

  if (result) {
    return (
      <div style={{ padding: '3rem 1rem', maxWidth: '500px', margin: '0 auto', width: '100%' }}>
        <div style={{ background: 'white', borderRadius: '20px', padding: '2.5rem', textAlign: 'center', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>✓</div>
          <h1 style={{ fontSize: '1.5rem', color: '#0f172a', margin: '0 0 0.5rem' }}>Check-in Complete!</h1>
          <p style={{ color: '#64748b', fontSize: '0.9rem' }}>Your ticket number is</p>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#0f766e', margin: '0.5rem 0 1.5rem', letterSpacing: '-0.025em' }}>{result.ticket_number}</div>
          <a href={result.portal_url} style={{ display: 'inline-block', padding: '0.875rem 2rem', background: 'linear-gradient(135deg, #0f766e, #14b8a6)', color: 'white', borderRadius: '10px', textDecoration: 'none', fontWeight: 600 }}>Track your repair →</a>
          <p style={{ color: '#94a3b8', fontSize: '0.8125rem', marginTop: '1.5rem' }}>Save this link or screenshot the page. We&apos;ll also SMS the tracking link if you provided a number.</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding: '3rem 1rem', maxWidth: '500px', margin: '0 auto', width: '100%' }}>
      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.75rem', color: '#0f172a', margin: '0 0 0.25rem' }}>📱 Self Check-In</h1>
        <p style={{ color: '#64748b', margin: 0 }}>Drop off your device in seconds</p>
      </div>

      <form onSubmit={submit} style={{ background: 'white', borderRadius: '20px', padding: '1.75rem', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
        <div><label style={labelStyle}>Shop code</label><input required value={tenantSubdomain} onChange={e => setTenantSubdomain(e.target.value.toLowerCase().trim())} style={inputStyle} placeholder="e.g. cityfix" /></div>

        <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '0.875rem' }}>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: '0.625rem' }}>Your details</div>
          <div><label style={labelStyle}>Full name *</label><input required value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} style={inputStyle} /></div>
          <div style={{ marginTop: '0.625rem' }}><label style={labelStyle}>Phone</label><input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} style={inputStyle} placeholder="+91 ..." /></div>
          <div style={{ marginTop: '0.625rem' }}><label style={labelStyle}>Email</label><input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} style={inputStyle} /></div>
        </div>

        <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '0.875rem' }}>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: '0.625rem' }}>Device</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.625rem' }}>
            <div><label style={labelStyle}>Brand</label><input value={form.device_brand} onChange={e => setForm({ ...form, device_brand: e.target.value })} style={inputStyle} placeholder="Apple" /></div>
            <div><label style={labelStyle}>Model</label><input value={form.device_model} onChange={e => setForm({ ...form, device_model: e.target.value })} style={inputStyle} placeholder="iPhone 13" /></div>
          </div>
          <div style={{ marginTop: '0.625rem' }}><label style={labelStyle}>What&apos;s wrong? *</label><textarea required rows={3} value={form.problem} onChange={e => setForm({ ...form, problem: e.target.value })} style={{ ...inputStyle, fontFamily: 'inherit' }} placeholder="Cracked screen, won't charge…" /></div>
        </div>

        <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '0.875rem' }}>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: '0.625rem' }}>Photos <span style={{ color: '#94a3b8', fontWeight: 400 }}>(optional)</span></div>
          <input ref={photoRef} type="file" accept="image/*" multiple capture="environment" style={{ display: 'none' }} onChange={e => onPickPhotos(e.target.files)} />
          <button type="button" onClick={() => photoRef.current?.click()} style={{ width: '100%', padding: '0.75rem', border: '2px dashed #cbd5e1', borderRadius: '10px', background: '#f8fafc', color: '#0f766e', fontWeight: 600, cursor: 'pointer', fontSize: '0.875rem' }}>📷 Take / Add photos of the device</button>
          {previews.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))', gap: '0.375rem', marginTop: '0.625rem' }}>
              {previews.map((src, i) => (
                <div key={i} style={{ position: 'relative', aspectRatio: '1', borderRadius: '8px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <button type="button" onClick={() => removePhoto(i)} style={{ position: 'absolute', top: '4px', right: '4px', width: '20px', height: '20px', borderRadius: '50%', background: 'rgba(0,0,0,0.65)', color: 'white', border: 'none', cursor: 'pointer', fontSize: '0.75rem' }}>×</button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button type="submit" disabled={submitting} style={{ marginTop: '0.5rem', padding: '0.875rem', background: 'linear-gradient(135deg, #0f766e, #14b8a6)', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 700, cursor: 'pointer', fontSize: '0.9375rem' }}>{submitting ? 'Submitting…' : 'Submit Check-In'}</button>
      </form>
    </div>
  )
}

const labelStyle: React.CSSProperties = { fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '0.25rem' }
const inputStyle: React.CSSProperties = { width: '100%', padding: '0.625rem 0.875rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.9375rem', boxSizing: 'border-box' }
