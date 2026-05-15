'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface Review {
  id: string
  rating: number
  comment: string | null
  submitted_via: string
  created_at: string
  customers: { id: string; full_name: string } | null
  tickets: { id: string; ticket_number: string; device_brand: string | null; device_model: string | null } | null
}

function stars(n: number) {
  return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n)
}

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([])
  const [avg, setAvg] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/v1/reviews').then(r => r.json()).then(d => {
      setReviews(d.reviews || [])
      setAvg(d.avg_rating || 0)
      setLoading(false)
    })
  }, [])

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.25rem' }}>Customer Reviews</h1>
        <p style={{ color: '#64748b', fontSize: '0.875rem', margin: 0 }}>
          {reviews.length} review{reviews.length !== 1 ? 's' : ''} · Average <span style={{ color: '#f59e0b' }}>{stars(Math.round(avg))}</span> ({avg.toFixed(2)})
        </p>
      </div>

      {loading ? <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>Loading…</div>
        : reviews.length === 0 ? <div style={{ padding: '3rem', background: 'white', borderRadius: '14px', textAlign: 'center', color: '#94a3b8', border: '1px solid #e2e8f0' }}>No reviews yet. They&apos;ll appear here once customers submit feedback after delivery.</div>
        : <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {reviews.map(r => (
              <div key={r.id} style={{ background: 'white', borderRadius: '14px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                  <div>
                    <div style={{ fontSize: '1.125rem', color: '#f59e0b', letterSpacing: '2px' }}>{stars(r.rating)}</div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#0f172a', marginTop: '0.25rem' }}>{r.customers?.full_name || 'Anonymous'}</div>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{new Date(r.created_at).toLocaleDateString()}</div>
                </div>
                {r.comment && <p style={{ fontSize: '0.875rem', color: '#374151', margin: '0.625rem 0', lineHeight: 1.6 }}>&ldquo;{r.comment}&rdquo;</p>}
                {r.tickets && <Link href={`/tickets/${r.tickets.id}`} style={{ fontSize: '0.8125rem', color: '#0f766e', textDecoration: 'none' }}>Ticket {r.tickets.ticket_number} — {r.tickets.device_brand} {r.tickets.device_model}</Link>}
              </div>
            ))}
          </div>
      }
    </div>
  )
}
