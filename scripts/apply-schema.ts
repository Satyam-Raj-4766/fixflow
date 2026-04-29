// Script to apply schema via Supabase Management API
// Usage: npx tsx scripts/apply-schema.ts

import { createClient } from '@supabase/supabase-js'
import * as fs from 'fs'
import * as path from 'path'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env')
  process.exit(1)
}

// Extract project ref from URL
const projectRef = new URL(SUPABASE_URL).hostname.split('.')[0]

async function executeSQL(sql: string, label: string) {
  console.log(`\n⏳ Running: ${label}...`)
  
  const res = await fetch(`https://${projectRef}.supabase.co/rest/v1/rpc`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
    },
    body: JSON.stringify({ query: sql }),
  })

  // Try via pg_net or direct SQL endpoint
  // Supabase doesn't expose raw SQL via REST — we'll use the management API instead
  const mgmtRes = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
    },
    body: JSON.stringify({ query: sql }),
  })

  if (!mgmtRes.ok) {
    const text = await mgmtRes.text()
    console.error(`❌ ${label} failed:`, mgmtRes.status, text)
    return false
  }

  console.log(`✅ ${label} completed`)
  return true
}

async function main() {
  console.log('🔧 FixFlow Schema Setup')
  console.log(`   Project: ${projectRef}`)
  console.log(`   URL: ${SUPABASE_URL}`)

  const schemaPath = path.join(process.cwd(), 'supabase', 'migrations', '0001_schema.sql')
  const seedPath = path.join(process.cwd(), 'supabase', 'seed.sql')

  if (!fs.existsSync(schemaPath)) {
    console.error('❌ Schema file not found:', schemaPath)
    process.exit(1)
  }

  const schema = fs.readFileSync(schemaPath, 'utf-8')
  const seed = fs.existsSync(seedPath) ? fs.readFileSync(seedPath, 'utf-8') : null

  // Execute schema
  await executeSQL(schema, 'Schema migration')

  // Execute seed
  if (seed) {
    await executeSQL(seed, 'Seed data')
  }

  console.log('\n🎉 Done!')
}

main().catch(console.error)
