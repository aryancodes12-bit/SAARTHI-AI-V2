// src/firebase/firestore.js
import {
  doc, getDoc, setDoc, updateDoc, collection,
  addDoc, getDocs, query, where, orderBy,
  limit, serverTimestamp, arrayUnion, deleteDoc, onSnapshot
} from 'firebase/firestore'
import { db } from './config'

// ── Clean display name (removes underscores, numbers, capitalizes) ────
function sanitizeDisplayName(rawName) {
  if (!rawName) return 'SaarthiAI User'
  const cleaned = rawName
    .replace(/[_\d]/g, ' ')   // underscores & digits → space
    .replace(/\s+/g, ' ')      // collapse spaces
    .trim()
  if (!cleaned) return 'SaarthiAI User'
  return cleaned
    .split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ')
}

// ─── USER PROFILE ──────────────────────────────────────────────────
export const getUserProfile = async (uid) => {
  const snap = await getDoc(doc(db, 'users', uid))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export const updateUserProfile = async (uid, data) => {
  await updateDoc(doc(db, 'users', uid), { ...data, updatedAt: serverTimestamp() })
}

// ─── CREATE OR UPDATE USER PROFILE (called after login) ───────────
export const createOrUpdateUserProfile = async (user, provider) => {
  const userRef = doc(db, 'users', user.uid)
  const snap = await getDoc(userRef)

  const cleanName = sanitizeDisplayName(user.displayName)

  if (!snap.exists()) {
    // New user — create profile with sanitized name
    await setDoc(userRef, {
      uid: user.uid,
      email: user.email || null,
      phone: user.phoneNumber || null,
      displayName: cleanName,
      photoURL: user.photoURL || null,
      provider,
      role: 'customer',
      consentGiven: false,
      consentTimestamp: null,
      onboardingComplete: false,
      lifeEvents: [],
      behaviorData: {},
      createdAt: serverTimestamp(),
      lastLogin: serverTimestamp(),
    })
  } else {
    // Existing user — update last login & fix name if it was previously dirty
    await setDoc(userRef, {
      lastLogin: serverTimestamp(),
      displayName: cleanName,   // retroactively fix ugly names
    }, { merge: true })
  }
}

// ─── CONSENT ──────────────────────────────────────────────────────
export const saveConsent = async (uid, consentData) => {
  await updateDoc(doc(db, 'users', uid), {
    consentGiven: true,
    consentTimestamp: serverTimestamp(),
    consentVersion: '1.0',
    consentDetails: consentData,       // { marketing, analytics, aiProcessing }
  })
  // Audit trail
  await addDoc(collection(db, 'consentAudit'), {
    uid,
    action: 'CONSENT_GIVEN',
    data: consentData,
    timestamp: serverTimestamp(),
    ipHash: 'hashed_ip',               // Hash in production
  })
}

export const revokeConsent = async (uid) => {
  await updateDoc(doc(db, 'users', uid), {
    consentGiven: false,
    consentRevoked: serverTimestamp(),
  })
  await addDoc(collection(db, 'consentAudit'), {
    uid,
    action: 'CONSENT_REVOKED',
    timestamp: serverTimestamp(),
  })
}

// ─── LIFE EVENTS ──────────────────────────────────────────────────
export const addLifeEvent = async (uid, event) => {
  // Check for duplicates before adding — same event type should not be added twice
  const snap = await getDoc(doc(db, 'users', uid))
  const existing = snap.exists() ? (snap.data().lifeEvents || []) : []
  const alreadyExists = existing.some(e => e.type === event.type)
  if (alreadyExists) return // Skip duplicate
  await updateDoc(doc(db, 'users', uid), {
    lifeEvents: arrayUnion({ ...event, detectedAt: new Date().toISOString() }),
  })
}

export const getUserLifeEvents = async (uid) => {
  const snap = await getDoc(doc(db, 'users', uid))
  return snap.exists() ? (snap.data().lifeEvents || []) : []
}

// ─── RECOMMENDATIONS ──────────────────────────────────────────────
export const saveRecommendations = async (uid, recommendations) => {
  await setDoc(doc(db, 'recommendations', uid), {
    uid,
    recommendations,
    generatedAt: serverTimestamp(),
  })
}

export const getRecommendations = async (uid) => {
  const snap = await getDoc(doc(db, 'recommendations', uid))
  return snap.exists() ? snap.data().recommendations : []
}

// ─── CHAT MESSAGES ────────────────────────────────────────────────
export const saveChatMessage = async (uid, message) => {
  await addDoc(collection(db, 'chats', uid, 'messages'), {
    ...message,
    timestamp: serverTimestamp(),
  })
}

export const getChatHistory = async (uid, msgLimit = 50) => {
  const q = query(
    collection(db, 'chats', uid, 'messages'),
    orderBy('timestamp', 'asc'),
    limit(msgLimit)
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ ...d.data(), id: d.id }))
}

