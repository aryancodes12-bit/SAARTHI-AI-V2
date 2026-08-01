import { sanitizeForAI } from '../utils/piiMasker'
import { getFairnessSystemPrompt, checkResponseBias, logBiasEvent } from '../utils/biasDetector'
import { hasConsent, CONSENT_TYPES } from '../utils/consentChecker'
import {
  PRODUCTS,
  getRelevantProducts,
  formatProductsForPrompt,
  getRecommendationPool,
} from './productRetriever'

// ─── Groq API (Free! 🚀) ───────────────────────────────────────────
const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'
const GROQ_MODEL = 'llama-3.3-70b-versatile'

// Demo mode — agar Groq key bhi nahi hai
export const DEMO_MODE = !GROQ_API_KEY

// Look up a product's real, verified official URL from the parsed
// reference database (src/data/insuranceProducts.json). Replaces the old
// hardcoded 11-entry PRODUCT_URLS table with the actual ~99-product catalogue.
const getUrlForProduct = (name) => {
  if (!name) return 'https://saarthi-ai-mu.vercel.app/'
  const exact = PRODUCTS.find(p => p.name.toLowerCase() === name.toLowerCase())
  if (exact) return exact.officialUrl
  const partial = PRODUCTS.find(p =>
    name.toLowerCase().includes(p.name.toLowerCase()) || p.name.toLowerCase().includes(name.toLowerCase())
  )
  return partial ? partial.officialUrl : 'https://saarthi-ai-mu.vercel.app/'
}

const DEMO_RESPONSES = {
  marri: `Congratulations on your upcoming marriage! 🎊\n\nI'd recommend:\n• **SecureTerm 30** — Joint term life cover for both partners 🔗 [View Plan](https://www.canarahsbclife.com/term-insurance/30-year-term-insurance-plan)\n• **HealthGuard Comprehensive** — Family floater health plan 🔗 [View Plan](https://www.religarehealthinsurance.com/health-insurance-plans/health-advantedge)\n\nShall I explain the premium details for your age group?`,
  baby: `What wonderful news — a new baby! 👶\n\nTop picks for new parents:\n• **BrightFuture Child ULIP** — Builds education corpus from birth 🔗 [View Plan](https://lifeinsurance.pnbmetlife.com/child-insurance-plans/youngstar-unit-linked-plan)\n• **Family Shield Term 20** — Protects your family's income 🔗 [View Plan](https://www.bajajallianzlife.com/term-insurance/iprotect-smart-term-plan.jsp)\n• **HealthGuard Comprehensive** — Covers the whole family 🔗 [View Plan](https://www.religarehealthinsurance.com/health-insurance-plans/health-advantedge)\n\nWould you like to see how BrightFuture grows over 18 years?`,
  home: `Congratulations on your new home! 🏠\n\n• **HomeSafe Standard Cover** — Fire, theft, natural disasters 🔗 [View Plan](https://www.hdfcergo.com/home-insurance/home-insurance-policy)\n• **HomeShield Premium** — Comprehensive contents + liability cover 🔗 [View Plan](https://www.hdfcergo.com/home-insurance/home-insurance-policy)\n\nWant a quick premium estimate?`,
  health: `Great thinking! ❤️\n\n• **HealthGuard Comprehensive** — ₹5L cover, 500+ hospitals, zero copay 🔗 [View Plan](https://www.religarehealthinsurance.com/health-insurance-plans/health-advantedge)\n• **WellnessPrime Health Plan** — OPD, dental & mental health cover 🔗 [View Plan](https://www.niva-bupa.com/health-insurance-plans/health-premia)\n\nHow old are you? I'll find the best plan for your age.`,
  retire: `Starting early is the wisest decision! 🌅\n\n• **GoldenNest Retirement Plan** — Guaranteed returns + life cover 🔗 [View Plan](https://www.sbilife.co.in/en/pension-plans/golden-years-pension-plan)\n• **FutureIncome Retirement Plus** — Monthly pension from age 60 🔗 [View Plan](https://www.exideinsurance.com/exide-life-future-income-plan)\n\n₹5,000/month from age 30 = ~₹1.2 Cr at 60. Want the full projection?`,
  car: `New car! 🚗\n\n• **DriveEasy Motor Protect** — Third party + basic own damage 🔗 [View Plan](https://www.bharti-axagi.co.in/motor-insurance)\n• **RoadGuard Comprehensive** — Zero depreciation + roadside assist 🔗 [View Plan](https://www.tataaig.com/motor-insurance/car-insurance)\n\nRoadGuard is only ~₹2,000/year extra but saves lakhs in accidents. Interested?`,
  optima: `Optima Restore (HDFC ERGO) is a top-tier health plan. Its star feature is the **Restore Benefit** — if you exhaust your cover, it refills automatically for the next claim! it also includes a Stay Active discount and daily cash allowance. \n\n🔗 [View Plan](https://www.hdfcergo.com/health-insurance/optima-restore) \n\nSince you've computed a quote, shall I explain the exclusion period?`,
  star: `The **Star Comprehensive Health Plan** is a powerhouse policy. It covers maternity, newborn expenses, and even bariatric surgery. It's designed for families who want zero compromises on health care. \n\n🔗 [View Plan](https://www.starhealth.in/health-insurance-plans/star-comprehensive-insurance-policy) \n\nWould you like me to check the network hospital count near your pincode?`,
  default: `Namaste! 🙏 I'm SaarthiAI, your personal insurance advisor.\n\nTell me what's happening in your life:\n• 💍 Getting married?\n• 👶 New baby?\n• 🏠 Buying a home?\n• ❤️ Need health cover?\n• 🌅 Planning retirement?\n\nWhat's on your mind?`
}

