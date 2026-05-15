import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'
import { BUCKETS, type BucketName } from '@/lib/storage'

const ALLOWED_BUCKETS: BucketName[] = Object.values(BUCKETS)

export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const url = new URL(req.url)
    const bucket = url.searchParams.get('bucket') || ''
    const path = url.searchParams.get('path') || ''
    if (!bucket || !path) return NextResponse.json({ error: 'bucket and path required' }, { status: 400 })
    if (!ALLOWED_BUCKETS.includes(bucket as BucketName)) {
      return NextResponse.json({ error: 'invalid bucket' }, { status: 400 })
    }

    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 900)
    if (error) throw error
    return NextResponse.json({ signed_url: data.signedUrl })
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal error' }, { status: 500 })
  }
}
