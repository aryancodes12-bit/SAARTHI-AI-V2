import { Check } from 'lucide-react'

/**
 * JourneyPath — the signature "Path" motif.
 *
 * A hand-drawn-feeling dashed chariot trail. Life milestones sit as
 * waypoints along it: filled gold dots for what's behind, a hollow
 * pulsing dot for where the family stands now, faint hollow dots ahead.
 *
 * The dots encode *status*, not sequence position — families skip
 * milestones (no "baby", no "home purchase"), so numbering would lie.
 */
export default function JourneyPath({ milestones = [], onSelect, className = '' }) {
  if (!milestones.length) return null

  const n = milestones.length
  const nextIdx = milestones.findIndex(m => m.status === 'next')
  const traveledPct = nextIdx >= 0
    ? (nextIdx / (n - 1)) * 100
    : milestones.every(m => m.status === 'done')
      ? 100
      : 0

  // A gentle hand-drawn wobble along a horizontal line.
  const buildPath = () => {
    const y = 10
    const x0 = 3
    const x1 = 97
    if (n <= 1) return `M ${x0} ${y} L ${x1} ${y}`
    const seg = (x1 - x0) / (n - 1)
    let d = `M ${x0} ${y}`
    for (let i = 0; i < n - 1; i++) {
      const cx = x0 + seg * (i + 0.5)
      const cy = y + (i % 2 === 0 ? -2.4 : 2.4)
      d += ` Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${(x0 + seg * (i + 1)).toFixed(1)} ${y}`
    }
    return d
  }

  const d = buildPath()
  const xFor = (i) => `${(i / (n - 1)) * 100}%`

  const STATUS_META = {
    done: 'past',
    next: 'next',
    future: 'ahead',
  }

  return (
    <div className={`relative pb-14 ${className}`}>
      <div className="relative">
        {/* The chariot trail — faint whole, gold up to now.
            Line sits at 24px from the top of the container. */}
        <svg
          className="absolute left-1 right-1 top-0 h-12 w-[calc(100%-8px)] overflow-visible"
          viewBox="0 0 100 20"
          preserveAspectRatio="none"
          aria-hidden
        >
          <path
            d={d}
            fill="none"
            strokeWidth="1.6"
            strokeLinecap="round"
            pathLength="100"
            className="stroke-megh/30"
          />
          <path
            d={d}
            fill="none"
            strokeWidth="2.2"
            strokeLinecap="round"
            pathLength="100"
            className="stroke-diya path-draw"
            style={{ '--traveled': traveledPct }}
          />
        </svg>

        {milestones.map((m, i) => (
          <button
            key={m.key}
            onClick={() => m.status !== 'future' && onSelect?.(m)}
            style={{ left: xFor(i) }}
            className="absolute top-0 -translate-x-1/2 flex flex-col items-center group"
            aria-label={`${m.label} — ${STATUS_META[m.status]}`}
          >
            {/* Waypoint dot — self-centered on the 24px trail */}
            <span
              className={`relative mt-6 -translate-y-1/2 flex items-center justify-center rounded-full border transition-all duration-300 ${
                m.status === 'done'
                  ? 'w-6 h-6 bg-diya text-raat border-diya'
                  : m.status === 'next'
                    ? 'w-7 h-7 bg-safed text-raat border-diya'
                    : 'w-5 h-5 bg-dhoop border-2 border-megh/40 group-hover:border-megh'
              }`}
            >
              {m.status === 'next' && (
                <span className="absolute inset-0 rounded-full bg-diya/40 animate-ping" aria-hidden />
              )}
              {m.status === 'done' ? (
                <Check size={13} strokeWidth={3.5} />
              ) : m.status === 'next' ? (
                <span className="relative w-2.5 h-2.5 rounded-full bg-diya" aria-hidden />
              ) : null}
            </span>

            {/* Waypoint labels */}
            <span className="mt-4 flex flex-col items-center gap-0.5 whitespace-nowrap">
              <span
                className={`text-xs font-semibold tracking-tight ${
                  m.status === 'future' ? 'text-megh' : 'text-raat'
                }`}
              >
                {m.label}
              </span>
              <span
                className={`font-mono text-[9px] uppercase tracking-[0.18em] ${
                  m.status === 'done'
                    ? 'text-megh'
                    : m.status === 'next'
                      ? 'text-diya-hover'
                      : 'text-megh/50'
                }`}
              >
                {STATUS_META[m.status]}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
