import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'
import { sendEmail, SENDGRID_TEMPLATES } from '@/lib/sendgrid'
import { sendSMS } from '@/lib/twilio'

type RouteContext = { params: Promise<{ id: string }> }

export async function POST(_req: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { data: invoice } = await supabase
      .from('invoices')
      .select('*, customers(full_name, phone, email), tenants(name, phone)')
      .eq('id', id)
      .eq('tenant_id', profile.tenant_id)
      .single()

    if (!invoice) return NextResponse.json({ error: 'Invoice not found' }, { status: 404 })
    const customer = invoice.customers as unknown as { full_name: string; phone: string | null; email: string | null } | null
    const tenant = invoice.tenants as unknown as { name: string; phone: string | null } | null
    if (!customer) return NextResponse.json({ error: 'No customer attached' }, { status: 400 })

    const ops: Promise<unknown>[] = []
    if (customer.email && process.env.SENDGRID_API_KEY) {
      const templateId = SENDGRID_TEMPLATES.invoice
      ops.push(
        sendEmail(
          templateId
            ? {
                to: customer.email,
                templateId,
                dynamicData: {
                  customer_name: customer.full_name,
                  invoice_number: invoice.invoice_number,
                  total: invoice.total,
                  subtotal: invoice.subtotal,
                  discount: invoice.discount,
                  tax: invoice.tax,
                  due_date: invoice.due_date,
                  shop_name: tenant?.name,
                },
                tenantId: profile.tenant_id,
                meta: { invoiceId: id, type: 'invoice' },
              }
            : {
                to: customer.email,
                subject: `${tenant?.name || 'FixFlow'}: Invoice ${invoice.invoice_number}`,
                text: `Hi ${customer.full_name},\n\nYour invoice ${invoice.invoice_number} for ₹${Number(invoice.total).toFixed(2)} is ready.${invoice.due_date ? ` Due ${invoice.due_date}.` : ''}\n\n- ${tenant?.name || 'FixFlow'}`,
                tenantId: profile.tenant_id,
                meta: { invoiceId: id, type: 'invoice' },
              }
        )
      )
    }
    if (customer.phone && process.env.TWILIO_ACCOUNT_SID) {
      ops.push(
        sendSMS({
          to: customer.phone,
          body: `${tenant?.name || 'FixFlow'}: Invoice ${invoice.invoice_number} for ₹${Number(invoice.total).toFixed(0)} is ready.`,
          tenantId: profile.tenant_id,
          meta: { invoiceId: id, type: 'invoice' },
        })
      )
    }
    await Promise.allSettled(ops)

    await supabase.from('invoices').update({ status: invoice.status === 'draft' ? 'sent' : invoice.status }).eq('id', id)

    return NextResponse.json({ success: true })
  } catch (err: unknown) {
    console.error('[invoice send]', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
