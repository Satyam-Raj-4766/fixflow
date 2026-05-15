import sgMail from '@sendgrid/mail'
import { createServiceClient } from './supabase'

let _initialized = false
function ensureInit() {
  if (_initialized) return
  const apiKey = process.env.SENDGRID_API_KEY
  if (!apiKey) throw new Error('SENDGRID_API_KEY not configured')
  sgMail.setApiKey(apiKey)
  _initialized = true
}

export interface SendEmailOpts {
  to: string
  subject?: string
  text?: string
  html?: string
  templateId?: string
  dynamicData?: Record<string, unknown>
  attachments?: Array<{
    content: string // base64
    filename: string
    type?: string
    disposition?: 'attachment' | 'inline'
  }>
  tenantId?: string | null
  meta?: Record<string, unknown>
}

export async function sendEmail(opts: SendEmailOpts) {
  ensureInit()
  const from = process.env.SENDGRID_FROM_EMAIL
  if (!from) throw new Error('SENDGRID_FROM_EMAIL not configured')

  const admin = createServiceClient()
  try {
    const msg: sgMail.MailDataRequired = {
      to: opts.to,
      from,
      subject: opts.subject || 'FixFlow notification',
      ...(opts.text ? { text: opts.text } : {}),
      ...(opts.html ? { html: opts.html } : {}),
      ...(opts.templateId
        ? { templateId: opts.templateId, dynamicTemplateData: opts.dynamicData || {} }
        : {}),
      ...(opts.attachments ? { attachments: opts.attachments } : {}),
    } as sgMail.MailDataRequired

    const [res] = await sgMail.send(msg)
    await admin.from('notifications_log').insert({
      tenant_id: opts.tenantId ?? null,
      channel: 'email',
      to: opts.to,
      body: opts.subject || null,
      template_id: opts.templateId || null,
      provider_id: res.headers?.['x-message-id'] as string | undefined,
      status: 'sent',
      meta: opts.meta || {},
    })
    return { messageId: res.headers?.['x-message-id'], status: res.statusCode }
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Unknown email error'
    await admin.from('notifications_log').insert({
      tenant_id: opts.tenantId ?? null,
      channel: 'email',
      to: opts.to,
      body: opts.subject || null,
      template_id: opts.templateId || null,
      status: 'failed',
      meta: { ...(opts.meta || {}), error: errMsg },
    })
    throw err
  }
}

export const SENDGRID_TEMPLATES = {
  ticketConfirmation: process.env.SENDGRID_TEMPLATE_TICKET,
  ticketStatus: process.env.SENDGRID_TEMPLATE_TICKET_STATUS,
  quotation: process.env.SENDGRID_TEMPLATE_QUOTATION,
  invoice: process.env.SENDGRID_TEMPLATE_INVOICE,
  otp: process.env.SENDGRID_TEMPLATE_OTP,
  review: process.env.SENDGRID_TEMPLATE_REVIEW,
  amcExpiry: process.env.SENDGRID_TEMPLATE_AMC_EXPIRY,
} as const
