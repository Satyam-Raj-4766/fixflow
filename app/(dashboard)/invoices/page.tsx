'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'

interface Customer { full_name: string }
interface TicketRef { ticket_number: string }
interface Invoice {
  id: string; invoice_number: string; status: string; total: number; subtotal: number;
  discount: number; tax: number; due_date: string | null; created_at: string;
  customers: Customer | null; tickets: TicketRef | null;
}

const STATUS_STYLES: Record<string, { bg: string; color: string }> = {
  draft: { bg: '#f1f5f9', color: '#64748b' },
  sent: { bg: '#eff6ff', color: '#2563eb' },
  partially_paid: { bg: '#fff7ed', color: '#ea580c' },
  paid: { bg: '#f0fdf4', color: '#16a34a' },
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)

  const fetchInvoices = useCallback(async () => {
    setLoading(true)
    const res = await fetch(`/api/v1/invoices?page=${page}&pageSize=20`)
    const data = await res.json()
    setInvoices(data.invoices || [])
    setTotal(data.total || 0)
    setLoading(false)
  }, [page])

  useEffect(() => { fetchInvoices() }, [fetchInvoices])

  const totalPages = Math.ceil(total / 20)
  const totalRevenue = invoices.filter(i => i.status === 'paid').reduce((s, i) => s + i.total, 0)

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#0f172a', margin: '0 0 0.25rem', letterSpacing: '-0.025em' }}>Invoices</h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>{total} invoice{total !== 1 ? 's' : ''} · ${totalRevenue.toLocaleString()} paid</p>
        </div>
        <Link
          id="new-invoice-btn"
          href="/invoices/new"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.625rem 1.25rem', background: 'linear-gradient(135deg, #0284c7, #38bdf8)', color: 'white', borderRadius: '10px', textDecoration: 'none', fontSize: '0.875rem', fontWeight: '600', boxShadow: '0 4px 12px rgba(2,132,199,0.3)' }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          New Invoice
        </Link>
      </div>

      <div style={{ background: 'white', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center' }}>
            <div style={{ display: 'inline-block', width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTopColor: '#0284c7', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          </div>
        ) : invoices.length === 0 ? (
          <div style={{ padding: '4rem', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🧾</div>
            <h3 style={{ fontSize: '1.0625rem', fontWeight: '600', color: '#374151', margin: '0 0 0.5rem' }}>No invoices yet</h3>
            <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: '0 0 1.25rem' }}>Create your first invoice to get started.</p>
            <Link href="/invoices/new" style={{ display: 'inline-flex', padding: '0.625rem 1.25rem', background: 'linear-gradient(135deg, #0284c7, #38bdf8)', color: 'white', borderRadius: '8px', textDecoration: 'none', fontSize: '0.875rem', fontWeight: '600' }}>+ New Invoice</Link>
          </div>
        ) : (
          <>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  {['Invoice #', 'Customer', 'Ticket', 'Total', 'Status', 'Due Date', 'Created', ''].map(h => (
                    <th key={h} style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv, i) => {
                  const statusStyle = STATUS_STYLES[inv.status] || STATUS_STYLES.draft
                  return (
                    <tr key={inv.id} style={{ borderBottom: i < invoices.length - 1 ? '1px solid #f1f5f9' : 'none', transition: 'background 0.15s' }}
                      onMouseEnter={e => (e.currentTarget.style.background = '#f8fafc')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.875rem', fontWeight: '700', color: '#0284c7' }}>{inv.invoice_number}</td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.875rem', color: '#374151' }}>{inv.customers?.full_name || '—'}</td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: '#0f766e', fontWeight: '600' }}>
                        {inv.tickets ? <Link href={`/tickets/${inv.id}`} style={{ color: '#0f766e', textDecoration: 'none' }}>{inv.tickets.ticket_number}</Link> : '—'}
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.9375rem', fontWeight: '700', color: '#0f172a' }}>${inv.total.toFixed(2)}</td>
                      <td style={{ padding: '0.875rem 1rem' }}>
                        <span style={{ display: 'inline-block', padding: '0.25rem 0.625rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '600', background: statusStyle.bg, color: statusStyle.color, textTransform: 'capitalize' }}>
                          {inv.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: inv.due_date && new Date(inv.due_date) < new Date() && inv.status !== 'paid' ? '#dc2626' : '#64748b' }}>
                        {inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: '#94a3b8' }}>
                        {new Date(inv.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </td>
                      <td style={{ padding: '0.875rem 1rem' }}>
                        <Link href={`/invoices/${inv.id}`} style={{ fontSize: '0.8125rem', color: '#0284c7', textDecoration: 'none', fontWeight: '500' }}>View →</Link>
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
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} style={{ padding: '0.375rem 0.75rem', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.8125rem', background: 'white', cursor: page === 1 ? 'not-allowed' : 'pointer', color: page === 1 ? '#cbd5e1' : '#374151' }}>← Prev</button>
                  <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={{ padding: '0.375rem 0.75rem', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.8125rem', background: 'white', cursor: page === totalPages ? 'not-allowed' : 'pointer', color: page === totalPages ? '#cbd5e1' : '#374151' }}>Next →</button>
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
