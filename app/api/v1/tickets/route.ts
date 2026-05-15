import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'
import { notifyTicketCreated } from '@/lib/notifications'

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Profile not found' }, { status: 403 })

    const url = new URL(req.url)
    const status = url.searchParams.get('status')
    const priority = url.searchParams.get('priority')
    const search = url.searchParams.get('search')
    const ticketType = url.searchParams.get('type')
    const page = parseInt(url.searchParams.get('page') || '1')
    const pageSize = parseInt(url.searchParams.get('pageSize') || '25')

    let query = supabase
      .from('tickets')
      .select('*, customers(id, full_name, phone), users!tickets_assigned_to_fkey(id, full_name)', { count: 'exact' })
      .eq('tenant_id', profile.tenant_id)
      .order('created_at', { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1)

    if (status) query = query.eq('status', status)
    if (priority) query = query.eq('priority', priority)
    if (ticketType) query = query.eq('ticket_type', ticketType)
    if (search) query = query.or(`ticket_number.ilike.%${search}%,problem.ilike.%${search}%,device_brand.ilike.%${search}%,device_model.ilike.%${search}%`)

    const { data, error, count } = await query
    if (error) throw error

    return NextResponse.json({ tickets: data, total: count, page, pageSize })
  } catch (err: unknown) {
    console.error('[GET /api/v1/tickets]', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Profile not found' }, { status: 403 })

    const body = await req.json()
    const {
      customer_id, device_brand, device_model, device_serial,
      problem, condition_notes, priority, estimated_cost,
      assigned_to, expected_date, ticket_type,
      storage_device_type, storage_capacity_gb, failure_mode,
    } = body

    if (!problem) return NextResponse.json({ error: 'Problem description is required' }, { status: 400 })

    const { data, error } = await supabase
      .from('tickets')
      .insert({
        tenant_id: profile.tenant_id,
        customer_id: customer_id || null,
        device_brand: device_brand || null,
        device_model: device_model || null,
        device_serial: device_serial || null,
        problem,
        condition_notes: condition_notes || null,
        priority: priority || 'normal',
        estimated_cost: estimated_cost || null,
        assigned_to: assigned_to || null,
        expected_date: expected_date || null,
        ticket_type: ticket_type || 'repair',
        storage_device_type: storage_device_type || null,
        storage_capacity_gb: storage_capacity_gb || null,
        failure_mode: failure_mode || null,
        status: 'Received',
      })
      .select()
      .single()

    if (error) throw error

    // Fire-and-forget customer notification
    if (data.customer_id) {
      notifyTicketCreated({
        tenantId: profile.tenant_id,
        ticketId: data.id,
        ticketNumber: data.ticket_number,
        customerId: data.customer_id,
        portalToken: data.customer_portal_token,
      }).catch(e => console.error('[notifyTicketCreated]', e))
    }

    return NextResponse.json({ ticket: data }, { status: 201 })
  } catch (err: unknown) {
    console.error('[POST /api/v1/tickets]', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
