import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const url = new URL(req.url)
    const status = url.searchParams.get('status')
    const agent = url.searchParams.get('agent')

    let query = supabase
      .from('pickup_jobs')
      .select('*, customers(id, full_name, phone), users(id, full_name), tickets(id, ticket_number)')
      .eq('tenant_id', profile.tenant_id)
      .order('scheduled_at', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false })

    if (status) query = query.eq('status', status)
    if (agent) query = query.eq('assigned_agent_id', agent)

    const { data, error } = await query
    if (error) throw error
    return NextResponse.json({ jobs: data })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await req.json()
    const { job_type, customer_id, ticket_id, address, contact_phone, scheduled_at, assigned_agent_id, notes } = body
    if (!address) return NextResponse.json({ error: 'address required' }, { status: 400 })

    const { data, error } = await supabase
      .from('pickup_jobs')
      .insert({
        tenant_id: profile.tenant_id,
        job_type: job_type || 'pickup',
        customer_id: customer_id || null,
        ticket_id: ticket_id || null,
        address,
        contact_phone: contact_phone || null,
        scheduled_at: scheduled_at || null,
        assigned_agent_id: assigned_agent_id || null,
        notes: notes || null,
        status: assigned_agent_id ? 'assigned' : 'requested',
      })
      .select()
      .single()
    if (error) throw error
    return NextResponse.json({ job: data }, { status: 201 })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
