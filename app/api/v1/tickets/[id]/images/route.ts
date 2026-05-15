import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'
import { BUCKETS, tenantPath } from '@/lib/storage'

type RouteContext = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { data: images, error } = await supabase
      .from('ticket_images')
      .select('*, users!ticket_images_taken_by_fkey(full_name)')
      .eq('ticket_id', id)
      .order('taken_at', { ascending: false })

    if (error) throw error

    const enriched = await Promise.all((images || []).map(async img => {
      const { data: signed } = await supabase.storage.from(BUCKETS.ticketImages).createSignedUrl(img.storage_path, 900)
      return { ...img, signed_url: signed?.signedUrl || null }
    }))

    return NextResponse.json({ images: enriched })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { data: ticket } = await supabase
      .from('tickets')
      .select('id, tenant_id')
      .eq('id', id)
      .eq('tenant_id', profile.tenant_id)
      .single()
    if (!ticket) return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })

    const formData = await req.formData()
    const files = formData.getAll('files') as File[]
    const caption = (formData.get('caption') as string) || null

    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 })
    }

    const uploaded: string[] = []
    for (const file of files) {
      if (!(file instanceof File) || file.size === 0) continue
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
      const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${ext}`
      const path = tenantPath(profile.tenant_id, 'tickets', id, filename)
      const buffer = await file.arrayBuffer()
      const { error: uploadErr } = await supabase.storage
        .from(BUCKETS.ticketImages)
        .upload(path, buffer, { contentType: file.type, upsert: false })
      if (uploadErr) throw uploadErr

      const { error: dbErr } = await supabase.from('ticket_images').insert({
        ticket_id: id,
        storage_path: path,
        caption,
        taken_by: user.id,
      })
      if (dbErr) throw dbErr
      uploaded.push(path)
    }

    return NextResponse.json({ uploaded }, { status: 201 })
  } catch (err: unknown) {
    console.error('[POST /tickets/:id/images]', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params
    const url = new URL(req.url)
    const imageId = url.searchParams.get('imageId')
    if (!imageId) return NextResponse.json({ error: 'imageId required' }, { status: 400 })

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { data: img } = await supabase
      .from('ticket_images')
      .select('id, storage_path, ticket_id, tickets!inner(tenant_id)')
      .eq('id', imageId)
      .eq('ticket_id', id)
      .single()

    if (!img) return NextResponse.json({ error: 'Image not found' }, { status: 404 })

    await supabase.storage.from(BUCKETS.ticketImages).remove([img.storage_path])
    await supabase.from('ticket_images').delete().eq('id', imageId)

    return NextResponse.json({ success: true })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
