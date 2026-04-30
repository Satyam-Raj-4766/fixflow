'use client'

import { useEffect, useState, useCallback } from 'react'

interface Customer { id: string; full_name: string; phone: string | null }
interface InventoryItem { id: string; name: string; sale_price: number | null; quantity: number }
interface SaleItem { id: string; item_name: string; quantity: number; unit_price: number; total: number }
interface PosSale {
  id: string; sale_number: string; customer_id: string | null; subtotal: number
  discount: number; tax: number; total: number; payment_method: string
  notes: string | null; created_at: string; customers: Customer | null
  pos_sale_items: SaleItem[]
}

const PAY_LABELS: Record<string, string> = {
  cash: '💵 Cash', card: '💳 Card', upi: '📲 UPI',
  stripe: '🔗 Stripe', bank_transfer: '🏦 Bank',
}

const INPUT_STYLE: React.CSSProperties = {
  width: '100%', padding: '0.6rem 0.875rem', border: '1px solid #e2e8f0',
  borderRadius: '8px', fontSize: '0.875rem', color: '#0f172a', outline: 'none',
  background: 'white', boxSizing: 'border-box', fontFamily: 'inherit',
}
const LABEL_STYLE: React.CSSProperties = {
  display: 'block', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.25rem',
}

const EMPTY_FORM = { customer_id: '', payment_method: 'cash', discount: '0', tax: '0', notes: '' }
const EMPTY_ITEM = { inventory_id: '', item_name: '', quantity: '1', unit_price: '0' }

