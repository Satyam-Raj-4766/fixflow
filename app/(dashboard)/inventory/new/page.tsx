'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface Supplier { id: string; name: string }

export default function NewInventoryPage() {
  const router = useRouter()
  const [form, setForm] = useState({ name: '', category: '', sku: '', barcode: '', quantity: '0', min_quantity: '5', cost_price: '', sale_price: '', supplier_id: '' })
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/v1/suppliers?pageSize=100').then(r => r.json()).then(d => setSuppliers(d.suppliers || []))
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const body = { ...form, quantity: parseInt(form.quantity), min_quantity: parseInt(form.min_quantity), cost_price: form.cost_price ? parseFloat(form.cost_price) : undefined, sale_price: form.sale_price ? parseFloat(form.sale_price) : undefined, supplier_id: form.supplier_id || undefined }
    const res = await fetch('/api/v1/inventory', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const data = await res.json()
    if (!res.ok) { setError(data.error || 'Failed to create'); setLoading(false) }
    else router.push('/inventory')
  }

  const inputStyle = { width: '100%', padding: '0.6875rem 0.875rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.9rem', color: '#0f172a', outline: 'none', background: 'white', boxSizing: 'border-box' as const, fontFamily: 'inherit' }
  const labelStyle = { display: 'block' as const, fontSize: '0.8125rem', fontWeight: '600' as const, color: '#374151', marginBottom: '0.375rem' }

  return (
    <div style={{ maxWidth: '640px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
        <Link href="/inventory" style={{ color: '#64748b', textDecoration: 'none', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          Inventory
        </Link>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        <h1 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#0f172a', margin: 0 }}>Add Inventory Item</h1>
      </div>

      {error && <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '10px', padding: '0.875rem 1rem', color: '#dc2626', fontSize: '0.875rem', marginBottom: '1rem' }}>{error}</div>}

      <form onSubmit={handleSubmit}>
        <div style={{ background: 'white', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e2e8f0', marginBottom: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={labelStyle}>Item name *</label>
            <input id="item-name" type="text" required value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="iPhone 14 Screen" style={inputStyle} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label style={labelStyle}>Category</label>
              <input type="text" value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} placeholder="Screens, Batteries…" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>SKU</label>
              <input type="text" value={form.sku} onChange={e => setForm(p => ({ ...p, sku: e.target.value }))} placeholder="SCR-IP14-001" style={inputStyle} />
            </div>
          </div>
          <div>
            <label style={labelStyle}>Barcode</label>
            <input type="text" value={form.barcode} onChange={e => setForm(p => ({ ...p, barcode: e.target.value }))} placeholder="Barcode / EAN" style={inputStyle} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label style={labelStyle}>Current stock</label>
              <input id="quantity" type="number" min="0" value={form.quantity} onChange={e => setForm(p => ({ ...p, quantity: e.target.value }))} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Min stock (low-stock alert)</label>
              <input type="number" min="0" value={form.min_quantity} onChange={e => setForm(p => ({ ...p, min_quantity: e.target.value }))} style={inputStyle} />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label style={labelStyle}>Cost price ($)</label>
              <input type="number" min="0" step="0.01" value={form.cost_price} onChange={e => setForm(p => ({ ...p, cost_price: e.target.value }))} placeholder="0.00" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Sale price ($)</label>
              <input type="number" min="0" step="0.01" value={form.sale_price} onChange={e => setForm(p => ({ ...p, sale_price: e.target.value }))} placeholder="0.00" style={inputStyle} />
            </div>
          </div>
          {suppliers.length > 0 && (
            <div>
              <label style={labelStyle}>Supplier</label>
              <select value={form.supplier_id} onChange={e => setForm(p => ({ ...p, supplier_id: e.target.value }))} style={{ ...inputStyle, cursor: 'pointer' }}>
                <option value="">— Select supplier —</option>
                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <Link href="/inventory" style={{ padding: '0.6875rem 1.25rem', border: '1px solid #e2e8f0', borderRadius: '10px', fontSize: '0.875rem', fontWeight: '500', color: '#374151', textDecoration: 'none', background: 'white' }}>Cancel</Link>
          <button id="create-item-submit" type="submit" disabled={loading} style={{ padding: '0.6875rem 1.5rem', background: loading ? '#94a3b8' : 'linear-gradient(135deg, #d97706, #fbbf24)', color: 'white', border: 'none', borderRadius: '10px', fontSize: '0.875rem', fontWeight: '600', cursor: loading ? 'not-allowed' : 'pointer', boxShadow: loading ? 'none' : '0 4px 12px rgba(217,119,6,0.3)' }}>
            {loading ? 'Creating…' : 'Add Item'}
          </button>
        </div>
      </form>
    </div>
  )
}
