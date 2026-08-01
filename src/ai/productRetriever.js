/**
 * Product Retriever
 * -------------------
 * Turns the ~99-record insurance reference database (parsed from
 * india_insurance_reference_database.html into src/data/insuranceProducts.json)
 * into a lightweight retrieval layer for the chat agent.
 *
 * No embeddings/vector DB needed at this size — category + keyword
 * filtering over a flat JSON array is fast and cheap, and easy to
 * re-run whenever the reference file is refreshed.
 */

import PRODUCTS from '../data/insuranceProducts.json'

// ─── Category keyword map (English + common Hinglish terms) ───────
const CATEGORY_KEYWORDS = {
  health: ['health', 'hospital', 'mediclaim', 'surgery', 'illness', 'ped', 'pre-existing', 'copay', 'co-pay', 'icu', 'room rent', 'bimari', 'aspatal'],
  motor: ['car', 'bike', 'vehicle', 'motor', 'two-wheeler', 'four-wheeler', 'idv', 'ncb', 'gaadi', 'scooter', 'accident (vehicle)'],
  life: ['term', 'life insurance', 'life cover', 'death benefit', 'family income', 'ulip', 'endowment', 'zindagi', 'bima'],
  property: ['home', 'house', 'property', 'flat', 'apartment', 'fire', 'burglary', 'tenant', 'landlord', 'ghar', 'makaan'],
  retire: ['retire', 'pension', 'annuity', 'vesting', 'senior citizen', 'retirement'],
}

// Maps the app's existing LIFE_EVENTS (lifeEventDetector.js) to reference-DB categories
export const LIFE_EVENT_TO_CATEGORIES = {
  MARRIAGE: ['life', 'health'],
  NEW_BABY: ['life', 'health'],
  HOME_PURCHASE: ['property', 'life'],
  NEW_JOB: ['health', 'life'],
  RETIREMENT_PLAN: ['retire'],
  HEALTH_CONCERN: ['health'],
  CAR_PURCHASE: ['motor'],
  BUSINESS_START: ['life', 'health'],
}

// Fields worth surfacing per category — these are the ones that actually
// differ between products in a category; the rest is largely shared
// regulatory boilerplate (IRDAI-mandated terms) and adds prompt bulk
// without adding distinguishing signal.
const KEY_FIELDS_BY_CATEGORY = {
  health: ['Scope/Sum Insured', 'Waiting Periods', 'Room Rent / ICU Capping', 'Network Hospital Footprint', 'Restoration/Reinstatement Benefit', 'Co-pay'],
  motor: ['Coverage Type', 'No Claim Bonus (NCB)', 'Key Add-ons', 'Deductibles'],
  life: ['Plan Architecture', 'Payout Modes', 'Surrender Value/Loan Terms', 'Underwriting Factors'],
  property: ['Perils Covered', 'Structure vs Contents Valuation', 'Tenant/Landlord Liability'],
  retire: ['Plan Type', 'Annuity Option Types', 'Vesting Age / Accumulation Phase', 'Commutation Limit'],
}

/**
 * Detect which reference-DB categories a free-text message is about.
 * Returns [] if nothing matches (caller should fall back to a small
 * general spread rather than nothing).
 */
export function detectCategories(message = '') {
  const text = message.toLowerCase()
  const hits = Object.entries(CATEGORY_KEYWORDS)
    .filter(([, keywords]) => keywords.some(k => text.includes(k)))
    .map(([cat]) => cat)
  return [...new Set(hits)]
}

/**
 * Find products whose name or insurer is directly named in the message.
 * Lets the bot answer "tell me about Optima Restore" precisely.
 */
function findNamedProducts(message = '') {
  const text = message.toLowerCase()
  return PRODUCTS.filter(p =>
    text.includes(p.name.toLowerCase()) || text.includes(p.insurer.toLowerCase())
  )
}

/**
 * Core retrieval function.
 * @param {string} message - latest user message (or a synthetic query)
 * @param {object} opts
 * @param {string[]} [opts.categories] - force specific categories (e.g. from a detected life event)
 * @param {number} [opts.limit] - max products to return (default 4)
 */
export function getRelevantProducts(message = '', opts = {}) {
  const { limit = 4 } = opts
  let categories = opts.categories?.length ? opts.categories : detectCategories(message)

  // Named-product lookup takes priority (e.g. "Optima Restore" query)
  const named = findNamedProducts(message)
  if (named.length > 0) {
    return dedupeByInsurerAndName(named).slice(0, limit)
  }

  if (categories.length === 0) {
    // No signal — return one representative product per category so the
    // model has something concrete to ground a general answer in.
    return Object.keys(CATEGORY_KEYWORDS).map(cat => PRODUCTS.find(p => p.category === cat)).filter(Boolean)
  }

  const pool = PRODUCTS.filter(p => categories.includes(p.category))

  // Prefer variety across insurers so the model isn't just handed 4
  // near-identical products from the same company.
  const diversified = dedupeByInsurerAndName(pool)
  return diversified.slice(0, limit)
}

function dedupeByInsurerAndName(products) {
  const seenInsurers = new Set()
  const primary = []
  const rest = []
  for (const p of products) {
    if (!seenInsurers.has(p.insurer)) {
      seenInsurers.add(p.insurer)
      primary.push(p)
    } else {
      rest.push(p)
    }
  }
  return [...primary, ...rest]
}

/**
 * Serialize retrieved products into a compact block for the system prompt.
 * Only includes the category's key differentiating fields (not the full
 * 10-15 field boilerplate) to keep token usage low.
 */
export function formatProductsForPrompt(products = []) {
  if (products.length === 0) return 'No specific products retrieved for this query.'

  return products.map(p => {
    const keyFields = KEY_FIELDS_BY_CATEGORY[p.category] || Object.keys(p.fields).slice(0, 4)
    const fieldLines = keyFields
      .filter(f => p.fields[f])
      .map(f => {
        const flagged = p.needsVerification.includes(f)
        return `    - ${f}: ${p.fields[f]}${flagged ? '  [UNVERIFIED — tell user to confirm with insurer, do not state as fact]' : ''}`
      })
      .join('\n')

    return `• ${p.name} (${p.categoryLabel}) — ${p.insurer}\n${fieldLines}\n    - Official site: ${p.officialUrl}`
  }).join('\n\n')
}

/**
 * Get a spread of products for recommendation generation, biased toward
 * the categories implied by the user's life events, guaranteeing category
 * diversity (so we don't return 3 health plans).
 */
export function getRecommendationPool(lifeEventTypes = [], limitPerCategory = 3) {
  const categories = lifeEventTypes.length
    ? [...new Set(lifeEventTypes.flatMap(t => LIFE_EVENT_TO_CATEGORIES[t] || []))]
    : Object.keys(CATEGORY_KEYWORDS)

  return categories.map(cat => {
    const inCat = PRODUCTS.filter(p => p.category === cat)
    return dedupeByInsurerAndName(inCat).slice(0, limitPerCategory)
  })
}

export { PRODUCTS, CATEGORY_KEYWORDS, KEY_FIELDS_BY_CATEGORY }
