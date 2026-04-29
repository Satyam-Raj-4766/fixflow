import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  try {
    const { shopName, subdomain, fullName, userId, email } = await req.json()

    if (!shopName || !subdomain || !userId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const supabase = createServiceClient()

    // 1. Create tenant
    const { data: tenant, error: tenantErr } = await supabase
      .from('tenants')
      .insert({ name: shopName, subdomain, email })
      .select()
      .single()

    if (tenantErr) {
      if (tenantErr.code === '23505') {
        return NextResponse.json({ error: 'Subdomain already taken. Please choose another.' }, { status: 409 })
      }
      throw tenantErr
    }

    // 2. Create user profile
    const { error: userErr } = await supabase
      .from('users')
      .insert({
        id: userId,
        tenant_id: tenant.id,
        full_name: fullName,
        role: 'owner',
        is_active: true,
      })

    if (userErr) throw userErr

    // 3. Create default ticket statuses
    const statuses = [
      { name: 'Received', color: '#6b7280', sort_order: 10, is_default: true, is_closed: false },
      { name: 'Diagnosed', color: '#3b82f6', sort_order: 20, is_default: false, is_closed: false },
      { name: 'Waiting for Parts', color: '#f59e0b', sort_order: 30, is_default: false, is_closed: false },
      { name: 'In Repair', color: '#8b5cf6', sort_order: 40, is_default: false, is_closed: false },
      { name: 'Quality Check', color: '#ec4899', sort_order: 50, is_default: false, is_closed: false },
      { name: 'Ready for Delivery', color: '#10b981', sort_order: 60, is_default: false, is_closed: false },
      { name: 'Delivered', color: '#047857', sort_order: 70, is_default: false, is_closed: true },
      { name: 'Closed', color: '#1f2937', sort_order: 80, is_default: false, is_closed: true },
    ].map(s => ({ ...s, tenant_id: tenant.id }))

    await supabase.from('ticket_statuses').insert(statuses)

    return NextResponse.json({ tenantId: tenant.id }, { status: 201 })
  } catch (err: unknown) {
    console.error('[onboard] Error:', err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal error' },
      { status: 500 }
    )
  }
}
