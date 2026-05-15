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
    const assignee = url.searchParams.get('assignee')
    const mine = url.searchParams.get('mine')

    let query = supabase
      .from('tasks')
      .select('*, users!tasks_assigned_to_fkey(id, full_name, avatar_url), tickets(id, ticket_number), leads(id, full_name)')
      .eq('tenant_id', profile.tenant_id)
      .order('due_date', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false })

    if (status) query = query.eq('status', status)
    if (assignee) query = query.eq('assigned_to', assignee)
    if (mine === '1') query = query.eq('assigned_to', user.id)

    const { data, error } = await query
    if (error) throw error
    return NextResponse.json({ tasks: data })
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
    const { title, description, assigned_to, due_date, priority, related_ticket_id, related_lead_id } = body
    if (!title) return NextResponse.json({ error: 'title required' }, { status: 400 })

    const { data, error } = await supabase
      .from('tasks')
      .insert({
        tenant_id: profile.tenant_id,
        title,
        description: description || null,
        assigned_to: assigned_to || null,
        created_by: user.id,
        due_date: due_date || null,
        priority: priority || 'normal',
        related_ticket_id: related_ticket_id || null,
        related_lead_id: related_lead_id || null,
      })
      .select()
      .single()
    if (error) throw error
    return NextResponse.json({ task: data }, { status: 201 })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
