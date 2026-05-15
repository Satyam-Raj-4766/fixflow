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
    const invoiceId = url.searchParams.get('invoice_id')

    let query = supabase
      .from('payments')
      .select('*, invoices!inner(id, invoice_number, tenant_id, customers(full_name)), users(full_name)')
      .eq('invoices.tenant_id', profile.tenant_id)
      .order('created_at', { ascending: false })

    if (invoiceId) query = query.eq('invoice_id', invoiceId)

    const { data, error } = await query
    if (error) throw error

    return NextResponse.json({ payments: data })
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

    const { invoice_id, amount, method, reference } = await req.json()
    if (!invoice_id || !amount) return NextResponse.json({ error: 'invoice_id and amount required' }, { status: 400 })

    const { data: invoice, error: invErr } = await supabase
      .from('invoices')
      .select('id, total, tenant_id')
      .eq('id', invoice_id)
      .eq('tenant_id', profile.tenant_id)
      .single()
    if (invErr || !invoice) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })

    const { data: payment, error } = await supabase
      .from('payments')
      .insert({
        invoice_id,
        amount,
        method: method || 'cash',
        reference: reference || null,
        received_by: user.id,
      })
      .select()
      .single()
    if (error) throw error

    // Recalculate invoice status based on cumulative payments
    const { data: allPayments } = await supabase
      .from('payments')
      .select('amount')
      .eq('invoice_id', invoice_id)
    const paid = (allPayments || []).reduce((sum, p) => sum + Number(p.amount), 0)
    const newStatus = paid >= Number(invoice.total) ? 'paid' : paid > 0 ? 'partially_paid' : 'sent'

    await supabase.from('invoices').update({ status: newStatus }).eq('id', invoice_id)

    return NextResponse.json({ payment, invoice_status: newStatus }, { status: 201 })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
