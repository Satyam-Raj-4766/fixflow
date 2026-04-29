import { createClient } from '@/lib/supabase'
import Link from 'next/link'

export const metadata = { title: 'Dashboard — FixFlow' }

async function getStats(tenantId: string) {
  const supabase = await createClient()
  const [ticketRes, customerRes, invoiceRes, inventoryRes] = await Promise.all([
    supabase.from('tickets').select('id, status, priority, created_at').eq('tenant_id', tenantId),
    supabase.from('customers').select('id', { count: 'exact', head: true }).eq('tenant_id', tenantId),
    supabase.from('invoices').select('total, status').eq('tenant_id', tenantId),
    supabase.from('inventory_items').select('id, quantity, min_quantity').eq('tenant_id', tenantId),
  ])

  const tickets = ticketRes.data || []
  const openTickets = tickets.filter(t => !['Delivered', 'Closed'].includes(t.status))
  const urgentTickets = tickets.filter(t => t.priority === 'urgent' && !['Delivered', 'Closed'].includes(t.status))
  const invoices = invoiceRes.data || []
  const revenue = invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + (i.total || 0), 0)
  const pendingInvoices = invoices.filter(i => ['draft', 'sent', 'partially_paid'].includes(i.status))
  const inventory = inventoryRes.data || []
  const lowStock = inventory.filter(i => i.quantity <= i.min_quantity)

  // Status breakdown
  const statusBreakdown: Record<string, number> = {}
  tickets.forEach(t => { statusBreakdown[t.status] = (statusBreakdown[t.status] || 0) + 1 })

  return {
    openTickets: openTickets.length,
    totalTickets: tickets.length,
    urgentTickets: urgentTickets.length,
    totalCustomers: customerRes.count || 0,
    revenue,
    pendingInvoicesCount: pendingInvoices.length,
    lowStockCount: lowStock.length,
    statusBreakdown,
  }
}

