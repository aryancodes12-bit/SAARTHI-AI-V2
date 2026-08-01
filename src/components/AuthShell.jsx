import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'

const JOURNEY = [
  { title: 'Sense life events', desc: 'Saarthi reads the road with you, quietly.' },
  { title: 'You stay in control', desc: 'Every consent is yours. DPDP 2023 first.' },
  { title: 'Coverage that fits', desc: 'AI matches the right plan for your stage.' },
]

/**
 * Shared surface for auth screens.
 * The gold dashed arc at the bottom of the card is the signature
 * "Path" motif — the beginning of the journey, running off-screen.
 */
export default function AuthShell({ opener, subtitle, children }) {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-dhoop flex items-center justify-center p-4 relative overflow-hidden">
      {/* faint lamp glow — disciplined, not decorative noise */}
      <div className="absolute -top-28 -right-28 w-96 h-96 rounded-full bg-diya/10 blur-3xl pointer-events-none" aria-hidden />
      <div className="absolute -bottom-32 -left-32 w-80 h-80 rounded-full bg-raat/5 blur-3xl pointer-events-none" aria-hidden />

      <div className="w-full max-w-4xl relative">
        <div className="grid lg:grid-cols-[1fr_360px] gap-12 lg:gap-16 items-center">

          {/* Left — brand and the path ahead */}
          <div className="hidden lg:flex flex-col">
            <div className="inline-flex items-center gap-2.5 mb-12">
              <img
                src="https://i.ibb.co/DywMwv9/Saarthie-1-removebg-preview.png"
                alt="SaarthiAI"
                className="w-10 h-10 object-contain"
              />
              <span className="text-raat text-xl font-semibold tracking-tight">
                saarthi<span className="text-diya">ai</span>
              </span>
            </div>

            <h1 className="font-display italic text-[46px] leading-[1.1] text-raat max-w-md">
              {opener}
            </h1>
            <p className="text-megh text-base mt-4 max-w-sm leading-relaxed">{subtitle}</p>

            <div className="mt-14">
              <span className="text-[11px] font-medium tracking-widest uppercase text-megh/70">
                The road ahead
              </span>
              <div className="mt-6 space-y-8 relative">
                <span
                  className="absolute left-[5px] top-2 bottom-2 w-px border-l-2 border-dashed border-megh/40"
                  aria-hidden
                />
                {JOURNEY.map(item => (
                  <div key={item.title} className="flex items-start gap-4">
                    <span className="w-[11px] h-[11px] rounded-full bg-diya border-2 border-dhoop mt-1 relative z-10" />
                    <div>
                      <p className="text-sm font-semibold text-raat">{item.title}</p>
                      <p className="text-xs text-megh mt-0.5 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <p className="mt-14 text-[11px] tracking-wide text-megh/80">
              IRDAI Registered · Responsible AI · Consent-first
            </p>
          </div>

          {/* Right — auth card */}
          <div className="mx-auto w-full max-w-sm lg:max-w-none">
            {/* mobile / stacked header */}
            <div className="mb-9 text-center lg:hidden">
              <div className="inline-flex items-center gap-2.5 mb-4">
                <img
                  src="https://i.ibb.co/DywMwv9/Saarthie-1-removebg-preview.png"
                  alt="SaarthiAI"
                  className="w-9 h-9 object-contain"
                />
                <span className="text-raat text-xl font-semibold tracking-tight">
                  saarthi<span className="text-diya">ai</span>
                </span>
              </div>

              <h1 className="font-display italic text-[32px] leading-tight text-raat">
                {opener}
              </h1>
              <p className="text-megh text-sm mt-2">{subtitle}</p>
            </div>

            <div className="relative bg-safed border border-megh/20 rounded-xl overflow-hidden">
              {children}

              {/* The gold arc — a chariot trail beginning */}
              <svg
                className="absolute bottom-0 left-0 w-full h-14 overflow-visible pointer-events-none"
                viewBox="0 0 400 56"
                preserveAspectRatio="none"
                aria-hidden
              >
                <path
                  d="M -30 96 C 140 18, 280 46, 430 118"
                  fill="none"
                  stroke="#F2A93B"
                  strokeWidth="2.5"
                  strokeDasharray="1 9"
                  strokeLinecap="round"
                  opacity="0.75"
                />
              </svg>
            </div>

            <button
              onClick={() => navigate('/')}
              className="mt-6 text-megh text-xs hover:text-raat flex items-center gap-1 mx-auto transition"
            >
              <ChevronLeft size={13} /> Back to home
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
