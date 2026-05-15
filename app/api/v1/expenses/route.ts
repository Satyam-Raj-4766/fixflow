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
    const category = url.searchParams.get('category')
    const from = url.searchParams.get('from')
    const to = url.searchParams.get('to')

    let query = supabase
      .from('expenses')
      .select('*, users!expenses_paid_by_fkey(full_name)', { count: 'exact' })
      .eq('tenant_id', profile.tenant_id)
      .order('expense_date', { ascending: false })

    if (category) query = query.eq('category', category)
    if (from) query = query.gte('expense_date', from)
    if (to) query = query.lte('expense_date', to)

    const { data, error, count } = await query
    if (error) throw error
    const total = (data || []).reduce((s, e) => s + Number(e.amount || 0), 0)
    return NextResponse.json({ expenses: data, count, total })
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
    const { category, description, amount, expense_date, receipt_path, purchase_order_id, notes } = body
    if (!amount) return NextResponse.json({ error: 'amount required' }, { status: 400 })

    const { data, error } = await supabase
      .from('expenses')
      .insert({
        tenant_id: profile.tenant_id,
        category: category || 'other',
        description: description || null,
        amount,
        expense_date: expense_date || new Date().toISOString().slice(0, 10),
        receipt_path: receipt_path || null,
        purchase_order_id: purchase_order_id || null,
        paid_by: user.id,
        notes: notes || null,
      })
      .select()
      .single()
    if (error) throw error
    return NextResponse.json({ expense: data }, { status: 201 })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
