'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'

interface Customer { id: string; full_name: string; phone: string | null }
interface UserProfile { id: string; full_name: string | null }

export default function NewTicketPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    customer_id: '',
    device_brand: '',
    device_model: '',
    device_serial: '',
    problem: '',
    condition_notes: '',
    priority: 'normal',
    estimated_cost: '',
    expected_date: '',
    assigned_to: '',
  })
  const [customers, setCustomers] = useState<Customer[]>([])
  const [staff, setStaff] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [customerSearch, setCustomerSearch] = useState('')
  const [showNewCustomer, setShowNewCustomer] = useState(false)
  const [newCustomer, setNewCustomer] = useState({ full_name: '', phone: '', email: '' })
  const [creatingCustomer, setCreatingCustomer] = useState(false)
  const [stagedPhotos, setStagedPhotos] = useState<File[]>([])
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([])
  const photoInputRef = useRef<HTMLInputElement>(null)

  const onPickPhotos = (files: FileList | null) => {
    if (!files) return
    const arr = Array.from(files)
    setStagedPhotos(prev => [...prev, ...arr])
    arr.forEach(f => {
      const reader = new FileReader()
      reader.onload = () => setPhotoPreviews(prev => [...prev, reader.result as string])
      reader.readAsDataURL(f)
    })
  }
  const removeStagedPhoto = (i: number) => {
    setStagedPhotos(prev => prev.filter((_, idx) => idx !== i))
    setPhotoPreviews(prev => prev.filter((_, idx) => idx !== i))
  }

  useEffect(() => {
    fetch('/api/v1/customers?pageSize=100').then(r => r.json()).then(d => setCustomers(d.customers || []))
  }, [])

  const filteredCustomers = customerSearch
    ? customers.filter(c => c.full_name.toLowerCase().includes(customerSearch.toLowerCase()) || c.phone?.includes(customerSearch))
    : customers.slice(0, 8)

  const handleCreateCustomer = async () => {
    if (!newCustomer.full_name) return
    setCreatingCustomer(true)
    const res = await fetch('/api/v1/customers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newCustomer) })
    const data = await res.json()
    if (data.customer) {
      setCustomers(prev => [data.customer, ...prev])
      setForm(prev => ({ ...prev, customer_id: data.customer.id }))
      setCustomerSearch(data.customer.full_name)
      setShowNewCustomer(false)
      setNewCustomer({ full_name: '', phone: '', email: '' })
    }
    setCreatingCustomer(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const body: Record<string, unknown> = { ...form }
    if (!body.customer_id) delete body.customer_id
    if (!body.assigned_to) delete body.assigned_to
    if (!body.estimated_cost) delete body.estimated_cost
    else body.estimated_cost = parseFloat(body.estimated_cost as string)
    if (!body.expected_date) delete body.expected_date

    const res = await fetch('/api/v1/tickets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const data = await res.json()

    if (!res.ok) {
      setError(data.error || 'Failed to create ticket')
      setLoading(false)
      return
    }

    // Upload staged photos
    if (stagedPhotos.length > 0) {
      const fd = new FormData()
      stagedPhotos.forEach(f => fd.append('files', f))
      const uploadRes = await fetch(`/api/v1/tickets/${data.ticket.id}/images`, { method: 'POST', body: fd })
      if (!uploadRes.ok) {
        toast.error('Ticket created, but some photos failed to upload')
      } else {
        toast.success(`Uploaded ${stagedPhotos.length} photo${stagedPhotos.length > 1 ? 's' : ''}`)
      }
    }
    router.push(`/tickets/${data.ticket.id}`)
  }

  const inputStyle = { width: '100%', padding: '0.6875rem 0.875rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.9rem', color: '#0f172a', outline: 'none', background: 'white', boxSizing: 'border-box' as const, fontFamily: 'inherit' }
  const labelStyle = { display: 'block' as const, fontSize: '0.8125rem', fontWeight: '600' as const, color: '#374151', marginBottom: '0.375rem' }
  const sectionStyle = { background: 'white', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e2e8f0', marginBottom: '1rem' }

  return (
    <div style={{ maxWidth: '760px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
        <Link href="/tickets" style={{ color: '#64748b', textDecoration: 'none', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          Tickets
        </Link>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        <h1 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0f172a', margin: 0 }}>New Repair Ticket</h1>
      </div>

      {error && (
        <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '10px', padding: '0.875rem 1rem', color: '#dc2626', fontSize: '0.875rem', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Customer */}
        <div style={sectionStyle}>
          <h2 style={{ fontSize: '0.9375rem', fontWeight: '700', color: '#0f172a', margin: '0 0 1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ width: '24px', height: '24px', borderRadius: '6px', background: 'linear-gradient(135deg, #7c3aed, #a78bfa)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            </span>
            Customer
          </h2>

          {!showNewCustomer ? (
            <div>
              <label style={labelStyle}>Select customer</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="customer-search"
                  type="text"
                  value={customerSearch}
                  onChange={e => { setCustomerSearch(e.target.value); if (!e.target.value) setForm(prev => ({ ...prev, customer_id: '' })) }}
                  placeholder="Search by name or phone…"
                  style={inputStyle}
                  autoComplete="off"
                />
                {customerSearch && !form.customer_id && (
                  <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'white', border: '1px solid #e2e8f0', borderRadius: '8px', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', zIndex: 10, maxHeight: '200px', overflowY: 'auto', marginTop: '2px' }}>
                    {filteredCustomers.length > 0 ? filteredCustomers.map(c => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => { setForm(prev => ({ ...prev, customer_id: c.id })); setCustomerSearch(c.full_name) }}
                        style={{ width: '100%', display: 'block', padding: '0.625rem 0.875rem', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.875rem', color: '#374151' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                        onMouseLeave={e => e.currentTarget.style.background = 'none'}
                      >
                        <div style={{ fontWeight: '500' }}>{c.full_name}</div>
                        {c.phone && <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{c.phone}</div>}
                      </button>
                    )) : (
                      <div style={{ padding: '0.875rem', fontSize: '0.875rem', color: '#94a3b8', textAlign: 'center' }}>No customer found</div>
                    )}
                  </div>
                )}
              </div>
              <button type="button" onClick={() => setShowNewCustomer(true)} style={{ marginTop: '0.625rem', fontSize: '0.8125rem', color: '#0f766e', background: 'none', border: 'none', cursor: 'pointer', fontWeight: '500', padding: 0 }}>
                + Add new customer
              </button>
            </div>
          ) : (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <div>
                  <label style={labelStyle}>Full name *</label>
                  <input type="text" value={newCustomer.full_name} onChange={e => setNewCustomer(p => ({ ...p, full_name: e.target.value }))} placeholder="Jane Smith" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Phone</label>
                  <input type="tel" value={newCustomer.phone} onChange={e => setNewCustomer(p => ({ ...p, phone: e.target.value }))} placeholder="+1 555-0100" style={inputStyle} />
                </div>
              </div>
              <div style={{ marginBottom: '0.75rem' }}>
                <label style={labelStyle}>Email</label>
                <input type="email" value={newCustomer.email} onChange={e => setNewCustomer(p => ({ ...p, email: e.target.value }))} placeholder="jane@example.com" style={inputStyle} />
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="button" onClick={handleCreateCustomer} disabled={!newCustomer.full_name || creatingCustomer}
                  style={{ padding: '0.5rem 1rem', background: creatingCustomer ? '#e2e8f0' : '#0f766e', color: creatingCustomer ? '#94a3b8' : 'white', border: 'none', borderRadius: '8px', fontSize: '0.8125rem', fontWeight: '600', cursor: creatingCustomer ? 'not-allowed' : 'pointer' }}>
                  {creatingCustomer ? 'Creating…' : 'Create & Select'}
                </button>
                <button type="button" onClick={() => setShowNewCustomer(false)} style={{ padding: '0.5rem 0.875rem', background: 'none', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.8125rem', color: '#64748b', cursor: 'pointer' }}>Cancel</button>
              </div>
            </div>
          )}
        </div>

        {/* Device */}
        <div style={sectionStyle}>
          <h2 style={{ fontSize: '0.9375rem', fontWeight: '700', color: '#0f172a', margin: '0 0 1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ width: '24px', height: '24px', borderRadius: '6px', background: 'linear-gradient(135deg, #0284c7, #38bdf8)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>
            </span>
            Device Details
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label style={labelStyle}>Brand</label>
              <input id="device-brand" type="text" value={form.device_brand} onChange={e => setForm(p => ({ ...p, device_brand: e.target.value }))} placeholder="Apple, Samsung…" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Model</label>
              <input id="device-model" type="text" value={form.device_model} onChange={e => setForm(p => ({ ...p, device_model: e.target.value }))} placeholder="iPhone 15, Galaxy S24…" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>IMEI / Serial</label>
              <input id="device-serial" type="text" value={form.device_serial} onChange={e => setForm(p => ({ ...p, device_serial: e.target.value }))} placeholder="IMEI or serial number" style={inputStyle} />
            </div>
          </div>
        </div>

        {/* Problem */}
        <div style={sectionStyle}>
          <h2 style={{ fontSize: '0.9375rem', fontWeight: '700', color: '#0f172a', margin: '0 0 1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ width: '24px', height: '24px', borderRadius: '6px', background: 'linear-gradient(135deg, #0f766e, #14b8a6)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
            </span>
            Repair Details
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div>
              <label style={labelStyle}>Problem description *</label>
              <textarea
                id="problem"
                required
                value={form.problem}
                onChange={e => setForm(p => ({ ...p, problem: e.target.value }))}
                rows={3}
                placeholder="Describe the issue the customer is reporting…"
                style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }}
              />
            </div>
            <div>
              <label style={labelStyle}>Device condition / notes</label>
              <textarea
                value={form.condition_notes}
                onChange={e => setForm(p => ({ ...p, condition_notes: e.target.value }))}
                rows={2}
                placeholder="Visible scratches, missing screws, water damage…"
                style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }}
              />
            </div>
          </div>
        </div>

        {/* Photos */}
        <div style={sectionStyle}>
          <h2 style={{ fontSize: '0.9375rem', fontWeight: '700', color: '#0f172a', margin: '0 0 0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ width: '24px', height: '24px', borderRadius: '6px', background: 'linear-gradient(135deg, #ec4899, #f97316)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            </span>
            Before-Repair Photos <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 400 }}>(optional)</span>
          </h2>
          <p style={{ fontSize: '0.8125rem', color: '#64748b', margin: '0 0 0.75rem' }}>Document the device condition. Photos will be linked to the ticket on save.</p>
          <input ref={photoInputRef} type="file" accept="image/*" multiple capture="environment" style={{ display: 'none' }} onChange={e => onPickPhotos(e.target.files)} />
          <button type="button" onClick={() => photoInputRef.current?.click()} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0.875rem', border: '2px dashed #cbd5e1', borderRadius: '10px', background: '#f8fafc', color: '#0f766e', fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            Take / Add Photos
          </button>
          {photoPreviews.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '0.5rem', marginTop: '0.875rem' }}>
              {photoPreviews.map((src, i) => (
                <div key={i} style={{ position: 'relative', aspectRatio: '1', borderRadius: '8px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <button type="button" onClick={() => removeStagedPhoto(i)} style={{ position: 'absolute', top: '4px', right: '4px', width: '22px', height: '22px', borderRadius: '50%', background: 'rgba(0,0,0,0.65)', color: 'white', border: 'none', cursor: 'pointer', fontSize: '0.8125rem' }}>×</button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Priority & scheduling */}
        <div style={sectionStyle}>
          <h2 style={{ fontSize: '0.9375rem', fontWeight: '700', color: '#0f172a', margin: '0 0 1.25rem' }}>Priority & Scheduling</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label style={labelStyle}>Priority</label>
              <select id="priority" value={form.priority} onChange={e => setForm(p => ({ ...p, priority: e.target.value }))} style={{ ...inputStyle, cursor: 'pointer' }}>
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Estimated cost ($)</label>
              <input type="number" min="0" step="0.01" value={form.estimated_cost} onChange={e => setForm(p => ({ ...p, estimated_cost: e.target.value }))} placeholder="0.00" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Expected date</label>
              <input type="date" value={form.expected_date} onChange={e => setForm(p => ({ ...p, expected_date: e.target.value }))} style={inputStyle} />
            </div>
          </div>
        </div>

        {/* Submit */}
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <Link href="/tickets" style={{ padding: '0.6875rem 1.25rem', border: '1px solid #e2e8f0', borderRadius: '10px', fontSize: '0.875rem', fontWeight: '500', color: '#374151', textDecoration: 'none', background: 'white' }}>
            Cancel
          </Link>
          <button
            id="create-ticket-submit"
            type="submit"
            disabled={loading}
            style={{ padding: '0.6875rem 1.5rem', background: loading ? '#94a3b8' : 'linear-gradient(135deg, #0f766e, #14b8a6)', color: 'white', border: 'none', borderRadius: '10px', fontSize: '0.875rem', fontWeight: '600', cursor: loading ? 'not-allowed' : 'pointer', boxShadow: loading ? 'none' : '0 4px 12px rgba(15,118,110,0.3)' }}
          >
            {loading ? 'Creating…' : 'Create Ticket'}
          </button>
        </div>
      </form>
    </div>
  )
}
