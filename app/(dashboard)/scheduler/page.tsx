'use client'

import { useEffect, useState, useCallback } from 'react'
import toast from 'react-hot-toast'

interface Schedule {
  id: string
  user_id: string
  title: string
  starts_at: string
  ends_at: string
  event_type: string
  color: string
  users: { full_name: string | null } | null
}

const EVENT_COLORS: Record<string, string> = {
  work: '#0f766e', repair: '#3b82f6', pickup: '#f59e0b', delivery: '#8b5cf6',
  meeting: '#ec4899', break: '#10b981', off: '#6b7280',
}

function weekDays(date: Date) {
  const start = new Date(date)
  start.setDate(start.getDate() - start.getDay())
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start)
    d.setDate(d.getDate() + i)
    return d
  })
}

export default function SchedulerPage() {
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [loading, setLoading] = useState(true)
  const [anchor, setAnchor] = useState(new Date())
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ user_id: '', title: '', starts_at: '', ends_at: '', event_type: 'work' })
  const [submitting, setSubmitting] = useState(false)

  const days = weekDays(anchor)
  const weekStart = days[0].toISOString().slice(0, 10)
  const weekEnd = new Date(days[6]); weekEnd.setHours(23, 59, 59)

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ from: weekStart, to: weekEnd.toISOString() })
    const res = await fetch(`/api/v1/work-schedules?${params}`)
    const data = await res.json()
    setSchedules(data.schedules || [])
    setLoading(false)
  }, [weekStart, weekEnd])

  useEffect(() => { load() }, [load])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.user_id || !form.title || !form.starts_at || !form.ends_at) {
      toast.error('All fields required')
      return
    }
    setSubmitting(true)
    const res = await fetch('/api/v1/work-schedules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, color: EVENT_COLORS[form.event_type] }),
    })
    if (res.ok) {
      toast.success('Event added')
      setShowForm(false)
      load()
    } else toast.error('Failed')
    setSubmitting(false)
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.25rem' }}>Work Scheduler</h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>{days[0].toLocaleDateString()} – {days[6].toLocaleDateString()}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => { const d = new Date(anchor); d.setDate(d.getDate() - 7); setAnchor(d) }} style={navBtn}>← Prev</button>
          <button onClick={() => setAnchor(new Date())} style={navBtn}>Today</button>
          <button onClick={() => { const d = new Date(anchor); d.setDate(d.getDate() + 7); setAnchor(d) }} style={navBtn}>Next →</button>
          <button onClick={() => setShowForm(!showForm)} style={{ padding: '0.5rem 1rem', background: '#0f766e', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>+ Event</button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={submit} style={{ background: 'white', borderRadius: '14px', padding: '1.25rem', border: '1px solid #e2e8f0', marginBottom: '1rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.875rem' }}>
          <div><label style={labelStyle}>User ID (paste UUID)</label><input required value={form.user_id} onChange={e => setForm({ ...form, user_id: e.target.value })} style={inputStyle} /></div>
          <div><label style={labelStyle}>Type</label><select value={form.event_type} onChange={e => setForm({ ...form, event_type: e.target.value })} style={{ ...inputStyle, background: 'white' }}>{Object.keys(EVENT_COLORS).map(t => <option key={t} value={t}>{t}</option>)}</select></div>
          <div style={{ gridColumn: '1 / -1' }}><label style={labelStyle}>Title</label><input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} style={inputStyle} /></div>
          <div><label style={labelStyle}>Starts</label><input required type="datetime-local" value={form.starts_at} onChange={e => setForm({ ...form, starts_at: e.target.value })} style={inputStyle} /></div>
          <div><label style={labelStyle}>Ends</label><input required type="datetime-local" value={form.ends_at} onChange={e => setForm({ ...form, ends_at: e.target.value })} style={inputStyle} /></div>
          <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}><button type="submit" disabled={submitting} style={{ padding: '0.625rem 1.5rem', background: '#0f766e', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}>{submitting ? 'Saving…' : 'Save'}</button></div>
        </form>
      )}

      {loading ? <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>Loading…</div>
        : (
          <div style={{ background: 'white', borderRadius: '14px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              {days.map(d => (
                <div key={d.toISOString()} style={{ padding: '0.75rem', textAlign: 'center', fontSize: '0.8125rem', fontWeight: 600, color: '#374151', borderRight: '1px solid #e2e8f0' }}>
                  <div>{d.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                  <div style={{ fontSize: '1.125rem', color: '#0f172a' }}>{d.getDate()}</div>
                </div>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', minHeight: '400px' }}>
              {days.map(d => {
                const dayStart = new Date(d); dayStart.setHours(0, 0, 0, 0)
                const dayEnd = new Date(d); dayEnd.setHours(23, 59, 59)
                const events = schedules.filter(s => {
                  const start = new Date(s.starts_at)
                  return start >= dayStart && start <= dayEnd
                })
                return (
                  <div key={d.toISOString()} style={{ padding: '0.5rem', borderRight: '1px solid #f1f5f9', minHeight: '400px' }}>
                    {events.map(e => (
                      <div key={e.id} style={{ background: `${e.color || EVENT_COLORS[e.event_type] || '#0f766e'}20`, borderLeft: `3px solid ${e.color || EVENT_COLORS[e.event_type] || '#0f766e'}`, padding: '0.5rem 0.625rem', borderRadius: '6px', marginBottom: '0.375rem', fontSize: '0.75rem' }}>
                        <div style={{ fontWeight: 600, color: '#0f172a' }}>{e.title}</div>
                        <div style={{ color: '#64748b', fontSize: '0.6875rem' }}>{new Date(e.starts_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {new Date(e.ends_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                        <div style={{ color: '#64748b', fontSize: '0.6875rem', marginTop: '0.125rem' }}>{e.users?.full_name}</div>
                      </div>
                    ))}
                  </div>
                )
              })}
            </div>
          </div>
        )}
    </div>
  )
}

const labelStyle: React.CSSProperties = { fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '0.25rem' }
const inputStyle: React.CSSProperties = { width: '100%', padding: '0.5625rem 0.875rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', boxSizing: 'border-box' }
const navBtn: React.CSSProperties = { padding: '0.5rem 0.875rem', borderRadius: '8px', border: '1px solid #e2e8f0', background: 'white', color: '#374151', fontSize: '0.875rem', cursor: 'pointer' }