export default function PosPage() {
  const [sales, setSales] = useState<PosSale[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formItems, setFormItems] = useState([{ ...EMPTY_ITEM }])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchSales = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), pageSize: '20' })
    if (search) params.set('search', search)
    const res = await fetch(`/api/v1/pos?${params}`)
    const data = await res.json()
    setSales(data.sales || [])
    setTotal(data.total || 0)
    setLoading(false)
  }, [search, page])

  useEffect(() => { fetchSales() }, [fetchSales])
  useEffect(() => {
    fetch('/api/v1/customers?pageSize=200').then((r) => r.json()).then((d) => setCustomers(d.customers || []))
    fetch('/api/v1/inventory?pageSize=200').then((r) => r.json()).then((d) => setInventory(d.items || []))
  }, [])

  const addItem = () => setFormItems((p) => [...p, { ...EMPTY_ITEM }])
  const removeItem = (i: number) => setFormItems((p) => p.filter((_, idx) => idx !== i))
  const updateItem = (i: number, field: string, value: string) => {
    setFormItems((p) => { const n = [...p]; n[i] = { ...n[i], [field]: value }; return n })
  }

  // Live totals
  const subtotal = formItems.reduce((s, i) => s + (parseInt(i.quantity) || 0) * (parseFloat(i.unit_price) || 0), 0)
  const discountAmt = parseFloat(form.discount) || 0
  const taxAmt = parseFloat(form.tax) || 0
  const grandTotal = subtotal - discountAmt + taxAmt

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    const items = formItems.filter((i) => i.item_name).map((i) => ({
      inventory_id: i.inventory_id || null,
      item_name: i.item_name,
      quantity: parseInt(i.quantity) || 1,
      unit_price: parseFloat(i.unit_price) || 0,
    }))
    if (items.length === 0) { setError('Add at least one item'); setSubmitting(false); return }
    const res = await fetch('/api/v1/pos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, discount: discountAmt, tax: taxAmt, items }),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error); setSubmitting(false) }
    else { fetchSales(); setShowForm(false); setForm(EMPTY_FORM); setFormItems([{ ...EMPTY_ITEM }]); setSubmitting(false) }
  }

  const totalPages = Math.ceil(total / 20)
  const todaySales = sales.filter((s) => new Date(s.created_at).toDateString() === new Date().toDateString())
  const todayRev = todaySales.reduce((s, sale) => s + sale.total, 0)

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#0f172a', margin: '0 0 0.25rem' }}>Point of Sale</h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>{total} sale{total !== 1 ? 's' : ''} recorded</p>
        </div>
        <button id="new-sale-btn" onClick={() => setShowForm(!showForm)}
          style={{ padding: '0.625rem 1.25rem', background: showForm ? '#f1f5f9' : 'linear-gradient(135deg, #059669, #34d399)', color: showForm ? '#374151' : 'white', borderRadius: '10px', border: 'none', fontSize: '0.875rem', fontWeight: '600', cursor: 'pointer', boxShadow: showForm ? 'none' : '0 4px 12px rgba(5,150,105,0.3)' }}>
          {showForm ? 'Cancel' : '+ New Sale'}
        </button>
      </div>

      {/* Today summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
        <div style={{ padding: '1rem', background: 'white', border: '1px solid #e2e8f0', borderRadius: '12px' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.25rem' }}>Today&apos;s Sales</div>
          <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#059669' }}>{todaySales.length}</div>
        </div>
        <div style={{ padding: '1rem', background: 'white', border: '1px solid #e2e8f0', borderRadius: '12px' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.25rem' }}>Today&apos;s Revenue</div>
          <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#0f172a' }}>₹{todayRev.toFixed(2)}</div>
        </div>
        <div style={{ padding: '1rem', background: 'white', border: '1px solid #e2e8f0', borderRadius: '12px' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.25rem' }}>Total Revenue</div>
          <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#0f172a' }}>₹{sales.reduce((s, sale) => s + sale.total, 0).toFixed(2)}</div>
        </div>
      </div>

      {/* Create form */}
      {showForm && (
        <div style={{ background: 'white', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '0.9375rem', fontWeight: '700', color: '#0f172a', margin: '0 0 1.25rem' }}>New Sale</h2>
          {error && <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '8px', padding: '0.75rem', color: '#dc2626', fontSize: '0.875rem', marginBottom: '1rem' }}>{error}</div>}
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label style={LABEL_STYLE}>Customer (optional)</label>
                <select value={form.customer_id} onChange={(e) => setForm((p) => ({ ...p, customer_id: e.target.value }))} style={INPUT_STYLE}>
                  <option value="">Walk-in customer</option>
                  {customers.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
                </select>
              </div>
              <div>
                <label style={LABEL_STYLE}>Payment Method</label>
                <select value={form.payment_method} onChange={(e) => setForm((p) => ({ ...p, payment_method: e.target.value }))} style={INPUT_STYLE}>
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="upi">UPI</option>
                  <option value="stripe">Stripe</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </select>
              </div>
            </div>
            {/* Items */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <label style={LABEL_STYLE}>Items</label>
                <button type="button" onClick={addItem} style={{ fontSize: '0.75rem', color: '#059669', background: 'none', border: 'none', cursor: 'pointer', fontWeight: '600' }}>+ Add Item</button>
              </div>
              {formItems.map((item, idx) => (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr auto', gap: '0.5rem', marginBottom: '0.5rem', alignItems: 'end' }}>
                  <div>
                    <select value={item.inventory_id} onChange={(e) => {
                      const inv = inventory.find((i) => i.id === e.target.value)
                      updateItem(idx, 'inventory_id', e.target.value)
                      if (inv) { updateItem(idx, 'item_name', inv.name); updateItem(idx, 'unit_price', String(inv.sale_price || 0)) }
                    }} style={INPUT_STYLE}>
                      <option value="">Custom or select</option>
                      {inventory.filter((i) => i.quantity > 0).map((i) => <option key={i.id} value={i.id}>{i.name} ({i.quantity} in stock)</option>)}
                    </select>
                    {!item.inventory_id && <input value={item.item_name} onChange={(e) => updateItem(idx, 'item_name', e.target.value)} placeholder="Item name" style={{ ...INPUT_STYLE, marginTop: '0.25rem' }} />}
                  </div>
                  <input type="number" min="1" value={item.quantity} onChange={(e) => updateItem(idx, 'quantity', e.target.value)} placeholder="Qty" style={INPUT_STYLE} />
                  <input type="number" step="0.01" value={item.unit_price} onChange={(e) => updateItem(idx, 'unit_price', e.target.value)} placeholder="Price" style={INPUT_STYLE} />
                  <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0f172a', padding: '0.6rem 0' }}>
                    ₹{((parseInt(item.quantity) || 0) * (parseFloat(item.unit_price) || 0)).toFixed(2)}
                  </div>
                  {formItems.length > 1 && <button type="button" onClick={() => removeItem(idx)} style={{ width: '32px', height: '36px', border: '1px solid #fca5a5', borderRadius: '8px', background: '#fef2f2', color: '#dc2626', cursor: 'pointer', fontSize: '1rem' }}>×</button>}
                </div>
              ))}
            </div>
            {/* Totals */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
              <div><label style={LABEL_STYLE}>Discount</label><input type="number" step="0.01" value={form.discount} onChange={(e) => setForm((p) => ({ ...p, discount: e.target.value }))} style={INPUT_STYLE} /></div>
              <div><label style={LABEL_STYLE}>Tax</label><input type="number" step="0.01" value={form.tax} onChange={(e) => setForm((p) => ({ ...p, tax: e.target.value }))} style={INPUT_STYLE} /></div>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <div style={{ padding: '0.6rem 0.875rem', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', width: '100%', boxSizing: 'border-box' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Total</div>
                  <div style={{ fontSize: '1.125rem', fontWeight: '700', color: '#059669' }}>₹{grandTotal.toFixed(2)}</div>
                </div>
              </div>
            </div>
            <div><label style={LABEL_STYLE}>Notes</label><input value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} placeholder="Sale notes..." style={INPUT_STYLE} /></div>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setShowForm(false)} style={{ padding: '0.625rem 1rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', color: '#374151', background: 'white', cursor: 'pointer' }}>Cancel</button>
              <button id="create-sale-submit" type="submit" disabled={submitting} style={{ padding: '0.625rem 1.25rem', background: '#059669', color: 'white', border: 'none', borderRadius: '8px', fontSize: '0.875rem', fontWeight: '600', cursor: submitting ? 'not-allowed' : 'pointer' }}>
                {submitting ? 'Processing…' : `Complete Sale — ₹${grandTotal.toFixed(2)}`}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search */}
      <div style={{ background: 'white', borderRadius: '14px', padding: '1rem 1.25rem', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
        <input id="pos-search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Search by sale number…" style={INPUT_STYLE} />
      </div>

      {/* Table */}
      <div style={{ background: 'white', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center' }}>
            <div style={{ display: 'inline-block', width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTopColor: '#059669', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          </div>
        ) : sales.length === 0 ? (
          <div style={{ padding: '4rem', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🛒</div>
            <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#374151', margin: '0 0 0.5rem' }}>No sales yet</h3>
            <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Complete your first sale.</p>
          </div>
        ) : (
          <>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  {['Sale #', 'Customer', 'Items', 'Total', 'Payment', 'Date'].map((h) => (
                    <th key={h} style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sales.map((s, i) => (
                  <tr key={s.id} style={{ borderBottom: i < sales.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                    <td style={{ padding: '0.875rem 1rem' }}>
                      <span style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0f172a', fontFamily: 'monospace' }}>{s.sale_number}</span>
                    </td>
                    <td style={{ padding: '0.875rem 1rem', fontSize: '0.875rem', color: '#374151' }}>{s.customers?.full_name || 'Walk-in'}</td>
                    <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: '#64748b' }}>
                      {s.pos_sale_items?.map((it) => it.item_name).join(', ') || '—'}
                    </td>
                    <td style={{ padding: '0.875rem 1rem' }}>
                      <div style={{ fontSize: '0.875rem', fontWeight: '700', color: '#059669' }}>₹{s.total.toFixed(2)}</div>
                      {s.discount > 0 && <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>-₹{s.discount.toFixed(2)} disc</div>}
                    </td>
                    <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: '#64748b' }}>{PAY_LABELS[s.payment_method] || s.payment_method}</td>
                    <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: '#94a3b8' }}>
                      {new Date(s.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      <div style={{ fontSize: '0.7rem' }}>{new Date(s.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</div>
                    </td>
                  </tr>
                ))}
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
