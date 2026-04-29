'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'

const PRIORITY_COLORS: Record<string, { bg: string; color: string }> = {
  low: { bg: '#f0fdf4', color: '#16a34a' },
  normal: { bg: '#f0f9ff', color: '#0284c7' },
  high: { bg: '#fff7ed', color: '#ea580c' },
  urgent: { bg: '#fef2f2', color: '#dc2626' },
}

const STATUS_COLORS: Record<string, string> = {
  'Received': '#6b7280',
  'Diagnosed': '#3b82f6',
  'Waiting for Parts': '#f59e0b',
  'In Repair': '#8b5cf6',
  'Quality Check': '#ec4899',
  'Ready for Delivery': '#10b981',
  'Delivered': '#047857',
  'Closed': '#1f2937',
}

interface Customer { full_name: string }
interface AssignedUser { full_name: string }
interface Ticket {
  id: string
  ticket_number: string
  status: string
  priority: string
  problem: string
  device_brand: string | null
  device_model: string | null
  created_at: string
  expected_date: string | null
  customers: Customer | null
  users?: AssignedUser | null
}

export default function TicketsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [tickets, setTickets] = useState<Ticket[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '')
  const [priorityFilter, setPriorityFilter] = useState(searchParams.get('priority') || '')
  const [page, setPage] = useState(1)

  const fetchTickets = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), pageSize: '20' })
    if (search) params.set('search', search)
    if (statusFilter) params.set('status', statusFilter)
    if (priorityFilter) params.set('priority', priorityFilter)

    const res = await fetch(`/api/v1/tickets?${params}`)
    const data = await res.json()
    setTickets(data.tickets || [])
    setTotal(data.total || 0)
    setLoading(false)
  }, [search, statusFilter, priorityFilter, page])

  useEffect(() => { fetchTickets() }, [fetchTickets])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
    fetchTickets()
  }

  const totalPages = Math.ceil(total / 20)

  return (
    <div>
      {/* Page header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#0f172a', margin: '0 0 0.25rem', letterSpacing: '-0.025em' }}>Repair Tickets</h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>{total} ticket{total !== 1 ? 's' : ''} total</p>
        </div>
        <Link
          id="new-ticket-btn"
          href="/tickets/new"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.625rem 1.25rem', background: 'linear-gradient(135deg, #0f766e, #14b8a6)', color: 'white', borderRadius: '10px', textDecoration: 'none', fontSize: '0.875rem', fontWeight: '600', boxShadow: '0 4px 12px rgba(15,118,110,0.3)' }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          New Ticket
        </Link>
      </div>

      {/* Filters */}
      <div style={{ background: 'white', borderRadius: '14px', padding: '1rem 1.25rem', border: '1px solid #e2e8f0', marginBottom: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <form onSubmit={handleSearchSubmit} style={{ flex: 1, minWidth: '200px', display: 'flex', gap: '0.5rem' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <svg style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              id="ticket-search"
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search tickets, devices…"
              style={{ width: '100%', padding: '0.5625rem 0.875rem 0.5625rem 2.25rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', color: '#0f172a', outline: 'none', boxSizing: 'border-box' }}
            />
          </div>
        </form>

        <select
          id="status-filter"
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
          style={{ padding: '0.5625rem 0.875rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', color: '#374151', background: 'white', cursor: 'pointer', outline: 'none' }}
        >
          <option value="">All Statuses</option>
          {Object.keys(STATUS_COLORS).map(s => <option key={s} value={s}>{s}</option>)}
        </select>

        <select
          id="priority-filter"
          value={priorityFilter}
          onChange={e => { setPriorityFilter(e.target.value); setPage(1) }}
          style={{ padding: '0.5625rem 0.875rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', color: '#374151', background: 'white', cursor: 'pointer', outline: 'none' }}
        >
          <option value="">All Priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="normal">Normal</option>
          <option value="low">Low</option>
        </select>

        {(statusFilter || priorityFilter || search) && (
          <button
            id="clear-filters"
            onClick={() => { setSearch(''); setStatusFilter(''); setPriorityFilter(''); setPage(1) }}
            style={{ padding: '0.5625rem 0.875rem', border: '1px solid #fca5a5', borderRadius: '8px', fontSize: '0.8125rem', color: '#dc2626', background: '#fef2f2', cursor: 'pointer', fontWeight: '500' }}
          >
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div style={{ background: 'white', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
            <div style={{ display: 'inline-block', width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTopColor: '#0f766e', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
            <p style={{ marginTop: '1rem', fontSize: '0.875rem' }}>Loading tickets…</p>
          </div>
        ) : tickets.length === 0 ? (
          <div style={{ padding: '4rem', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔧</div>
            <h3 style={{ fontSize: '1.0625rem', fontWeight: '600', color: '#374151', margin: '0 0 0.5rem' }}>No tickets found</h3>
            <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: '0 0 1.25rem' }}>
              {search || statusFilter || priorityFilter ? 'Try adjusting your filters.' : 'Create your first repair ticket to get started.'}
            </p>
            {!search && !statusFilter && !priorityFilter && (
              <Link href="/tickets/new" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.625rem 1.25rem', background: 'linear-gradient(135deg, #0f766e, #14b8a6)', color: 'white', borderRadius: '8px', textDecoration: 'none', fontSize: '0.875rem', fontWeight: '600' }}>
                + New Ticket
              </Link>
            )}
          </div>
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    {['Ticket #', 'Customer', 'Device', 'Problem', 'Status', 'Priority', 'Created', ''].map(h => (
                      <th key={h} style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((ticket, i) => (
                    <tr
                      key={ticket.id}
                      style={{ borderBottom: i < tickets.length - 1 ? '1px solid #f1f5f9' : 'none', transition: 'background 0.15s', cursor: 'pointer' }}
                      onClick={() => router.push(`/tickets/${ticket.id}`)}
                      onMouseEnter={e => (e.currentTarget.style.background = '#f8fafc')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.875rem', fontWeight: '600', color: '#0f766e', whiteSpace: 'nowrap' }}>
                        {ticket.ticket_number}
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.875rem', color: '#374151', whiteSpace: 'nowrap' }}>
                        {ticket.customers?.full_name || <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Walk-in</span>}
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: '#64748b', whiteSpace: 'nowrap' }}>
                        {[ticket.device_brand, ticket.device_model].filter(Boolean).join(' ') || '—'}
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.875rem', color: '#374151', maxWidth: '200px' }}>
                        <span style={{ display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{ticket.problem}</span>
                      </td>
                      <td style={{ padding: '0.875rem 1rem', whiteSpace: 'nowrap' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', padding: '0.25rem 0.625rem', borderRadius: '20px', fontSize: '0.75rem', fontWeight: '600', background: `${STATUS_COLORS[ticket.status] || '#6b7280'}18`, color: STATUS_COLORS[ticket.status] || '#6b7280', whiteSpace: 'nowrap' }}>
                          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: STATUS_COLORS[ticket.status] || '#6b7280', flexShrink: 0 }} />
                          {ticket.status}
                        </span>
                      </td>
                      <td style={{ padding: '0.875rem 1rem', whiteSpace: 'nowrap' }}>
                        <span style={{ display: 'inline-block', padding: '0.25rem 0.5rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '600', background: PRIORITY_COLORS[ticket.priority]?.bg || '#f0f9ff', color: PRIORITY_COLORS[ticket.priority]?.color || '#0284c7', textTransform: 'capitalize' }}>
                          {ticket.priority}
                        </span>
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: '#94a3b8', whiteSpace: 'nowrap' }}>
                        {new Date(ticket.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </td>
                      <td style={{ padding: '0.875rem 1rem' }}>
                        <Link
                          href={`/tickets/${ticket.id}`}
                          onClick={e => e.stopPropagation()}
                          style={{ fontSize: '0.8125rem', color: '#0f766e', textDecoration: 'none', fontWeight: '500', whiteSpace: 'nowrap' }}
                        >
                          View →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{ padding: '0.875rem 1rem', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8125rem', color: '#64748b' }}>
                  Showing {((page - 1) * 20) + 1}–{Math.min(page * 20, total)} of {total}
                </span>
                <div style={{ display: 'flex', gap: '0.375rem' }}>
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    style={{ padding: '0.375rem 0.75rem', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.8125rem', color: page === 1 ? '#cbd5e1' : '#374151', background: 'white', cursor: page === 1 ? 'not-allowed' : 'pointer' }}
                  >
                    ← Prev
                  </button>
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    style={{ padding: '0.375rem 0.75rem', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.8125rem', color: page === totalPages ? '#cbd5e1' : '#374151', background: 'white', cursor: page === totalPages ? 'not-allowed' : 'pointer' }}
                  >
                    Next →
                  </button>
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
