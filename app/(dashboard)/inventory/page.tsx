'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface Supplier { name: string }
interface InventoryItem {
  id: string; name: string; category: string | null; sku: string | null; barcode: string | null;
  quantity: number; min_quantity: number; cost_price: number | null; sale_price: number | null;
  created_at: string; suppliers: Supplier | null;
}

export default function InventoryPage() {
  const router = useRouter()
  const [items, setItems] = useState<InventoryItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showLowStock, setShowLowStock] = useState(false)
  const [page, setPage] = useState(1)

  const fetchItems = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), pageSize: '20' })
    if (search) params.set('search', search)
    if (showLowStock) params.set('low_stock', 'true')
    const res = await fetch(`/api/v1/inventory?${params}`)
    const data = await res.json()
    setItems(data.items || [])
    setTotal(data.total || 0)
    setLoading(false)
  }, [search, showLowStock, page])

  useEffect(() => { fetchItems() }, [fetchItems])

  const totalPages = Math.ceil(total / 20)

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#0f172a', margin: '0 0 0.25rem', letterSpacing: '-0.025em' }}>Inventory</h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>{total} item{total !== 1 ? 's' : ''} in stock</p>
        </div>
        <Link
          id="new-inventory-btn"
          href="/inventory/new"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.625rem 1.25rem', background: 'linear-gradient(135deg, #d97706, #fbbf24)', color: 'white', borderRadius: '10px', textDecoration: 'none', fontSize: '0.875rem', fontWeight: '600', boxShadow: '0 4px 12px rgba(217,119,6,0.3)' }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Item
        </Link>
      </div>

      {/* Filters */}
      <div style={{ background: 'white', borderRadius: '14px', padding: '1rem 1.25rem', border: '1px solid #e2e8f0', marginBottom: '1rem', display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: '200px', position: 'relative' }}>
          <svg style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            id="inventory-search"
            type="text"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            placeholder="Search by name, SKU, barcode…"
            style={{ width: '100%', padding: '0.5625rem 0.875rem 0.5625rem 2.25rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', color: '#0f172a', outline: 'none', boxSizing: 'border-box' }}
          />
        </div>
        <button
          id="low-stock-filter"
          onClick={() => { setShowLowStock(!showLowStock); setPage(1) }}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5625rem 0.875rem', border: `1px solid ${showLowStock ? '#f59e0b' : '#e2e8f0'}`, borderRadius: '8px', fontSize: '0.8125rem', fontWeight: '600', color: showLowStock ? '#d97706' : '#64748b', background: showLowStock ? '#fef3c7' : 'white', cursor: 'pointer' }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
          Low Stock Only
        </button>
      </div>

      <div style={{ background: 'white', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center' }}>
            <div style={{ display: 'inline-block', width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTopColor: '#d97706', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          </div>
        ) : items.length === 0 ? (
          <div style={{ padding: '4rem', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📦</div>
            <h3 style={{ fontSize: '1.0625rem', fontWeight: '600', color: '#374151', margin: '0 0 0.5rem' }}>No items found</h3>
            <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: '0 0 1.25rem' }}>{search ? 'Try adjusting your search.' : 'Add your first inventory item.'}</p>
            {!search && <Link href="/inventory/new" style={{ display: 'inline-flex', padding: '0.625rem 1.25rem', background: 'linear-gradient(135deg, #d97706, #fbbf24)', color: 'white', borderRadius: '8px', textDecoration: 'none', fontSize: '0.875rem', fontWeight: '600' }}>+ Add Item</Link>}
          </div>
        ) : (
          <>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  {['Item', 'Category', 'SKU', 'Stock', 'Cost', 'Sale Price', 'Supplier', ''].map(h => (
                    <th key={h} style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item, i) => {
                  const isLow = item.quantity <= item.min_quantity
                  return (
                    <tr
                      key={item.id}
                      style={{ borderBottom: i < items.length - 1 ? '1px solid #f1f5f9' : 'none', cursor: 'pointer', transition: 'background 0.15s', background: isLow ? '#fffbeb' : 'transparent' }}
                      onMouseEnter={e => (e.currentTarget.style.background = isLow ? '#fef3c7' : '#f8fafc')}
                      onMouseLeave={e => (e.currentTarget.style.background = isLow ? '#fffbeb' : 'transparent')}
                    >
                      <td style={{ padding: '0.875rem 1rem' }}>
                        <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0f172a' }}>{item.name}</div>
                        {item.barcode && <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>📱 {item.barcode}</div>}
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: '#64748b' }}>{item.category || '—'}</td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: '#64748b', fontFamily: 'monospace' }}>{item.sku || '—'}</td>
                      <td style={{ padding: '0.875rem 1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.9375rem', fontWeight: '700', color: isLow ? '#dc2626' : '#0f172a' }}>{item.quantity}</span>
                          {isLow && <span style={{ fontSize: '0.6875rem', background: '#fef2f2', color: '#dc2626', padding: '0.125rem 0.375rem', borderRadius: '4px', fontWeight: '600', border: '1px solid #fca5a5' }}>LOW</span>}
                          <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>/ {item.min_quantity} min</span>
                        </div>
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.875rem', color: '#374151' }}>{item.cost_price ? `$${item.cost_price.toFixed(2)}` : '—'}</td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.875rem', fontWeight: '600', color: '#0f172a' }}>{item.sale_price ? `$${item.sale_price.toFixed(2)}` : '—'}</td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: '#64748b' }}>{item.suppliers?.name || '—'}</td>
                      <td style={{ padding: '0.875rem 1rem' }}>
                        <Link href={`/inventory/${item.id}`} style={{ fontSize: '0.8125rem', color: '#d97706', textDecoration: 'none', fontWeight: '500' }}>Edit →</Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {totalPages > 1 && (
              <div style={{ padding: '0.875rem 1rem', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8125rem', color: '#64748b' }}>Showing {((page - 1) * 20) + 1}–{Math.min(page * 20, total)} of {total}</span>
                <div style={{ display: 'flex', gap: '0.375rem' }}>
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} style={{ padding: '0.375rem 0.75rem', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.8125rem', color: page === 1 ? '#cbd5e1' : '#374151', background: 'white', cursor: page === 1 ? 'not-allowed' : 'pointer' }}>← Prev</button>
                  <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={{ padding: '0.375rem 0.75rem', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.8125rem', color: page === totalPages ? '#cbd5e1' : '#374151', background: 'white', cursor: page === totalPages ? 'not-allowed' : 'pointer' }}>Next →</button>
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
