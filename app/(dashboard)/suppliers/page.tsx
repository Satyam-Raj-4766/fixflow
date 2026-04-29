'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface Supplier {
  id: string; name: string; contact_name: string | null; phone: string | null;
  email: string | null; address: string | null; rating: number; lead_time_days: number | null; created_at: string;
}

export default function SuppliersPage() {
  const router = useRouter()
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', contact_name: '', phone: '', email: '', address: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchSuppliers = useCallback(async () => {
    setLoading(true)
    const res = await fetch('/api/v1/suppliers?pageSize=100')
    const data = await res.json()
    setSuppliers(data.suppliers || [])
    setTotal(data.total || 0)
    setLoading(false)
  }, [])

  useEffect(() => { fetchSuppliers() }, [fetchSuppliers])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    const res = await fetch('/api/v1/suppliers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    const data = await res.json()
    if (!res.ok) { setError(data.error || 'Failed'); setSubmitting(false) }
    else { setSuppliers(prev => [data.supplier, ...prev]); setShowForm(false); setForm({ name: '', contact_name: '', phone: '', email: '', address: '' }); setSubmitting(false) }
  }

  const inputStyle = { width: '100%', padding: '0.6rem 0.875rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', color: '#0f172a', outline: 'none', background: 'white', boxSizing: 'border-box' as const, fontFamily: 'inherit' }
  const labelStyle = { display: 'block' as const, fontSize: '0.75rem', fontWeight: '600' as const, color: '#64748b', marginBottom: '0.25rem' }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#0f172a', margin: '0 0 0.25rem', letterSpacing: '-0.025em' }}>Suppliers</h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>{total} supplier{total !== 1 ? 's' : ''}</p>
        </div>
        <button
          id="add-supplier-btn"
          onClick={() => setShowForm(!showForm)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.625rem 1.25rem', background: showForm ? '#f1f5f9' : 'linear-gradient(135deg, #475569, #64748b)', color: showForm ? '#374151' : 'white', borderRadius: '10px', border: 'none', fontSize: '0.875rem', fontWeight: '600', cursor: 'pointer', boxShadow: showForm ? 'none' : '0 4px 12px rgba(71,85,105,0.3)' }}
        >
          {showForm ? 'Cancel' : '+ Add Supplier'}
        </button>
      </div>

      {showForm && (
        <div style={{ background: 'white', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '0.9375rem', fontWeight: '700', color: '#0f172a', margin: '0 0 1.25rem' }}>New Supplier</h2>
          {error && <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '8px', padding: '0.75rem', color: '#dc2626', fontSize: '0.875rem', marginBottom: '1rem' }}>{error}</div>}
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div><label style={labelStyle}>Company name *</label><input type="text" required value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="PartsHub Inc" style={inputStyle} /></div>
              <div><label style={labelStyle}>Contact name</label><input type="text" value={form.contact_name} onChange={e => setForm(p => ({ ...p, contact_name: e.target.value }))} placeholder="John Doe" style={inputStyle} /></div>
              <div><label style={labelStyle}>Phone</label><input type="tel" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="+1 555-0200" style={inputStyle} /></div>
              <div><label style={labelStyle}>Email</label><input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="contact@supplier.com" style={inputStyle} /></div>
            </div>
            <div><label style={labelStyle}>Address</label><input type="text" value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} placeholder="123 Warehouse St" style={inputStyle} /></div>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setShowForm(false)} style={{ padding: '0.625rem 1rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', color: '#374151', background: 'white', cursor: 'pointer' }}>Cancel</button>
              <button id="create-supplier-submit" type="submit" disabled={submitting} style={{ padding: '0.625rem 1.25rem', background: '#475569', color: 'white', border: 'none', borderRadius: '8px', fontSize: '0.875rem', fontWeight: '600', cursor: submitting ? 'not-allowed' : 'pointer' }}>
                {submitting ? 'Creating…' : 'Create Supplier'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div style={{ background: 'white', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center' }}>
            <div style={{ display: 'inline-block', width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTopColor: '#475569', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          </div>
        ) : suppliers.length === 0 ? (
          <div style={{ padding: '4rem', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🚚</div>
            <h3 style={{ fontSize: '1.0625rem', fontWeight: '600', color: '#374151', margin: '0 0 0.5rem' }}>No suppliers yet</h3>
            <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Add your parts suppliers to track orders.</p>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                {['Supplier', 'Contact', 'Phone', 'Email', 'Rating', 'Added'].map(h => (
                  <th key={h} style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {suppliers.map((s, i) => (
                <tr key={s.id} style={{ borderBottom: i < suppliers.length - 1 ? '1px solid #f1f5f9' : 'none', transition: 'background 0.15s' }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#f8fafc')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <td style={{ padding: '0.875rem 1rem' }}>
                    <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0f172a' }}>{s.name}</div>
                    {s.address && <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{s.address}</div>}
                  </td>
                  <td style={{ padding: '0.875rem 1rem', fontSize: '0.875rem', color: '#374151' }}>{s.contact_name || '—'}</td>
                  <td style={{ padding: '0.875rem 1rem', fontSize: '0.875rem', color: '#374151' }}>{s.phone || '—'}</td>
                  <td style={{ padding: '0.875rem 1rem', fontSize: '0.875rem', color: '#374151' }}>{s.email || '—'}</td>
                  <td style={{ padding: '0.875rem 1rem' }}>
                    <span style={{ fontSize: '0.875rem', color: '#d97706' }}>{'★'.repeat(s.rating)}{'☆'.repeat(5 - s.rating)}</span>
                  </td>
                  <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: '#94a3b8' }}>
                    {new Date(s.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}
