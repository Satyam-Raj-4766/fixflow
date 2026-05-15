import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  try {
    const { token, rating, comment } = await req.json()
    if (!token || !rating) return NextResponse.json({ error: 'token and rating required' }, { status: 400 })
    if (rating < 1 || rating > 5) return NextResponse.json({ error: 'rating must be 1-5' }, { status: 400 })

    const admin = createServiceClient()
    const { data: ticket } = await admin
      .from('tickets')
      .select('id, tenant_id, customer_id')
      .eq('customer_portal_token', token)
      .single()
    if (!ticket) return NextResponse.json({ error: 'Invalid review link' }, { status: 404 })

    // Prevent duplicate review per ticket
    const { data: existing } = await admin
      .from('reviews')
      .select('id')
      .eq('ticket_id', ticket.id)
      .maybeSingle()
    if (existing) return NextResponse.json({ error: 'Review already submitted' }, { status: 409 })

    const { data, error } = await admin
      .from('reviews')
      .insert({
        tenant_id: ticket.tenant_id,
        ticket_id: ticket.id,
        customer_id: ticket.customer_id,
        rating,
        comment: comment || null,
        submitted_via: 'portal',
      })
      .select()
      .single()
    if (error) throw error
    return NextResponse.json({ review: data }, { status: 201 })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
