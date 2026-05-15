import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id, role').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    if (!['owner', 'manager'].includes(profile.role)) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 })
    }

    const url = new URL(req.url)
    const from = url.searchParams.get('from') || new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10)
    const to = url.searchParams.get('to') || new Date().toISOString().slice(0, 10)

    const [invRes, posRes, expRes] = await Promise.all([
      supabase.from('invoices').select('total, status, created_at, payments(amount, created_at, method)').eq('tenant_id', profile.tenant_id).gte('created_at', from).lte('created_at', to + 'T23:59:59'),
      supabase.from('pos_sales').select('total, payment_method, created_at').eq('tenant_id', profile.tenant_id).gte('created_at', from).lte('created_at', to + 'T23:59:59'),
      supabase.from('expenses').select('amount, expense_date, category').eq('tenant_id', profile.tenant_id).gte('expense_date', from).lte('expense_date', to),
    ])

    const invoices = invRes.data || []
    const posSales = posRes.data || []
    const expenses = expRes.data || []

    const invoiceRevenue = invoices.filter(i => i.status === 'paid').reduce((s, i) => s + Number(i.total || 0), 0)
    const posRevenue = posSales.reduce((s, p) => s + Number(p.total || 0), 0)
    const totalRevenue = invoiceRevenue + posRevenue
    const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0)

    // Revenue by day
    const dayMap: Record<string, { invoice: number; pos: number; expenses: number }> = {}
    invoices.forEach(i => {
      const d = new Date(i.created_at).toISOString().slice(0, 10)
      if (!dayMap[d]) dayMap[d] = { invoice: 0, pos: 0, expenses: 0 }
      if (i.status === 'paid') dayMap[d].invoice += Number(i.total || 0)
    })
    posSales.forEach(p => {
      const d = new Date(p.created_at).toISOString().slice(0, 10)
      if (!dayMap[d]) dayMap[d] = { invoice: 0, pos: 0, expenses: 0 }
      dayMap[d].pos += Number(p.total || 0)
    })
    expenses.forEach(e => {
      const d = e.expense_date
      if (!dayMap[d]) dayMap[d] = { invoice: 0, pos: 0, expenses: 0 }
      dayMap[d].expenses += Number(e.amount || 0)
    })

    // Expense by category
    const expenseByCategory: Record<string, number> = {}
    expenses.forEach(e => {
      expenseByCategory[e.category] = (expenseByCategory[e.category] || 0) + Number(e.amount || 0)
    })

    return NextResponse.json({
      from,
      to,
      total_revenue: totalRevenue,
      invoice_revenue: invoiceRevenue,
      pos_revenue: posRevenue,
      total_expenses: totalExpenses,
      profit: totalRevenue - totalExpenses,
      day_breakdown: dayMap,
      expense_by_category: expenseByCategory,
    })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
