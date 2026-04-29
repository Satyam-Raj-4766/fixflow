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

    // Verify ticket belongs to tenant
    const { data: ticket } = await supabase.from('tickets').select('id').eq('id', id).eq('tenant_id', profile.tenant_id).single()
    if (!ticket) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const { body, is_private } = await req.json()
    if (!body) return NextResponse.json({ error: 'body required' }, { status: 400 })

    const { data, error } = await supabase
      .from('ticket_comments')
      .insert({ ticket_id: id, author_id: user.id, body, is_private: is_private ?? false })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ comment: data }, { status: 201 })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
