// scripts/syncProductsToFirestore.js
// One-way mirror: src/data/insuranceProducts.json → Firestore `products/{id}`.
// The JSON is the single source of truth; Firestore is just a mirror for the app.
// Idempotent — re-running upserts existing docs by `id` instead of duplicating.
//
// Run: node scripts/syncProductsToFirestore.js
//
// Credentials: uses Application Default Credentials. Either set the
// GOOGLE_APPLICATION_CREDENTIALS env var to a service-account key path, or run
// `firebase login` + `gcloud auth application-default login` once. The project
// id is taken from the root .env (VITE_FIREBASE_PROJECT_ID) or --project flag.

import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const require = createRequire(import.meta.url)

// Load .env (Firebase project id + optional service-account path) — never overrides real env vars.
const envFile = join(ROOT, '.env')
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}

const PROJECT_ID =
  process.env.GOOGLE_CLOUD_PROJECT ||
  process.env.FIREBASE_PROJECT_ID ||
  process.env.VITE_FIREBASE_PROJECT_ID ||
  process.argv.find((a, i) => a === '--project' && process.argv[i + 1]) ||
  null

if (!PROJECT_ID) {
  console.error('❌ No Firebase project id found. Set VITE_FIREBASE_PROJECT_ID in .env or pass --project <id>.')
  process.exit(1)
}

const admin = require('firebase-admin')
const { getFirestore, FieldValue } = require('firebase-admin/firestore')
// firebase-admin v14: applicationDefault() is top-level, apps via getApps()/getFirestore()
if (!admin.getApps().length) {
  admin.initializeApp({ projectId: PROJECT_ID, credential: admin.applicationDefault() })
}
const db = getFirestore()

const products = JSON.parse(readFileSync(join(ROOT, 'src', 'data', 'insuranceProducts.json'), 'utf8'))

async function sync() {
  const batchSize = 450 // stay under the 500-write batch limit
  let written = 0

  for (let i = 0; i < products.length; i += batchSize) {
    const chunk = products.slice(i, i + batchSize)
    const batch = db.batch()
    chunk.forEach(p => {
      batch.set(db.collection('products').doc(p.id), { ...p, syncedAt: FieldValue.serverTimestamp() }, { merge: true })
    })
    await batch.commit()
    written += chunk.length
  }

  console.log(`✅ Synced ${written}/${products.length} products to Firestore 'products' (project: ${PROJECT_ID}).`)
  console.log('   Run again any time insuranceProducts.json changes — it upserts by id.')
}

sync().catch(err => {
  console.error('❌ Sync failed:', err.message)
  if (/credential|metadata server|permission/i.test(err.message)) {
    console.error('   → Point GOOGLE_APPLICATION_CREDENTIALS at a service-account key, or run `firebase login`.')
  }
  process.exit(1)
})
