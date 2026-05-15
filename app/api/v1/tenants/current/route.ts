import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

export async function PATCH(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id, role').eq('id', user.id).single()
    if (!profile || profile.role !== 'owner') {
      return NextResponse.json({ error: 'Only owners can edit shop details' }, { status: 403 })
    }

    const body = await req.json()
    const allowed = ['name', 'phone', 'email', 'address', 'logo_url', 'primary_color', 'settings']
    const updates: Record<string, unknown> = {}
    for (const f of allowed) if (f in body) updates[f] = body[f]

    const { data, error } = await supabase
      .from('tenants')
      .update(updates)
      .eq('id', profile.tenant_id)
      .select()
      .single()
    if (error) throw error
    return NextResponse.json({ tenant: data })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
