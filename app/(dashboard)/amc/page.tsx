'use client'

import { useEffect, useState, useCallback } from 'react'

interface Customer {
  id: string
  full_name: string
  phone: string | null
  email: string | null
}

interface AmcContract {
  id: string
  contract_number: string
  customer_id: string
  device_brand: string | null
  device_model: string | null
  device_serial: string | null
  start_date: string
  end_date: string
  total_services: number
  services_used: number
  parts_covered: boolean
  price: number
  status: string
  notes: string | null
  created_at: string
  customers: Customer | null
}

const STATUS_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  active: { bg: '#dcfce7', text: '#16a34a', border: '#86efac' },
  expired: { bg: '#fef2f2', text: '#dc2626', border: '#fca5a5' },
  renewed: { bg: '#eff6ff', text: '#2563eb', border: '#93c5fd' },
  cancelled: { bg: '#f1f5f9', text: '#64748b', border: '#cbd5e1' },
}

const INPUT_STYLE: React.CSSProperties = {
  width: '100%',
  padding: '0.6rem 0.875rem',
  border: '1px solid #e2e8f0',
  borderRadius: '8px',
  fontSize: '0.875rem',
  color: '#0f172a',
  outline: 'none',
  background: 'white',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
}

const LABEL_STYLE: React.CSSProperties = {
  display: 'block',
  fontSize: '0.75rem',
  fontWeight: '600',
  color: '#64748b',
  marginBottom: '0.25rem',
}

const EMPTY_FORM = {
  customer_id: '',
  device_brand: '',
  device_model: '',
  device_serial: '',
  start_date: '',
  end_date: '',
  total_services: '4',
  parts_covered: false,
  price: '',
  notes: '',
}

