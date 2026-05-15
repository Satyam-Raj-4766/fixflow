import { sendSMS, formatTicketStatusSMS, formatQuotationSMS } from './twilio'
import { sendEmail, SENDGRID_TEMPLATES } from './sendgrid'
import { createServiceClient } from './supabase'

interface TenantInfo {
  id: string
  name: string
  subdomain: string | null
  phone: string | null
  email: string | null
}

interface CustomerInfo {
  id: string
  full_name: string
  phone: string | null
  email: string | null
}

function appBase() {
  const domain = process.env.NEXT_PUBLIC_APP_DOMAIN || 'fixflow.app'
  return `https://${domain}`
}

export function trackingUrlForTicket(token: string) {
  return `${appBase()}/portal/${token}`
}

export function quotationUrl(token: string) {
  return `${appBase()}/q/${token}`
}

async function getCustomer(customerId: string): Promise<CustomerInfo | null> {
  const admin = createServiceClient()
  const { data } = await admin.from('customers').select('id, full_name, phone, email').eq('id', customerId).single()
  return data
}

async function getTenant(tenantId: string): Promise<TenantInfo | null> {
  const admin = createServiceClient()
  const { data } = await admin.from('tenants').select('id, name, subdomain, phone, email').eq('id', tenantId).single()
  return data
}

export async function notifyTicketStatusChange(opts: {
  tenantId: string
  ticketId: string
  ticketNumber: string
  newStatus: string
  customerId: string | null
  portalToken: string | null
}) {
  if (!opts.customerId) return
  const [tenant, customer] = await Promise.all([
    getTenant(opts.tenantId),
    getCustomer(opts.customerId),
  ])
  if (!tenant || !customer) return

  const trackingUrl = opts.portalToken ? trackingUrlForTicket(opts.portalToken) : undefined
  const smsBody = formatTicketStatusSMS({
    shopName: tenant.name,
    ticketNumber: opts.ticketNumber,
    status: opts.newStatus,
    trackingUrl,
  })

  const sendOps: Promise<unknown>[] = []

  if (customer.phone && process.env.TWILIO_ACCOUNT_SID) {
    sendOps.push(
      sendSMS({ to: customer.phone, body: smsBody, tenantId: opts.tenantId, meta: { ticketId: opts.ticketId, type: 'status_change' } }).catch(e => console.error('[notify SMS]', e))
    )
  }
  if (customer.email && process.env.SENDGRID_API_KEY && SENDGRID_TEMPLATES.ticketStatus) {
    sendOps.push(
      sendEmail({
        to: customer.email,
        templateId: SENDGRID_TEMPLATES.ticketStatus,
        dynamicData: {
          customer_name: customer.full_name,
          ticket_number: opts.ticketNumber,
          status: opts.newStatus,
          shop_name: tenant.name,
          shop_phone: tenant.phone,
          tracking_url: trackingUrl,
        },
        tenantId: opts.tenantId,
        meta: { ticketId: opts.ticketId, type: 'status_change' },
      }).catch(e => console.error('[notify Email]', e))
    )
  } else if (customer.email && process.env.SENDGRID_API_KEY) {
    sendOps.push(
      sendEmail({
        to: customer.email,
        subject: `${tenant.name}: Your ticket ${opts.ticketNumber} is now ${opts.newStatus}`,
        text: `Hi ${customer.full_name},\n\nYour repair ticket ${opts.ticketNumber} is now "${opts.newStatus}".\n\n${trackingUrl ? `Track here: ${trackingUrl}\n\n` : ''}- ${tenant.name}`,
        tenantId: opts.tenantId,
        meta: { ticketId: opts.ticketId, type: 'status_change' },
      }).catch(e => console.error('[notify Email]', e))
    )
  }
  await Promise.allSettled(sendOps)
}

export async function notifyTicketCreated(opts: {
  tenantId: string
  ticketId: string
  ticketNumber: string
  customerId: string | null
  portalToken: string | null
}) {
  if (!opts.customerId) return
  const [tenant, customer] = await Promise.all([
    getTenant(opts.tenantId),
    getCustomer(opts.customerId),
  ])
  if (!tenant || !customer) return

  const trackingUrl = opts.portalToken ? trackingUrlForTicket(opts.portalToken) : undefined
  const smsBody = `${tenant.name}: Repair ticket ${opts.ticketNumber} created. ${trackingUrl ? `Track: ${trackingUrl}` : ''}`.trim()

  const sendOps: Promise<unknown>[] = []
  if (customer.phone && process.env.TWILIO_ACCOUNT_SID) {
    sendOps.push(sendSMS({ to: customer.phone, body: smsBody, tenantId: opts.tenantId, meta: { ticketId: opts.ticketId, type: 'created' } }).catch(e => console.error('[notify SMS]', e)))
  }
  if (customer.email && process.env.SENDGRID_API_KEY) {
    const templateId = SENDGRID_TEMPLATES.ticketConfirmation
    sendOps.push(
      sendEmail(
        templateId
          ? {
              to: customer.email,
              templateId,
              dynamicData: {
                customer_name: customer.full_name,
                ticket_number: opts.ticketNumber,
                shop_name: tenant.name,
                shop_phone: tenant.phone,
                tracking_url: trackingUrl,
              },
              tenantId: opts.tenantId,
              meta: { ticketId: opts.ticketId, type: 'created' },
            }
          : {
              to: customer.email,
              subject: `${tenant.name}: Repair ticket ${opts.ticketNumber} created`,
              text: `Hi ${customer.full_name},\n\nWe've received your device. Your ticket number is ${opts.ticketNumber}.\n${trackingUrl ? `\nTrack here: ${trackingUrl}\n` : ''}\n- ${tenant.name}`,
              tenantId: opts.tenantId,
              meta: { ticketId: opts.ticketId, type: 'created' },
            }
      ).catch(e => console.error('[notify Email]', e))
    )
  }
  await Promise.allSettled(sendOps)
}

