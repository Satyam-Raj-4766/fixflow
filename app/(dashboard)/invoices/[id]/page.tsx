'use client'

import { useEffect, useState, use } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'

interface Payment { id: string; amount: number; method: string; reference: string | null; created_at: string }
interface Invoice {
  id: string
  invoice_number: string
  subtotal: number
  discount: number
  tax: number
  total: number
  status: string
  due_date: string | null
  created_at: string
  customers: { id: string; full_name: string; phone: string | null; email: string | null } | null
  tickets: { id: string; ticket_number: string; device_brand: string | null; device_model: string | null } | null
  payments: Payment[]
}

const STATUS_COLORS: Record<string, string> = { draft: '#6b7280', sent: '#3b82f6', partially_paid: '#f59e0b', paid: '#10b981' }

export default function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [loading, setLoading] = useState(true)
  const [payAmount, setPayAmount] = useState('')
  const [payMethod, setPayMethod] = useState('cash')
  const [payRef, setPayRef] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const load = async () => {
    setLoading(true)
    const res = await fetch(`/api/v1/invoices/${id}`)
    const data = await res.json()
    if (data.invoice) setInvoice(data.invoice)
    setLoading(false)
  }

  useEffect(() => { load() }, [id])

  const recordPayment = async () => {
    const amount = parseFloat(payAmount)
    if (!amount) { toast.error('Enter amount'); return }
    setSubmitting(true)
    const res = await fetch('/api/v1/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invoice_id: id, amount, method: payMethod, reference: payRef || null }),
    })
    if (res.ok) {
      toast.success('Payment recorded')
      setPayAmount(''); setPayRef('')
      load()
    } else toast.error('Failed')
    setSubmitting(false)
  }

  const send = async () => {
    setSubmitting(true)
    const res = await fetch(`/api/v1/invoices/${id}/send`, { method: 'POST' })
    if (res.ok) { toast.success('Sent to customer'); load() }
    else toast.error('Failed')
    setSubmitting(false)
  }

  if (loading) return <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>Loading…</div>
  if (!invoice) return <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>Invoice not found</div>

  const totalPaid = invoice.payments.reduce((s, p) => s + Number(p.amount), 0)
  const balance = Number(invoice.total) - totalPaid

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <Link href="/invoices" style={{ fontSize: '0.875rem', color: '#64748b', textDecoration: 'none' }}>← Invoices</Link>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', margin: '0.25rem 0 0' }}>{invoice.invoice_number}</h1>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <span style={{ ...badge, background: `${STATUS_COLORS[invoice.status]}18`, color: STATUS_COLORS[invoice.status] }}>{invoice.status.replace('_', ' ')}</span>
          <button onClick={send} disabled={submitting} style={{ padding: '0.5rem 1rem', background: '#0f766e', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.8125rem' }}>Send to customer</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '1rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ background: 'white', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e2e8f0' }}>
            <h3 style={sectionTitle}>Bill To</h3>
            {invoice.customers ? (
              <div>
                <div style={{ fontSize: '1rem', fontWeight: 600, color: '#0f172a' }}>{invoice.customers.full_name}</div>
                <div style={{ fontSize: '0.875rem', color: '#64748b' }}>{invoice.customers.phone}</div>
                <div style={{ fontSize: '0.875rem', color: '#64748b' }}>{invoice.customers.email}</div>
              </div>
            ) : <div style={{ color: '#94a3b8', fontStyle: 'italic' }}>Walk-in customer</div>}
            {invoice.tickets && (
              <Link href={`/tickets/${invoice.tickets.id}`} style={{ display: 'inline-block', marginTop: '0.625rem', fontSize: '0.8125rem', color: '#0f766e', textDecoration: 'none' }}>
                Ticket {invoice.tickets.ticket_number} →
              </Link>
            )}
          </div>

          <div style={{ background: 'white', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e2e8f0' }}>
            <h3 style={sectionTitle}>Amounts</h3>
            <div style={{ fontSize: '0.9375rem', color: '#374151' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0' }}><span>Subtotal</span><span>₹{Number(invoice.subtotal).toFixed(2)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', color: '#dc2626' }}><span>Discount</span><span>−₹{Number(invoice.discount).toFixed(2)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0' }}><span>Tax</span><span>₹{Number(invoice.tax).toFixed(2)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.625rem 0', borderTop: '1px solid #f1f5f9', fontWeight: 700, fontSize: '1.0625rem', color: '#0f172a' }}><span>Total</span><span>₹{Number(invoice.total).toFixed(2)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', color: '#10b981' }}><span>Paid</span><span>₹{totalPaid.toFixed(2)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderTop: '1px solid #f1f5f9', fontWeight: 700, color: balance > 0 ? '#dc2626' : '#10b981' }}><span>Balance</span><span>₹{balance.toFixed(2)}</span></div>
            </div>
          </div>

          {invoice.payments.length > 0 && (
            <div style={{ background: 'white', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e2e8f0' }}>
              <h3 style={sectionTitle}>Payment History</h3>
              {invoice.payments.map(p => (
                <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.625rem 0', borderBottom: '1px solid #f1f5f9' }}>
                  <div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0f172a' }}>₹{Number(p.amount).toFixed(2)}</div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{p.method}{p.reference ? ` · ${p.reference}` : ''}</div>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{new Date(p.created_at).toLocaleString()}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          {balance > 0 && (
            <div style={{ background: 'white', borderRadius: '14px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
              <h3 style={sectionTitle}>Record Payment</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <input type="number" step="0.01" placeholder={`Amount (max ₹${balance.toFixed(2)})`} value={payAmount} onChange={e => setPayAmount(e.target.value)} style={inputStyle} />
                <select value={payMethod} onChange={e => setPayMethod(e.target.value)} style={{ ...inputStyle, background: 'white' }}>
                  <option value="cash">Cash</option><option value="card">Card</option><option value="upi">UPI</option><option value="stripe">Stripe</option><option value="bank_transfer">Bank Transfer</option>
                </select>
                <input placeholder="Reference (optional)" value={payRef} onChange={e => setPayRef(e.target.value)} style={inputStyle} />
                <button onClick={recordPayment} disabled={submitting} style={{ padding: '0.625rem', background: '#0f766e', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>{submitting ? 'Recording…' : 'Record Payment'}</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const sectionTitle: React.CSSProperties = { fontSize: '0.75rem', fontWeight: 700, color: '#64748b', margin: '0 0 0.875rem', textTransform: 'uppercase', letterSpacing: '0.05em' }
const badge: React.CSSProperties = { padding: '0.375rem 0.875rem', borderRadius: '20px', fontSize: '0.8125rem', fontWeight: 600, textTransform: 'capitalize' }
const inputStyle: React.CSSProperties = { width: '100%', padding: '0.5625rem 0.875rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', boxSizing: 'border-box' }
