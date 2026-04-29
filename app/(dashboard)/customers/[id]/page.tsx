'use client'

import { useEffect, useState, use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface TicketSummary { id: string; ticket_number: string; status: string; priority: string; problem: string; created_at: string }
interface CustomerDetail {
  id: string; full_name: string; phone: string | null; email: string | null;
  address: string | null; notes: string | null; loyalty_pts: number; created_at: string;
  tickets: TicketSummary[];
}

const STATUS_COLORS: Record<string, string> = {
  'Received': '#6b7280', 'Diagnosed': '#3b82f6', 'Waiting for Parts': '#f59e0b',
  'In Repair': '#8b5cf6', 'Quality Check': '#ec4899', 'Ready for Delivery': '#10b981',
  'Delivered': '#047857', 'Closed': '#1f2937',
}

export default function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [customer, setCustomer] = useState<CustomerDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ full_name: '', phone: '', email: '', address: '', notes: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch(`/api/v1/customers/${id}`).then(r => r.json()).then(d => {
      if (d.customer) {
        setCustomer(d.customer)
        setForm({ full_name: d.customer.full_name, phone: d.customer.phone || '', email: d.customer.email || '', address: d.customer.address || '', notes: d.customer.notes || '' })
      }
      setLoading(false)
    })
  }, [id])

  const handleSave = async () => {
    setSaving(true)
    const res = await fetch(`/api/v1/customers/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    const data = await res.json()
    if (data.customer) { setCustomer(data.customer); setEditing(false) }
    setSaving(false)
  }

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '300px' }}><div style={{ width: '36px', height: '36px', border: '3px solid #e2e8f0', borderTopColor: '#7c3aed', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} /><style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style></div>
  if (!customer) return <div style={{ textAlign: 'center', padding: '4rem' }}><h2>Customer not found</h2><Link href="/customers" style={{ color: '#7c3aed' }}>← Back</Link></div>

  const inputStyle = { width: '100%', padding: '0.6rem 0.875rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', color: '#0f172a', outline: 'none', background: 'white', boxSizing: 'border-box' as const, fontFamily: 'inherit' }
  const labelStyle = { display: 'block' as const, fontSize: '0.75rem', fontWeight: '600' as const, color: '#64748b', marginBottom: '0.25rem' }

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link href="/customers" style={{ color: '#64748b', textDecoration: 'none', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
            Customers
          </Link>
          <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'linear-gradient(135deg, #7c3aed, #a78bfa)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '800', fontSize: '1rem' }}>
            {customer.full_name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h1 style={{ fontSize: '1.375rem', fontWeight: '700', color: '#0f172a', margin: '0 0 0.25rem', letterSpacing: '-0.025em' }}>{customer.full_name}</h1>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.8125rem', color: '#d97706', background: '#fef3c7', padding: '0.2rem 0.5rem', borderRadius: '6px', fontWeight: '600' }}>⭐ {customer.loyalty_pts} pts</span>
              <span style={{ fontSize: '0.8125rem', color: '#64748b' }}>Since {new Date(customer.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link href={`/tickets/new?customer_id=${customer.id}`} style={{ padding: '0.5625rem 1rem', background: 'linear-gradient(135deg, #0f766e, #14b8a6)', color: 'white', borderRadius: '8px', textDecoration: 'none', fontSize: '0.8125rem', fontWeight: '600' }}>
            + New Ticket
          </Link>
          <button id="edit-customer-btn" onClick={() => setEditing(!editing)} style={{ padding: '0.5625rem 1rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.8125rem', fontWeight: '500', color: '#374151', background: 'white', cursor: 'pointer' }}>
            {editing ? 'Cancel' : 'Edit'}
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '1rem' }}>
        <div>
          {/* Info card */}
          <div style={{ background: 'white', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '0.875rem', fontWeight: '700', color: '#374151', margin: '0 0 1rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Contact Info</h3>
            {editing ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div><label style={labelStyle}>Full name *</label><input type="text" value={form.full_name} onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))} style={inputStyle} /></div>
                  <div><label style={labelStyle}>Phone</label><input type="tel" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} style={inputStyle} /></div>
                </div>
                <div><label style={labelStyle}>Email</label><input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} style={inputStyle} /></div>
                <div><label style={labelStyle}>Address</label><input type="text" value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} style={inputStyle} /></div>
                <div><label style={labelStyle}>Notes</label><textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={3} style={{ ...inputStyle, resize: 'vertical' }} /></div>
                <button id="save-customer-btn" onClick={handleSave} disabled={saving} style={{ padding: '0.625rem 1.25rem', background: '#7c3aed', color: 'white', border: 'none', borderRadius: '8px', fontSize: '0.875rem', fontWeight: '600', cursor: saving ? 'not-allowed' : 'pointer', width: 'fit-content' }}>
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                {[
                  { label: 'Phone', value: customer.phone || '—' },
                  { label: 'Email', value: customer.email || '—' },
                  { label: 'Address', value: customer.address || '—' },
                  { label: 'Notes', value: customer.notes || '—' },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
                    <div style={{ fontSize: '0.875rem', color: '#0f172a' }}>{value}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Ticket history */}
          <div style={{ background: 'white', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e2e8f0' }}>
            <h3 style={{ fontSize: '0.875rem', fontWeight: '700', color: '#374151', margin: '0 0 1rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Repair History ({customer.tickets.length})</h3>
            {customer.tickets.length === 0 ? (
              <p style={{ color: '#94a3b8', fontSize: '0.875rem', textAlign: 'center', padding: '1.5rem 0' }}>No repair history yet</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {customer.tickets.map(t => (
                  <Link key={t.id} href={`/tickets/${t.id}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem', background: '#f8fafc', borderRadius: '10px', textDecoration: 'none', border: '1px solid #e2e8f0', transition: 'all 0.15s' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#f0fdf4'; (e.currentTarget as HTMLElement).style.borderColor = '#86efac' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '#f8fafc'; (e.currentTarget as HTMLElement).style.borderColor = '#e2e8f0' }}
                  >
                    <div>
                      <span style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0f766e' }}>{t.ticket_number}</span>
                      <p style={{ fontSize: '0.8125rem', color: '#64748b', margin: '0.125rem 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '300px' }}>{t.problem}</p>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: '600', padding: '0.2rem 0.5rem', borderRadius: '20px', background: `${STATUS_COLORS[t.status] || '#6b7280'}18`, color: STATUS_COLORS[t.status] || '#6b7280' }}>{t.status}</span>
                      <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{new Date(t.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Stats sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ background: 'white', borderRadius: '14px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
            <h3 style={{ fontSize: '0.75rem', fontWeight: '700', color: '#64748b', margin: '0 0 1rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Stats</h3>
            {[
              { label: 'Total Repairs', value: customer.tickets.length },
              { label: 'Active Repairs', value: customer.tickets.filter(t => !['Delivered', 'Closed'].includes(t.status)).length },
              { label: 'Loyalty Points', value: `⭐ ${customer.loyalty_pts}` },
            ].map(({ label, value }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #f1f5f9' }}>
                <span style={{ fontSize: '0.8125rem', color: '#64748b' }}>{label}</span>
                <span style={{ fontSize: '0.8125rem', fontWeight: '600', color: '#0f172a' }}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}
