'use client'

import { useEffect, useState, useCallback } from 'react'

interface Lead {
  id: string
  full_name: string
  phone: string | null
  email: string | null
  source: string
  stage: string
  notes: string | null
  follow_up_date: string | null
  created_at: string
}

const STAGE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  new: { bg: '#eff6ff', text: '#2563eb', border: '#93c5fd' },
  contacted: { bg: '#fef3c7', text: '#d97706', border: '#fcd34d' },
  quoted: { bg: '#f3e8ff', text: '#7c3aed', border: '#c4b5fd' },
  won: { bg: '#dcfce7', text: '#16a34a', border: '#86efac' },
  lost: { bg: '#fef2f2', text: '#dc2626', border: '#fca5a5' },
}

const SOURCE_LABELS: Record<string, string> = {
  walk_in: '🚶 Walk-in',
  website: '🌐 Website',
  social_media: '📱 Social',
  referral: '🤝 Referral',
  advertisement: '📢 Ad',
  other: '📌 Other',
}

const INPUT_STYLE: React.CSSProperties = {
  width: '100%',
  padding: '0.6rem 0.875rem',
  border: '1px solid #e2e8f0',
  borderRadius: '8px',
  fontSize: '0.875rem',
  color: '#0f172a',
  outline: 'none',
  background: 'white',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
}

const LABEL_STYLE: React.CSSProperties = {
  display: 'block',
  fontSize: '0.75rem',
  fontWeight: '600',
  color: '#64748b',
  marginBottom: '0.25rem',
}

