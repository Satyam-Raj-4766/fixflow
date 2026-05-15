import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function GET(_req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id, role').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const tenantId = profile.tenant_id
    const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()

    const [tk, inv, exp, lo, rev, tk30] = await Promise.all([
      supabase.from('tickets').select('id, status, priority, created_at, delivered_at').eq('tenant_id', tenantId),
      supabase.from('invoices').select('total, status, created_at').eq('tenant_id', tenantId),
      supabase.from('expenses').select('amount, expense_date').eq('tenant_id', tenantId),
      supabase.from('inventory_items').select('id, name, quantity, min_quantity').eq('tenant_id', tenantId),
      supabase.from('reviews').select('rating').eq('tenant_id', tenantId),
      supabase.from('tickets').select('id, created_at, delivered_at, status').eq('tenant_id', tenantId).gte('created_at', monthAgo),
    ])

    const tickets = tk.data || []
    const invoices = inv.data || []
    const expenses = exp.data || []
    const inventory = lo.data || []
    const reviews = rev.data || []
    const tickets30 = tk30.data || []

    const openTickets = tickets.filter(t => !['Delivered', 'Closed'].includes(t.status)).length
    const urgentOpen = tickets.filter(t => t.priority === 'urgent' && !['Delivered', 'Closed'].includes(t.status)).length
    const revenuePaid = invoices.filter(i => i.status === 'paid').reduce((s, i) => s + Number(i.total || 0), 0)
    const revenuePending = invoices.filter(i => ['sent', 'partially_paid'].includes(i.status)).reduce((s, i) => s + Number(i.total || 0), 0)
    const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount || 0), 0)
    const profit = revenuePaid - totalExpenses

    const lowStock = inventory.filter(i => (i.quantity || 0) <= (i.min_quantity || 0)).map(i => ({ id: i.id, name: i.name, quantity: i.quantity, min_quantity: i.min_quantity }))

    const avgRating = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0

    // Average repair time (Delivered) in days
    const closedWithTime = tickets.filter(t => t.delivered_at).map(t => (new Date(t.delivered_at!).getTime() - new Date(t.created_at).getTime()) / 86400000)
    const avgRepairDays = closedWithTime.length ? closedWithTime.reduce((s, n) => s + n, 0) / closedWithTime.length : 0

    // Status breakdown
    const statusBreakdown: Record<string, number> = {}
    tickets.forEach(t => { statusBreakdown[t.status] = (statusBreakdown[t.status] || 0) + 1 })

    // Tickets created per day for last 30 days
    const dayMap: Record<string, number> = {}
    tickets30.forEach(t => {
      const d = new Date(t.created_at).toISOString().slice(0, 10)
      dayMap[d] = (dayMap[d] || 0) + 1
    })

    return NextResponse.json({
      kpis: {
        open_tickets: openTickets,
        urgent_open: urgentOpen,
        total_tickets: tickets.length,
        revenue_paid: revenuePaid,
        revenue_pending: revenuePending,
        total_expenses: totalExpenses,
        profit,
        avg_repair_days: Number(avgRepairDays.toFixed(2)),
        avg_rating: Number(avgRating.toFixed(2)),
        review_count: reviews.length,
      },
      low_stock: lowStock,
      status_breakdown: statusBreakdown,
      tickets_30day: dayMap,
    })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
