// src/ai/marketingCopy.js
// ─────────────────────────────────────────────────────────────────────────────
// Thin resolver — loads templates from marketingMessages.json, interpolates
// {{placeholders}} with user data. All marketing copy is now in one place.
// ─────────────────────────────────────────────────────────────────────────────

import messages from '../data/marketingMessages.json'

const BASE_URL = messages.baseUrl

// ─── Interpolation ──────────────────────────────────────────────────────────
export function interpolate(template, vars = {}) {
  if (!template) return ''
  let result = template
  for (const [key, value] of Object.entries(vars)) {
    result = result.replaceAll(`{{${key}}}`, String(value ?? ''))
  }
  return result
}

// ─── Label helpers (reused across templates) ────────────────────────────────
function dependentLabels(count) {
  if (count === 1) return { dependentsLabel: 'dependent', dependentsLabel2: 'your dependent' }
  return { dependentsLabel: 'dependents', dependentsLabel2: 'your family' }
}

// ─── Build template variables from status object ────────────────────────────
function buildVars(firstName, status, extra = {}) {
  const deps = parseInt(status?.dependents) || 0
  return {
    firstName,
    dependents: deps,
    ...dependentLabels(deps),
    baseUrl: BASE_URL,
    ...extra,
  }
}

// ─── General-purpose template resolver (for new consumers) ──────────────────
export function getTemplate(trigger, segment, channel) {
  const group = messages.triggers?.[trigger]
  if (!group) return null

  const bySegment = group[segment] || group
  const tpl = bySegment?.[channel]
  return tpl || null
}

// ─── Banner resolver ────────────────────────────────────────────────────────
export function getBannerForSegment(status) {
  const segment = status?.segment
  const tpl = messages.banners?.[segment]
  if (!tpl) return null

  const deps = parseInt(status?.dependents) || 0
  const vars = dependentLabels(deps)
  return {
    title: tpl.title,
    body: interpolate(tpl.body, { dependents: deps, ...vars }),
    cta: tpl.cta,
    url: tpl.url,
    color: tpl.color,
  }
}

// ─── Day 3 email ────────────────────────────────────────────────────────────
export function buildDay3Email(firstName, status) {
  const tpl = getTemplate('day3', status.segment, 'email')
  if (!tpl) return { subject: '', body: '' }
  const vars = buildVars(firstName, status)
  return { subject: interpolate(tpl.subject, vars), body: interpolate(tpl.body, vars) }
}

// ─── Day 7 email ────────────────────────────────────────────────────────────
export function buildDay7Email(firstName, status) {
  const tpl = getTemplate('day7', status.segment, 'email')
  if (!tpl) return { subject: '', body: '' }
  const vars = buildVars(firstName, status)
  return { subject: interpolate(tpl.subject, vars), body: interpolate(tpl.body, vars) }
}

// ─── Day 14 email ───────────────────────────────────────────────────────────
export function buildDay14Email(firstName, status) {
  const tpl = getTemplate('day14', status.segment, 'email')
  if (!tpl) return { subject: '', body: '' }
  const vars = buildVars(firstName, status)
  return { subject: interpolate(tpl.subject, vars), body: interpolate(tpl.body, vars) }
}

// ─── Inactivity email ───────────────────────────────────────────────────────
export function buildInactivityEmail(firstName, status) {
  const tpl = getTemplate('inactivity', status.segment, 'email')
  if (!tpl) return { subject: '', body: '' }
  const vars = buildVars(firstName, status)
  return { subject: interpolate(tpl.subject, vars), body: interpolate(tpl.body, vars) }
}

// ─── Product interest email ─────────────────────────────────────────────────
export function buildProductInterestEmail(firstName, status, productName, productType) {
  const group = messages.triggers?.productInterest
  if (!group) return { subject: '', body: '' }

  let key = productType
  if (status.isNewParent && productType === 'life') key = 'newParent_life'
  else if (status.isNewlyMarried && productType === 'life') key = 'newlyMarried_life'
  else if (status.isNewHomeowner && productType === 'life') key = 'newHomeowner_life'

  const tpl = group[key]?.email
  if (!tpl) return { subject: '', body: '' }

  const vars = buildVars(firstName, status, { productName, productType })
  return { subject: interpolate(tpl.subject, vars), body: interpolate(tpl.body, vars) }
}

