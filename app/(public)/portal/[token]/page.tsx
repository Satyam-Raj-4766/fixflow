'use client'

import { useEffect, useState, use } from 'react'

interface Activity { action: string; created_at: string; meta: Record<string, unknown> }
interface Comment { id: string; body: string; created_at: string; users: { full_name: string | null } | null }
interface Image { id: string; storage_path: string; caption: string | null; taken_at: string; signed_url: string | null }
interface PortalTicket {
  id: string
  ticket_number: string
  status: string
  priority: string
  problem: string
  device_brand: string | null
  device_model: string | null
  device_serial: string | null
  estimated_cost: number | null
  expected_date: string | null
  created_at: string
  delivered_at: string | null
  customers: { full_name: string; phone: string | null } | null
  tenants: { name: string; phone: string | null; email: string | null; address: string | null; logo_url: string | null; primary_color: string | null } | null
  ticket_comments: Comment[]
  ticket_activity_log: Activity[]
  ticket_images: Image[]
}

const STATUS_COLORS: Record<string, string> = {
  'Received': '#6b7280', 'Diagnosed': '#3b82f6', 'Waiting for Parts': '#f59e0b',
  'In Repair': '#8b5cf6', 'Quality Check': '#ec4899', 'Ready for Delivery': '#10b981',
  'Delivered': '#047857', 'Closed': '#1f2937',
}
const STATUS_ORDER = ['Received', 'Diagnosed', 'Waiting for Parts', 'In Repair', 'Quality Check', 'Ready for Delivery', 'Delivered']

export default function CustomerPortalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const [ticket, setTicket] = useState<PortalTicket | null>(null)
  const [loading, setLoading] = useState(true)
  const [lightbox, setLightbox] = useState<string | null>(null)

  useEffect(() => {
    fetch(`/api/v1/portal/${token}`).then(r => r.json()).then(d => {
      if (d.ticket) setTicket(d.ticket)
      setLoading(false)
    })
  }, [token])

  if (loading) return <div style={{ padding: '4rem', textAlign: 'center', color: '#94a3b8' }}>Loading…</div>
  if (!ticket) return <div style={{ padding: '4rem', textAlign: 'center', color: '#94a3b8' }}>Ticket not found.</div>

  const idx = STATUS_ORDER.indexOf(ticket.status)
  const color = STATUS_COLORS[ticket.status] || '#6b7280'
  const primary = ticket.tenants?.primary_color || '#0f766e'

  return (
    <div style={{ padding: '2rem 1rem', maxWidth: '720px', margin: '0 auto', width: '100%' }}>
      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        {ticket.tenants?.logo_url && <img src={ticket.tenants.logo_url} alt={ticket.tenants.name} style={{ height: '40px', marginBottom: '0.5rem' }} />}
        <h1 style={{ fontSize: '1.25rem', color: '#0f172a', margin: 0 }}>{ticket.tenants?.name}</h1>
        <p style={{ color: '#64748b', margin: '0.25rem 0 0', fontSize: '0.875rem' }}>{ticket.tenants?.phone}</p>
      </div>

      <div style={{ background: 'white', borderRadius: '20px', padding: '1.75rem', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Ticket</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: primary, letterSpacing: '-0.025em' }}>{ticket.ticket_number}</div>
          <div style={{ marginTop: '0.5rem', display: 'inline-block', padding: '0.375rem 1rem', borderRadius: '20px', fontSize: '0.875rem', fontWeight: 600, background: `${color}18`, color }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: color, display: 'inline-block', marginRight: '0.5rem' }} />
            {ticket.status}
          </div>
        </div>

        {/* Progress timeline */}
        <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative', marginBottom: '1.5rem', padding: '0 0.5rem' }}>
          <div style={{ position: 'absolute', top: '14px', left: '10%', right: '10%', height: '3px', background: '#e2e8f0', borderRadius: '2px' }} />
          <div style={{ position: 'absolute', top: '14px', left: '10%', height: '3px', background: primary, borderRadius: '2px', width: `${(idx / (STATUS_ORDER.length - 1)) * 80}%`, transition: 'width 0.5s ease' }} />
          {STATUS_ORDER.map((s, i) => (
            <div key={s} style={{ position: 'relative', zIndex: 1, width: '32px', height: '32px', borderRadius: '50%', background: i <= idx ? primary : '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '0.75rem', fontWeight: 700, boxShadow: i <= idx ? `0 0 0 3px ${primary}30` : 'none' }}>
              {i + 1}
            </div>
          ))}
        </div>

        <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '1rem', marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', margin: '0 0 0.625rem', textTransform: 'uppercase' }}>Device</h3>
          <div style={{ fontSize: '0.9375rem', color: '#0f172a', fontWeight: 600 }}>{ticket.device_brand} {ticket.device_model}</div>
          <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '0.25rem' }}>{ticket.problem}</div>
          {ticket.estimated_cost && <div style={{ fontSize: '0.875rem', color: '#374151', marginTop: '0.5rem' }}>Estimated cost: <strong>₹{Number(ticket.estimated_cost).toFixed(2)}</strong></div>}
          {ticket.expected_date && <div style={{ fontSize: '0.875rem', color: '#374151' }}>Expected: {new Date(ticket.expected_date).toLocaleDateString()}</div>}
        </div>

        {ticket.ticket_images && ticket.ticket_images.length > 0 && (
          <div style={{ marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', margin: '0 0 0.625rem', textTransform: 'uppercase' }}>Photos</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: '0.5rem' }}>
              {ticket.ticket_images.filter(i => i.signed_url).map(img => (
                <div key={img.id} onClick={() => img.signed_url && setLightbox(img.signed_url)} style={{ aspectRatio: '1', borderRadius: '8px', overflow: 'hidden', cursor: 'pointer', border: '1px solid #e2e8f0' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.signed_url!} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              ))}
            </div>
          </div>
        )}

        {ticket.ticket_comments.length > 0 && (
          <div style={{ marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', margin: '0 0 0.625rem', textTransform: 'uppercase' }}>Updates</h3>
            {ticket.ticket_comments.map(c => (
              <div key={c.id} style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '10px', marginBottom: '0.5rem' }}>
                <div style={{ fontSize: '0.875rem', color: '#0f172a' }}>{c.body}</div>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.25rem' }}>{c.users?.full_name} · {new Date(c.created_at).toLocaleString()}</div>
              </div>
            ))}
          </div>
        )}

        <div style={{ marginTop: '1rem', padding: '1rem', textAlign: 'center', background: '#fffbeb', borderRadius: '12px', fontSize: '0.8125rem', color: '#854d0e' }}>
          Questions? Call us at {ticket.tenants?.phone || 'the shop'}
        </div>
      </div>

      {lightbox && (
        <div onClick={() => setLightbox(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={lightbox} alt="" style={{ maxWidth: '90vw', maxHeight: '90vh', objectFit: 'contain' }} />
        </div>
      )}
    </div>
  )
}