const EMPTY_FORM = {
  full_name: '',
  phone: '',
  email: '',
  source: 'walk_in',
  notes: '',
  follow_up_date: '',
}

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [stageFilter, setStageFilter] = useState('')
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editingStage, setEditingStage] = useState<string | null>(null)

  const fetchLeads = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), pageSize: '20' })
    if (search) params.set('search', search)
    if (stageFilter) params.set('stage', stageFilter)
    const res = await fetch(`/api/v1/leads?${params}`)
    const data = await res.json()
    setLeads(data.leads || [])
    setTotal(data.total || 0)
    setLoading(false)
  }, [search, stageFilter, page])

  useEffect(() => {
    fetchLeads()
  }, [fetchLeads])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    const res = await fetch('/api/v1/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const data = await res.json()
    if (!res.ok) {
      setError(data.error)
      setSubmitting(false)
    } else {
      fetchLeads()
      setShowForm(false)
      setForm(EMPTY_FORM)
      setSubmitting(false)
    }
  }

  const updateStage = async (id: string, stage: string) => {
    await fetch('/api/v1/leads', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, stage }),
    })
    setEditingStage(null)
    fetchLeads()
  }

  const totalPages = Math.ceil(total / 20)
  const stages = ['new', 'contacted', 'quoted', 'won', 'lost'] as const

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#0f172a', margin: '0 0 0.25rem' }}>Leads</h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>
            {total} lead{total !== 1 ? 's' : ''} in pipeline
          </p>
        </div>
        <button
          id="add-lead-btn"
          onClick={() => setShowForm(!showForm)}
          style={{
            padding: '0.625rem 1.25rem',
            background: showForm ? '#f1f5f9' : 'linear-gradient(135deg, #2563eb, #3b82f6)',
            color: showForm ? '#374151' : 'white',
            borderRadius: '10px',
            border: 'none',
            fontSize: '0.875rem',
            fontWeight: '600',
            cursor: 'pointer',
            boxShadow: showForm ? 'none' : '0 4px 12px rgba(37,99,235,0.3)',
          }}
        >
          {showForm ? 'Cancel' : '+ New Lead'}
        </button>
      </div>

      {/* Stage filter cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.75rem', marginBottom: '1rem' }}>
        {stages.map((s) => {
          const sc = STAGE_COLORS[s]
          const isActive = stageFilter === s
          return (
            <button
              key={s}
              onClick={() => { setStageFilter(isActive ? '' : s); setPage(1) }}
              style={{
                padding: '0.875rem',
                background: isActive ? sc.bg : 'white',
                border: `1px solid ${isActive ? sc.border : '#e2e8f0'}`,
                borderRadius: '12px',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s',
              }}
            >
              <div style={{ fontSize: '1.25rem', fontWeight: '700', color: sc.text }}>
                {leads.filter((l) => l.stage === s).length}
              </div>
              <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'capitalize' }}>
                {s}
              </div>
            </button>
          )
        })}
      </div>

      {/* Create form */}
      {showForm && (
        <div style={{ background: 'white', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '0.9375rem', fontWeight: '700', color: '#0f172a', margin: '0 0 1.25rem' }}>New Lead</h2>
          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '8px', padding: '0.75rem', color: '#dc2626', fontSize: '0.875rem', marginBottom: '1rem' }}>
              {error}
            </div>
          )}
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label style={LABEL_STYLE}>Name *</label>
                <input required value={form.full_name} onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))} placeholder="John Doe" style={INPUT_STYLE} />
              </div>
              <div>
                <label style={LABEL_STYLE}>Phone</label>
                <input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} placeholder="+1 555-0100" style={INPUT_STYLE} />
              </div>
              <div>
                <label style={LABEL_STYLE}>Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} placeholder="john@example.com" style={INPUT_STYLE} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label style={LABEL_STYLE}>Source</label>
                <select value={form.source} onChange={(e) => setForm((p) => ({ ...p, source: e.target.value }))} style={INPUT_STYLE}>
                  <option value="walk_in">Walk-in</option>
                  <option value="website">Website</option>
                  <option value="social_media">Social Media</option>
                  <option value="referral">Referral</option>
                  <option value="advertisement">Advertisement</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label style={LABEL_STYLE}>Follow-up</label>
                <input type="date" value={form.follow_up_date} onChange={(e) => setForm((p) => ({ ...p, follow_up_date: e.target.value }))} style={INPUT_STYLE} />
              </div>
              <div>
                <label style={LABEL_STYLE}>Notes</label>
                <input value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} placeholder="Brief notes..." style={INPUT_STYLE} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setShowForm(false)} style={{ padding: '0.625rem 1rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', color: '#374151', background: 'white', cursor: 'pointer' }}>
                Cancel
              </button>
              <button id="create-lead-submit" type="submit" disabled={submitting} style={{ padding: '0.625rem 1.25rem', background: '#2563eb', color: 'white', border: 'none', borderRadius: '8px', fontSize: '0.875rem', fontWeight: '600', cursor: submitting ? 'not-allowed' : 'pointer' }}>
                {submitting ? 'Creating…' : 'Create Lead'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search */}
      <div style={{ background: 'white', borderRadius: '14px', padding: '1rem 1.25rem', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
        <input
          id="leads-search"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          placeholder="Search by name, phone, email…"
          style={{ ...INPUT_STYLE, paddingLeft: '0.875rem' }}
        />
      </div>

      {/* Table */}
      <div style={{ background: 'white', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center' }}>
            <div style={{ display: 'inline-block', width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTopColor: '#2563eb', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          </div>
        ) : leads.length === 0 ? (
          <div style={{ padding: '4rem', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎯</div>
            <h3 style={{ fontSize: '1rem', fontWeight: '600', color: '#374151', margin: '0 0 0.5rem' }}>No leads found</h3>
            <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>
              {search || stageFilter ? 'Adjust your filters.' : 'Capture your first lead.'}
            </p>
          </div>
        ) : (
          <>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  {['Name', 'Contact', 'Source', 'Stage', 'Follow-up', 'Added'].map((h) => (
                    <th key={h} style={{ padding: '0.75rem 1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {leads.map((l, i) => {
                  const sc = STAGE_COLORS[l.stage] || STAGE_COLORS.new
                  return (
                    <tr
                      key={l.id}
                      style={{ borderBottom: i < leads.length - 1 ? '1px solid #f1f5f9' : 'none' }}
                    >
                      <td style={{ padding: '0.875rem 1rem' }}>
                        <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0f172a' }}>{l.full_name}</div>
                        {l.notes && <div style={{ fontSize: '0.75rem', color: '#94a3b8', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.notes}</div>}
                      </td>
                      <td style={{ padding: '0.875rem 1rem' }}>
                        {l.phone && <div style={{ fontSize: '0.8125rem', color: '#374151' }}>{l.phone}</div>}
                        {l.email && <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{l.email}</div>}
                        {!l.phone && !l.email && <span style={{ color: '#cbd5e1' }}>—</span>}
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: '#64748b' }}>
                        {SOURCE_LABELS[l.source] || l.source}
                      </td>
                      <td style={{ padding: '0.875rem 1rem' }}>
                        {editingStage === l.id ? (
                          <select
                            autoFocus
                            value={l.stage}
                            onChange={(e) => updateStage(l.id, e.target.value)}
                            onBlur={() => setEditingStage(null)}
                            style={{ fontSize: '0.8125rem', padding: '0.25rem 0.5rem', borderRadius: '6px', border: '1px solid #e2e8f0', outline: 'none' }}
                          >
                            {stages.map((s) => (
                              <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                            ))}
                          </select>
                        ) : (
                          <span
                            onClick={() => setEditingStage(l.id)}
                            style={{ display: 'inline-block', padding: '0.2rem 0.625rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '600', background: sc.bg, color: sc.text, border: `1px solid ${sc.border}`, cursor: 'pointer', textTransform: 'capitalize' }}
                          >
                            {l.stage}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: l.follow_up_date && new Date(l.follow_up_date) < new Date() ? '#dc2626' : '#64748b' }}>
                        {l.follow_up_date ? new Date(l.follow_up_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
                      </td>
                      <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem', color: '#94a3b8' }}>
                        {new Date(l.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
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
                  <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} style={{ padding: '0.375rem 0.75rem', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.8125rem', background: 'white', cursor: page === 1 ? 'not-allowed' : 'pointer', color: page === 1 ? '#cbd5e1' : '#374151' }}>
                    ← Prev
                  </button>
                  <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={{ padding: '0.375rem 0.75rem', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '0.8125rem', background: 'white', cursor: page === totalPages ? 'not-allowed' : 'pointer', color: page === totalPages ? '#cbd5e1' : '#374151' }}>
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
