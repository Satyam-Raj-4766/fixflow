import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { BUCKETS, tenantPath } from '@/lib/storage'

async function jsonFromMultipart(req: NextRequest) {
  const formData = await req.formData()
  const body: Record<string, string> = {}
  const files: File[] = []
  formData.forEach((v, k) => {
    if (v instanceof File) { if (v.size > 0) files.push(v) }
    else body[k] = String(v)
  })
  return { body, files }
}

export async function POST(req: NextRequest) {
  try {
    let body: Record<string, unknown> = {}
    let files: File[] = []
    const ct = req.headers.get('content-type') || ''
    if (ct.includes('multipart/form-data')) {
      const parsed = await jsonFromMultipart(req)
      body = parsed.body
      files = parsed.files
    } else {
      body = await req.json()
    }
    const { tenant_subdomain, tenant_id, full_name, phone, email, device_brand, device_model, problem } = body as Record<string, string>

    if (!problem || !full_name) {
      return NextResponse.json({ error: 'full_name and problem required' }, { status: 400 })
    }
    if (!tenant_subdomain && !tenant_id) {
      return NextResponse.json({ error: 'tenant_subdomain or tenant_id required' }, { status: 400 })
    }

    const admin = createServiceClient()

    let resolvedTenantId = tenant_id
    if (!resolvedTenantId && tenant_subdomain) {
      const { data: tenant } = await admin
        .from('tenants')
        .select('id')
        .eq('subdomain', tenant_subdomain)
        .single()
      if (!tenant) return NextResponse.json({ error: 'Shop not found' }, { status: 404 })
      resolvedTenantId = tenant.id
    }

    // Find or create customer
    let customerId: string | null = null
    if (phone || email) {
      const { data: existing } = await admin
        .from('customers')
        .select('id')
        .eq('tenant_id', resolvedTenantId)
        .or([phone ? `phone.eq.${phone}` : null, email ? `email.eq.${email}` : null].filter(Boolean).join(','))
        .maybeSingle()
      if (existing) customerId = existing.id
    }
    if (!customerId) {
      const { data: created } = await admin
        .from('customers')
        .insert({ tenant_id: resolvedTenantId, full_name, phone: phone || null, email: email || null })
        .select('id')
        .single()
      customerId = created?.id || null
    }

    const { data: ticket, error } = await admin
      .from('tickets')
      .insert({
        tenant_id: resolvedTenantId,
        customer_id: customerId,
        device_brand: device_brand || null,
        device_model: device_model || null,
        problem,
        status: 'Received',
        ticket_type: 'repair',
      })
      .select('id, ticket_number, customer_portal_token')
      .single()
    if (error) throw error

    // Upload any submitted photos
    for (const file of files) {
      try {
        const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
        const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${ext}`
        const path = tenantPath(resolvedTenantId, 'tickets', ticket.id, filename)
        const buffer = await file.arrayBuffer()
        const { error: upErr } = await admin.storage.from(BUCKETS.ticketImages).upload(path, buffer, { contentType: file.type, upsert: false })
        if (!upErr) {
          await admin.from('ticket_images').insert({ ticket_id: ticket.id, storage_path: path, caption: 'Self check-in photo' })
        }
      } catch (e) { console.error('[checkin photo upload]', e) }
    }

    return NextResponse.json({
      ticket_number: ticket.ticket_number,
      portal_url: `/portal/${ticket.customer_portal_token}`,
    }, { status: 201 })
  } catch (err: unknown) {
    console.error('[checkin]', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