// ─── Delete all chat history for a user ────────────────────────────
export const deleteChatHistory = async (uid) => {
  const snap = await getDocs(collection(db, 'chats', uid, 'messages'))
  await Promise.all(snap.docs.map(d => deleteDoc(d.ref)))
}

// ─── BEHAVIOR TRACKING ────────────────────────────────────────────
export const trackBehavior = async (uid, event) => {
  await addDoc(collection(db, 'behaviorLogs'), {
    uid,
    event,
    timestamp: serverTimestamp(),
  })
}

// ─── AGENT DASHBOARD ──────────────────────────────────────────────
export const getAllUsers = async () => {
  const snap = await getDocs(collection(db, 'users'))
  return snap.docs.map(d => ({ ...d.data(), id: d.id }))
}

export const getAllCustomers = async () => {
  const q = query(collection(db, 'users'), where('role', '==', 'customer'))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ ...d.data(), id: d.id }))
}

export const getHighIntentCustomers = async () => {
  const q = query(
    collection(db, 'users'),
    where('role', '==', 'customer'),
    where('intentScore', '>=', 70),
    orderBy('intentScore', 'desc'),
    limit(20)
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ ...d.data(), id: d.id }))
}

// ─── PRODUCT CATALOG (single source of truth = src/data/insuranceProducts.json) ──
export const getAllProducts = async () => {
  const snap = await getDocs(collection(db, 'products'))
  return snap.docs.map(d => ({ ...d.data(), id: d.id }))
}

// Real-time live catalog for the Compare Plans table (no refresh needed).
export const getProductsLive = (onData, onError) => {
  const q = collection(db, 'products')
  return onSnapshot(q, (snap) => {
    onData(snap.docs.map(d => ({ ...d.data(), id: d.id })))
  }, onError)
}

// ─── CATALOG → COMPARE-TABLE TRANSFORM ────────────────────────────
// Maps the raw catalog product (+ its new `structured` block) into the shape
// PolicyCompare.jsx / CustomerDashboard / AdminPanel already expect, so no UI
// rewrite is required. `life` is presented as the `term` tab.

const CATEGORY_ALIAS = { life: 'term' }

function formatCover(value) {
  if (!value) return '—'
  if (value >= 10000000) return `₹${(value / 10000000).toLocaleString('en-IN', { maximumFractionDigits: 1 })} Cr`
  return `₹${(value / 100000).toLocaleString('en-IN', { maximumFractionDigits: 0 })} Lakhs`
}

function boolFeat(key, value) {
  return { key, type: 'boolean', value: !!value }
}

function textFeat(key, value, color) {
  return { key, type: 'text', value, color }
}

