import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function GET(_req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { data, error } = await supabase
      .from('reviews')
      .select('*, customers(id, full_name), tickets(id, ticket_number, device_brand, device_model)')
      .eq('tenant_id', profile.tenant_id)
      .order('created_at', { ascending: false })
    if (error) throw error

    const avgRating = (data || []).reduce((s, r) => s + (r.rating || 0), 0) / Math.max((data || []).length, 1)
    return NextResponse.json({ reviews: data, avg_rating: Number(avgRating.toFixed(2)), count: data?.length || 0 })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
