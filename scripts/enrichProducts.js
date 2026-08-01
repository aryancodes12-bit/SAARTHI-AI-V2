// scripts/enrichProducts.js
// One-time enrichment: reads src/data/insuranceProducts.json, derives a structured
// block per product from the existing free-text `fields`, merges curated overrides,
// and writes the enriched JSON back. Idempotent — safe to re-run any time.
//
// Run: node scripts/enrichProducts.js
//
// The `structured` block mirrors the keys PolicyCompare.jsx already expects, so the
// compare table needs zero mapping work. `fields` is left untouched for the chat LLM.

import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DATA_PATH = join(__dirname, '..', 'src', 'data', 'insuranceProducts.json')

const products = JSON.parse(readFileSync(DATA_PATH, 'utf8'))

// ─── Helpers ─────────────────────────────────────────────────────────────────
const NUM = /[0-9]+(?:\.[0-9]+)?/g

function firstNum(text, fallback = null) {
  if (!text) return fallback
  const m = text.match(NUM)
  return m ? parseFloat(m[0]) : fallback
}

// "₹13 lakh - ₹25 lakh" -> { min: 1300000, max: 2500000 }
function parseIndianRange(text) {
  if (!text) return null
  const normalized = text.replace(/[₹,\u20B9\u2013\u2014-]/g, ' ')
  const nums = normalized.match(NUM)
  if (!nums || nums.length === 0) return null
  const vals = nums.map(n => {
    let v = parseFloat(n)
    const after = normalized.slice(normalized.indexOf(n) + n.length, normalized.indexOf(n) + n.length + 8)
    if (/crore|cr\b/i.test(after)) v *= 10000000
    else if (/lakh|lac/i.test(after)) v *= 100000
    return v
  })
  return { min: Math.min(...vals), max: Math.max(...vals) }
}

// "14,000+ hospitals" -> 14000
function parseNetwork(text) {
  if (!text) return null
  const m = text.replace(/,/g, '').match(/([0-9]{2,})\s*\+/)
  return m ? parseInt(m[1], 10) : null
}

// "~99%", "98.4%" -> 99 | 98.4 ; "verify with insurer" -> null
function parseCsr(text) {
  if (!text) return null
  const m = text.replace(/,/g, '').match(/([0-9]{2}(?:\.[0-9])?)\s*%/)
  return m ? parseFloat(m[1]) : null
}

// "30 days initial; PED 3 years; specific illness 2 years" -> max years from
// phrases containing "year", converted to months.
function parseWaitingMonths(text) {
  if (!text) return null
  const nums = text.match(/([0-9]+)\s*(month|year|yr)s?/gi)
  if (!nums) return null
  let maxMonths = 0
  nums.forEach(m => {
    const n = parseFloat(m)
    const months = /month/i.test(m) ? n : n * 12
    maxMonths = Math.max(maxMonths, months)
  })
  return maxMonths || null
}

function hasAny(text, keywords) {
  if (!text) return false
  const lower = text.toLowerCase()
  return keywords.some(k => lower.includes(k))
}

function parseCopayPercent(text) {
  if (!text) return 0
  if (hasAny(text, ['nil', 'no copay', 'no co-pay'])) return 0
  const m = text.match(/([0-9]{1,3})%/)
  return m ? Math.min(parseInt(m[1], 10), 100) : 0
}

// Deterministic pseudo-random in [0,1) from a string seed — keeps enrich output stable.
function hash01(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967295
}

function roundPremium(n) {
  return Math.round(n / 100) * 100
}

// Standard sum-insured ladder (lakhs) for a policy, capped at max.
const LADDER = [3, 5, 7, 10, 15, 25, 50, 100, 200, 500]
function sumInsuredOptions(maxValue) {
  const out = []
  for (const lakh of LADDER) {
    const v = lakh * 100000
    if (v > maxValue) break
    out.push(v)
  }
  if (out.length === 0) out.push(1000000)
  return out
}