const FEATURE_BUILDERS = {
  health: (p, s) => [
    textFeat('coverAmount', formatCover(s.sumInsuredOptions?.[Math.floor(s.sumInsuredOptions.length / 2)] || s.sumInsuredOptions?.[0])),
    textFeat('hospitals', `${(s.networkHospitals || 10000).toLocaleString('en-IN')}+`, 'green'),
    textFeat('csr', `${s.csrPercent ?? 90}%`, (s.csrPercent ?? 90) >= 95 ? 'green' : (s.csrPercent ?? 90) >= 90 ? 'yellow' : undefined),
    textFeat('waitingPeriod', s.waitingPeriodMonths ? `${s.waitingPeriodMonths} Months` : '—'),
    textFeat('roomRent', s.roomRentCap === 'none' ? 'No Cap' : s.roomRentCap === '1%_sum_insured' ? '1% of SI' : 'Single AC', s.roomRentCap === 'none' ? 'green' : undefined),
    textFeat('copay', s.copayPercent ? `${s.copayPercent}%` : 'Nil', s.copayPercent ? undefined : 'green'),
    boolFeat('restoration', s.restoration),
    boolFeat('maternity', s.maternityCover),
  ],
  term: (p, s) => [
    textFeat('coverAmount', formatCover(s.coverAmount)),
    textFeat('term', s.termYears ? `Up to ${s.termYears} yrs` : '—'),
    textFeat('csr', `${s.csrPercent ?? 97}%`, (s.csrPercent ?? 97) >= 98 ? 'green' : (s.csrPercent ?? 97) >= 95 ? 'yellow' : undefined),
    boolFeat('rop', s.ropAvailable),
    boolFeat('accidental', s.accidentalRider),
    boolFeat('critical', s.criticalIllnessRider),
    boolFeat('waiver', s.premiumWaiver),
    textFeat('claimTime', s.claimTimeDays ? `< ${s.claimTimeDays} Days` : '—', 'green'),
  ],
  motor: (p, s) => [
    textFeat('coverAmount', s.idvRange ? `₹${(s.idvRange[1] / 100000).toFixed(1)}L IDV` : '—'),
    textFeat('network', `${(p.insurer.includes('SBI') || p.insurer.includes('Bajaj') ? 4000 : 7500).toLocaleString('en-IN')}+`, 'green'),
    textFeat('csr', '96%', 'green'),
    boolFeat('zeroDep', s.zeroDep),
    boolFeat('rti', s.rti),
    boolFeat('roadside', s.roadside),
    boolFeat('consumables', s.consumables),
    textFeat('inspection', s.inspection === 'self/video' ? 'Self / Video' : 'Surveyor'),
  ],
}

export function catalogToPolicy(p) {
  const s = p.structured || {}
  const category = CATEGORY_ALIAS[p.category] || p.category
  const basePremium = s.baseAnnualPremium || (category === 'health' ? 8200 : category === 'term' ? 12500 : 9800)
  const displaySI = category === 'term'
    ? s.coverAmount || 10000000
    : s.sumInsuredOptions?.[Math.floor((s.sumInsuredOptions?.length || 1) / 2)] || 1000000

  const builder = FEATURE_BUILDERS[category]
  return {
    ...p,
    category,
    premium: basePremium,
    cover: formatCover(displaySI),
    logo: p.logo || 'https://img.icons8.com/fluency/96/bank.png',
    features: builder ? builder(p, s) : [],
  }
}

export const getProductsByCategory = async (category) => {
  const raw = await getAllProducts()
  const key = CATEGORY_ALIAS[category] || category
  return raw.filter(p => (p.category || '').toLowerCase() === key).map(catalogToPolicy)
}

// ─── AUDIT TRAIL (DPDP) ───────────────────────────────────────────
export const logAuditEvent = async (uid, action, details = {}) => {
  await addDoc(collection(db, 'auditLog'), {
    uid,
    action,
    details,
    timestamp: serverTimestamp(),
  })
}

// ─── POLICIES (legacy helpers — now read from the unified `products` catalog) ──
export const getPoliciesByCategory = async (category) => getProductsByCategory(category)

export const getAllPolicies = async () => {
  const raw = await getAllProducts()
  return raw.map(catalogToPolicy)
}

export const addPolicy = async (policyData) => {
  const docRef = await addDoc(collection(db, 'products'), {
    ...policyData,
    createdAt: serverTimestamp()
  })
  return docRef.id
}

export const deletePolicy = async (policyId) => {
  await deleteDoc(doc(db, 'products', policyId))
}

