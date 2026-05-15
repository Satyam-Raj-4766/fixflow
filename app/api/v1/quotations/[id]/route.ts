import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'
import { notifyQuotation } from '@/lib/notifications'

type RouteContext = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { data, error } = await supabase
      .from('quotations')
      .select('*, customers(id, full_name, phone, email), tickets(id, ticket_number), quotation_items(*)')
      .eq('id', id)
      .eq('tenant_id', profile.tenant_id)
      .single()
    if (error || !data) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ quotation: data })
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
    const allowed = ['status', 'expires_at', 'notes', 'discount', 'tax', 'subtotal', 'total']
    const updates: Record<string, unknown> = {}
    for (const f of allowed) if (f in body) updates[f] = body[f]

    const { data, error } = await supabase
      .from('quotations')
      .update(updates)
      .eq('id', id)
      .eq('tenant_id', profile.tenant_id)
      .select()
      .single()
    if (error) throw error

    if (body.send_now && data.customer_id) {
      notifyQuotation({
        tenantId: profile.tenant_id,
        quotationId: data.id,
        quotationNumber: data.quotation_number,
        customerId: data.customer_id,
        total: data.total,
        publicToken: data.public_token,
      }).catch(e => console.error('[notifyQuotation]', e))
      await supabase.from('quotations').update({ status: 'sent' }).eq('id', id)
    }

    return NextResponse.json({ quotation: data })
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

    const { error } = await supabase.from('quotations').delete().eq('id', id).eq('tenant_id', profile.tenant_id)
    if (error) throw error
    return NextResponse.json({ success: true })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
