'use client'

import { useEffect, useState, useCallback } from 'react'

interface Supplier { id: string; name: string }
interface InventoryItem { id: string; name: string; cost_price: number | null }
interface POItem {
  id: string; item_name: string; quantity: number
  received_quantity: number; unit_cost: number; inventory_id: string | null
}
interface PurchaseOrder {
  id: string; po_number: string; supplier_id: string | null; status: string
  order_date: string; expected_date: string | null; total_amount: number
  notes: string | null; created_at: string; suppliers: Supplier | null
  purchase_order_items: POItem[]
}

const STATUS_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  draft: { bg: '#f1f5f9', text: '#64748b', border: '#cbd5e1' },
  ordered: { bg: '#eff6ff', text: '#2563eb', border: '#93c5fd' },
  partially_received: { bg: '#fef3c7', text: '#d97706', border: '#fcd34d' },
  received: { bg: '#dcfce7', text: '#16a34a', border: '#86efac' },
  cancelled: { bg: '#fef2f2', text: '#dc2626', border: '#fca5a5' },
}

const INPUT_STYLE: React.CSSProperties = {
  width: '100%', padding: '0.6rem 0.875rem', border: '1px solid #e2e8f0',
  borderRadius: '8px', fontSize: '0.875rem', color: '#0f172a', outline: 'none',
  background: 'white', boxSizing: 'border-box', fontFamily: 'inherit',
}
const LABEL_STYLE: React.CSSProperties = {
  display: 'block', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.25rem',
}

const EMPTY_FORM = { supplier_id: '', order_date: new Date().toISOString().split('T')[0], expected_date: '', notes: '' }
const EMPTY_ITEM = { inventory_id: '', item_name: '', quantity: '1', unit_cost: '0' }

