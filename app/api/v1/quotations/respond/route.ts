import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  try {
    const { token, decision, note } = await req.json()
    if (!token || !decision) return NextResponse.json({ error: 'token and decision required' }, { status: 400 })
    if (!['approve', 'reject'].includes(decision)) {
      return NextResponse.json({ error: 'decision must be "approve" or "reject"' }, { status: 400 })
    }

    const admin = createServiceClient()
    const { data: quotation } = await admin
      .from('quotations')
      .select('*')
      .eq('public_token', token)
      .single()
    if (!quotation) return NextResponse.json({ error: 'Invalid link' }, { status: 404 })

    if (quotation.expires_at && new Date(quotation.expires_at) < new Date()) {
      return NextResponse.json({ error: 'Quotation has expired' }, { status: 410 })
    }
    if (['approved', 'rejected'].includes(quotation.status)) {
      return NextResponse.json({ error: 'Already responded' }, { status: 409 })
    }

    const now = new Date().toISOString()
    const updates: Record<string, unknown> = {
      status: decision === 'approve' ? 'approved' : 'rejected',
      response_note: note || null,
    }
    if (decision === 'approve') updates.approved_at = now
    else updates.rejected_at = now

    const { data, error } = await admin
      .from('quotations')
      .update(updates)
      .eq('id', quotation.id)
      .select()
      .single()
    if (error) throw error

    if (quotation.ticket_id) {
      await admin.from('ticket_activity_log').insert({
        ticket_id: quotation.ticket_id,
        action: decision === 'approve' ? 'quotation_approved' : 'quotation_rejected',
        meta: { quotation_id: quotation.id, note: note || null },
      })
    }

    return NextResponse.json({ quotation: data })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url)
    const token = url.searchParams.get('token')
    if (!token) return NextResponse.json({ error: 'token required' }, { status: 400 })

    const admin = createServiceClient()
    const { data, error } = await admin
      .from('quotations')
      .select('id, quotation_number, subtotal, discount, tax, total, status, expires_at, notes, response_note, tenants(name, logo_url, phone, email), customers(full_name), tickets(ticket_number, device_brand, device_model), quotation_items(*)')
      .eq('public_token', token)
      .single()
    if (error || !data) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ quotation: data })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