export async function notifyQuotation(opts: {
  tenantId: string
  quotationId: string
  quotationNumber: string
  customerId: string | null
  total: number
  publicToken: string
}) {
  if (!opts.customerId) return
  const [tenant, customer] = await Promise.all([
    getTenant(opts.tenantId),
    getCustomer(opts.customerId),
  ])
  if (!tenant || !customer) return

  const approveUrl = quotationUrl(opts.publicToken)
  const sendOps: Promise<unknown>[] = []
  if (customer.phone && process.env.TWILIO_ACCOUNT_SID) {
    sendOps.push(sendSMS({
      to: customer.phone,
      body: formatQuotationSMS({ shopName: tenant.name, amount: opts.total, approveUrl }),
      tenantId: opts.tenantId,
      meta: { quotationId: opts.quotationId, type: 'quotation' },
    }).catch(e => console.error('[notify SMS]', e)))
  }
  if (customer.email && process.env.SENDGRID_API_KEY) {
    const templateId = SENDGRID_TEMPLATES.quotation
    sendOps.push(
      sendEmail(
        templateId
          ? {
              to: customer.email,
              templateId,
              dynamicData: {
                customer_name: customer.full_name,
                quotation_number: opts.quotationNumber,
                total: opts.total,
                approve_url: approveUrl,
                shop_name: tenant.name,
              },
              tenantId: opts.tenantId,
              meta: { quotationId: opts.quotationId, type: 'quotation' },
            }
          : {
              to: customer.email,
              subject: `${tenant.name}: Quotation ${opts.quotationNumber}`,
              text: `Hi ${customer.full_name},\n\nYour quotation total is ₹${opts.total.toFixed(2)}.\n\nApprove or reject: ${approveUrl}\n\n- ${tenant.name}`,
              tenantId: opts.tenantId,
              meta: { quotationId: opts.quotationId, type: 'quotation' },
            }
      ).catch(e => console.error('[notify Email]', e))
    )
  }
  await Promise.allSettled(sendOps)
}

export async function notifyLowStock(opts: {
  tenantId: string
  itemName: string
  quantity: number
  threshold: number
}) {
  const tenant = await getTenant(opts.tenantId)
  if (!tenant) return
  const body = `${tenant.name}: Low stock alert — "${opts.itemName}" at ${opts.quantity} (threshold ${opts.threshold}).`
  const ops: Promise<unknown>[] = []
  if (tenant.phone && process.env.TWILIO_ACCOUNT_SID) {
    ops.push(sendSMS({ to: tenant.phone, body, tenantId: opts.tenantId, meta: { type: 'low_stock' } }).catch(e => console.error('[low stock SMS]', e)))
  }
  if (tenant.email && process.env.SENDGRID_API_KEY) {
    ops.push(sendEmail({
      to: tenant.email,
      subject: `Low stock alert: ${opts.itemName}`,
      text: body,
      tenantId: opts.tenantId,
      meta: { type: 'low_stock' },
    }).catch(e => console.error('[low stock Email]', e)))
  }
  await Promise.allSettled(ops)
}

export async function notifyReviewRequest(opts: {
  tenantId: string
  ticketId: string
  ticketNumber: string
  customerId: string | null
  publicToken: string
}) {
  if (!opts.customerId) return
  const [tenant, customer] = await Promise.all([
    getTenant(opts.tenantId),
    getCustomer(opts.customerId),
  ])
  if (!tenant || !customer) return

  const reviewUrl = `${appBase()}/review/${opts.publicToken}`
  const body = `${tenant.name}: How was your repair? Rate us at ${reviewUrl}`
  const ops: Promise<unknown>[] = []
  if (customer.phone && process.env.TWILIO_ACCOUNT_SID) {
    ops.push(sendSMS({ to: customer.phone, body, tenantId: opts.tenantId, meta: { type: 'review_request', ticketId: opts.ticketId } }).catch(e => console.error('[review SMS]', e)))
  }
  if (customer.email && process.env.SENDGRID_API_KEY) {
    const templateId = SENDGRID_TEMPLATES.review
    ops.push(
      sendEmail(
        templateId
          ? { to: customer.email, templateId, dynamicData: { customer_name: customer.full_name, ticket_number: opts.ticketNumber, review_url: reviewUrl, shop_name: tenant.name }, tenantId: opts.tenantId, meta: { type: 'review_request' } }
          : { to: customer.email, subject: `${tenant.name}: How was your repair?`, text: `Hi ${customer.full_name},\n\nWe'd love your feedback on ticket ${opts.ticketNumber}.\n\n${reviewUrl}\n\n- ${tenant.name}`, tenantId: opts.tenantId, meta: { type: 'review_request' } }
      ).catch(e => console.error('[review Email]', e))
    )
  }
  await Promise.allSettled(ops)
}
