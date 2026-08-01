// src/ai/userStatus.js
// ─────────────────────────────────────────────────────────────────────────────
// Computes a rich user status object based on profile, policies, and life events
// ─────────────────────────────────────────────────────────────────────────────

export function computeUserStatus(userProfile, purchasedPolicies = [], lifeEvents = []) {
  const dependents = parseInt(userProfile?.dependents) || 0
  const incomeBand = userProfile?.income || 'unknown'
  const ageGroup = userProfile?.ageGroup || 'unknown'
  const hasHealthCover = purchasedPolicies.some(p => p.category === 'health')
  const hasLifeCover = purchasedPolicies.some(p => p.category === 'life')
  const coverageGaps = []
  if (!hasHealthCover) coverageGaps.push('health')
  if (!hasLifeCover && dependents > 0) coverageGaps.push('life')

  return {
    dependents,
    incomeBand,
    ageGroup,
    occupation: userProfile?.occupation || 'unknown',
    isNewParent: lifeEvents.includes('new_baby'),
    isNewlyMarried: lifeEvents.includes('marriage'),
    isNewHomeowner: lifeEvents.includes('home_purchase'),
    hasAnyPolicy: purchasedPolicies.length > 0,
    coverageGaps,
    segment: classify({ dependents, hasHealthCover, hasLifeCover, purchasedPolicies }),
  }
}

function classify({ dependents, hasHealthCover, hasLifeCover, purchasedPolicies }) {
  if (purchasedPolicies.length === 0 && dependents === 0) return 'young_unprotected'
  if (purchasedPolicies.length === 0 && dependents > 0) return 'family_unprotected'
  if (!hasLifeCover && dependents > 0) return 'partial_gap_life'
  if (!hasHealthCover) return 'partial_gap_health'
  return 'covered'
}