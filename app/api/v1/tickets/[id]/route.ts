import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'
import { notifyTicketStatusChange, notifyReviewRequest } from '@/lib/notifications'

type RouteContext = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { data: ticket, error } = await supabase
      .from('tickets')
      .select(`
        *,
        customers(id, full_name, phone, email, address),
        users!tickets_assigned_to_fkey(id, full_name, role),
        ticket_parts(*),
        ticket_images(*, users!ticket_images_taken_by_fkey(full_name)),
        ticket_comments(*, users!ticket_comments_author_id_fkey(id, full_name, avatar_url)),
        ticket_activity_log(*, users!ticket_activity_log_actor_id_fkey(id, full_name)),
        suppliers(id, name, phone, email)
      `)
      .eq('id', id)
      .eq('tenant_id', profile.tenant_id)
      .single()

    if (error || !ticket) return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })

    return NextResponse.json({ ticket })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await req.json()
    const allowedFields = [
      'status', 'priority', 'assigned_to', 'device_brand', 'device_model',
      'device_serial', 'problem', 'condition_notes', 'estimated_cost',
      'expected_date', 'is_outsourced', 'outsource_vendor_id', 'ticket_type',
      'storage_device_type', 'storage_capacity_gb', 'failure_mode',
      'recovery_success_pct', 'recovered_data_path',
    ]
    const updates: Record<string, unknown> = {}
    for (const field of allowedFields) {
      if (field in body) updates[field] = body[field]
    }
    if (updates.status === 'Delivered') {
      updates.delivered_at = new Date().toISOString()
    }

    // Fetch the previous status to detect change
    const { data: before } = await supabase
      .from('tickets')
      .select('status, customer_id, customer_portal_token, ticket_number, tenant_id')
      .eq('id', id)
      .eq('tenant_id', profile.tenant_id)
      .single()

    const { data, error } = await supabase
      .from('tickets')
      .update(updates)
      .eq('id', id)
      .eq('tenant_id', profile.tenant_id)
      .select()
      .single()

    if (error) throw error

    // Fire-and-forget notifications on status change
    if (before && updates.status && before.status !== updates.status && data.customer_id) {
      notifyTicketStatusChange({
        tenantId: profile.tenant_id,
        ticketId: data.id,
        ticketNumber: data.ticket_number,
        newStatus: String(updates.status),
        customerId: data.customer_id,
        portalToken: data.customer_portal_token,
      }).catch(e => console.error('[notifyTicketStatusChange]', e))

      // On Delivered, request a review (using ticket portal token as the public review token)
      if (updates.status === 'Delivered' && data.customer_portal_token) {
        notifyReviewRequest({
          tenantId: profile.tenant_id,
          ticketId: data.id,
          ticketNumber: data.ticket_number,
          customerId: data.customer_id,
          publicToken: data.customer_portal_token,
        }).catch(e => console.error('[notifyReviewRequest]', e))
      }
    }

    return NextResponse.json({ ticket: data })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id, role').eq('id', user.id).single()
    if (!profile || !['owner', 'manager'].includes(profile.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { error } = await supabase.from('tickets').delete().eq('id', id).eq('tenant_id', profile.tenant_id)
    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