// ─── Life event email (Cloud Functions use this) ────────────────────────────
export function getLifeEventEmail(eventLabel, firstName) {
  const group = messages.triggers?.lifeEvent
  const keyMap = {
    'New Baby': 'new_baby',
    'Getting Married': 'marriage',
    'Home Purchase': 'home_purchase',
  }
  const tpl = group?.[keyMap[eventLabel]]?.email || group?.default?.email
  if (!tpl) return { subject: '', html: '' }
  const vars = { firstName, eventLabel, baseUrl: BASE_URL }
  return { subject: interpolate(tpl.subject, vars), html: interpolate(tpl.html, vars) }
}

// ─── Claim update email (Cloud Functions use this) ──────────────────────────
export function getClaimUpdateEmail(status, claimId, firstName) {
  const tpl = messages.triggers?.claimUpdate?.[status]?.email
  if (!tpl) return { subject: '', html: '' }
  const vars = { firstName, claimId, baseUrl: BASE_URL }
  return { subject: interpolate(tpl.subject, vars), html: interpolate(tpl.html, vars) }
}

// ─── Claim update SMS (Cloud Functions use this) ────────────────────────────
export function getClaimUpdateSMS(status, claimId, firstName) {
  const tpl = messages.triggers?.claimUpdate?.[status]?.sms
  if (!tpl) return ''
  const vars = { firstName, claimId, baseUrl: BASE_URL }
  return interpolate(tpl, vars)
}

// ─── Claim update WhatsApp (Cloud Functions use this) ───────────────────────
export function getClaimUpdateWhatsApp(status, claimId, firstName) {
  const tpl = messages.triggers?.claimUpdate?.[status]?.whatsapp
  if (!tpl) return ''
  const vars = { firstName, claimId, baseUrl: BASE_URL }
  return interpolate(tpl, vars)
}

// ─── Life event WhatsApp (Cloud Functions use this) ─────────────────────────
export function getLifeEventWhatsApp(eventLabel, firstName) {
  const group = messages.triggers?.lifeEvent
  const keyMap = {
    'New Baby': 'new_baby',
    'Getting Married': 'marriage',
    'Home Purchase': 'home_purchase',
  }
  const tpl = group?.[keyMap[eventLabel]]?.whatsapp || group?.default?.whatsapp
  if (!tpl) return ''
  const vars = { firstName, eventLabel, baseUrl: BASE_URL }
  return interpolate(tpl, vars)
}

// ─── Scroll depth email ─────────────────────────────────────────────────────
export function getScrollDepthEmail(firstName) {
  const tpl = messages.triggers?.scrollDepth?.email
  if (!tpl) return { subject: '', body: '' }
  const vars = { firstName, baseUrl: BASE_URL }
  return { subject: interpolate(tpl.subject, vars), body: interpolate(tpl.body, vars) }
}

// ─── Time spent email ───────────────────────────────────────────────────────
export function getTimeSpentEmail(firstName) {
  const tpl = messages.triggers?.timeSpent?.email
  if (!tpl) return { subject: '', body: '' }
  const vars = { firstName, baseUrl: BASE_URL }
  return { subject: interpolate(tpl.subject, vars), body: interpolate(tpl.body, vars) }
}

// ─── Dashboard SMS (random pick, for client-side) ───────────────────────────
export function getDashboardSMS() {
  const templates = messages.triggers?.dashboard?.sms || []
  const tpl = templates[Math.floor(Math.random() * templates.length)]
  return interpolate(tpl, { baseUrl: BASE_URL })
}

// ─── Dashboard WhatsApp (random pick, for client-side) ──────────────────────
export function getDashboardWhatsApp() {
  const templates = messages.triggers?.dashboard?.whatsapp || []
  const tpl = templates[Math.floor(Math.random() * templates.length)]
  return interpolate(tpl, { baseUrl: BASE_URL })
}
