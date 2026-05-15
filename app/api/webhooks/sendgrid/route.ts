import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'

interface SendGridEvent {
  event: string
  email?: string
  sg_message_id?: string
  timestamp?: number
  reason?: string
}

export async function POST(req: NextRequest) {
  try {
    const events = (await req.json()) as SendGridEvent[]
    if (!Array.isArray(events)) return NextResponse.json({ ok: true })

    const admin = createServiceClient()
    for (const ev of events) {
      if (!ev.sg_message_id) continue
      // SendGrid sends the full id like "xxx.filterdrecv..."; strip suffix to match what we logged
      const baseId = ev.sg_message_id.split('.')[0]
      await admin
        .from('notifications_log')
        .update({ status: ev.event, meta: { ...(ev as unknown as Record<string, unknown>) } })
        .like('provider_id', `${baseId}%`)
    }
    return NextResponse.json({ ok: true })
  } catch (err: unknown) {
    console.error('[sendgrid webhook]', err)
    return NextResponse.json({ error: 'Webhook error' }, { status: 500 })
  }
}
