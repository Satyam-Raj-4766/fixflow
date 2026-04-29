'use client'

import { useEffect, useState, use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

const STATUS_COLORS: Record<string, string> = {
  'Received': '#6b7280', 'Diagnosed': '#3b82f6', 'Waiting for Parts': '#f59e0b',
  'In Repair': '#8b5cf6', 'Quality Check': '#ec4899', 'Ready for Delivery': '#10b981',
  'Delivered': '#047857', 'Closed': '#1f2937',
}
const STATUSES = Object.keys(STATUS_COLORS)
const PRIORITY_COLORS: Record<string, { bg: string; color: string }> = {
  low: { bg: '#f0fdf4', color: '#16a34a' }, normal: { bg: '#f0f9ff', color: '#0284c7' },
  high: { bg: '#fff7ed', color: '#ea580c' }, urgent: { bg: '#fef2f2', color: '#dc2626' },
}

interface TicketDetail {
  id: string; ticket_number: string; status: string; priority: string;
  problem: string; condition_notes: string | null; device_brand: string | null;
  device_model: string | null; device_serial: string | null;
  estimated_cost: number | null; expected_date: string | null; created_at: string;
  delivered_at: string | null; is_outsourced: boolean;
  customers: { id: string; full_name: string; phone: string | null; email: string | null } | null;
  ticket_comments: Array<{ id: string; body: string; is_private: boolean; created_at: string; users: { full_name: string | null } | null }>;
  ticket_activity_log: Array<{ id: string; action: string; meta: Record<string, unknown>; created_at: string; users: { full_name: string | null } | null }>;
  ticket_parts: Array<{ id: string; part_name: string; quantity: number; unit_cost: number | null; sale_price: number | null }>;
}

export default function TicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [ticket, setTicket] = useState<TicketDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [newComment, setNewComment] = useState('')
  const [isPrivate, setIsPrivate] = useState(false)
  const [postingComment, setPostingComment] = useState(false)
  const [activeTab, setActiveTab] = useState<'activity' | 'parts'>('activity')

  const fetchTicket = async () => {
    const res = await fetch(`/api/v1/tickets/${id}`)
    const data = await res.json()
    if (data.ticket) setTicket(data.ticket)
    setLoading(false)
  }

  useEffect(() => { fetchTicket() }, [id])

  const updateStatus = async (status: string) => {
    setUpdatingStatus(true)
    const res = await fetch(`/api/v1/tickets/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) })
    const data = await res.json()
    if (data.ticket) setTicket(prev => prev ? { ...prev, status: data.ticket.status } : prev)
    setUpdatingStatus(false)
    fetchTicket()
  }

  const postComment = async () => {
    if (!newComment.trim()) return
    setPostingComment(true)
    await fetch(`/api/v1/tickets/${id}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: newComment, is_private: isPrivate }),
    })
    setNewComment('')
    setPostingComment(false)
    fetchTicket()
  }

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '300px' }}>
      <div style={{ width: '36px', height: '36px', border: '3px solid #e2e8f0', borderTopColor: '#0f766e', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )

  if (!ticket) return (
    <div style={{ textAlign: 'center', padding: '4rem' }}>
      <h2 style={{ color: '#374151' }}>Ticket not found</h2>
      <Link href="/tickets" style={{ color: '#0f766e' }}>← Back to tickets</Link>
    </div>
  )

  const statusColor = STATUS_COLORS[ticket.status] || '#6b7280'
  const priorityStyle = PRIORITY_COLORS[ticket.priority] || PRIORITY_COLORS.normal

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <Link href="/tickets" style={{ color: '#64748b', textDecoration: 'none', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
              Tickets
            </Link>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            <span style={{ fontSize: '0.875rem', color: '#0f766e', fontWeight: '600' }}>{ticket.ticket_number}</span>
          </div>
          <h1 style={{ fontSize: '1.375rem', fontWeight: '700', color: '#0f172a', margin: '0 0 0.5rem', letterSpacing: '-0.025em' }}>
            {ticket.device_brand} {ticket.device_model || 'Repair Ticket'}
          </h1>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', padding: '0.25rem 0.75rem', borderRadius: '20px', fontSize: '0.8125rem', fontWeight: '600', background: `${statusColor}18`, color: statusColor }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: statusColor }} />
              {ticket.status}
            </span>
            <span style={{ display: 'inline-block', padding: '0.25rem 0.625rem', borderRadius: '6px', fontSize: '0.8125rem', fontWeight: '600', background: priorityStyle.bg, color: priorityStyle.color, textTransform: 'capitalize' }}>
              {ticket.priority}
            </span>
          </div>
        </div>

        {/* Status update */}
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <select
            id="status-select"
            value={ticket.status}
            onChange={e => updateStatus(e.target.value)}
            disabled={updatingStatus}
            style={{ padding: '0.625rem 0.875rem', border: `2px solid ${statusColor}60`, borderRadius: '10px', fontSize: '0.875rem', color: statusColor, fontWeight: '600', background: `${statusColor}12`, cursor: 'pointer', outline: 'none', opacity: updatingStatus ? 0.7 : 1 }}
          >
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '1rem', alignItems: 'start' }}>
        {/* Main Content */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Problem */}
          <div style={{ background: 'white', borderRadius: '14px', padding: '1.25rem 1.5rem', border: '1px solid #e2e8f0' }}>
            <h3 style={{ fontSize: '0.875rem', fontWeight: '700', color: '#374151', margin: '0 0 0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Problem</h3>
            <p style={{ fontSize: '0.9375rem', color: '#0f172a', margin: 0, lineHeight: 1.7 }}>{ticket.problem}</p>
            {ticket.condition_notes && (
              <div style={{ marginTop: '0.875rem', paddingTop: '0.875rem', borderTop: '1px solid #f1f5f9' }}>
                <p style={{ fontSize: '0.8125rem', fontWeight: '600', color: '#64748b', margin: '0 0 0.375rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Condition Notes</p>
                <p style={{ fontSize: '0.875rem', color: '#374151', margin: 0 }}>{ticket.condition_notes}</p>
              </div>
            )}
          </div>

          {/* Parts */}
          {ticket.ticket_parts.length > 0 && (
            <div style={{ background: 'white', borderRadius: '14px', padding: '1.25rem 1.5rem', border: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '0.875rem', fontWeight: '700', color: '#374151', margin: '0 0 0.875rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Parts Used</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {ticket.ticket_parts.map(part => (
                  <div key={part.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.625rem 0.875rem', background: '#f8fafc', borderRadius: '8px' }}>
                    <div>
                      <span style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>{part.part_name}</span>
                      <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginLeft: '0.5rem' }}>×{part.quantity}</span>
                    </div>
                    {part.sale_price && (
                      <span style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0f172a' }}>
                        ${(part.sale_price * part.quantity).toFixed(2)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Activity & Comments Tabs */}
          <div style={{ background: 'white', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0' }}>
              {(['activity', 'parts'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  style={{ padding: '0.875rem 1.25rem', background: 'none', border: 'none', fontSize: '0.875rem', fontWeight: activeTab === tab ? '600' : '400', color: activeTab === tab ? '#0f766e' : '#64748b', cursor: 'pointer', borderBottom: activeTab === tab ? '2px solid #0f766e' : '2px solid transparent', marginBottom: '-1px', textTransform: 'capitalize' }}
                >
                  {tab === 'activity' ? 'Activity Log' : 'Comments'}
                </button>
              ))}
            </div>

            <div style={{ padding: '1.25rem 1.5rem' }}>
              {/* Comments tab */}
              <div>
                {ticket.ticket_comments.length === 0 ? (
                  <p style={{ color: '#94a3b8', fontSize: '0.875rem', textAlign: 'center', padding: '1rem 0' }}>No comments yet</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
                    {ticket.ticket_comments.map(c => (
                      <div key={c.id} style={{ padding: '0.75rem 1rem', background: c.is_private ? '#fef9ee' : '#f8fafc', borderRadius: '10px', border: `1px solid ${c.is_private ? '#fde68a' : '#e2e8f0'}` }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.375rem' }}>
                          <span style={{ fontSize: '0.8125rem', fontWeight: '600', color: '#374151' }}>{c.users?.full_name || 'Customer'}</span>
                          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                            {c.is_private && <span style={{ fontSize: '0.6875rem', background: '#fde68a', color: '#92400e', padding: '0.125rem 0.5rem', borderRadius: '4px', fontWeight: '600' }}>PRIVATE</span>}
                            <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{new Date(c.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </div>
                        <p style={{ fontSize: '0.875rem', color: '#374151', margin: 0, lineHeight: 1.6 }}>{c.body}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add comment */}
                <div style={{ borderTop: ticket.ticket_comments.length > 0 ? '1px solid #f1f5f9' : 'none', paddingTop: ticket.ticket_comments.length > 0 ? '1rem' : 0 }}>
                  <textarea
                    id="comment-input"
                    value={newComment}
                    onChange={e => setNewComment(e.target.value)}
                    placeholder="Add a comment or note…"
                    rows={3}
                    style={{ width: '100%', padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '10px', fontSize: '0.875rem', color: '#0f172a', resize: 'vertical', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.625rem' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: '#64748b', cursor: 'pointer' }}>
                      <input type="checkbox" checked={isPrivate} onChange={e => setIsPrivate(e.target.checked)} />
                      Private (staff only)
                    </label>
                    <button
                      id="post-comment"
                      onClick={postComment}
                      disabled={!newComment.trim() || postingComment}
                      style={{ padding: '0.5rem 1rem', background: !newComment.trim() ? '#e2e8f0' : '#0f766e', color: !newComment.trim() ? '#94a3b8' : 'white', border: 'none', borderRadius: '8px', fontSize: '0.8125rem', fontWeight: '600', cursor: !newComment.trim() ? 'not-allowed' : 'pointer' }}
                    >
                      {postingComment ? 'Posting…' : 'Post Comment'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Customer */}
          {ticket.customers && (
            <div style={{ background: 'white', borderRadius: '14px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '0.75rem', fontWeight: '700', color: '#64748b', margin: '0 0 0.875rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Customer</h3>
              <Link href={`/customers/${ticket.customers.id}`} style={{ textDecoration: 'none' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'linear-gradient(135deg, #7c3aed, #a78bfa)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '700', fontSize: '0.8125rem' }}>
                    {ticket.customers.full_name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontSize: '0.9rem', fontWeight: '600', color: '#0f172a' }}>{ticket.customers.full_name}</div>
                    {ticket.customers.phone && <div style={{ fontSize: '0.8125rem', color: '#64748b' }}>{ticket.customers.phone}</div>}
                  </div>
                </div>
              </Link>
            </div>
          )}

          {/* Details */}
          <div style={{ background: 'white', borderRadius: '14px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
            <h3 style={{ fontSize: '0.75rem', fontWeight: '700', color: '#64748b', margin: '0 0 0.875rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Details</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              {[
                { label: 'Ticket #', value: ticket.ticket_number },
                { label: 'Device', value: [ticket.device_brand, ticket.device_model].filter(Boolean).join(' ') || '—' },
                { label: 'Serial / IMEI', value: ticket.device_serial || '—' },
                { label: 'Estimated Cost', value: ticket.estimated_cost ? `$${ticket.estimated_cost.toFixed(2)}` : '—' },
                { label: 'Expected Date', value: ticket.expected_date ? new Date(ticket.expected_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—' },
                { label: 'Created', value: new Date(ticket.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) },
              ].map(({ label, value }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.8125rem', color: '#64748b', flexShrink: 0 }}>{label}</span>
                  <span style={{ fontSize: '0.8125rem', fontWeight: '500', color: '#0f172a', textAlign: 'right' }}>{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Activity Log */}
          {ticket.ticket_activity_log.length > 0 && (
            <div style={{ background: 'white', borderRadius: '14px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '0.75rem', fontWeight: '700', color: '#64748b', margin: '0 0 0.875rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Activity</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                {ticket.ticket_activity_log.slice(0, 8).map((log, i) => (
                  <div key={log.id} style={{ display: 'flex', gap: '0.625rem', alignItems: 'flex-start' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#0f766e', flexShrink: 0, marginTop: '5px' }} />
                    <div style={{ flex: 1 }}>
                      <span style={{ fontSize: '0.8125rem', color: '#374151' }}>
                        <strong>{log.users?.full_name || 'System'}</strong> {log.action.replace(/_/g, ' ')}
                        {log.action === 'status_changed' && log.meta.after
                          ? (() => { const s = String(log.meta.after); return <> → <span style={{ color: STATUS_COLORS[s] || '#6b7280', fontWeight: '600' }}>{s}</span></>; })()
                          : null}
                      </span>
                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                        {new Date(log.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}
