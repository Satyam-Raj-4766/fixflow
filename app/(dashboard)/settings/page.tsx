import { createClient } from '@/lib/supabase'
import Link from 'next/link'
import LogoUploader from '@/components/LogoUploader'

export const metadata = { title: 'Settings — FixFlow' }

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('users').select('*, tenants(*)').eq('id', user!.id).single()
  const tenant = (profile as { tenants?: Record<string, unknown> }).tenants as Record<string, unknown> | undefined

  return (
    <div style={{ maxWidth: '760px' }}>
      <style>{`
        .settings-link { display: flex; justify-content: space-between; align-items: center; padding: 0.875rem 1rem; background: #f8fafc; border-radius: 10px; border: 1px solid #e2e8f0; text-decoration: none; transition: all 0.15s ease; }
        .settings-link:hover { background: #f0fdf4; border-color: #86efac; }
      `}</style>

      <h1 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#0f172a', margin: '0 0 1.75rem', letterSpacing: '-0.025em' }}>Settings</h1>

      {/* Profile */}
      <div style={{ background: 'white', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
        <h2 style={{ fontSize: '0.9375rem', fontWeight: '700', color: '#0f172a', margin: '0 0 1.25rem' }}>My Profile</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          {[
            { label: 'Full Name', value: profile?.full_name || '—' },
            { label: 'Email', value: user?.email || '—' },
            { label: 'Role', value: profile?.role || '—', capitalize: true },
            { label: 'Account Status', value: profile?.is_active ? 'Active' : 'Inactive' },
          ].map(({ label, value, capitalize }) => (
            <div key={label}>
              <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
              <div style={{ fontSize: '0.9rem', color: '#0f172a', textTransform: capitalize ? 'capitalize' : undefined }}>{value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Shop */}
      <div style={{ background: 'white', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e2e8f0', marginBottom: '1rem' }}>
        <h2 style={{ fontSize: '0.9375rem', fontWeight: '700', color: '#0f172a', margin: '0 0 1.25rem' }}>Shop Details</h2>
        <div style={{ marginBottom: '1.25rem', paddingBottom: '1.25rem', borderBottom: '1px solid #f1f5f9' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Logo</div>
          <LogoUploader initialLogoUrl={(tenant?.logo_url as string | null) || null} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          {[
            { label: 'Shop Name', value: String(tenant?.name || '—') },
            { label: 'Subdomain', value: String(tenant?.subdomain || '—') },
            { label: 'Phone', value: String(tenant?.phone || '—') },
            { label: 'Email', value: String(tenant?.email || '—') },
            { label: 'Address', value: String(tenant?.address || '—') },
          ].map(({ label, value }) => (
            <div key={label}>
              <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#64748b', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
              <div style={{ fontSize: '0.9rem', color: '#0f172a' }}>{value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick links */}
      <div style={{ background: 'white', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e2e8f0' }}>
        <h2 style={{ fontSize: '0.9375rem', fontWeight: '700', color: '#0f172a', margin: '0 0 1.25rem' }}>Quick Links</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {[
            { href: '/suppliers', label: 'Manage Suppliers', description: 'Add and edit your parts suppliers' },
            { href: '/tickets', label: 'All Tickets', description: 'View the full ticket queue' },
            { href: '/inventory', label: 'Inventory', description: 'Manage parts and accessories' },
          ].map(({ href, label, description }) => (
            <Link key={href} href={href} className="settings-link">
              <div>
                <div style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0f172a' }}>{label}</div>
                <div style={{ fontSize: '0.8125rem', color: '#64748b' }}>{description}</div>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
