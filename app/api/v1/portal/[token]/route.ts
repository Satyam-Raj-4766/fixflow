import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { BUCKETS } from '@/lib/storage'

type RouteContext = { params: Promise<{ token: string }> }

export async function GET(_req: NextRequest, { params }: RouteContext) {
  try {
    const { token } = await params
    if (!token) return NextResponse.json({ error: 'token required' }, { status: 400 })

    const admin = createServiceClient()
    const { data: ticket, error } = await admin
      .from('tickets')
      .select(`
        id, ticket_number, status, priority, problem, device_brand, device_model, device_serial,
        estimated_cost, expected_date, created_at, delivered_at, ticket_type,
        customers(full_name, phone),
        tenants(name, phone, email, address, logo_url, primary_color),
        ticket_comments!ticket_comments_ticket_id_fkey(id, body, is_private, created_at, users(full_name)),
        ticket_activity_log!ticket_activity_log_ticket_id_fkey(action, created_at, meta),
        ticket_images!ticket_images_ticket_id_fkey(id, storage_path, caption, taken_at)
      `)
      .eq('customer_portal_token', token)
      .single()

    if (error || !ticket) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    interface Comment { id: string; body: string; is_private: boolean; created_at: string }
    interface Image { id: string; storage_path: string; caption: string | null; taken_at: string }
    const pubComments = ((ticket.ticket_comments as unknown as Comment[]) || []).filter(c => !c.is_private)
    const imagesIn = ((ticket.ticket_images as unknown as Image[]) || [])
    const images = await Promise.all(imagesIn.map(async img => {
      const { data } = await admin.storage.from(BUCKETS.ticketImages).createSignedUrl(img.storage_path, 900)
      return { ...img, signed_url: data?.signedUrl || null }
    }))
    const payload = { ...ticket, ticket_comments: pubComments, ticket_images: images }

    return NextResponse.json({ ticket: payload })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
