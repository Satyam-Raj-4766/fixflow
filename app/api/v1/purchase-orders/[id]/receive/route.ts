import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

type RouteContext = { params: Promise<{ id: string }> }

interface ReceivedItem {
  id: string
  received_quantity: number
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id, role').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    if (!['owner', 'manager'].includes(profile.role)) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 })
    }

    const body = await req.json()
    const items = (body.items || []) as ReceivedItem[]
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'items array required' }, { status: 400 })
    }

    // Verify PO belongs to tenant
    const { data: po } = await supabase
      .from('purchase_orders')
      .select('id, tenant_id, status')
      .eq('id', id)
      .eq('tenant_id', profile.tenant_id)
      .single()
    if (!po) return NextResponse.json({ error: 'PO not found' }, { status: 404 })

    // Update each line item and increment inventory
    for (const incoming of items) {
      const { data: line } = await supabase
        .from('purchase_order_items')
        .select('id, inventory_id, quantity, received_quantity')
        .eq('id', incoming.id)
        .eq('purchase_order_id', id)
        .single()
      if (!line) continue

      const newReceived = (line.received_quantity || 0) + incoming.received_quantity
      const delta = incoming.received_quantity

      await supabase.from('purchase_order_items').update({ received_quantity: newReceived }).eq('id', line.id)

      if (line.inventory_id && delta > 0) {
        await supabase.from('inventory_adjustments').insert({
          tenant_id: profile.tenant_id,
          inventory_id: line.inventory_id,
          delta,
          reason: 'correction',
          notes: `Received from PO`,
          adjusted_by: user.id,
        })
      }
    }

    // Recompute PO status
    const { data: allLines } = await supabase
      .from('purchase_order_items')
      .select('quantity, received_quantity')
      .eq('purchase_order_id', id)

    const totalQty = (allLines || []).reduce((s, l) => s + (l.quantity || 0), 0)
    const totalReceived = (allLines || []).reduce((s, l) => s + (l.received_quantity || 0), 0)
    const newStatus = totalReceived >= totalQty ? 'received' : totalReceived > 0 ? 'partially_received' : 'ordered'

    const { data: updated } = await supabase
      .from('purchase_orders')
      .update({ status: newStatus })
      .eq('id', id)
      .select()
      .single()

    return NextResponse.json({ purchase_order: updated, status: newStatus })
  } catch (err: unknown) {
    console.error('[PO receive]', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
