'use client'

import { useEffect, useState, useCallback } from 'react'
import toast from 'react-hot-toast'

interface Task {
  id: string
  title: string
  description: string | null
  status: string
  priority: string
  due_date: string | null
  users: { id: string; full_name: string | null; avatar_url: string | null } | null
  tickets: { id: string; ticket_number: string } | null
}

const COLS: { id: string; label: string; color: string }[] = [
  { id: 'todo', label: 'To Do', color: '#6b7280' },
  { id: 'in_progress', label: 'In Progress', color: '#3b82f6' },
  { id: 'done', label: 'Done', color: '#10b981' },
]
const PRIO_COLOR: Record<string, string> = { low: '#16a34a', normal: '#0284c7', high: '#ea580c', urgent: '#dc2626' }

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ title: '', description: '', priority: 'normal', due_date: '' })
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [filterMine, setFilterMine] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await fetch(`/api/v1/tasks${filterMine ? '?mine=1' : ''}`)
    const data = await res.json()
    setTasks(data.tasks || [])
    setLoading(false)
  }, [filterMine])

  useEffect(() => { load() }, [load])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    const res = await fetch('/api/v1/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, due_date: form.due_date || null }),
    })
    if (res.ok) {
      toast.success('Task created')
      setForm({ title: '', description: '', priority: 'normal', due_date: '' })
      setShowForm(false)
      load()
    } else toast.error('Failed')
    setSubmitting(false)
  }

  const updateStatus = async (id: string, status: string) => {
    await fetch(`/api/v1/tasks/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    load()
  }

  const del = async (id: string) => {
    if (!confirm('Delete this task?')) return
    const res = await fetch(`/api/v1/tasks/${id}`, { method: 'DELETE' })
    if (res.ok) { toast.success('Deleted'); load() }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.25rem' }}>Tasks</h1>
          <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>{tasks.length} task{tasks.length !== 1 ? 's' : ''}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => setFilterMine(!filterMine)} style={{ padding: '0.625rem 1rem', borderRadius: '8px', border: '1px solid #e2e8f0', background: filterMine ? '#0f766e' : 'white', color: filterMine ? 'white' : '#374151', fontSize: '0.875rem', cursor: 'pointer' }}>
            {filterMine ? '✓ Mine' : 'All Tasks'}
          </button>
          <button onClick={() => setShowForm(!showForm)} style={{ padding: '0.625rem 1.25rem', background: 'linear-gradient(135deg, #0f766e, #14b8a6)', color: 'white', border: 'none', borderRadius: '10px', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer' }}>
            {showForm ? 'Cancel' : '+ New Task'}
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={submit} style={{ background: 'white', borderRadius: '14px', padding: '1.25rem', border: '1px solid #e2e8f0', marginBottom: '1rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.875rem' }}>
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={labelStyle}>Title</label>
            <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} style={inputStyle} />
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={labelStyle}>Description</label>
            <textarea rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} style={{ ...inputStyle, fontFamily: 'inherit' }} />
          </div>
          <div>
            <label style={labelStyle}>Priority</label>
            <select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })} style={{ ...inputStyle, background: 'white' }}>
              <option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option>
            </select>
          </div>
          <div>
            <label style={labelStyle}>Due Date</label>
            <input type="datetime-local" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} style={inputStyle} />
          </div>
          <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" disabled={submitting} style={{ padding: '0.625rem 1.5rem', background: '#0f766e', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>{submitting ? 'Saving…' : 'Create'}</button>
          </div>
        </form>
      )}

      {loading ? <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>Loading…</div>
        : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
            {COLS.map(col => {
              const colTasks = tasks.filter(t => t.status === col.id)
              return (
                <div key={col.id} style={{ background: '#f8fafc', borderRadius: '14px', padding: '1rem', minHeight: '300px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.875rem' }}>
                    <h3 style={{ fontSize: '0.875rem', fontWeight: 700, color: col.color, margin: 0, textTransform: 'uppercase' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: col.color, display: 'inline-block', marginRight: '0.5rem' }} />
                      {col.label}
                    </h3>
                    <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{colTasks.length}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                    {colTasks.map(t => (
                      <div key={t.id} style={{ background: 'white', borderRadius: '10px', padding: '0.875rem', border: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                          <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0f172a' }}>{t.title}</span>
                          <span style={{ ...prioBadge, background: `${PRIO_COLOR[t.priority]}18`, color: PRIO_COLOR[t.priority] }}>{t.priority}</span>
                        </div>
                        {t.description && <p style={{ fontSize: '0.8125rem', color: '#64748b', margin: '0 0 0.5rem', lineHeight: 1.4 }}>{t.description}</p>}
                        {t.due_date && <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '0.5rem' }}>Due {new Date(t.due_date).toLocaleDateString()}</div>}
                        <div style={{ display: 'flex', gap: '0.375rem' }}>
                          {COLS.filter(c => c.id !== col.id).map(c => (
                            <button key={c.id} onClick={() => updateStatus(t.id, c.id)} style={{ padding: '0.25rem 0.5rem', fontSize: '0.6875rem', borderRadius: '4px', border: `1px solid ${c.color}40`, background: `${c.color}10`, color: c.color, cursor: 'pointer' }}>→ {c.label}</button>
                          ))}
                          <button onClick={() => del(t.id)} style={{ padding: '0.25rem 0.5rem', fontSize: '0.6875rem', borderRadius: '4px', border: '1px solid #fca5a5', background: '#fef2f2', color: '#dc2626', cursor: 'pointer', marginLeft: 'auto' }}>✕</button>
                        </div>
                      </div>
                    ))}
                    {colTasks.length === 0 && <div style={{ padding: '1rem', textAlign: 'center', color: '#cbd5e1', fontSize: '0.8125rem' }}>No tasks</div>}
                  </div>
                </div>
              )
            })}
          </div>
        )}
    </div>
  )
}

const labelStyle: React.CSSProperties = { fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '0.25rem' }
const inputStyle: React.CSSProperties = { width: '100%', padding: '0.5625rem 0.875rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', boxSizing: 'border-box' }
const prioBadge: React.CSSProperties = { padding: '0.125rem 0.5rem', borderRadius: '4px', fontSize: '0.6875rem', fontWeight: 600, textTransform: 'capitalize' }
