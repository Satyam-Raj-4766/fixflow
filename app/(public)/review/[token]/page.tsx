'use client'

import { useState, use } from 'react'
import toast from 'react-hot-toast'

export default function ReviewSubmitPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  const submit = async () => {
    if (!rating) { toast.error('Please pick a rating'); return }
    setSubmitting(true)
    const res = await fetch('/api/v1/reviews/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, rating, comment }),
    })
    const data = await res.json()
    if (res.ok) { setDone(true); toast.success('Thank you!') }
    else toast.error(data.error || 'Failed')
    setSubmitting(false)
  }

  return (
    <div style={{ padding: '3rem 1rem', maxWidth: '500px', margin: '0 auto', width: '100%' }}>
      <div style={{ background: 'white', borderRadius: '20px', padding: '2.5rem', textAlign: 'center', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
        {done ? (
          <>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🌟</div>
            <h1 style={{ fontSize: '1.5rem', color: '#0f172a', margin: '0 0 0.5rem' }}>Thank you!</h1>
            <p style={{ color: '#64748b' }}>Your feedback helps us improve.</p>
          </>
        ) : (
          <>
            <h1 style={{ fontSize: '1.5rem', color: '#0f172a', margin: '0 0 0.5rem' }}>How was your repair?</h1>
            <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1.5rem' }}>Your honest feedback helps us improve.</p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} type="button" onClick={() => setRating(n)} onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '2.5rem', color: (hover || rating) >= n ? '#f59e0b' : '#e2e8f0', transition: 'color 0.15s' }}>★</button>
              ))}
            </div>
            <textarea placeholder="Tell us more (optional)…" value={comment} onChange={e => setComment(e.target.value)} rows={4} style={{ width: '100%', padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.875rem', boxSizing: 'border-box', fontFamily: 'inherit', marginBottom: '1rem' }} />
            <button onClick={submit} disabled={submitting} style={{ width: '100%', padding: '0.875rem', background: 'linear-gradient(135deg, #0f766e, #14b8a6)', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 700, cursor: 'pointer', fontSize: '0.9375rem' }}>{submitting ? 'Submitting…' : 'Submit Review'}</button>
          </>
        )}
      </div>
    </div>
  )
}
