// Apply FixFlow schema to Supabase PostgreSQL
// Usage: node scripts/apply-schema.mjs

import pg from 'pg'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Supabase direct connection string
// Format: postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres
const DATABASE_URL = process.env.DATABASE_URL

if (!DATABASE_URL) {
  console.error(`
❌ DATABASE_URL not set.

Add it to your .env file. You can find it in Supabase Dashboard:
  Settings → Database → Connection string → URI

Format:
  DATABASE_URL=postgresql://postgres.zlrtdhldowpudinwqsav:[YOUR-DB-PASSWORD]@aws-0-ap-south-1.pooler.supabase.com:6543/postgres
`)
  process.exit(1)
}

const client = new pg.Client({ connectionString: DATABASE_URL })

async function main() {
  console.log('🔧 FixFlow Schema Setup\n')

  try {
    console.log('📡 Connecting to database...')
    await client.connect()
    console.log('✅ Connected\n')

    // 1. Apply schema
    const schemaPath = path.join(__dirname, '..', 'supabase', 'migrations', '0001_schema.sql')
    const schema = fs.readFileSync(schemaPath, 'utf-8')
    console.log('⏳ Applying schema migration...')
    await client.query(schema)
    console.log('✅ Schema applied\n')

    // 2. Apply seed data
    const seedPath = path.join(__dirname, '..', 'supabase', 'seed.sql')
    if (fs.existsSync(seedPath)) {
      const seed = fs.readFileSync(seedPath, 'utf-8')
      console.log('⏳ Inserting seed data...')
      await client.query(seed)
      console.log('✅ Seed data inserted\n')
    }

    // 3. Verify tables
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `)
    console.log('📋 Tables in database:')
    result.rows.forEach(r => console.log(`   • ${r.table_name}`))
    console.log(`\n🎉 Done! ${result.rows.length} tables created.`)

  } catch (err) {
    console.error('❌ Error:', err.message)
    process.exit(1)
  } finally {
    await client.end()
  }
}

main()
