'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import toast from 'react-hot-toast'

interface Expense {
  id: string
  category: string
  description: string | null
  amount: number
  expense_date: string
  receipt_path: string | null
  notes: string | null
  is_approved: boolean
  users: { full_name: string | null } | null
}

const CATEGORIES = ['rent', 'utilities', 'supplies', 'salary', 'marketing', 'travel', 'equipment', 'software', 'other']
const CAT_COLORS: Record<string, string> = {
  rent: '#0f766e', utilities: '#3b82f6', supplies: '#8b5cf6', salary: '#dc2626',
  marketing: '#f59e0b', travel: '#10b981', equipment: '#ec4899', software: '#06b6d4', other: '#6b7280',
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ category: 'other', amount: '', expense_date: new Date().toISOString().slice(0, 10), description: '', notes: '' })
  const [submitting, setSubmitting] = useState(false)
  const [receiptFile, setReceiptFile] = useState<File | null>(null)
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null)
  const receiptRef = useRef<HTMLInputElement>(null)
  const [viewingReceipt, setViewingReceipt] = useState<string | null>(null)

  const handleReceiptPick = (file: File | null) => {
    setReceiptFile(file)
    if (file && file.type.startsWith('image/')) {
      const r = new FileReader()
      r.onload = () => setReceiptPreview(r.result as string)
      r.readAsDataURL(file)
    } else {
      setReceiptPreview(null)
    }
  }

  const viewReceipt = async (path: string) => {
    const res = await fetch(`/api/v1/upload/sign?bucket=receipts&path=${encodeURIComponent(path)}`)
    const data = await res.json()
    if (data.signed_url) setViewingReceipt(data.signed_url)
    else toast.error('Could not load receipt')
  }

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (filter) params.set('category', filter)
    const res = await fetch(`/api/v1/expenses?${params}`)
    const data = await res.json()
    setExpenses(data.expenses || [])
    setTotal(data.total || 0)
    setLoading(false)
  }, [filter])

  useEffect(() => { load() }, [load])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)

    let receiptPath: string | null = null
    if (receiptFile) {
      const fd = new FormData()
      fd.append('file', receiptFile)
      fd.append('bucket', 'receipts')
      fd.append('subfolder', 'expenses')
      const upRes = await fetch('/api/v1/upload', { method: 'POST', body: fd })
      const upData = await upRes.json()
      if (upRes.ok) receiptPath = upData.path
      else toast.error('Receipt upload failed; saving expense without it')
    }

    const res = await fetch('/api/v1/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, amount: parseFloat(form.amount), receipt_path: receiptPath }),
    })
    if (res.ok) {
      toast.success('Expense added')
      setForm({ category: 'other', amount: '', expense_date: new Date().toISOString().slice(0, 10), description: '', notes: '' })
      setReceiptFile(null); setReceiptPreview(null)
      if (receiptRef.current) receiptRef.current.value = ''
      setShowForm(false)
      load()
    } else {
      toast.error('Failed to add expense')
    }
    setSubmitting(false)
  }

  const del = async (id: string) => {
    if (!confirm('Delete this expense?')) return
    const res = await fetch(`/api/v1/expenses/${id}`, { method: 'DELETE' })
    if (res.ok) { toast.success('Deleted'); load() }
    else toast.error('Failed')
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.25rem' }}>Expenses</h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>Total ₹{total.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} style={{ padding: '0.625rem 1.25rem', background: 'linear-gradient(135deg, #0f766e, #14b8a6)', color: 'white', border: 'none', borderRadius: '10px', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer' }}>
          {showForm ? 'Cancel' : '+ Add Expense'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} style={{ background: 'white', borderRadius: '14px', padding: '1.25rem', border: '1px solid #e2e8f0', marginBottom: '1rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.875rem' }}>
          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Category</label>
            <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} style={selectStyle}>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Amount (₹)</label>
            <input required type="number" step="0.01" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} style={inputStyle} />
          </div>
          <div>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Date</label>
            <input type="date" value={form.expense_date} onChange={e => setForm({ ...form, expense_date: e.target.value })} style={inputStyle} />
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Description</label>
            <input type="text" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} style={inputStyle} placeholder="What was this for?" />
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Receipt</label>
            <input ref={receiptRef} type="file" accept="image/*,application/pdf" capture="environment" onChange={e => handleReceiptPick(e.target.files?.[0] || null)} style={{ display: 'block', marginTop: '0.25rem', fontSize: '0.8125rem' }} />
            {receiptPreview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={receiptPreview} alt="receipt" style={{ marginTop: '0.5rem', maxWidth: '160px', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
            )}
            {receiptFile && !receiptPreview && <div style={{ marginTop: '0.375rem', fontSize: '0.8125rem', color: '#64748b' }}>📎 {receiptFile.name}</div>}
          </div>
          <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" disabled={submitting} style={{ padding: '0.625rem 1.5rem', background: '#0f766e', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>
              {submitting ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      )}

      {viewingReceipt && (
        <div onClick={() => setViewingReceipt(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={viewingReceipt} alt="receipt" style={{ maxWidth: '90vw', maxHeight: '90vh', objectFit: 'contain' }} />
        </div>
      )}

      <div style={{ background: 'white', borderRadius: '14px', padding: '0.875rem 1rem', border: '1px solid #e2e8f0', marginBottom: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button onClick={() => setFilter('')} style={chipStyle(filter === '', '#0f766e')}>All</button>
        {CATEGORIES.map(c => <button key={c} onClick={() => setFilter(c)} style={chipStyle(filter === c, CAT_COLORS[c])}>{c}</button>)}
      </div>

      <div style={{ background: 'white', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        {loading ? <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>Loading…</div>
          : expenses.length === 0 ? <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>No expenses yet</div>
          : <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr style={{ background: '#f8fafc' }}>{['Date', 'Category', 'Description', 'Amount', 'Receipt', ''].map(h => <th key={h} style={thStyle}>{h}</th>)}</tr></thead>
              <tbody>{expenses.map(e => (
                <tr key={e.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={tdStyle}>{new Date(e.expense_date).toLocaleDateString()}</td>
                  <td style={tdStyle}><span style={{ ...badge, background: `${CAT_COLORS[e.category]}18`, color: CAT_COLORS[e.category] }}>{e.category}</span></td>
                  <td style={tdStyle}>{e.description || '—'}</td>
                  <td style={{ ...tdStyle, fontWeight: 600 }}>₹{Number(e.amount).toLocaleString('en-IN')}</td>
                  <td style={tdStyle}>{e.receipt_path ? <button onClick={() => viewReceipt(e.receipt_path!)} style={{ color: '#0f766e', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8125rem', textDecoration: 'underline' }}>View</button> : <span style={{ color: '#cbd5e1' }}>—</span>}</td>
                  <td style={tdStyle}><button onClick={() => del(e.id)} style={{ color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8125rem' }}>Delete</button></td>
                </tr>
              ))}</tbody>
            </table>
        }
      </div>
    </div>
  )
}

const inputStyle: React.CSSProperties = { width: '100%', padding: '0.5625rem 0.875rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', marginTop: '0.25rem', boxSizing: 'border-box' }
const selectStyle = { ...inputStyle, background: 'white' }
const thStyle: React.CSSProperties = { padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }
const tdStyle: React.CSSProperties = { padding: '0.875rem 1rem', fontSize: '0.875rem', color: '#374151' }
const badge: React.CSSProperties = { display: 'inline-block', padding: '0.25rem 0.625rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600, textTransform: 'capitalize' }
const chipStyle = (active: boolean, color: string): React.CSSProperties => ({ padding: '0.375rem 0.875rem', borderRadius: '20px', fontSize: '0.8125rem', fontWeight: 500, cursor: 'pointer', border: `1px solid ${active ? color : '#e2e8f0'}`, background: active ? `${color}18` : 'white', color: active ? color : '#64748b', textTransform: 'capitalize' })