const statusColors: Record<string, string> = {
  'Received': '#6b7280',
  'Diagnosed': '#3b82f6',
  'Waiting for Parts': '#f59e0b',
  'In Repair': '#8b5cf6',
  'Quality Check': '#ec4899',
  'Ready for Delivery': '#10b981',
  'Delivered': '#047857',
  'Closed': '#1f2937',
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('users').select('tenant_id, full_name').eq('id', user!.id).single()

  const stats = await getStats(profile!.tenant_id)

  const kpis = [
    {
      id: 'open-tickets',
      label: 'Open Tickets',
      value: stats.openTickets,
      sub: `${stats.totalTickets} total`,
      bg: 'linear-gradient(135deg, #0f766e, #14b8a6)',
      shadow: 'rgba(15,118,110,0.25)',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
        </svg>
      ),
      href: '/tickets',
    },
    {
      id: 'urgent-tickets',
      label: 'Urgent',
      value: stats.urgentTickets,
      sub: 'need attention',
      bg: 'linear-gradient(135deg, #dc2626, #ef4444)',
      shadow: 'rgba(220,38,38,0.25)',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
      ),
      href: '/tickets?priority=urgent',
    },
    {
      id: 'total-customers',
      label: 'Customers',
      value: stats.totalCustomers,
      sub: 'registered',
      bg: 'linear-gradient(135deg, #7c3aed, #a78bfa)',
      shadow: 'rgba(124,58,237,0.25)',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
      ),
      href: '/customers',
    },
    {
      id: 'revenue',
      label: 'Revenue (Paid)',
      value: `₹${stats.revenue.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`,
      sub: `${stats.pendingInvoicesCount} pending invoices`,
      bg: 'linear-gradient(135deg, #d97706, #fbbf24)',
      shadow: 'rgba(217,119,6,0.25)',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
        </svg>
      ),
      href: '/invoices',
    },
  ]

  return (
    <div>
      <style>{`
        .kpi-card { text-decoration: none; display: block; background: white; border-radius: 16px; padding: 1.25rem 1.5rem; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px rgba(0,0,0,0.04); transition: all 0.2s ease; cursor: pointer; }
        .kpi-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.1); transform: translateY(-2px); }
        .quick-action { display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 1rem; border-radius: 10px; background: #f8fafc; border: 1px solid #e2e8f0; text-decoration: none; transition: all 0.15s ease; color: #0f172a; font-size: 0.875rem; font-weight: 500; }
        .quick-action:hover { background: #f0fdf4; border-color: #86efac; }
      `}</style>

      {/* Page Header */}
      <div style={{ marginBottom: '1.75rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#0f172a', margin: '0 0 0.25rem', letterSpacing: '-0.025em' }}>
          Good {getGreeting()}, {profile?.full_name?.split(' ')[0] || 'there'} 👋
        </h1>
        <p style={{ color: '#64748b', fontSize: '0.9rem', margin: 0 }}>Here&apos;s what&apos;s happening in your shop today.</p>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        {kpis.map(kpi => (
          <Link key={kpi.id} id={kpi.id} href={kpi.href} className="kpi-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: kpi.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', boxShadow: `0 4px 12px ${kpi.shadow}` }}>
                {kpi.icon}
              </div>
            </div>
            <div style={{ fontSize: '1.875rem', fontWeight: '800', color: '#0f172a', letterSpacing: '-0.025em', lineHeight: 1 }}>{kpi.value}</div>
            <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginTop: '0.375rem' }}>{kpi.label}</div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.25rem' }}>{kpi.sub}</div>
          </Link>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        {/* Ticket Status Breakdown */}
        <div style={{ background: 'white', borderRadius: '16px', padding: '1.25rem 1.5rem', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', margin: 0 }}>Ticket Status</h2>
            <Link href="/tickets" style={{ fontSize: '0.8125rem', color: '#0f766e', textDecoration: 'none', fontWeight: '500' }}>View all →</Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {Object.keys(statusColors).map(status => {
              const count = stats.statusBreakdown[status] || 0
              const total = stats.totalTickets || 1
              const pct = Math.round((count / total) * 100)
              return (
                <div key={status}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                    <span style={{ fontSize: '0.8125rem', color: '#374151', fontWeight: '500' }}>{status}</span>
                    <span style={{ fontSize: '0.8125rem', color: '#64748b' }}>{count}</span>
                  </div>
                  <div style={{ height: '6px', background: '#f1f5f9', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: statusColors[status], borderRadius: '3px', transition: 'width 0.5s ease' }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Quick Actions */}
        <div style={{ background: 'white', borderRadius: '16px', padding: '1.25rem 1.5rem', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <h2 style={{ fontSize: '1rem', fontWeight: '600', color: '#0f172a', margin: '0 0 1.25rem' }}>Quick Actions</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
            {[
              { id: 'qa-new-ticket', href: '/tickets/new', label: 'New Repair Ticket', icon: '🔧' },
              { id: 'qa-add-customer', href: '/customers/new', label: 'Add Customer', icon: '👤' },
              { id: 'qa-add-inventory', href: '/inventory/new', label: 'Add Inventory Item', icon: '📦' },
              { id: 'qa-new-invoice', href: '/invoices/new', label: 'Create Invoice', icon: '🧾' },
            ].map(action => (
              <Link key={action.href} id={action.id} href={action.href} className="quick-action">
                <span style={{ fontSize: '1.125rem' }}>{action.icon}</span>
                {action.label}
              </Link>
            ))}
          </div>

          {/* Low stock warning */}
          {stats.lowStockCount > 0 && (
            <Link href="/inventory" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.875rem 1rem', borderRadius: '10px', background: '#fff7ed', border: '1px solid #fed7aa', textDecoration: 'none', marginTop: '1rem' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
              <span style={{ fontSize: '0.8125rem', fontWeight: '500', color: '#92400e' }}>
                {stats.lowStockCount} item{stats.lowStockCount > 1 ? 's' : ''} low in stock
              </span>
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}
