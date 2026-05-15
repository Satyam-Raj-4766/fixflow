import { createClient, createServiceClient } from './supabase'

export const BUCKETS = {
  ticketImages: 'ticket-images',
  invoices: 'invoices',
  receipts: 'receipts',
  signatures: 'signatures',
  challans: 'challans',
  logos: 'logos',
} as const

export type BucketName = (typeof BUCKETS)[keyof typeof BUCKETS]

export function tenantPath(tenantId: string, ...segments: string[]) {
  return [tenantId, ...segments].filter(Boolean).join('/')
}

export async function uploadFile(opts: {
  bucket: BucketName
  path: string
  file: ArrayBuffer | Buffer | Blob
  contentType?: string
  upsert?: boolean
}) {
  const supabase = await createClient()
  const { error } = await supabase.storage.from(opts.bucket).upload(opts.path, opts.file, {
    contentType: opts.contentType,
    upsert: opts.upsert ?? false,
  })
  if (error) throw error
  return opts.path
}

export async function getSignedUrl(bucket: BucketName, path: string, expiresInSeconds = 900) {
  const supabase = await createClient()
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresInSeconds)
  if (error) throw error
  return data.signedUrl
}

export async function getSignedUrlAdmin(bucket: BucketName, path: string, expiresInSeconds = 900) {
  const admin = createServiceClient()
  const { data, error } = await admin.storage.from(bucket).createSignedUrl(path, expiresInSeconds)
  if (error) throw error
  return data.signedUrl
}

export async function deleteFile(bucket: BucketName, paths: string[]) {
  const supabase = await createClient()
  const { error } = await supabase.storage.from(bucket).remove(paths)
  if (error) throw error
}

export function publicUrl(bucket: BucketName, path: string) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, '')
  return `${base}/storage/v1/object/public/${bucket}/${path}`
}