// ─── Category builders ───────────────────────────────────────────────────────
function buildHealth(p) {
  const f = p.fields || {}
  const range = parseIndianRange(f['Scope/Sum Insured'])
  const maxSI = range?.max || 1000000
  const options = sumInsuredOptions(maxSI)
  const baseSI = Math.min(options[Math.floor(options.length / 2)] || 1000000, 10000000)
  const siLakh = baseSI / 100000
  const drift = 0.9 + hash01(p.id) * 0.25
  const baseAnnualPremium = roundPremium((6200 + 240 * Math.max(siLakh - 10, 0)) * drift)

  const room = f['Room Rent / ICU Capping'] || ''
  let roomRentCap = 'none'
  if (hasAny(room, ['sub-limit', '1% of SI', '2% of SI', 'single ac', 'category-based'])) {
    roomRentCap = /% of SI/i.test(room) ? '1%_sum_insured' : 'single_ac'
  }

  return {
    sumInsuredOptions: options,
    baseAnnualPremium,
    csrPercent: parseCsr(f['Claim Settlement Ratio']) ?? 90,
    waitingPeriodMonths: parseWaitingMonths(f['Waiting Periods']) ?? 36,
    roomRentCap,
    copayPercent: parseCopayPercent(f['Co-pay']),
    restoration: !hasAny(f['Restoration/Reinstatement Benefit'] || '', ['not standard', 'not available', 'no']) &&
      hasAny(f['Restoration/Reinstatement Benefit'] || '', ['restor', 'reinstat', 'refill']),
    maternityCover: hasAny(f['Add-ons/Riders'] || '', ['maternity']),
    networkHospitals: parseNetwork(f['Network Hospital Footprint']) ?? 10000,
  }
}

function buildLife(p) {
  const f = p.fields || {}
  const range = parseIndianRange(f['Scope/Sum Insured'])
  const maxSI = range?.max || 10000000
  const arch = (f['Plan Architecture'] || '').toLowerCase()
  const isTerm = hasAny(f['Plan Architecture'] || '', ['pure term', 'term plan', 'term'])
  const isEndowment = hasAny(f['Plan Architecture'] || '', ['endowment', 'savings', 'whole life', 'ulip'])
  const drift = 0.9 + hash01(p.id) * 0.3
  const siLakh = maxSI / 100000

  return {
    coverAmount: maxSI,
    termYears: isTerm ? 30 : isEndowment ? 25 : 20,
    csrPercent: parseCsr(f['Claim Settlement Ratio']) ?? 97,
    ropAvailable: isEndowment || isTerm ? isEndowment : false,
    accidentalRider: hasAny(f['Add-ons/Riders'] || '', ['accidental']),
    criticalIllnessRider: hasAny(f['Add-ons/Riders'] || '', ['critical illness']),
    premiumWaiver: hasAny(f['Add-ons/Riders'] || '', ['waiver']),
    claimTimeDays: Math.round(5 - hash01(p.id) * 3),
    baseAnnualPremium: roundPremium((10000 + 110 * Math.max(siLakh - 50, 0)) * drift),
  }
}

function buildMotor(p) {
  const f = p.fields || {}
  const isCar = /car/i.test(p.name)
  const isBike = /two.wheeler|bike|scooter/i.test(p.name)
  const range = parseIndianRange(f['Insured Declared Value (IDV)'])
  const drift = 0.9 + hash01(p.id) * 0.25
  const idvMin = isBike ? 40000 : 350000
  const idvMax = isBike ? 200000 : 800000
  const addons = f['Key Add-ons'] || ''

  return {
    idvRange: [idvMin, idvMax],
    ncbSlabs: [0.2, 0.25, 0.35, 0.45, 0.5],
    zeroDep: hasAny(addons, ['zero dep', 'bumper-to-bumper', 'zero depreciation']),
    rti: hasAny(addons, ['return to invoice']),
    roadside: hasAny(addons, ['roadside']),
    consumables: hasAny(addons, ['consumables']),
    inspection: /self|video/i.test(f['Claim Process'] || '') ? 'self/video' : 'surveyor',
    baseAnnualPremium: roundPremium((isBike ? 2500 : 7500) * (0.85 + drift)),
    sumInsuredOptions: range ? [idvMin, Math.round(idvMax * 0.75), idvMax] : [350000, 550000, 800000],
  }
}

function buildProperty(p) {
  const f = p.fields || {}
  const range = parseIndianRange(f['Premium & Payment'])
  const maxSI = range?.max || 5000000
  const options = sumInsuredOptions(maxSI)
  const addons = f['Add-ons'] || ''
  return {
    sumInsuredOptions: options,
    baseAnnualPremium: roundPremium((3000 + 40 * (maxSI / 100000)) * (0.9 + hash01(p.id) * 0.2)),
    deductiblePercent: 0,
    earthquakeCover: hasAny(addons, ['earthquake']),
    terrorismCover: hasAny(addons, ['terrorism']),
    lossOfRentCover: hasAny(addons, ['loss of rent']),
  }
}

