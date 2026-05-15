import twilio from 'twilio'
import { createServiceClient } from './supabase'

let _client: ReturnType<typeof twilio> | null = null

function getClient() {
  if (_client) return _client
  const sid = process.env.TWILIO_ACCOUNT_SID
  const token = process.env.TWILIO_AUTH_TOKEN
  if (!sid || !token) {
    throw new Error('Twilio credentials not configured (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)')
  }
  _client = twilio(sid, token)
  return _client
}

export interface SendSMSOpts {
  to: string
  body: string
  tenantId?: string | null
  meta?: Record<string, unknown>
}

export async function sendSMS(opts: SendSMSOpts) {
  const from = process.env.TWILIO_PHONE_NUMBER
  if (!from) throw new Error('TWILIO_PHONE_NUMBER not configured')

  const admin = createServiceClient()
  try {
    const message = await getClient().messages.create({
      from,
      to: opts.to,
      body: opts.body,
    })
    await admin.from('notifications_log').insert({
      tenant_id: opts.tenantId ?? null,
      channel: 'sms',
      to: opts.to,
      body: opts.body,
      provider_id: message.sid,
      status: message.status,
      meta: opts.meta || {},
    })
    return { sid: message.sid, status: message.status }
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Unknown SMS error'
    await admin.from('notifications_log').insert({
      tenant_id: opts.tenantId ?? null,
      channel: 'sms',
      to: opts.to,
      body: opts.body,
      status: 'failed',
      meta: { ...(opts.meta || {}), error: errMsg },
    })
    throw err
  }
}

export async function sendVerificationOTP(to: string, channel: 'sms' | 'call' = 'sms') {
  const serviceSid = process.env.TWILIO_VERIFY_SID
  if (!serviceSid) throw new Error('TWILIO_VERIFY_SID not configured')

  const verification = await getClient().verify.v2.services(serviceSid).verifications.create({
    to,
    channel,
  })
  return { sid: verification.sid, status: verification.status }
}

export async function checkVerificationOTP(to: string, code: string) {
  const serviceSid = process.env.TWILIO_VERIFY_SID
  if (!serviceSid) throw new Error('TWILIO_VERIFY_SID not configured')

  const check = await getClient().verify.v2.services(serviceSid).verificationChecks.create({
    to,
    code,
  })
  return { status: check.status, valid: check.status === 'approved' }
}

export function formatTicketStatusSMS(opts: {
  shopName: string
  ticketNumber: string
  status: string
  trackingUrl?: string
}) {
  let body = `${opts.shopName}: Your repair ${opts.ticketNumber} is now "${opts.status}".`
  if (opts.trackingUrl) body += ` Track: ${opts.trackingUrl}`
  return body
}

export function formatQuotationSMS(opts: {
  shopName: string
  amount: number
  approveUrl: string
}) {
  return `${opts.shopName}: Quotation for ₹${opts.amount.toFixed(0)} ready. Approve/reject: ${opts.approveUrl}`
}
