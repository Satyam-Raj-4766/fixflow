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
    const userId = url.searchParams.get('user_id')
    const from = url.searchParams.get('from')
    const to = url.searchParams.get('to')

    let query = supabase
      .from('work_schedules')
      .select('*, users(id, full_name, avatar_url), tickets(id, ticket_number)')
      .eq('tenant_id', profile.tenant_id)
      .order('starts_at', { ascending: true })

    if (userId) query = query.eq('user_id', userId)
    if (from) query = query.gte('starts_at', from)
    if (to) query = query.lte('ends_at', to)

    const { data, error } = await query
    if (error) throw error
    return NextResponse.json({ schedules: data })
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
    const { user_id, title, description, starts_at, ends_at, related_ticket_id, event_type, color } = body
    if (!user_id || !title || !starts_at || !ends_at) {
      return NextResponse.json({ error: 'user_id, title, starts_at, ends_at required' }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('work_schedules')
      .insert({
        tenant_id: profile.tenant_id,
        user_id,
        title,
        description: description || null,
        starts_at,
        ends_at,
        related_ticket_id: related_ticket_id || null,
        event_type: event_type || 'work',
        color: color || '#0f766e',
      })
      .select()
      .single()
    if (error) throw error
    return NextResponse.json({ schedule: data }, { status: 201 })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
