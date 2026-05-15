import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

type RouteContext = { params: Promise<{ id: string }> }

export async function POST(req: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { data: lead } = await supabase
      .from('leads')
      .select('*')
      .eq('id', id)
      .eq('tenant_id', profile.tenant_id)
      .single()
    if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 })

    const body = await req.json().catch(() => ({}))
    const { device_brand, device_model, device_serial, problem, priority, estimated_cost } = body

    // Find or create customer
    let customerId: string | null = null
    if (lead.phone || lead.email) {
      const { data: existing } = await supabase
        .from('customers')
        .select('id')
        .eq('tenant_id', profile.tenant_id)
        .or(lead.phone ? `phone.eq.${lead.phone}` : `email.eq.${lead.email}`)
        .maybeSingle()
      if (existing) {
        customerId = existing.id
      } else {
        const { data: created } = await supabase
          .from('customers')
          .insert({
            tenant_id: profile.tenant_id,
            full_name: lead.full_name,
            phone: lead.phone || null,
            email: lead.email || null,
            notes: lead.notes || null,
          })
          .select('id')
          .single()
        customerId = created?.id || null
      }
    }

    // Create ticket
    const { data: ticket, error: ticketErr } = await supabase
      .from('tickets')
      .insert({
        tenant_id: profile.tenant_id,
        customer_id: customerId,
        device_brand: device_brand || null,
        device_model: device_model || null,
        device_serial: device_serial || null,
        problem: problem || lead.notes || 'Converted from lead',
        priority: priority || 'normal',
        estimated_cost: estimated_cost || null,
        status: 'Received',
        assigned_to: lead.assigned_to,
      })
      .select()
      .single()
    if (ticketErr) throw ticketErr

    // Mark lead as won and link to ticket
    await supabase
      .from('leads')
      .update({ stage: 'won', converted_ticket_id: ticket.id })
      .eq('id', id)

    return NextResponse.json({ ticket, customer_id: customerId }, { status: 201 })
  } catch (err: unknown) {
    console.error('[lead convert]', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
