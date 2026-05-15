import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'
import { notifyLowStock } from '@/lib/notifications'

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id, role').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    if (!['owner', 'manager'].includes(profile.role)) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 })
    }

    const { inventory_id, delta, reason, notes } = await req.json()
    if (!inventory_id || typeof delta !== 'number' || delta === 0 || !reason) {
      return NextResponse.json({ error: 'inventory_id, non-zero delta, and reason required' }, { status: 400 })
    }
    const validReasons = ['theft', 'damage', 'return', 'stocktake', 'correction', 'other']
    if (!validReasons.includes(reason)) {
      return NextResponse.json({ error: `reason must be one of: ${validReasons.join(', ')}` }, { status: 400 })
    }

    const { data: item, error: itemErr } = await supabase
      .from('inventory_items')
      .select('id, name, quantity, min_quantity, tenant_id')
      .eq('id', inventory_id)
      .eq('tenant_id', profile.tenant_id)
      .single()
    if (itemErr || !item) return NextResponse.json({ error: 'Inventory item not found' }, { status: 404 })

    const { data: adjustment, error } = await supabase
      .from('inventory_adjustments')
      .insert({
        tenant_id: profile.tenant_id,
        inventory_id,
        delta,
        reason,
        notes: notes || null,
        adjusted_by: user.id,
      })
      .select()
      .single()
    if (error) throw error

    const newQty = (item.quantity || 0) + delta
    if (newQty <= (item.min_quantity || 0)) {
      notifyLowStock({
        tenantId: profile.tenant_id,
        itemName: item.name,
        quantity: newQty,
        threshold: item.min_quantity || 0,
      }).catch(e => console.error('[low stock notify]', e))
    }

    return NextResponse.json({ adjustment, new_quantity: newQty }, { status: 201 })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const url = new URL(req.url)
    const inventoryId = url.searchParams.get('inventory_id')

    let query = supabase
      .from('inventory_adjustments')
      .select('*, inventory_items(name), users(full_name)')
      .eq('tenant_id', profile.tenant_id)
      .order('created_at', { ascending: false })
      .limit(100)

    if (inventoryId) query = query.eq('inventory_id', inventoryId)

    const { data, error } = await query
    if (error) throw error
    return NextResponse.json({ adjustments: data })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