export const deletePolicies = async (policyIds) => {
  const { writeBatch, doc } = await import('firebase/firestore')
  const batch = writeBatch(db)
  policyIds.forEach(id => {
    batch.delete(doc(db, 'products', id))
  })
  await batch.commit()
}

export const deleteAllPolicies = async () => {
  const { writeBatch, getDocs, collection } = await import('firebase/firestore')
  const snap = await getDocs(collection(db, 'products'))
  if (snap.empty) return
  const batch = writeBatch(db)
  snap.docs.forEach(doc => batch.delete(doc.ref))
  await batch.commit()
}

// In-app mirror of scripts/syncProductsToFirestore.js — upserts every product
// from the bundled catalog JSON. Server writes must pass the products rules
// (admin role). Returns the number of products written.
export const syncCatalogToFirestore = async () => {
  const raw = await import('../data/insuranceProducts.json')
  const products = Array.isArray(raw.default) ? raw.default : raw
  const { writeBatch } = await import('firebase/firestore')
  for (let i = 0; i < products.length; i += 450) {
    const chunk = products.slice(i, i + 450)
    const batch = writeBatch(db)
    chunk.forEach(p => {
      batch.set(doc(db, 'products', p.id), { ...p, syncedAt: serverTimestamp() }, { merge: true })
    })
    await batch.commit()
  }
  return products.length
}

// ─── PREMIUM FACTORS (admin-tunable, stored in Firestore) ───────────────────
const DEFAULT_PREMIUM_FACTORS = {
  ageBandMultipliers: { 25: 0.8, 35: 1.0, 45: 1.45, 55: 2.1, 75: 3.6 },
  saPerLakh: { health: 240, term: 110 },
  familySizeMultipliers: { '2A': 1.6, '2A1C': 1.85, '2A2C': 2.1 },
  regionalLoadingPct: 0.08,
  bmiLoadingPct: { overweight: 0.12, obese: 0.25 },
  occupationLoadingPct: { field: 0.15, hazardous: 0.45 },
  smokerLoadingPct: 0.5,
  gstPct: 0.18,
  monthlySurchargePct: 0.05,
}

export const getPremiumFactors = async () => {
  try {
    const snap = await getDoc(doc(db, 'config', 'premiumFactors'))
    return snap.exists() ? { ...DEFAULT_PREMIUM_FACTORS, ...snap.data() } : DEFAULT_PREMIUM_FACTORS
  } catch (e) {
    console.warn('Premium factors unavailable, using defaults:', e)
    return DEFAULT_PREMIUM_FACTORS
  }
}

export const getCalculatorProducts = async (categories = ['health', 'term']) => {
  const raw = await getAllProducts()
  return raw
    .filter(p => categories.includes(p.category))
    .map(catalogToPolicy)
    .sort((a, b) => a.premium - b.premium)
}

// ─── QUOTES (Premium Calculator persistence — replaces localStorage) ─────────
export const saveQuote = async (uid, quote) => {
  await addDoc(collection(db, 'users', uid, 'quotes'), {
    ...quote,
    createdAt: serverTimestamp()
  })
}

export const getSavedQuotes = async (uid) => {
  const q = query(
    collection(db, 'users', uid, 'quotes'),
    orderBy('createdAt', 'desc')
  )
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

// ─── USER PURCHASED POLICIES ──────────────────────────────────────
export const getPurchasedPolicies = async (uid) => {
  const userDoc = await getDoc(doc(db, 'users', uid))
  if (userDoc.exists()) {
    return userDoc.data().purchasedPolicies || []
  }
  return []
}

export const purchasePolicy = async (uid, policyData) => {
  const userRef = doc(db, 'users', uid)
  await updateDoc(userRef, {
    purchasedPolicies: arrayUnion({
      ...policyData,
      purchasedAt: new Date().toISOString()
    })
  })
}

// ─── SEED POLICIES ─────────────────────────────────────────────────────────
// REMOVED — the unified catalog in src/data/insuranceProducts.json is now the
// single source of truth. Populate Firestore with:
//   node scripts/syncProductsToFirestore.js
// (writes one doc per product to `products/{id}`, idempotent by design).