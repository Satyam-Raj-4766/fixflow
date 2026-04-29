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
    const search = url.searchParams.get('search')
    const category = url.searchParams.get('category')
    const lowStock = url.searchParams.get('low_stock') === 'true'
    const page = parseInt(url.searchParams.get('page') || '1')
    const pageSize = parseInt(url.searchParams.get('pageSize') || '25')

    let query = supabase
      .from('inventory_items')
      .select('*, suppliers(id, name)', { count: 'exact' })
      .eq('tenant_id', profile.tenant_id)
      .order('name', { ascending: true })
      .range((page - 1) * pageSize, page * pageSize - 1)

    if (search) query = query.or(`name.ilike.%${search}%,sku.ilike.%${search}%,barcode.ilike.%${search}%`)
    if (category) query = query.eq('category', category)
    if (lowStock) query = query.lte('quantity', supabase.rpc as unknown as number)

    const { data, error, count } = await query
    if (error) throw error

    // Filter low stock in JS if needed
    const filtered = lowStock ? (data || []).filter(i => i.quantity <= i.min_quantity) : data

    return NextResponse.json({ items: filtered, total: lowStock ? filtered?.length : count, page, pageSize })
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

    const { name, category, sku, barcode, quantity, min_quantity, cost_price, sale_price, supplier_id } = await req.json()
    if (!name) return NextResponse.json({ error: 'name is required' }, { status: 400 })

    const { data, error } = await supabase
      .from('inventory_items')
      .insert({ tenant_id: profile.tenant_id, name, category, sku, barcode, quantity: quantity ?? 0, min_quantity: min_quantity ?? 5, cost_price, sale_price, supplier_id })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ item: data }, { status: 201 })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
