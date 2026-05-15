import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'
import { checkVerificationOTP } from '@/lib/twilio'

type RouteContext = { params: Promise<{ id: string }> }

export async function POST(req: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params
    const { code } = await req.json()
    if (!code) return NextResponse.json({ error: 'Code required' }, { status: 400 })

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { data: ticket } = await supabase
      .from('tickets')
      .select('id, customer_id, customers(phone)')
      .eq('id', id)
      .eq('tenant_id', profile.tenant_id)
      .single()

    if (!ticket) return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })

    const customer = ticket.customers as unknown as { phone: string | null } | null
    const phone = customer?.phone
    if (!phone) return NextResponse.json({ error: 'Customer phone not on file' }, { status: 400 })

    const result = await checkVerificationOTP(phone, code)
    if (!result.valid) {
      await supabase.from('ticket_activity_log').insert({
        ticket_id: id,
        actor_id: user.id,
        action: 'otp_failed',
        meta: { status: result.status },
      })
      return NextResponse.json({ valid: false, status: result.status }, { status: 400 })
    }

    // Mark as delivered
    const { data: updated, error: upErr } = await supabase
      .from('tickets')
      .update({ status: 'Delivered', delivered_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (upErr) throw upErr

    await supabase.from('ticket_activity_log').insert({
      ticket_id: id,
      actor_id: user.id,
      action: 'otp_verified',
      meta: { status: result.status },
    })

    return NextResponse.json({ valid: true, ticket: updated })
  } catch (err: unknown) {
    console.error('[OTP verify]', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