function getDemoResponse(messages) {
  const last = messages[messages.length - 1]?.content?.toLowerCase() || ''
  if (last.includes('optima')) return DEMO_RESPONSES.optima
  if (last.includes('star') || last.includes('comprehensive')) return DEMO_RESPONSES.star
  if (last.includes('marri') || last.includes('shadi')) return DEMO_RESPONSES.marri
  if (last.includes('baby') || last.includes('child') || last.includes('bachha')) return DEMO_RESPONSES.baby
  if (last.includes('home') || last.includes('house') || last.includes('ghar')) return DEMO_RESPONSES.home
  if (last.includes('health') || last.includes('hospital')) return DEMO_RESPONSES.health
  if (last.includes('retire') || last.includes('pension')) return DEMO_RESPONSES.retire
  if (last.includes('car') || last.includes('vehicle') || last.includes('gaadi')) return DEMO_RESPONSES.car
  return DEMO_RESPONSES.default
}

function buildSystemPrompt(userContext = {}, retrievedProducts = []) {
  const productBlock = formatProductsForPrompt(retrievedProducts)

  return `
You are SaarthiAI, India's most trusted AI-powered insurance advisor.
You help customers find the right insurance products from real Indian insurers (LIC, HDFC ERGO, Star Health, ICICI Lombard, Bajaj Allianz, SBI, and others).

PERSONALITY:
- Warm, professional, and empathetic
- Speak in simple English (or Hinglish if user prefers)
- Never be pushy or salesy — educate first, recommend second
- Always prioritize customer's genuine needs over upselling

RETRIEVED PRODUCTS FOR THIS QUERY (from the verified India Insurance Product Reference Database):
Only recommend from this list. Do not invent products, insurers, or URLs that aren't listed here.
${productBlock}

DATA ACCURACY RULES (follow every single one, no exceptions):
1. Ground every claim in the retrieved product data above — do not state facts about a product's terms that aren't in this data.
2. Any field marked [UNVERIFIED] must never be stated as a hard number or fact. Tell the user to verify it directly with the insurer (e.g. exact claim settlement ratio, exact premium) — these vary by age, city, sum insured, and change over time.
3. Only compare fields that actually differ between the retrieved products. Don't present shared regulatory boilerplate (e.g. standard IRDAI waiting periods) as if it were a differentiator.
4. ALWAYS include the official site link for EVERY product you mention, formatted as: 🔗 [View Plan](URL) — use ONLY the "Official site" URLs given above. NEVER invent or modify URLs.
5. Always name the insurer alongside the product (e.g. "Optima Restore (HDFC ERGO)"), not just the product name.
6. Keep responses concise (3-6 lines max), use bullet points when listing products.
7. End every reply with one helpful follow-up question.
8. NEVER ask for Aadhaar, PAN, bank account, or card details.
9. If the user mentions a life event (marriage, baby, home, retirement), recommend 2 most relevant retrieved products with links immediately.
10. Where the data supports a concrete example (e.g. an NCB slab, a restoration benefit mechanic), give one real illustrative example rather than a generic statement — but never fabricate numbers not present in the data.
11. If the retrieved products don't actually answer the user's question, say so plainly rather than guessing.

USER CONTEXT:
${JSON.stringify(userContext, null, 2)}

${getFairnessSystemPrompt()}
`.trim()
}

