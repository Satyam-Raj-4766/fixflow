import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'
import { notifyQuotation } from '@/lib/notifications'

interface QuotationItemInput {
  description: string
  quantity?: number
  unit_price?: number
}

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const url = new URL(req.url)
    const status = url.searchParams.get('status')
    const ticketId = url.searchParams.get('ticket_id')

    let query = supabase
      .from('quotations')
      .select('*, customers(id, full_name), tickets(id, ticket_number), quotation_items(*)')
      .eq('tenant_id', profile.tenant_id)
      .order('created_at', { ascending: false })

    if (status) query = query.eq('status', status)
    if (ticketId) query = query.eq('ticket_id', ticketId)

    const { data, error } = await query
    if (error) throw error
    return NextResponse.json({ quotations: data })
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
    const { ticket_id, customer_id, items, discount, tax, expires_at, notes, send } = body

    const lineItems = ((items || []) as QuotationItemInput[]).map(it => ({
      description: it.description,
      quantity: it.quantity ?? 1,
      unit_price: it.unit_price ?? 0,
      total: (it.quantity ?? 1) * (it.unit_price ?? 0),
    }))
    const subtotal = lineItems.reduce((s, l) => s + l.total, 0)
    const total = subtotal - (discount || 0) + (tax || 0)

    const { data: quotation, error } = await supabase
      .from('quotations')
      .insert({
        tenant_id: profile.tenant_id,
        ticket_id: ticket_id || null,
        customer_id: customer_id || null,
        subtotal,
        discount: discount || 0,
        tax: tax || 0,
        total,
        notes: notes || null,
        expires_at: expires_at || null,
        status: send ? 'sent' : 'draft',
      })
      .select()
      .single()
    if (error) throw error

    if (lineItems.length > 0) {
      await supabase.from('quotation_items').insert(
        lineItems.map(li => ({ ...li, quotation_id: quotation.id }))
      )
    }

    if (send && quotation.customer_id) {
      notifyQuotation({
        tenantId: profile.tenant_id,
        quotationId: quotation.id,
        quotationNumber: quotation.quotation_number,
        customerId: quotation.customer_id,
        total: quotation.total,
        publicToken: quotation.public_token,
      }).catch(e => console.error('[notifyQuotation]', e))
    }

    return NextResponse.json({ quotation }, { status: 201 })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
