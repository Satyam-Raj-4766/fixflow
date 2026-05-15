import { NextRequest, NextResponse } from 'next/server'
import twilio from 'twilio'
import { createServiceClient } from '@/lib/supabase'

// Twilio status callback receiver. Configure your Twilio number's status callback URL to:
//   https://<your-domain>/api/webhooks/twilio
export async function POST(req: NextRequest) {
  try {
    const url = new URL(req.url).toString()
    const formData = await req.formData()
    const params: Record<string, string> = {}
    formData.forEach((v, k) => { params[k] = String(v) })

    // Signature verification
    const signature = req.headers.get('x-twilio-signature') || ''
    const authToken = process.env.TWILIO_AUTH_TOKEN
    if (authToken) {
      const isValid = twilio.validateRequest(authToken, signature, url, params)
      if (!isValid) {
        return NextResponse.json({ error: 'Invalid signature' }, { status: 403 })
      }
    }

    const messageSid = params.MessageSid || params.SmsSid
    const status = params.MessageStatus || params.SmsStatus
    if (!messageSid || !status) return NextResponse.json({ ok: true })

    const admin = createServiceClient()
    await admin.from('notifications_log').update({ status }).eq('provider_id', messageSid)

    return NextResponse.json({ ok: true })
  } catch (err: unknown) {
    console.error('[twilio webhook]', err)
    return NextResponse.json({ error: 'Webhook error' }, { status: 500 })
  }
}