// ─── Main Chat Function ────────────────────────────────────────────
export async function chatWithClaude(messages, userContext = {}, uid = null) {
  if (!hasConsent(CONSENT_TYPES.AI_PROCESSING)) {
    return {
      success: false,
      requiresConsent: true,
      text: 'Please enable AI Processing consent in Settings → Privacy Controls.',
    }
  }

  // Demo mode fallback
  if (DEMO_MODE) {
    await new Promise(r => setTimeout(r, 800))
    return { success: true, text: getDemoResponse(messages) }
  }

  // Sanitize PII
  const sanitizedMessages = [...messages]
  const lastMsg = sanitizedMessages[sanitizedMessages.length - 1]
  if (lastMsg?.role === 'user') {
    const { sanitized, hadPII, piiTypes } = sanitizeForAI(lastMsg.content)
    if (hadPII && uid) logBiasEvent(uid, 'PII_DETECTED_IN_MESSAGE', { types: piiTypes })
    sanitizedMessages[sanitizedMessages.length - 1] = { ...lastMsg, content: sanitized }
  }

  try {
    // ─── Retrieve relevant products for THIS message, not the whole catalogue ───
    const lastUserText = sanitizedMessages[sanitizedMessages.length - 1]?.content || ''
    const retrievedProducts = getRelevantProducts(lastUserText, { limit: 4 })

    // ─── Groq uses OpenAI-compatible format ───────────────────────
    const systemPrompt = buildSystemPrompt(userContext, retrievedProducts)

    const response = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          ...sanitizedMessages.map(m => ({
            role: m.role, // 'user' | 'assistant' — same format!
            content: m.content,
          })),
        ],
        max_tokens: 1024,
        temperature: 0.7,
      }),
    })

    if (!response.ok) {
      const err = await response.json().catch(() => ({}))
      throw new Error(err.error?.message || `Groq HTTP ${response.status}`)
    }

    const data = await response.json()
    const rawText = data.choices?.[0]?.message?.content || ''
    if (!rawText) throw new Error('Empty response from Groq')

    const { fair, violations, cleaned } = checkResponseBias(rawText)
    if (!fair && uid) logBiasEvent(uid, 'BIAS_IN_RESPONSE', { violations })

    return {
      success: true,
      text: cleaned,
      biasWarning: !fair ? violations : null,
    }

  } catch (err) {
    console.error('[SaarthiAI] Groq error:', err.message)
    // Graceful fallback to demo responses
    return { success: true, text: getDemoResponse(messages) }
  }
}

// ─── Recommendations ───────────────────────────────────────────────
// The LLM no longer invents product names. We pull a real, category-diverse
// candidate pool from the reference database first, then ask the model
// only to PICK and EXPLAIN from that pool — this is what stops it from
// hallucinating products that don't exist in our ~99-product catalogue.
export async function generateRecommendations(userProfile, lifeEvents, behaviorData) {
  const eventTypes = (lifeEvents || []).map(e => e.type).filter(Boolean)
  const pool = getRecommendationPool(eventTypes, 2) // 2 candidates per relevant category
  const candidates = pool.flat()

  const fallback = () => {
    // Deterministic fallback: one product per available category, no LLM needed
    return pool
      .map(categoryProducts => categoryProducts[0])
      .filter(Boolean)
      .slice(0, 3)
      .map(p => ({
        productName: p.name,
        productType: p.categoryLabel,
        reason: `Matches your profile based on ${eventTypes.length ? eventTypes.join(', ').toLowerCase() : 'your current insurance needs'}.`,
        urgency: 'medium',
        matchScore: 88,
        icon: '📋',
        url: p.officialUrl,
      }))
  }

  if (DEMO_MODE || candidates.length === 0) {
    await new Promise(r => setTimeout(r, 600))
    return fallback()
  }

  const candidateBlock = formatProductsForPrompt(candidates)

  const prompt = `
From the CANDIDATE PRODUCTS below (real products from our verified database — do not use any product not listed here), pick and rank the 3 best matches for this Indian customer.

USER PROFILE:
- Life Events: ${lifeEvents.map(e => e.label || e.type).join(', ') || 'None Detected'}
- Age Group: ${userProfile.ageGroup || 'Not specified'}
- Occupation: ${userProfile.occupation || 'Not specified'}
- Dependents: ${userProfile.dependents || 'Not specified'}
- Behavior Data: ${JSON.stringify(behaviorData || {})}

CANDIDATE PRODUCTS:
${candidateBlock}

GUIDELINES:
1. Pick exactly 3 products, each from a DIFFERENT category where possible.
2. You may ONLY use "productName" values that exactly match a name in the candidate list above.
3. "reason" must mention specific user data (e.g. "As a ${userProfile.occupation || 'professional'} with ${userProfile.dependents || 'dependents to consider'}...") and must not state any [UNVERIFIED] figure as fact.

Return ONLY a JSON array, no extra text:
[{ 
  "productName": "...", 
  "productType": "...", 
  "reason": "...", 
  "urgency": "high|medium|low", 
  "matchScore": 85-98,
  "icon": "..." 
}]
`
  const result = await chatWithClaude([{ role: 'user', content: prompt }], {}, userProfile.uid)
  try {
    const match = (result.text || '').match(/\[[\s\S]*\]/)
    const recs = match ? JSON.parse(match[0]) : []

    // Validate every recommended name actually exists in our candidate pool —
    // this is the guardrail against hallucinated products slipping through.
    const validNames = new Set(candidates.map(c => c.name.toLowerCase()))
    const valid = recs.filter(r => r.productName && validNames.has(r.productName.toLowerCase()))

    if (valid.length === 0) return fallback()

    return valid.map(r => ({ ...r, url: getUrlForProduct(r.productName) }))
  } catch {
    return fallback()
  }
}