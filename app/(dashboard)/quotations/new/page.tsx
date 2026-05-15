'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'

interface Customer { id: string; full_name: string }
interface Ticket { id: string; ticket_number: string; customer_id: string | null }
interface Item { description: string; quantity: number; unit_price: number }

export default function NewQuotationPage() {
  const router = useRouter()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [customerId, setCustomerId] = useState('')
  const [ticketId, setTicketId] = useState('')
  const [items, setItems] = useState<Item[]>([{ description: '', quantity: 1, unit_price: 0 }])
  const [discount, setDiscount] = useState(0)
  const [tax, setTax] = useState(0)
  const [expires, setExpires] = useState('')
  const [notes, setNotes] = useState('')
  const [sendNow, setSendNow] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetch('/api/v1/customers').then(r => r.json()).then(d => setCustomers(d.customers || []))
    fetch('/api/v1/tickets?pageSize=200').then(r => r.json()).then(d => setTickets(d.tickets || []))
  }, [])

  const subtotal = items.reduce((s, i) => s + (i.quantity || 0) * (i.unit_price || 0), 0)
  const total = subtotal - discount + tax

  const addItem = () => setItems([...items, { description: '', quantity: 1, unit_price: 0 }])
  const updItem = (i: number, patch: Partial<Item>) => setItems(items.map((it, idx) => idx === i ? { ...it, ...patch } : it))
  const remItem = (i: number) => setItems(items.filter((_, idx) => idx !== i))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (items.length === 0 || items.every(i => !i.description.trim())) {
      toast.error('Add at least one line item')
      return
    }
    setSubmitting(true)
    const res = await fetch('/api/v1/quotations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_id: customerId || null,
        ticket_id: ticketId || null,
        items: items.filter(i => i.description.trim()),
        discount, tax,
        expires_at: expires || null,
        notes: notes || null,
        send: sendNow,
      }),
    })
    if (res.ok) {
      toast.success('Quotation created')
      router.push('/quotations')
    } else {
      const d = await res.json()
      toast.error(d.error || 'Failed')
    }
    setSubmitting(false)
  }

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', marginBottom: '1.5rem' }}>New Quotation</h1>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ background: 'white', borderRadius: '14px', padding: '1.25rem', border: '1px solid #e2e8f0', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
          <div><label style={labelStyle}>Customer</label><select value={customerId} onChange={e => setCustomerId(e.target.value)} style={{ ...inputStyle, background: 'white' }}><option value="">— Select —</option>{customers.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}</select></div>
          <div><label style={labelStyle}>Related Ticket</label><select value={ticketId} onChange={e => setTicketId(e.target.value)} style={{ ...inputStyle, background: 'white' }}><option value="">— None —</option>{tickets.map(t => <option key={t.id} value={t.id}>{t.ticket_number}</option>)}</select></div>
        </div>

        <div style={{ background: 'white', borderRadius: '14px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 700, color: '#374151', margin: '0 0 0.875rem', textTransform: 'uppercase' }}>Line Items</h3>
          {items.map((it, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 80px 110px 110px auto', gap: '0.5rem', marginBottom: '0.5rem', alignItems: 'center' }}>
              <input placeholder="Description" value={it.description} onChange={e => updItem(i, { description: e.target.value })} style={inputStyle} />
              <input type="number" min="1" placeholder="Qty" value={it.quantity} onChange={e => updItem(i, { quantity: parseFloat(e.target.value) || 0 })} style={inputStyle} />
              <input type="number" step="0.01" placeholder="Unit ₹" value={it.unit_price} onChange={e => updItem(i, { unit_price: parseFloat(e.target.value) || 0 })} style={inputStyle} />
              <div style={{ fontSize: '0.875rem', color: '#374151', fontWeight: 600 }}>₹{(it.quantity * it.unit_price).toFixed(2)}</div>
              <button type="button" onClick={() => remItem(i)} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '1.125rem' }}>×</button>
            </div>
          ))}
          <button type="button" onClick={addItem} style={{ padding: '0.5rem 0.875rem', background: '#f1f5f9', color: '#374151', border: '1px dashed #94a3b8', borderRadius: '8px', fontSize: '0.8125rem', cursor: 'pointer' }}>+ Add Item</button>
        </div>

        <div style={{ background: 'white', borderRadius: '14px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.875rem', marginBottom: '1rem' }}>
            <div><label style={labelStyle}>Discount</label><input type="number" step="0.01" value={discount} onChange={e => setDiscount(parseFloat(e.target.value) || 0)} style={inputStyle} /></div>
            <div><label style={labelStyle}>Tax</label><input type="number" step="0.01" value={tax} onChange={e => setTax(parseFloat(e.target.value) || 0)} style={inputStyle} /></div>
            <div><label style={labelStyle}>Expires</label><input type="date" value={expires} onChange={e => setExpires(e.target.value)} style={inputStyle} /></div>
          </div>
          <div><label style={labelStyle}>Notes</label><textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} style={{ ...inputStyle, fontFamily: 'inherit' }} /></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #f1f5f9', alignItems: 'center' }}>
            <div style={{ fontSize: '0.875rem' }}>
              <div>Subtotal: ₹{subtotal.toFixed(2)}</div>
              <div style={{ fontSize: '1.125rem', fontWeight: 700, color: '#0f172a' }}>Total: ₹{total.toFixed(2)}</div>
            </div>
            <label style={{ fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input type="checkbox" checked={sendNow} onChange={e => setSendNow(e.target.checked)} />
              Send to customer immediately
            </label>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
          <button type="button" onClick={() => router.back()} style={{ padding: '0.625rem 1.25rem', background: 'white', border: '1px solid #e2e8f0', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, color: '#374151' }}>Cancel</button>
          <button type="submit" disabled={submitting} style={{ padding: '0.625rem 1.5rem', background: '#0f766e', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>{submitting ? 'Saving…' : 'Create Quotation'}</button>
        </div>
      </form>
    </div>
  )
}

const labelStyle: React.CSSProperties = { fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '0.25rem' }
const inputStyle: React.CSSProperties = { width: '100%', padding: '0.5625rem 0.875rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', boxSizing: 'border-box' }