export default function AmcPage() {
  const [contracts, setContracts] = useState<AmcContract[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchContracts = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), pageSize: '20' })
    if (search) params.set('search', search)
    if (statusFilter) params.set('status', statusFilter)
    const res = await fetch(`/api/v1/amc?${params}`)
    const data = await res.json()
    setContracts(data.contracts || [])
    setTotal(data.total || 0)
    setLoading(false)
  }, [search, statusFilter, page])

  useEffect(() => {
    fetchContracts()
  }, [fetchContracts])

  useEffect(() => {
    fetch('/api/v1/customers?pageSize=200')
      .then((r) => r.json())
      .then((d) => setCustomers(d.customers || []))
  }, [])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    const payload = {
      ...form,
      total_services: parseInt(form.total_services) || 4,
      price: parseFloat(form.price) || 0,
    }
    const res = await fetch('/api/v1/amc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await res.json()
    if (!res.ok) {
      setError(data.error)
      setSubmitting(false)
    } else {
      fetchContracts()
      setShowForm(false)
      setForm(EMPTY_FORM)
      setSubmitting(false)
    }
  }

  const daysLeft = (end: string) => Math.ceil((new Date(end).getTime() - Date.now()) / 86400000)
  const totalPages = Math.ceil(total / 20)
  const statuses = ['active', 'expired', 'renewed', 'cancelled'] as const

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#0f172a', margin: '0 0 0.25rem' }}>AMC Contracts</h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>{total} contract{total !== 1 ? 's' : ''}</p>
        </div>
        <button
          id="add-amc-btn"
          onClick={() => setShowForm(!showForm)}
          style={{
            padding: '0.625rem 1.25rem',
            background: showForm ? '#f1f5f9' : 'linear-gradient(135deg, #0f766e, #14b8a6)',
            color: showForm ? '#374151' : 'white',
            borderRadius: '10px',
            border: 'none',
            fontSize: '0.875rem',
            fontWeight: '600',
            cursor: 'pointer',
            boxShadow: showForm ? 'none' : '0 4px 12px rgba(15,118,110,0.3)',
          }}
        >
          {showForm ? 'Cancel' : '+ New Contract'}
        </button>
      </div>

      {/* Status filter cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
        {statuses.map((s) => {
          const sc = STATUS_COLORS[s]
          const isActive = statusFilter === s
          return (
            <button
              key={s}
              onClick={() => { setStatusFilter(isActive ? '' : s); setPage(1) }}
              style={{
                padding: '0.875rem',
                background: isActive ? sc.bg : 'white',
                border: `1px solid ${isActive ? sc.border : '#e2e8f0'}`,
                borderRadius: '12px',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <div style={{ fontSize: '1.25rem', fontWeight: '700', color: sc.text }}>
                {contracts.filter((c) => c.status === s).length}
              </div>
              <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'capitalize' }}>{s}</div>
            </button>
          )
        })}
      </div>

      {/* Create form */}
      {showForm && (
        <div style={{ background: 'white', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '0.9375rem', fontWeight: '700', color: '#0f172a', margin: '0 0 1.25rem' }}>New AMC Contract</h2>
          {error && <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '8px', padding: '0.75rem', color: '#dc2626', fontSize: '0.875rem', marginBottom: '1rem' }}>{error}</div>}
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label style={LABEL_STYLE}>Customer *</label>
                <select required value={form.customer_id} onChange={(e) => setForm((p) => ({ ...p, customer_id: e.target.value }))} style={INPUT_STYLE}>
                  <option value="">Select customer</option>
                  {customers.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
                </select>
              </div>
              <div>
                <label style={LABEL_STYLE}>Start Date *</label>
                <input type="date" required value={form.start_date} onChange={(e) => setForm((p) => ({ ...p, start_date: e.target.value }))} style={INPUT_STYLE} />
              </div>
              <div>
                <label style={LABEL_STYLE}>End Date *</label>
                <input type="date" required value={form.end_date} onChange={(e) => setForm((p) => ({ ...p, end_date: e.target.value }))} style={INPUT_STYLE} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
              <div><label style={LABEL_STYLE}>Device Brand</label><input value={form.device_brand} onChange={(e) => setForm((p) => ({ ...p, device_brand: e.target.value }))} placeholder="Apple" style={INPUT_STYLE} /></div>
              <div><label style={LABEL_STYLE}>Device Model</label><input value={form.device_model} onChange={(e) => setForm((p) => ({ ...p, device_model: e.target.value }))} placeholder="iPhone 15" style={INPUT_STYLE} /></div>
              <div><label style={LABEL_STYLE}>Serial</label><input value={form.device_serial} onChange={(e) => setForm((p) => ({ ...p, device_serial: e.target.value }))} style={INPUT_STYLE} /></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
              <div><label style={LABEL_STYLE}>Total Services</label><input type="number" value={form.total_services} onChange={(e) => setForm((p) => ({ ...p, total_services: e.target.value }))} style={INPUT_STYLE} /></div>
              <div><label style={LABEL_STYLE}>Price</label><input type="number" step="0.01" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} placeholder="0.00" style={INPUT_STYLE} /></div>
              <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: '0.25rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: '#374151', cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.parts_covered} onChange={(e) => setForm((p) => ({ ...p, parts_covered: e.target.checked }))} />
                  Parts Covered
                </label>
              </div>
            </div>
            <div><label style={LABEL_STYLE}>Notes</label><input value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} placeholder="Contract notes..." style={INPUT_STYLE} /></div>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setShowForm(false)} style={{ padding: '0.625rem 1rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', color: '#374151', background: 'white', cursor: 'pointer' }}>Cancel</button>
              <button id="create-amc-submit" type="submit" disabled={submitting} style={{ padding: '0.625rem 1.25rem', background: '#0f766e', color: 'white', border: 'none', borderRadius: '8px', fontSize: '0.875rem', fontWeight: '600', cursor: submitting ? 'not-allowed' : 'pointer' }}>
                {submitting ? 'Creating…' : 'Create Contract'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search */}
      <div style={{ background: 'white', borderRadius: '14px', padding: '1rem 1.25rem', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
        <input id="amc-search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Search by contract #, device…" style={INPUT_STYLE} />
      </div>

      {/* Table */}
      <div style={{ background: 'white', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center' }}>
            <div style={{ display: 'inline-block', width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTopColor: '#0f766e', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          </div>
        ) : contracts.length === 0 ? (
          <div style={{ padding: '4rem', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📋</div>
            <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#374151', margin: '0 0 0.5rem' }}>No contracts found</h3>
            <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>{search || statusFilter ? 'Adjust your filters.' : 'Create your first AMC.'}</p>
          </div>
        ) : (
          <>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  {['Contract', 'Customer', 'Device', 'Period', 'Services', 'Price', 'Status', 'Expiry'].map((h) => (
                    <th key={h} style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {contracts.map((c, i) => {
                  const sc = STATUS_COLORS[c.status] || STATUS_COLORS.active
                  const days = daysLeft(c.end_date)
                  return (
                    <tr key={c.id} style={{ borderBottom: i < contracts.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                      <td style={{ padding: '0.875rem 1rem' }}>
                        <span style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0f172a', fontFamily: 'monospace' }}>{c.contract_number}</span>
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.875rem', color: '#374151' }}>{c.customers?.full_name || '—'}</td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: '#374151' }}>
                        {c.device_brand || c.device_model ? [c.device_brand, c.device_model].filter(Boolean).join(' ') : '—'}
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: '#64748b', whiteSpace: 'nowrap' }}>
                        {new Date(c.start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })} – {new Date(c.end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.875rem' }}>
                        <span style={{ fontWeight: '700', color: c.services_used >= c.total_services ? '#dc2626' : '#0f172a' }}>{c.services_used}</span>
                        <span style={{ color: '#94a3b8' }}>/{c.total_services}</span>
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.875rem', fontWeight: '600', color: '#0f172a' }}>₹{c.price.toFixed(2)}</td>
                      <td style={{ padding: '0.875rem 1rem' }}>
                        <span style={{ padding: '0.2rem 0.625rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '600', background: sc.bg, color: sc.text, border: `1px solid ${sc.border}`, textTransform: 'capitalize' }}>{c.status}</span>
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', fontWeight: days <= 30 && days > 0 ? '600' : '400', color: days <= 0 ? '#dc2626' : days <= 30 ? '#d97706' : '#64748b' }}>
                        {days <= 0 ? 'Expired' : `${days}d left`}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {totalPages > 1 && (
              <div style={{ padding: '0.875rem 1rem', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8125rem', color: '#64748b' }}>Page {page} of {totalPages}</span>
                <div style={{ display: 'flex', gap: '0.375rem' }}>
                  <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} style={{ padding: '0.375rem 0.75rem', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.8125rem', background: 'white', cursor: page === 1 ? 'not-allowed' : 'pointer', color: page === 1 ? '#cbd5e1' : '#374151' }}>← Prev</button>
                  <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={{ padding: '0.375rem 0.75rem', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.8125rem', background: 'white', cursor: page === totalPages ? 'not-allowed' : 'pointer', color: page === totalPages ? '#cbd5e1' : '#374151' }}>Next →</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}
