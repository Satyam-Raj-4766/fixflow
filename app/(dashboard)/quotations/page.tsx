'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'

interface Quotation {
  id: string
  quotation_number: string
  status: string
  total: number
  public_token: string
  created_at: string
  expires_at: string | null
  customers: { id: string; full_name: string } | null
  tickets: { id: string; ticket_number: string } | null
}

const STATUS_COLORS: Record<string, string> = {
  draft: '#6b7280', sent: '#3b82f6', approved: '#10b981', rejected: '#dc2626', expired: '#f59e0b',
}

export default function QuotationsPage() {
  const [quotations, setQuotations] = useState<Quotation[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')

  const load = async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (filter) params.set('status', filter)
    const res = await fetch(`/api/v1/quotations?${params}`)
    const data = await res.json()
    setQuotations(data.quotations || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [filter])

  const send = async (id: string) => {
    const res = await fetch(`/api/v1/quotations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ send_now: true }),
    })
    if (res.ok) { toast.success('Sent to customer'); load() }
    else toast.error('Failed')
  }

  const copyLink = (token: string) => {
    const url = `${window.location.origin}/q/${token}`
    navigator.clipboard.writeText(url)
    toast.success('Link copied')
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.25rem' }}>Quotations</h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>{quotations.length} quotation{quotations.length !== 1 ? 's' : ''}</p>
        </div>
        <Link href="/quotations/new" style={{ padding: '0.625rem 1.25rem', background: 'linear-gradient(135deg, #0f766e, #14b8a6)', color: 'white', borderRadius: '10px', textDecoration: 'none', fontSize: '0.875rem', fontWeight: 600 }}>
          + New Quotation
        </Link>
      </div>

      <div style={{ background: 'white', borderRadius: '14px', padding: '0.875rem 1rem', border: '1px solid #e2e8f0', marginBottom: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button onClick={() => setFilter('')} style={chip(filter === '', '#0f766e')}>All</button>
        {Object.keys(STATUS_COLORS).map(s => <button key={s} onClick={() => setFilter(s)} style={chip(filter === s, STATUS_COLORS[s])}>{s}</button>)}
      </div>

      <div style={{ background: 'white', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        {loading ? <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>Loading…</div>
          : quotations.length === 0 ? <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>No quotations</div>
          : <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr style={{ background: '#f8fafc' }}>{['Quote #', 'Customer', 'Ticket', 'Total', 'Status', 'Created', 'Actions'].map(h => <th key={h} style={thStyle}>{h}</th>)}</tr></thead>
              <tbody>{quotations.map(q => (
                <tr key={q.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ ...tdStyle, fontWeight: 600, color: '#0f766e' }}>{q.quotation_number}</td>
                  <td style={tdStyle}>{q.customers?.full_name || '—'}</td>
                  <td style={tdStyle}>{q.tickets?.ticket_number || '—'}</td>
                  <td style={{ ...tdStyle, fontWeight: 600 }}>₹{Number(q.total).toLocaleString('en-IN')}</td>
                  <td style={tdStyle}><span style={{ ...badge, background: `${STATUS_COLORS[q.status]}18`, color: STATUS_COLORS[q.status] }}>{q.status}</span></td>
                  <td style={tdStyle}>{new Date(q.created_at).toLocaleDateString()}</td>
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', gap: '0.375rem' }}>
                      <button onClick={() => copyLink(q.public_token)} style={actionBtn('#3b82f6')}>Copy link</button>
                      {q.status === 'draft' && <button onClick={() => send(q.id)} style={actionBtn('#0f766e')}>Send</button>}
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

const thStyle: React.CSSProperties = { padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }
const tdStyle: React.CSSProperties = { padding: '0.875rem 1rem', fontSize: '0.875rem', color: '#374151' }
const badge: React.CSSProperties = { display: 'inline-block', padding: '0.25rem 0.625rem', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 600, textTransform: 'capitalize' }
const chip = (active: boolean, color: string): React.CSSProperties => ({ padding: '0.375rem 0.875rem', borderRadius: '20px', fontSize: '0.8125rem', fontWeight: 500, cursor: 'pointer', border: `1px solid ${active ? color : '#e2e8f0'}`, background: active ? `${color}18` : 'white', color: active ? color : '#64748b', textTransform: 'capitalize' })
const actionBtn = (color: string): React.CSSProperties => ({ padding: '0.25rem 0.625rem', fontSize: '0.75rem', borderRadius: '6px', border: `1px solid ${color}40`, background: `${color}10`, color, cursor: 'pointer' })
