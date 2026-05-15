import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'
import { BUCKETS, tenantPath, type BucketName } from '@/lib/storage'

const ALLOWED_BUCKETS: BucketName[] = [BUCKETS.receipts, BUCKETS.signatures, BUCKETS.challans, BUCKETS.logos]

// Generic upload endpoint for non-ticket files (receipts, signatures, challans, logos).
// Ticket-image uploads still go through /api/v1/tickets/:id/images for relational tracking.
export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase.from('users').select('tenant_id').eq('id', user.id).single()
    if (!profile) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const formData = await req.formData()
    const file = formData.get('file') as File | null
    const bucket = (formData.get('bucket') as string) || BUCKETS.receipts
    const subfolder = (formData.get('subfolder') as string) || ''

    if (!file || file.size === 0) return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    if (!ALLOWED_BUCKETS.includes(bucket as BucketName)) {
      return NextResponse.json({ error: `bucket must be one of: ${ALLOWED_BUCKETS.join(', ')}` }, { status: 400 })
    }

    const ext = (file.name.split('.').pop() || 'bin').toLowerCase()
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${ext}`
    const path = tenantPath(profile.tenant_id, subfolder, filename)
    const buffer = await file.arrayBuffer()

    const { error } = await supabase.storage.from(bucket).upload(path, buffer, {
      contentType: file.type,
      upsert: false,
    })
    if (error) throw error

    // Generate a signed URL for immediate display
    const { data: signed } = await supabase.storage.from(bucket).createSignedUrl(path, 3600)

    return NextResponse.json({ path, bucket, signed_url: signed?.signedUrl }, { status: 201 })
  } catch (err: unknown) {
    console.error('[upload]', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
