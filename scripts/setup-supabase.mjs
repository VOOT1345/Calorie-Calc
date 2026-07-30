#!/usr/bin/env node
import { writeFileSync, readFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')
const envPath = resolve(root, '.env')

function parseArgs() {
  const args = process.argv.slice(2)
  const out = {}
  for (const arg of args) {
    if (arg.startsWith('--url=')) out.url = arg.slice(6)
    if (arg.startsWith('--key=')) out.key = arg.slice(6)
    if (arg.startsWith('--gemini=')) out.gemini = arg.slice(9)
  }
  return out
}

function readExistingEnv() {
  if (!existsSync(envPath)) return {}
  const content = readFileSync(envPath, 'utf8')
  const env = {}
  for (const line of content.split('\n')) {
    const m = line.match(/^([A-Z_]+)=(.*)$/)
    if (m) env[m[1]] = m[2]
  }
  return env
}

async function testConnection(url, key) {
  const res = await fetch(`${url.replace(/\/$/, '')}/rest/v1/profiles?select=id&limit=1`, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
    },
  })
  if (res.status === 404 || res.status === 406) {
    return { ok: true, warn: 'Connected — run the migration SQL if tables are missing.' }
  }
  if (!res.ok) {
    const text = await res.text()
    return { ok: false, warn: `HTTP ${res.status}: ${text.slice(0, 120)}` }
  }
  return { ok: true }
}

const cli = parseArgs()
const existing = readExistingEnv()

const url = cli.url ?? process.env.VITE_SUPABASE_URL ?? existing.VITE_SUPABASE_URL
const key = cli.key ?? process.env.VITE_SUPABASE_ANON_KEY ?? existing.VITE_SUPABASE_ANON_KEY
const gemini = cli.gemini ?? process.env.VITE_GEMINI_API_KEY ?? existing.VITE_GEMINI_API_KEY ?? 'your-gemini-api-key'

if (!url || !key) {
  console.error(`
NutriAI Supabase setup

Usage:
  npm run setup:supabase -- --url=https://YOUR_PROJECT.supabase.co --key=YOUR_ANON_KEY

Or set env vars:
  VITE_SUPABASE_URL=...
  VITE_SUPABASE_ANON_KEY=...

Find credentials in Supabase Dashboard → Project Settings → API
  • Project URL  → VITE_SUPABASE_URL
  • anon public  → VITE_SUPABASE_ANON_KEY
`)
  process.exit(1)
}

if (!url.includes('supabase.co') && !url.includes('localhost')) {
  console.warn('Warning: URL does not look like a Supabase project URL.')
}

console.log('Testing connection...')
const result = await testConnection(url, key)
if (!result.ok) {
  console.error('Connection failed:', result.warn)
  process.exit(1)
}
if (result.warn) console.warn(result.warn)

const envContent = `# Supabase
VITE_SUPABASE_URL=${url}
VITE_SUPABASE_ANON_KEY=${key}

# Google Gemini
VITE_GEMINI_API_KEY=${gemini}
`

writeFileSync(envPath, envContent, 'utf8')
console.log(`\n✓ Wrote ${envPath}`)
console.log('\nNext steps:')
console.log('  1. Run migration: Supabase Dashboard → SQL Editor → paste supabase/migrations/20260730000000_nutriai_schema.sql')
console.log('     Or: supabase login && supabase link --project-ref YOUR_REF && supabase db push')
console.log('  2. Enable Email auth: Authentication → Providers → Email')
console.log('  3. Restart dev server: npm run dev')
