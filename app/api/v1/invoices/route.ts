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
    const page = parseInt(url.searchParams.get('page') || '1')
    const pageSize = parseInt(url.searchParams.get('pageSize') || '25')

    const { data, error, count } = await supabase
      .from('invoices')
      .select('*, customers(id, full_name), tickets(id, ticket_number)', { count: 'exact' })
      .eq('tenant_id', profile.tenant_id)
      .order('created_at', { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1)

    if (error) throw error

    return NextResponse.json({ invoices: data, total: count, page, pageSize })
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

    const { ticket_id, customer_id, subtotal, discount, tax, due_date } = await req.json()

    // Generate invoice number
    const { count } = await supabase
      .from('invoices')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', profile.tenant_id)

    const invoiceNumber = `INV-${String((count || 0) + 1).padStart(5, '0')}`
    const total = (subtotal || 0) - (discount || 0) + (tax || 0)

    const { data, error } = await supabase
      .from('invoices')
      .insert({
        tenant_id: profile.tenant_id,
        ticket_id: ticket_id || null,
        customer_id: customer_id || null,
        invoice_number: invoiceNumber,
        subtotal: subtotal || 0,
        discount: discount || 0,
        tax: tax || 0,
        total,
        due_date: due_date || null,
        status: 'draft',
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ invoice: data }, { status: 201 })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
