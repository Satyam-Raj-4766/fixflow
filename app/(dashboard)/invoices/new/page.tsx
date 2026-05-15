'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'

interface Customer { id: string; full_name: string }
interface Ticket { id: string; ticket_number: string; customer_id: string | null; estimated_cost: number | null }

export default function NewInvoicePage() {
  const router = useRouter()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [customerId, setCustomerId] = useState('')
  const [ticketId, setTicketId] = useState('')
  const [subtotal, setSubtotal] = useState(0)
  const [discount, setDiscount] = useState(0)
  const [tax, setTax] = useState(0)
  const [dueDate, setDueDate] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const total = subtotal - discount + tax

  useEffect(() => {
    fetch('/api/v1/customers').then(r => r.json()).then(d => setCustomers(d.customers || []))
    fetch('/api/v1/tickets?pageSize=200').then(r => r.json()).then(d => setTickets(d.tickets || []))
  }, [])

  const onTicketChange = (id: string) => {
    setTicketId(id)
    const t = tickets.find(x => x.id === id)
    if (t) {
      if (t.customer_id) setCustomerId(t.customer_id)
      if (t.estimated_cost) setSubtotal(t.estimated_cost)
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    const res = await fetch('/api/v1/invoices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customer_id: customerId || null, ticket_id: ticketId || null, subtotal, discount, tax, due_date: dueDate || null }),
    })
    const data = await res.json()
    if (res.ok) {
      toast.success('Invoice created')
      router.push(`/invoices/${data.invoice.id}`)
    } else {
      toast.error(data.error || 'Failed')
    }
    setSubmitting(false)
  }

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', marginBottom: '1.5rem' }}>New Invoice</h1>
      <form onSubmit={submit} style={{ background: 'white', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e2e8f0', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <div><label style={labelStyle}>Customer</label><select value={customerId} onChange={e => setCustomerId(e.target.value)} style={{ ...inputStyle, background: 'white' }}><option value="">— Select —</option>{customers.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}</select></div>
        <div><label style={labelStyle}>Related Ticket</label><select value={ticketId} onChange={e => onTicketChange(e.target.value)} style={{ ...inputStyle, background: 'white' }}><option value="">— None —</option>{tickets.map(t => <option key={t.id} value={t.id}>{t.ticket_number}</option>)}</select></div>
        <div><label style={labelStyle}>Subtotal (₹)</label><input required type="number" step="0.01" value={subtotal} onChange={e => setSubtotal(parseFloat(e.target.value) || 0)} style={inputStyle} /></div>
        <div><label style={labelStyle}>Discount (₹)</label><input type="number" step="0.01" value={discount} onChange={e => setDiscount(parseFloat(e.target.value) || 0)} style={inputStyle} /></div>
        <div><label style={labelStyle}>Tax (₹)</label><input type="number" step="0.01" value={tax} onChange={e => setTax(parseFloat(e.target.value) || 0)} style={inputStyle} /></div>
        <div><label style={labelStyle}>Due Date</label><input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} style={inputStyle} /></div>
        <div style={{ gridColumn: '1 / -1', padding: '0.875rem', background: '#f8fafc', borderRadius: '10px', fontSize: '1.125rem', fontWeight: 700, color: '#0f172a', textAlign: 'right' }}>Total: ₹{total.toFixed(2)}</div>
        <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
          <button type="button" onClick={() => router.back()} style={{ padding: '0.625rem 1.25rem', background: 'white', border: '1px solid #e2e8f0', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, color: '#374151' }}>Cancel</button>
          <button type="submit" disabled={submitting} style={{ padding: '0.625rem 1.5rem', background: '#0f766e', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>{submitting ? 'Saving…' : 'Create Invoice'}</button>
        </div>
      </form>
    </div>
  )
}

const labelStyle: React.CSSProperties = { fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '0.25rem' }
const inputStyle: React.CSSProperties = { width: '100%', padding: '0.5625rem 0.875rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', boxSizing: 'border-box' }