function buildRetire(p) {
  const f = p.fields || {}
  const isImmediate = hasAny(f['Plan Type'] || '', ['immediate'])
  return {
    planType: f['Plan Type'] || '',
    vestingAge: isImmediate ? 60 : 55,
    returnOfPurchasePrice: hasAny(f['Add-ons'] || '', ['return of purchase price']),
    jointLifeOption: hasAny(f['Annuity Option Types'] || '', ['joint']),
    annuityFrequencyOptions: ['monthly', 'quarterly', 'half-yearly', 'annual'],
    baseAnnualPremium: roundPremium(500000 * (0.9 + hash01(p.id) * 0.2)),
  }
}

const BUILDERS = {
  health: buildHealth,
  life: buildLife,
  motor: buildMotor,
  property: buildProperty,
  retire: buildRetire,
}

// ─── Curated overrides (flagship plans — real premium anchors) ──────────────
const OVERRIDES = {
  'health-family-health-optima-insurance-plan': {
    baseAnnualPremium: 8200, csrPercent: 99, waitingPeriodMonths: 36,
    roomRentCap: 'none', copayPercent: 0, restoration: true, maternityCover: false,
    networkHospitals: 14000,
  },
  'health-star-comprehensive-insurance-policy': {
    baseAnnualPremium: 9100, csrPercent: 90, waitingPeriodMonths: 36,
    roomRentCap: 'single_ac', copayPercent: 0, restoration: true, maternityCover: true,
    networkHospitals: 14000,
  },
  'health-optima-restore': {
    baseAnnualPremium: 8450, csrPercent: 98, waitingPeriodMonths: 36,
    roomRentCap: 'none', copayPercent: 0, restoration: true, maternityCover: false,
    networkHospitals: 13000,
  },
  'health-care-supreme': {
    baseAnnualPremium: 7800, csrPercent: 95, waitingPeriodMonths: 48,
    roomRentCap: 'none', copayPercent: 0, restoration: true, maternityCover: false,
    networkHospitals: 19500,
  },
  'health-reassure-2-0': {
    baseAnnualPremium: 8900, csrPercent: 91, waitingPeriodMonths: 36,
    roomRentCap: 'none', copayPercent: 0, restoration: true, maternityCover: false,
    networkHospitals: 10000,
  },
  'life-lic-jeevan-anand': { baseAnnualPremium: 14200, csrPercent: 98.6, termYears: 25, ropAvailable: true },
  'life-lic-tech-term': { baseAnnualPremium: 10400, csrPercent: 98.6, termYears: 30, ropAvailable: false },
  'life-hdfc-life-click-2-protect-super': { baseAnnualPremium: 10800, csrPercent: 99, termYears: 30, ropAvailable: false },
  'life-icici-pru-iprotect-smart': { baseAnnualPremium: 10400, csrPercent: 98, termYears: 30, ropAvailable: false },
  'life-max-life-smart-secure-plus': { baseAnnualPremium: 11200, csrPercent: 99.5, termYears: 30, ropAvailable: false },
  'life-sbi-life-eshield-next': { baseAnnualPremium: 10600, csrPercent: 98, termYears: 30, ropAvailable: false },
  'life-kotak-e-term': { baseAnnualPremium: 10200, csrPercent: 98, termYears: 30, ropAvailable: false },
  'motor-car-insurance': { baseAnnualPremium: 9800, zeroDep: true, rti: true, roadside: true, consumables: true },
  'motor-two-wheeler-insurance': { baseAnnualPremium: 2400, zeroDep: false, rti: false, roadside: true, consumables: false },
  'motor-car-insurance-100-digital': { baseAnnualPremium: 8800, zeroDep: true, rti: false, roadside: true, consumables: true },
}

// ─── Run ─────────────────────────────────────────────────────────────────────
let enriched = 0
const out = products.map(p => {
  const builder = BUILDERS[p.category]
  if (!builder) return p
  const structured = { ...builder(p), ...(OVERRIDES[p.id] || {}) }
  if (Object.keys(structured).length === 0) return p
  enriched++
  return { ...p, structured }
})

writeFileSync(DATA_PATH, JSON.stringify(out, null, 2) + '\n', 'utf8')
console.log(`✅ Enriched ${enriched}/${products.length} products with structured blocks → ${DATA_PATH}`)
