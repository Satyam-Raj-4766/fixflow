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
    const pageSize = parseInt(url.searchParams.get('pageSize') || '50')

    const { data, error, count } = await supabase
      .from('suppliers')
      .select('*', { count: 'exact' })
      .eq('tenant_id', profile.tenant_id)
      .order('name', { ascending: true })
      .range(0, pageSize - 1)

    if (error) throw error

    return NextResponse.json({ suppliers: data, total: count })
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

    const { name, contact_name, phone, email, address } = await req.json()
    if (!name) return NextResponse.json({ error: 'name required' }, { status: 400 })

    const { data, error } = await supabase
      .from('suppliers')
      .insert({ tenant_id: profile.tenant_id, name, contact_name, phone, email, address })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ supplier: data }, { status: 201 })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