export default function PurchaseOrdersPage() {
  const [orders, setOrders] = useState<PurchaseOrder[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formItems, setFormItems] = useState([{ ...EMPTY_ITEM }])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), pageSize: '20' })
    if (search) params.set('search', search)
    if (statusFilter) params.set('status', statusFilter)
    const res = await fetch(`/api/v1/purchase-orders?${params}`)
    const data = await res.json()
    setOrders(data.orders || [])
    setTotal(data.total || 0)
    setLoading(false)
  }, [search, statusFilter, page])

  useEffect(() => { fetchOrders() }, [fetchOrders])
  useEffect(() => {
    fetch('/api/v1/suppliers?pageSize=200').then((r) => r.json()).then((d) => setSuppliers(d.suppliers || []))
    fetch('/api/v1/inventory?pageSize=200').then((r) => r.json()).then((d) => setInventory(d.items || []))
  }, [])

  const addItem = () => setFormItems((p) => [...p, { ...EMPTY_ITEM }])
  const removeItem = (i: number) => setFormItems((p) => p.filter((_, idx) => idx !== i))
  const updateItem = (i: number, field: string, value: string) => {
    setFormItems((p) => { const n = [...p]; n[i] = { ...n[i], [field]: value }; return n })
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    const items = formItems.filter((i) => i.item_name).map((i) => ({
      inventory_id: i.inventory_id || null,
      item_name: i.item_name,
      quantity: parseInt(i.quantity) || 1,
      unit_cost: parseFloat(i.unit_cost) || 0,
    }))
    const res = await fetch('/api/v1/purchase-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, items }),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error); setSubmitting(false) }
    else { fetchOrders(); setShowForm(false); setForm(EMPTY_FORM); setFormItems([{ ...EMPTY_ITEM }]); setSubmitting(false) }
  }

  const updateStatus = async (id: string, status: string) => {
    await fetch('/api/v1/purchase-orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    })
    fetchOrders()
  }

  const totalPages = Math.ceil(total / 20)
  const allStatuses = ['draft', 'ordered', 'partially_received', 'received', 'cancelled'] as const

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#0f172a', margin: '0 0 0.25rem' }}>Purchase Orders</h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>{total} order{total !== 1 ? 's' : ''}</p>
        </div>
        <button id="add-po-btn" onClick={() => setShowForm(!showForm)}
          style={{ padding: '0.625rem 1.25rem', background: showForm ? '#f1f5f9' : 'linear-gradient(135deg, #7c3aed, #a78bfa)', color: showForm ? '#374151' : 'white', borderRadius: '10px', border: 'none', fontSize: '0.875rem', fontWeight: '600', cursor: 'pointer', boxShadow: showForm ? 'none' : '0 4px 12px rgba(124,58,237,0.3)' }}>
          {showForm ? 'Cancel' : '+ New PO'}
        </button>
      </div>

      {/* Status filter */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
        {allStatuses.map((s) => {
          const sc = STATUS_COLORS[s]
          const isActive = statusFilter === s
          return (
            <button key={s} onClick={() => { setStatusFilter(isActive ? '' : s); setPage(1) }}
              style={{ padding: '0.875rem', background: isActive ? sc.bg : 'white', border: `1px solid ${isActive ? sc.border : '#e2e8f0'}`, borderRadius: '12px', cursor: 'pointer', textAlign: 'left' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: '700', color: sc.text }}>{orders.filter((o) => o.status === s).length}</div>
              <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'capitalize' }}>{s.replace('_', ' ')}</div>
            </button>
          )
        })}
      </div>

      {/* Create form */}
      {showForm && (
        <div style={{ background: 'white', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '0.9375rem', fontWeight: '700', color: '#0f172a', margin: '0 0 1.25rem' }}>New Purchase Order</h2>
          {error && <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '8px', padding: '0.75rem', color: '#dc2626', fontSize: '0.875rem', marginBottom: '1rem' }}>{error}</div>}
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label style={LABEL_STYLE}>Supplier</label>
                <select value={form.supplier_id} onChange={(e) => setForm((p) => ({ ...p, supplier_id: e.target.value }))} style={INPUT_STYLE}>
                  <option value="">Select supplier</option>
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div><label style={LABEL_STYLE}>Order Date</label><input type="date" value={form.order_date} onChange={(e) => setForm((p) => ({ ...p, order_date: e.target.value }))} style={INPUT_STYLE} /></div>
              <div><label style={LABEL_STYLE}>Expected Date</label><input type="date" value={form.expected_date} onChange={(e) => setForm((p) => ({ ...p, expected_date: e.target.value }))} style={INPUT_STYLE} /></div>
            </div>
            {/* Line items */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <label style={LABEL_STYLE}>Line Items</label>
                <button type="button" onClick={addItem} style={{ fontSize: '0.75rem', color: '#7c3aed', background: 'none', border: 'none', cursor: 'pointer', fontWeight: '600' }}>+ Add Item</button>
              </div>
              {formItems.map((item, idx) => (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: '0.5rem', marginBottom: '0.5rem', alignItems: 'end' }}>
                  <div>
                    <select value={item.inventory_id} onChange={(e) => {
                      const inv = inventory.find((i) => i.id === e.target.value)
                      updateItem(idx, 'inventory_id', e.target.value)
                      if (inv) { updateItem(idx, 'item_name', inv.name); updateItem(idx, 'unit_cost', String(inv.cost_price || 0)) }
                    }} style={INPUT_STYLE}>
                      <option value="">Custom item or select</option>
                      {inventory.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                    </select>
                    {!item.inventory_id && <input value={item.item_name} onChange={(e) => updateItem(idx, 'item_name', e.target.value)} placeholder="Item name" style={{ ...INPUT_STYLE, marginTop: '0.25rem' }} />}
                  </div>
                  <input type="number" min="1" value={item.quantity} onChange={(e) => updateItem(idx, 'quantity', e.target.value)} placeholder="Qty" style={INPUT_STYLE} />
                  <input type="number" step="0.01" value={item.unit_cost} onChange={(e) => updateItem(idx, 'unit_cost', e.target.value)} placeholder="Cost" style={INPUT_STYLE} />
                  {formItems.length > 1 && <button type="button" onClick={() => removeItem(idx)} style={{ width: '32px', height: '36px', border: '1px solid #fca5a5', borderRadius: '8px', background: '#fef2f2', color: '#dc2626', cursor: 'pointer', fontSize: '1rem' }}>×</button>}
                </div>
              ))}
            </div>
            <div><label style={LABEL_STYLE}>Notes</label><input value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} placeholder="PO notes..." style={INPUT_STYLE} /></div>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setShowForm(false)} style={{ padding: '0.625rem 1rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', color: '#374151', background: 'white', cursor: 'pointer' }}>Cancel</button>
              <button id="create-po-submit" type="submit" disabled={submitting} style={{ padding: '0.625rem 1.25rem', background: '#7c3aed', color: 'white', border: 'none', borderRadius: '8px', fontSize: '0.875rem', fontWeight: '600', cursor: submitting ? 'not-allowed' : 'pointer' }}>
                {submitting ? 'Creating…' : 'Create PO'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search */}
      <div style={{ background: 'white', borderRadius: '14px', padding: '1rem 1.25rem', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
        <input id="po-search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Search by PO number…" style={INPUT_STYLE} />
      </div>

      {/* Table */}
      <div style={{ background: 'white', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center' }}>
            <div style={{ display: 'inline-block', width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTopColor: '#7c3aed', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          </div>
        ) : orders.length === 0 ? (
          <div style={{ padding: '4rem', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📦</div>
            <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#374151', margin: '0 0 0.5rem' }}>No purchase orders</h3>
            <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Create your first purchase order.</p>
          </div>
        ) : (
          <>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  {['PO #', 'Supplier', 'Items', 'Total', 'Status', 'Date', ''].map((h) => (
                    <th key={h} style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {orders.map((o, i) => {
                  const sc = STATUS_COLORS[o.status] || STATUS_COLORS.draft
                  return (
                    <tr key={o.id} style={{ borderBottom: i < orders.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                      <td style={{ padding: '0.875rem 1rem' }}><span style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0f172a', fontFamily: 'monospace' }}>{o.po_number}</span></td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.875rem', color: '#374151' }}>{o.suppliers?.name || '—'}</td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.875rem', color: '#64748b' }}>{o.purchase_order_items?.length || 0} items</td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.875rem', fontWeight: '600', color: '#0f172a' }}>₹{o.total_amount.toFixed(2)}</td>
                      <td style={{ padding: '0.875rem 1rem' }}>
                        <span style={{ padding: '0.2rem 0.625rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '600', background: sc.bg, color: sc.text, border: `1px solid ${sc.border}`, textTransform: 'capitalize' }}>{o.status.replace('_', ' ')}</span>
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: '#94a3b8' }}>{new Date(o.order_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</td>
                      <td style={{ padding: '0.875rem 1rem' }}>
                        {o.status === 'draft' && <button onClick={() => updateStatus(o.id, 'ordered')} style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem', border: '1px solid #93c5fd', borderRadius: '6px', background: '#eff6ff', color: '#2563eb', cursor: 'pointer', fontWeight: '600' }}>Mark Ordered</button>}
                        {o.status === 'ordered' && <button onClick={() => updateStatus(o.id, 'received')} style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem', border: '1px solid #86efac', borderRadius: '6px', background: '#dcfce7', color: '#16a34a', cursor: 'pointer', fontWeight: '600' }}>Mark Received</button>}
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
