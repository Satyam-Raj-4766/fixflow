'use client'

import { useEffect, useState, use, useCallback } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import ImageUploader from '@/components/ImageUploader'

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

interface TicketImage { id: string; storage_path: string; caption: string | null; taken_at: string; signed_url: string | null; users?: { full_name: string | null } | null }
interface TicketDetail {
  id: string; ticket_number: string; status: string; priority: string;
  problem: string; condition_notes: string | null; device_brand: string | null;
  device_model: string | null; device_serial: string | null;
  estimated_cost: number | null; expected_date: string | null; created_at: string;
  delivered_at: string | null; is_outsourced: boolean; customer_portal_token: string | null;
  customers: { id: string; full_name: string; phone: string | null; email: string | null } | null;
  ticket_comments: Array<{ id: string; body: string; is_private: boolean; created_at: string; users: { full_name: string | null } | null }>;
  ticket_activity_log: Array<{ id: string; action: string; meta: Record<string, unknown>; created_at: string; users: { full_name: string | null } | null }>;
  ticket_parts: Array<{ id: string; part_name: string; quantity: number; unit_cost: number | null; sale_price: number | null }>;
  ticket_images: Array<{ id: string; storage_path: string; caption: string | null; taken_at: string }>;
}

export default function TicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [ticket, setTicket] = useState<TicketDetail | null>(null)
  const [images, setImages] = useState<TicketImage[]>([])
  const [loading, setLoading] = useState(true)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [newComment, setNewComment] = useState('')
  const [isPrivate, setIsPrivate] = useState(false)
  const [postingComment, setPostingComment] = useState(false)
  const [lightbox, setLightbox] = useState<string | null>(null)
  const [otpModal, setOtpModal] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [otpStep, setOtpStep] = useState<'send' | 'verify'>('send')
  const [otpBusy, setOtpBusy] = useState(false)

  const fetchTicket = useCallback(async () => {
    const res = await fetch(`/api/v1/tickets/${id}`)
    const data = await res.json()
    if (data.ticket) setTicket(data.ticket)
    setLoading(false)
  }, [id])

  const fetchImages = useCallback(async () => {
    const res = await fetch(`/api/v1/tickets/${id}/images`)
    const data = await res.json()
    setImages(data.images || [])
  }, [id])

  useEffect(() => { fetchTicket(); fetchImages() }, [fetchTicket, fetchImages])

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

  const deleteImage = async (imageId: string) => {
    if (!confirm('Delete this photo?')) return
    const res = await fetch(`/api/v1/tickets/${id}/images?imageId=${imageId}`, { method: 'DELETE' })
    if (res.ok) { toast.success('Deleted'); fetchImages() }
    else toast.error('Failed')
  }

  const sendOtp = async () => {
    setOtpBusy(true)
    const res = await fetch(`/api/v1/tickets/${id}/otp/send`, { method: 'POST' })
    const data = await res.json()
    if (res.ok) { toast.success('OTP sent to customer'); setOtpStep('verify') }
    else toast.error(data.error || 'Failed to send')
    setOtpBusy(false)
  }

  const verifyOtp = async () => {
    if (!otpCode.trim()) return
    setOtpBusy(true)
    const res = await fetch(`/api/v1/tickets/${id}/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: otpCode }),
    })
    const data = await res.json()
    if (res.ok && data.valid) {
      toast.success('Verified! Ticket marked as Delivered.')
      setOtpModal(false); setOtpStep('send'); setOtpCode('')
      fetchTicket()
    } else {
      toast.error(data.error || 'Invalid code')
    }
    setOtpBusy(false)
  }

  const cloneTicket = async () => {
    if (!confirm('Clone this ticket?')) return
    const res = await fetch(`/api/v1/tickets/${id}/clone`, { method: 'POST' })
    const data = await res.json()
    if (res.ok) { toast.success('Cloned'); window.location.href = `/tickets/${data.ticket.id}` }
    else toast.error('Failed')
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

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <button onClick={cloneTicket} style={actionBtn}>Clone</button>
          {ticket.status === 'Ready for Delivery' && (
            <button onClick={() => setOtpModal(true)} style={{ ...actionBtn, background: '#0f766e', color: 'white', border: '1px solid #0f766e' }}>Verify OTP & Deliver</button>
          )}
          <select
            id="status-select" value={ticket.status} onChange={e => updateStatus(e.target.value)} disabled={updatingStatus}
            style={{ padding: '0.625rem 0.875rem', border: `2px solid ${statusColor}60`, borderRadius: '10px', fontSize: '0.875rem', color: statusColor, fontWeight: '600', background: `${statusColor}12`, cursor: 'pointer', outline: 'none', opacity: updatingStatus ? 0.7 : 1 }}
          >
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '1rem', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={cardStyle}>
            <h3 style={cardHeading}>Problem</h3>
            <p style={{ fontSize: '0.9375rem', color: '#0f172a', margin: 0, lineHeight: 1.7 }}>{ticket.problem}</p>
            {ticket.condition_notes && (
              <div style={{ marginTop: '0.875rem', paddingTop: '0.875rem', borderTop: '1px solid #f1f5f9' }}>
                <p style={{ fontSize: '0.8125rem', fontWeight: '600', color: '#64748b', margin: '0 0 0.375rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Condition Notes</p>
                <p style={{ fontSize: '0.875rem', color: '#374151', margin: 0 }}>{ticket.condition_notes}</p>
              </div>
            )}
          </div>

          {/* Image Gallery */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.875rem' }}>
              <h3 style={{ ...cardHeading, margin: 0 }}>Photos ({images.length})</h3>
              <ImageUploader
                endpoint={`/api/v1/tickets/${id}/images`}
                fieldName="files"
                label="Add Photos"
                onUploaded={fetchImages}
              />
            </div>
            {images.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', border: '2px dashed #e2e8f0', borderRadius: '10px', color: '#94a3b8', fontSize: '0.875rem' }}>
                No photos yet. Upload before-repair and after-repair photos to document the device condition.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '0.625rem' }}>
                {images.map(img => (
                  <div key={img.id} style={{ position: 'relative', aspectRatio: '1', borderRadius: '10px', overflow: 'hidden', background: '#f1f5f9', border: '1px solid #e2e8f0' }}>
                    {img.signed_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={img.signed_url}
                        alt={img.caption || 'Ticket photo'}
                        onClick={() => img.signed_url && setLightbox(img.signed_url)}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer', display: 'block' }}
                      />
                    )}
                    <button
                      onClick={() => deleteImage(img.id)}
                      style={{ position: 'absolute', top: '6px', right: '6px', width: '24px', height: '24px', borderRadius: '50%', background: 'rgba(0,0,0,0.6)', color: 'white', border: 'none', cursor: 'pointer', fontSize: '0.875rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >×</button>
                    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '0.375rem 0.5rem', background: 'linear-gradient(transparent, rgba(0,0,0,0.7))', color: 'white', fontSize: '0.6875rem' }}>
                      {new Date(img.taken_at).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {ticket.ticket_parts.length > 0 && (
            <div style={cardStyle}>
              <h3 style={cardHeading}>Parts Used</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {ticket.ticket_parts.map(part => (
                  <div key={part.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.625rem 0.875rem', background: '#f8fafc', borderRadius: '8px' }}>
                    <div>
                      <span style={{ fontSize: '0.875rem', fontWeight: '500', color: '#374151' }}>{part.part_name}</span>
                      <span style={{ fontSize: '0.75rem', color: '#94a3b8', marginLeft: '0.5rem' }}>×{part.quantity}</span>
                    </div>
                    {part.sale_price && (
                      <span style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0f172a' }}>
                        ₹{(part.sale_price * part.quantity).toFixed(2)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Comments */}
          <div style={cardStyle}>
            <h3 style={cardHeading}>Comments</h3>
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

            <div style={{ borderTop: ticket.ticket_comments.length > 0 ? '1px solid #f1f5f9' : 'none', paddingTop: ticket.ticket_comments.length > 0 ? '1rem' : 0 }}>
              <textarea
                id="comment-input" value={newComment} onChange={e => setNewComment(e.target.value)}
                placeholder="Add a comment or note…" rows={3}
                style={{ width: '100%', padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '10px', fontSize: '0.875rem', color: '#0f172a', resize: 'vertical', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.625rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: '#64748b', cursor: 'pointer' }}>
                  <input type="checkbox" checked={isPrivate} onChange={e => setIsPrivate(e.target.checked)} />
                  Private (staff only)
                </label>
                <button
                  id="post-comment" onClick={postComment} disabled={!newComment.trim() || postingComment}
                  style={{ padding: '0.5rem 1rem', background: !newComment.trim() ? '#e2e8f0' : '#0f766e', color: !newComment.trim() ? '#94a3b8' : 'white', border: 'none', borderRadius: '8px', fontSize: '0.8125rem', fontWeight: '600', cursor: !newComment.trim() ? 'not-allowed' : 'pointer' }}
                >
                  {postingComment ? 'Posting…' : 'Post Comment'}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {ticket.customers && (
            <div style={cardStyle}>
              <h3 style={cardHeading}>Customer</h3>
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
              {ticket.customer_portal_token && (
                <button
                  onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/portal/${ticket.customer_portal_token}`); toast.success('Customer portal link copied') }}
                  style={{ marginTop: '0.625rem', width: '100%', padding: '0.5rem', border: '1px dashed #e2e8f0', borderRadius: '6px', background: 'white', fontSize: '0.75rem', color: '#0f766e', cursor: 'pointer' }}
                >📋 Copy customer tracking link</button>
              )}
            </div>
          )}

          <div style={cardStyle}>
            <h3 style={cardHeading}>Details</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              {[
                { label: 'Ticket #', value: ticket.ticket_number },
                { label: 'Device', value: [ticket.device_brand, ticket.device_model].filter(Boolean).join(' ') || '—' },
                { label: 'Serial / IMEI', value: ticket.device_serial || '—' },
                { label: 'Estimated Cost', value: ticket.estimated_cost ? `₹${ticket.estimated_cost.toFixed(2)}` : '—' },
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

          {ticket.ticket_activity_log.length > 0 && (
            <div style={cardStyle}>
              <h3 style={cardHeading}>Activity</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                {ticket.ticket_activity_log.slice(0, 8).map(log => (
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

      {/* Lightbox */}
      {lightbox && (
        <div onClick={() => setLightbox(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={lightbox} alt="" style={{ maxWidth: '90vw', maxHeight: '90vh', objectFit: 'contain' }} />
        </div>
      )}

      {/* OTP modal */}
      {otpModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'white', borderRadius: '14px', padding: '1.75rem', width: '400px', maxWidth: '90vw' }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, margin: '0 0 0.5rem' }}>Customer Verification</h3>
            <p style={{ fontSize: '0.875rem', color: '#64748b', margin: '0 0 1rem' }}>
              {otpStep === 'send' ? 'Send a 6-digit OTP to the customer\'s phone before handover.' : 'Enter the 6-digit code the customer received.'}
            </p>
            {otpStep === 'send' ? (
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button onClick={() => setOtpModal(false)} style={{ padding: '0.5rem 1rem', border: '1px solid #e2e8f0', background: 'white', borderRadius: '8px', cursor: 'pointer' }}>Cancel</button>
                <button onClick={sendOtp} disabled={otpBusy} style={{ padding: '0.5rem 1rem', background: '#0f766e', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>{otpBusy ? 'Sending…' : 'Send OTP'}</button>
              </div>
            ) : (
              <>
                <input
                  value={otpCode}
                  onChange={e => setOtpCode(e.target.value)}
                  placeholder="123456"
                  maxLength={8}
                  style={{ width: '100%', padding: '0.875rem', border: '1px solid #e2e8f0', borderRadius: '10px', fontSize: '1.25rem', letterSpacing: '0.5em', textAlign: 'center', boxSizing: 'border-box', fontFamily: 'monospace' }}
                />
                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                  <button onClick={() => { setOtpModal(false); setOtpStep('send'); setOtpCode('') }} style={{ padding: '0.5rem 1rem', border: '1px solid #e2e8f0', background: 'white', borderRadius: '8px', cursor: 'pointer' }}>Cancel</button>
                  <button onClick={sendOtp} disabled={otpBusy} style={{ padding: '0.5rem 1rem', border: '1px solid #e2e8f0', background: 'white', borderRadius: '8px', cursor: 'pointer' }}>Resend</button>
                  <button onClick={verifyOtp} disabled={otpBusy || !otpCode.trim()} style={{ padding: '0.5rem 1rem', background: '#0f766e', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>{otpBusy ? 'Verifying…' : 'Verify & Deliver'}</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )
}

const cardStyle: React.CSSProperties = { background: 'white', borderRadius: '14px', padding: '1.25rem 1.5rem', border: '1px solid #e2e8f0' }
const cardHeading: React.CSSProperties = { fontSize: '0.75rem', fontWeight: 700, color: '#64748b', margin: '0 0 0.875rem', textTransform: 'uppercase', letterSpacing: '0.05em' }
const actionBtn: React.CSSProperties = { padding: '0.5rem 0.875rem', borderRadius: '8px', border: '1px solid #e2e8f0', background: 'white', color: '#374151', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer' }
