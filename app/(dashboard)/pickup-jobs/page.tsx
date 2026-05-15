'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import toast from 'react-hot-toast'

interface PickupJob {
  id: string
  job_number: string
  job_type: string
  address: string
  contact_phone: string | null
  scheduled_at: string | null
  status: string
  notes: string | null
  customers: { id: string; full_name: string; phone: string | null } | null
  users: { id: string; full_name: string | null } | null
  tickets: { id: string; ticket_number: string } | null
  created_at: string
}

interface Customer { id: string; full_name: string; phone: string | null }
interface User { id: string; full_name: string | null; role: string }

const STATUS_COLORS: Record<string, string> = {
  requested: '#6b7280', assigned: '#3b82f6', en_route: '#f59e0b',
  picked_up: '#8b5cf6', delivered: '#10b981', cancelled: '#dc2626',
}

export default function PickupJobsPage() {
  const [jobs, setJobs] = useState<PickupJob[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [form, setForm] = useState({ job_type: 'pickup', customer_id: '', address: '', contact_phone: '', scheduled_at: '', assigned_agent_id: '', notes: '' })
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (filter) params.set('status', filter)
    const res = await fetch(`/api/v1/pickup-jobs?${params}`)
    const data = await res.json()
    setJobs(data.jobs || [])
    setLoading(false)
  }, [filter])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    fetch('/api/v1/customers').then(r => r.json()).then(d => setCustomers(d.customers || []))
    fetch('/api/v1/suppliers').then(() => {}) // warm
    // Users come via direct supabase - but we don't have an endpoint. Fall back to embedding empty for now.
    setUsers([])
  }, [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    const res = await fetch('/api/v1/pickup-jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        customer_id: form.customer_id || null,
        assigned_agent_id: form.assigned_agent_id || null,
        scheduled_at: form.scheduled_at || null,
      }),
    })
    if (res.ok) {
      toast.success('Pickup job created')
      setForm({ job_type: 'pickup', customer_id: '', address: '', contact_phone: '', scheduled_at: '', assigned_agent_id: '', notes: '' })
      setShowForm(false)
      load()
    } else toast.error('Failed')
    setSubmitting(false)
  }

  const updateStatus = async (id: string, status: string) => {
    await fetch(`/api/v1/pickup-jobs/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) })
    load()
  }

  const sigInputRef = useRef<HTMLInputElement>(null)
  const [sigTargetId, setSigTargetId] = useState<string | null>(null)
  const [sigField, setSigField] = useState<'pickup_signature_path' | 'delivery_signature_path'>('pickup_signature_path')

  const triggerSig = (id: string, field: 'pickup_signature_path' | 'delivery_signature_path') => {
    setSigTargetId(id)
    setSigField(field)
    sigInputRef.current?.click()
  }

  const handleSig = async (file: File | null) => {
    if (!file || !sigTargetId) return
    const fd = new FormData()
    fd.append('file', file)
    fd.append('bucket', 'signatures')
    fd.append('subfolder', `pickup-jobs/${sigTargetId}`)
    const upRes = await fetch('/api/v1/upload', { method: 'POST', body: fd })
    const upData = await upRes.json()
    if (!upRes.ok) { toast.error('Upload failed'); return }
    const patch: Record<string, unknown> = { [sigField]: upData.path }
    if (sigField === 'pickup_signature_path') patch.status = 'picked_up'
    else patch.status = 'delivered'
    await fetch(`/api/v1/pickup-jobs/${sigTargetId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) })
    toast.success('Signature saved')
    setSigTargetId(null)
    load()
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.25rem' }}>Pickup & Drop Jobs</h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>{jobs.length} job{jobs.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} style={{ padding: '0.625rem 1.25rem', background: 'linear-gradient(135deg, #0f766e, #14b8a6)', color: 'white', border: 'none', borderRadius: '10px', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer' }}>
          {showForm ? 'Cancel' : '+ New Pickup'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} style={{ background: 'white', borderRadius: '14px', padding: '1.25rem', border: '1px solid #e2e8f0', marginBottom: '1rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.875rem' }}>
          <div><label style={labelStyle}>Type</label><select value={form.job_type} onChange={e => setForm({ ...form, job_type: e.target.value })} style={{ ...inputStyle, background: 'white' }}><option value="pickup">Pickup</option><option value="delivery">Delivery</option><option value="both">Both</option></select></div>
          <div><label style={labelStyle}>Customer</label><select value={form.customer_id} onChange={e => setForm({ ...form, customer_id: e.target.value })} style={{ ...inputStyle, background: 'white' }}><option value="">Walk-in</option>{customers.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}</select></div>
          <div style={{ gridColumn: '1 / -1' }}><label style={labelStyle}>Address</label><input required value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} style={inputStyle} /></div>
          <div><label style={labelStyle}>Contact phone</label><input value={form.contact_phone} onChange={e => setForm({ ...form, contact_phone: e.target.value })} style={inputStyle} /></div>
          <div><label style={labelStyle}>Scheduled at</label><input type="datetime-local" value={form.scheduled_at} onChange={e => setForm({ ...form, scheduled_at: e.target.value })} style={inputStyle} /></div>
          <div style={{ gridColumn: '1 / -1' }}><label style={labelStyle}>Notes</label><textarea rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} style={{ ...inputStyle, fontFamily: 'inherit' }} /></div>
          <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}><button type="submit" disabled={submitting} style={{ padding: '0.625rem 1.5rem', background: '#0f766e', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}>{submitting ? 'Saving…' : 'Create'}</button></div>
        </form>
      )}

      <div style={{ background: 'white', borderRadius: '14px', padding: '0.875rem 1rem', border: '1px solid #e2e8f0', marginBottom: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button onClick={() => setFilter('')} style={chip(filter === '', '#0f766e')}>All</button>
        {Object.keys(STATUS_COLORS).map(s => <button key={s} onClick={() => setFilter(s)} style={chip(filter === s, STATUS_COLORS[s])}>{s.replace('_', ' ')}</button>)}
      </div>

      <input ref={sigInputRef} type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={e => handleSig(e.target.files?.[0] || null)} />

      <div style={{ background: 'white', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        {loading ? <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>Loading…</div>
          : jobs.length === 0 ? <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>No jobs yet</div>
          : <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr style={{ background: '#f8fafc' }}>{['Job #', 'Type', 'Customer', 'Address', 'Scheduled', 'Status', 'Actions'].map(h => <th key={h} style={thStyle}>{h}</th>)}</tr></thead>
              <tbody>{jobs.map(j => (
                <tr key={j.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ ...tdStyle, fontWeight: 600, color: '#0f766e' }}>{j.job_number}</td>
                  <td style={tdStyle}>{j.job_type}</td>
                  <td style={tdStyle}>{j.customers?.full_name || 'Walk-in'}</td>
                  <td style={{ ...tdStyle, maxWidth: '220px' }}>{j.address}</td>
                  <td style={tdStyle}>{j.scheduled_at ? new Date(j.scheduled_at).toLocaleString() : '—'}</td>
                  <td style={tdStyle}><span style={{ ...statusBadge, background: `${STATUS_COLORS[j.status]}18`, color: STATUS_COLORS[j.status] }}>{j.status.replace('_', ' ')}</span></td>
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', gap: '0.375rem', alignItems: 'center' }}>
                      <select value={j.status} onChange={e => updateStatus(j.id, e.target.value)} style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', borderRadius: '4px', border: '1px solid #e2e8f0' }}>
                        {Object.keys(STATUS_COLORS).map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                      </select>
                      {['assigned', 'en_route'].includes(j.status) && (
                        <button onClick={() => triggerSig(j.id, 'pickup_signature_path')} style={{ padding: '0.25rem 0.5rem', fontSize: '0.6875rem', borderRadius: '4px', border: '1px solid #0f766e', background: 'white', color: '#0f766e', cursor: 'pointer' }}>📷 Pickup sig</button>
                      )}
                      {j.status === 'picked_up' && (
                        <button onClick={() => triggerSig(j.id, 'delivery_signature_path')} style={{ padding: '0.25rem 0.5rem', fontSize: '0.6875rem', borderRadius: '4px', border: '1px solid #10b981', background: 'white', color: '#10b981', cursor: 'pointer' }}>📷 Delivery sig</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}</tbody>
            </table>
        }
      </div>
    </div>
  )
}

const labelStyle: React.CSSProperties = { fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '0.25rem' }
const inputStyle: React.CSSProperties = { width: '100%', padding: '0.5625rem 0.875rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', boxSizing: 'border-box' }
const thStyle: React.CSSProperties = { padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }
const tdStyle: React.CSSProperties = { padding: '0.875rem 1rem', fontSize: '0.875rem', color: '#374151' }
const statusBadge: React.CSSProperties = { display: 'inline-block', padding: '0.25rem 0.625rem', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 600, textTransform: 'capitalize' }
const chip = (active: boolean, color: string): React.CSSProperties => ({ padding: '0.375rem 0.875rem', borderRadius: '20px', fontSize: '0.8125rem', fontWeight: 500, cursor: 'pointer', border: `1px solid ${active ? color : '#e2e8f0'}`, background: active ? `${color}18` : 'white', color: active ? color : '#64748b', textTransform: 'capitalize' })
