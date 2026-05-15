import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

type RouteContext = { params: Promise<{ id: string }> }

export async function POST(_req: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { data: src, error: srcErr } = await supabase
      .from('tickets')
      .select('*')
      .eq('id', id)
      .eq('tenant_id', profile.tenant_id)
      .single()

    if (srcErr || !src) return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })

    const { id: _omit, ticket_number: _omit2, customer_portal_token: _omit3, delivered_at: _omit4, delivery_otp: _omit5, created_at: _omit6, ...rest } = src
    void _omit; void _omit2; void _omit3; void _omit4; void _omit5; void _omit6

    const { data: cloned, error } = await supabase
      .from('tickets')
      .insert({
        ...rest,
        status: 'Received',
        cloned_from: id,
      })
      .select()
      .single()

    if (error) throw error
    return NextResponse.json({ ticket: cloned }, { status: 201 })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
