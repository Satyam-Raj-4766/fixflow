'use client'

import { useEffect, useState, use } from 'react'
import toast from 'react-hot-toast'

interface QuotationItem { id: string; description: string; quantity: number; unit_price: number; total: number }
interface Quotation {
  id: string
  quotation_number: string
  subtotal: number
  discount: number
  tax: number
  total: number
  status: string
  expires_at: string | null
  notes: string | null
  tenants: { name: string; logo_url: string | null; phone: string | null; email: string | null } | null
  customers: { full_name: string } | null
  tickets: { ticket_number: string; device_brand: string | null; device_model: string | null } | null
  quotation_items: QuotationItem[]
}

export default function PublicQuotationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const [quotation, setQuotation] = useState<Quotation | null>(null)
  const [loading, setLoading] = useState(true)
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const load = async () => {
    setLoading(true)
    const res = await fetch(`/api/v1/quotations/respond?token=${token}`)
    const data = await res.json()
    if (data.quotation) setQuotation(data.quotation)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const respond = async (decision: 'approve' | 'reject') => {
    setSubmitting(true)
    const res = await fetch('/api/v1/quotations/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, decision, note }),
    })
    const data = await res.json()
    if (res.ok) {
      toast.success(decision === 'approve' ? 'Quotation approved' : 'Quotation rejected')
      load()
    } else {
      toast.error(data.error || 'Failed')
    }
    setSubmitting(false)
  }

  if (loading) return <div style={loadingStyle}>Loading…</div>
  if (!quotation) return <div style={loadingStyle}>Quotation not found or link expired.</div>

  const decided = ['approved', 'rejected'].includes(quotation.status)
  const expired = quotation.expires_at && new Date(quotation.expires_at) < new Date()

  return (
    <div style={{ padding: '2rem 1rem', maxWidth: '720px', margin: '0 auto', width: '100%' }}>
      <div style={{ background: 'white', borderRadius: '20px', padding: '2rem', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem', paddingBottom: '1.5rem', borderBottom: '1px solid #e2e8f0' }}>
          <h1 style={{ fontSize: '1.5rem', color: '#0f172a', margin: '0 0 0.25rem' }}>{quotation.tenants?.name}</h1>
          <p style={{ color: '#64748b', margin: 0, fontSize: '0.875rem' }}>{quotation.tenants?.phone} · {quotation.tenants?.email}</p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Quotation</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a' }}>{quotation.quotation_number}</div>
            {quotation.customers && <div style={{ fontSize: '0.875rem', color: '#374151', marginTop: '0.5rem' }}>For: <strong>{quotation.customers.full_name}</strong></div>}
            {quotation.tickets && <div style={{ fontSize: '0.875rem', color: '#374151' }}>Ticket: {quotation.tickets.ticket_number} ({quotation.tickets.device_brand} {quotation.tickets.device_model})</div>}
          </div>
          <div style={{ textAlign: 'right' }}>
            <span style={{ display: 'inline-block', padding: '0.375rem 0.875rem', borderRadius: '20px', fontSize: '0.8125rem', fontWeight: 600, background: decided ? (quotation.status === 'approved' ? '#dcfce7' : '#fef2f2') : '#fef9c3', color: decided ? (quotation.status === 'approved' ? '#16a34a' : '#dc2626') : '#854d0e', textTransform: 'capitalize' }}>
              {quotation.status}
            </span>
            {quotation.expires_at && <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.375rem' }}>Expires {new Date(quotation.expires_at).toLocaleDateString()}</div>}
          </div>
        </div>

        <div style={{ background: '#f8fafc', borderRadius: '10px', padding: '1rem', marginBottom: '1rem' }}>
          {quotation.quotation_items.map(item => (
            <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #e2e8f0' }}>
              <div>
                <div style={{ fontSize: '0.875rem', color: '#0f172a', fontWeight: 500 }}>{item.description}</div>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{item.quantity} × ₹{Number(item.unit_price).toFixed(2)}</div>
              </div>
              <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0f172a' }}>₹{Number(item.total).toFixed(2)}</div>
            </div>
          ))}
          <div style={{ marginTop: '0.625rem', paddingTop: '0.625rem', fontSize: '0.875rem', color: '#374151' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal</span><span>₹{Number(quotation.subtotal).toFixed(2)}</span></div>
            {quotation.discount > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', color: '#dc2626' }}><span>Discount</span><span>−₹{Number(quotation.discount).toFixed(2)}</span></div>}
            {quotation.tax > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Tax</span><span>₹{Number(quotation.tax).toFixed(2)}</span></div>}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid #e2e8f0', fontSize: '1.125rem', fontWeight: 700, color: '#0f172a' }}><span>Total</span><span>₹{Number(quotation.total).toFixed(2)}</span></div>
          </div>
        </div>

        {quotation.notes && <div style={{ marginBottom: '1rem', padding: '0.875rem 1rem', background: '#fffbeb', borderRadius: '8px', fontSize: '0.875rem', color: '#854d0e' }}>{quotation.notes}</div>}

        {!decided && !expired && (
          <div>
            <textarea placeholder="Add a note (optional)…" value={note} onChange={e => setNote(e.target.value)} rows={2} style={{ width: '100%', padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', boxSizing: 'border-box', fontFamily: 'inherit', marginBottom: '0.75rem' }} />
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button onClick={() => respond('reject')} disabled={submitting} style={{ flex: 1, padding: '0.875rem', borderRadius: '10px', border: '2px solid #fca5a5', background: 'white', color: '#dc2626', fontWeight: 700, cursor: 'pointer', fontSize: '0.9375rem' }}>Reject</button>
              <button onClick={() => respond('approve')} disabled={submitting} style={{ flex: 2, padding: '0.875rem', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg, #0f766e, #14b8a6)', color: 'white', fontWeight: 700, cursor: 'pointer', fontSize: '0.9375rem' }}>Approve Quotation</button>
            </div>
          </div>
        )}
        {decided && <div style={{ padding: '1rem', textAlign: 'center', background: quotation.status === 'approved' ? '#dcfce7' : '#fef2f2', color: quotation.status === 'approved' ? '#16a34a' : '#dc2626', borderRadius: '10px', fontWeight: 600 }}>You {quotation.status} this quotation.</div>}
        {expired && !decided && <div style={{ padding: '1rem', textAlign: 'center', background: '#f1f5f9', color: '#64748b', borderRadius: '10px', fontWeight: 600 }}>This quotation has expired.</div>}
      </div>
    </div>
  )
}

const loadingStyle: React.CSSProperties = { padding: '4rem', textAlign: 'center', color: '#94a3b8' }
