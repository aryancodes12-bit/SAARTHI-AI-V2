// src/pages/CustomerDashboard.jsx
import ChatWidget from "../components/ChatWidget";
import JourneyPath from "../components/JourneyPath";
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { MessageCircle, ChevronRight, RefreshCw, ArrowRight } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useBehaviorTracker } from "../hooks/useBehaviorTracker";
import { getUserLifeEvents, getAllPolicies, getPurchasedPolicies } from "../firebase/firestore";
import { initEmailTriggers, useScrollAndTimeTrigger, trackProductViewAndEmail } from "../hooks/useEmailTriggers";
import { generateRecommendations } from "../ai/claudeAgent";
import { computeUserStatus } from "../ai/userStatus";
import { getBannerForSegment, getDashboardSMS, getDashboardWhatsApp } from "../ai/marketingCopy";
import { motion } from "framer-motion";

// The five waypoints on the journey. Status is derived from the user's
// detected life events — families skip some, so dots are honest, not numbered.
const CANONICAL_MILESTONES = [
  { key: 'marriage', type: 'MARRIAGE', label: 'Marriage' },
  { key: 'baby', type: 'NEW_BABY', label: 'Baby' },
  { key: 'home', type: 'HOME_PURCHASE', label: 'Home' },
  { key: 'retirement', type: 'RETIREMENT_PLAN', label: 'Retirement' },
  { key: 'legacy', type: null, label: 'Legacy' },
]

function buildMilestones(lifeEvents = []) {
  const doneTypes = new Set(lifeEvents.map(e => e.type))
  let nextAssigned = false
  return CANONICAL_MILESTONES.map(m => {
    const isDone = m.type && doneTypes.has(m.type)
    if (isDone) return { ...m, status: 'done' }
    if (!nextAssigned) { nextAssigned = true; return { ...m, status: 'next' } }
    return { ...m, status: 'future' }
  })
}


const TEXTBEE_API_KEY = "98583199-400b-4518-a203-30ef9632d6d0";
const TEXTBEE_DEVICE_ID = "69c58495c3538b609d2039fa";
const TEXTMEBOT_API_KEY = "puXy9N2m6Q26";
const ONESIGNAL_APP_ID = "085dddb7-507c-40ef-9ffd-107f87fb2d65";

export default function CustomerDashboard() {
  const navigate = useNavigate()
  const { user, userProfile } = useAuth()
  const { trackPageView, trackProductView, trackTimeOnPage, getBehaviorData } = useBehaviorTracker()

  useScrollAndTimeTrigger(user, userProfile)

  const notificationsSent = useRef(false)
  const [lifeEvents, setLifeEvents] = useState([])
  const [recommendations, setRecommendations] = useState([])
  const [displayedRecs, setDisplayedRecs] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshSeed, setRefreshSeed] = useState(0)
  const [allPolicies, setAllPolicies] = useState([])
  const [dynamicQuickLinks, setDynamicQuickLinks] = useState([])
  const [userBanner, setUserBanner] = useState(null)

  const displayPhone = userProfile?.phoneNumber || userProfile?.mobileNumber || userProfile?.mobile || user?.phoneNumber || "Not Found"

  useEffect(() => {
    trackPageView("/dashboard")
    loadDashboardData()
    if (user && userProfile) initEmailTriggers(user, userProfile)
    return () => trackTimeOnPage("/dashboard")
  }, [user, userProfile])

  useEffect(() => { if (recommendations.length > 0) updateDisplayedRecs() }, [recommendations, refreshSeed])

  useEffect(() => {
    if (user && displayPhone !== "Not Found" && displayPhone.length > 9 && !notificationsSent.current) {
      notificationsSent.current = true
      setTimeout(() => triggerNotifications(displayPhone), 2000)
    }
    if (!window.OneSignalDeferred) {
      window.OneSignalDeferred = []
      const s = document.createElement("script")
      s.src = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js"
      s.defer = true
      document.head.appendChild(s)
    }
    window.OneSignalDeferred?.push?.(async (O) => {
      await O.init({ appId: ONESIGNAL_APP_ID, allowLocalhostAsSecureOrigin: true, notifyButton: { enable: true } })
      O.Slidedown.promptPush({ force: true })
    })
  }, [user, displayPhone])

  const triggerNotifications = async (phoneNumber) => {
    let fp = phoneNumber.replace(/\s/g, "").replace(/\+/g, "")
    if (fp.startsWith("0")) fp = fp.substring(1)
    if (!fp.startsWith("91")) fp = "91" + fp

    const smsMessage = getDashboardSMS()
    const whatsappMessage = getDashboardWhatsApp()

    try {
      await axios.post(
        `https://api.textbee.dev/api/v1/gateway/devices/${TEXTBEE_DEVICE_ID}/send-sms`,
        { recipients: [`+${fp}`], message: smsMessage },
        { headers: { "x-api-key": TEXTBEE_API_KEY } }
      )
    } catch (e) {
      console.error("❌ TextBee Error:", e?.response?.data || e.message)
    }

    try {
      const waUrl = new URL(window.location.origin + "/textmebot/send.php");
      waUrl.searchParams.append("recipient", fp);
      waUrl.searchParams.append("apikey", TEXTMEBOT_API_KEY);
      waUrl.searchParams.append("text", whatsappMessage);
      waUrl.searchParams.append("cb", Date.now());
      
      await axios.get(waUrl.toString());
    } catch (e) {
      console.error("❌ WhatsApp Request Failed:", e.message);
    }
  }

  const loadDashboardData = async () => {
    if (!user || !userProfile) return
    setLoading(true)
    try {
      const [events, policies] = await Promise.all([
        getUserLifeEvents(user.uid),
        getAllPolicies()
      ])
      
      const uniqueEvents = events.filter((e, i, a) => a.findIndex(x => x.type === e.type) === i)
      setLifeEvents(uniqueEvents)
      setAllPolicies(policies)

      const purchasedPolicies = await getPurchasedPolicies(user.uid)
      const lifeEventTypes = uniqueEvents.map(e => e.type?.toLowerCase().replace(/\s+/g, '_')).filter(Boolean)
      const status = computeUserStatus(userProfile, purchasedPolicies, lifeEventTypes)
      setUserBanner(getBannerForSegment(status))

      const categoryIcons = { health: "❤️", term: "🛡️", motor: "🚗", home: "🏠", child: "🎓", retire: "🌅" }
      const categoryColors = { 
        health: "bg-red-50 text-red-700", 
        term: "bg-blue-50 text-blue-700", 
        motor: "bg-diya/10 text-diya-hover", 
        home: "bg-green-50 text-green-700", 
        child: "bg-purple-50 text-purple-700", 
        retire: "bg-yellow-50 text-yellow-700" 
      }

      const categories = [...new Set(policies.map(p => p.category.toLowerCase()))]
      const links = categories.map(cat => ({
        icon: categoryIcons[cat] || "🛡️",
        label: cat.charAt(0).toUpperCase() + cat.slice(1),
        color: categoryColors[cat] || "bg-dhoop text-raat/80",
        url: "/compare"
      }))
      setDynamicQuickLinks(links)
      
      const aiRecs = await generateRecommendations(userProfile, uniqueEvents, getBehaviorData())
      setRecommendations(aiRecs.map(r => ({ ...r, id: Math.random() })))
    } catch (e) {
      console.error("Dashboard load error:", e)
    } finally {
      setLoading(false)
    }
  }

  const updateDisplayedRecs = () => {
    if (!recommendations.length) return
    setDisplayedRecs(recommendations.slice(0, 3))
  }

  const handleRecommendationClick = (product) => {
    const name = product.productName || product.name
    const type = product.productType || product.type
    const url = product.url || 'https://saarthi-ai-mu.vercel.app/'

    trackProductView(name, type)
    trackProductViewAndEmail(user, userProfile, name, type)
    window.open(url, "_blank")
  }

  const firstName = userProfile?.displayName?.split(" ")[0] || "there"
  const milestones = buildMilestones(lifeEvents)

  return (
    <div className="min-h-screen bg-dhoop">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">

        {/* ── Hero: the thesis line ─────────────────────────────── */}
        <div className="flex items-start justify-between gap-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-megh mb-2">
              Har ghar ki ek raah hoti hai
            </p>
            <h1 className="font-display italic text-[40px] leading-[1.05] text-raat">
              Namaste, {firstName}
            </h1>
            <p className="text-megh text-sm mt-3 max-w-md">
              Aapka saarthi aage ki raah par nazar rakhe hue hai — bas bataiye
              kahan jaana hai.
            </p>
          </div>
          <button
            onClick={() => navigate('/profile')}
            className="w-14 h-14 rounded-full border-2 border-diya/40 bg-safed overflow-hidden flex items-center justify-center hover:border-diya transition-all duration-300 btn-press"
            title="View profile"
          >
            {userProfile?.photoURL ? (
              <img src={userProfile.photoURL} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <span className="w-full h-full bg-diya text-raat text-2xl font-semibold flex items-center justify-center">
                {firstName[0]?.toUpperCase()}
              </span>
            )}
          </button>
        </div>

        {/* ── The Path: life milestones as waypoints ─────────────── */}
        {userBanner && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className={`rounded-xl p-5 border ${userBanner.color}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-semibold text-raat text-sm">{userBanner.title}</h3>
                <p className="text-megh text-xs mt-1 max-w-md">{userBanner.body}</p>
              </div>
              <button
                onClick={() => navigate(userBanner.url)}
                className="shrink-0 bg-diya text-raat font-semibold text-xs px-4 py-2 rounded-lg hover:bg-diya-hover transition btn-press"
              >
                {userBanner.cta}
              </button>
            </div>
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-safed border border-megh/20 rounded-xl p-6"
        >
          <div className="flex items-center justify-between mb-1">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-megh">Aapki raah</p>
              <h2 className="text-raat font-semibold text-lg mt-0.5">Where your family stands today</h2>
            </div>
            {lifeEvents.length > 0 && (
              <div className="hidden sm:flex gap-1.5 flex-wrap justify-end">
                {lifeEvents.map((e, i) => (
                  <span key={i} className="text-[10px] font-mono uppercase tracking-wider bg-dhoop text-megh px-2 py-1 rounded-full border border-megh/20">
                    {e.label.replace(/^[^\w]+/, '')}
                  </span>
                ))}
              </div>
            )}
          </div>

          <JourneyPath milestones={milestones} onSelect={() => navigate('/chat')} className="mt-2" />
        </motion.div>

        {/* ── The one CTA ───────────────────────────────────────── */}
        <button
          onClick={() => navigate('/chat')}
          className="w-full sm:w-auto bg-diya text-raat font-semibold text-sm px-7 py-3 rounded-lg hover:bg-diya-hover transition flex items-center justify-center gap-2 btn-press"
        >
          <MessageCircle size={16} /> Talk to Saarthi
          <ArrowRight size={15} />
        </button>

        {/* ── AI Recommendations ────────────────────────────────── */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-raat font-semibold text-lg">Recommended for you</h2>
            <button
              onClick={() => {
                setRefreshSeed(p => p + 1)
                loadDashboardData()
              }}
              className="text-megh hover:text-diya-hover transition-all hover:rotate-180 duration-500"
              title="Refresh"
            >
              <RefreshCw size={16} />
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-safed rounded-xl p-6 animate-pulse border border-megh/20">
                  <div className="w-12 h-12 bg-megh/10 rounded-lg mb-4" />
                  <div className="h-5 bg-megh/10 rounded w-3/4 mb-2" />
                  <div className="h-4 bg-megh/5 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : displayedRecs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {displayedRecs.slice(0, 3).map((rec, idx) => (
                <motion.div
                  key={rec.id || idx}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.08 }}
                  onClick={() => handleRecommendationClick(rec)}
                  className="group bg-safed rounded-xl p-6 border border-megh/20 hover:border-diya/50 transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="w-11 h-11 bg-dhoop rounded-lg flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                      {rec.icon}
                    </span>
                    <span className={`font-mono text-[10px] px-2 py-1 rounded-full uppercase tracking-wider ${
                      rec.urgency === "high" ? "bg-sindoor/10 text-sindoor" : "bg-diya/15 text-diya-hover"
                    }`}>
                      {rec.urgency === "high" ? "Hot pick" : "Best match"}
                    </span>
                  </div>

                  <h3 className="font-semibold text-raat text-base mb-0.5">{rec.productName || rec.name}</h3>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-megh mb-3">{rec.productType || rec.type}</p>

                  {rec.reason && (
                    <p className="text-megh text-xs leading-relaxed line-clamp-2 italic border-l-2 border-diya/30 pl-2">
                      "{rec.reason}"
                    </p>
                  )}

                  <div className="mt-5 pt-3.5 border-t border-megh/15 flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-widest text-diya-hover flex items-center gap-1">
                      View details
                    </span>
                    <ChevronRight size={14} className="text-diya group-hover:translate-x-1 transition-transform" />
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="bg-safed rounded-xl p-10 text-center border-2 border-dashed border-megh/30">
              <p className="text-megh text-sm font-medium">Saarthi abhi tak aapko jaan nahi paya.</p>
              <button
                onClick={() => navigate("/chat")}
                className="mt-4 bg-raat text-dhoop px-7 py-2.5 rounded-lg text-sm font-semibold hover:bg-raat-light transition"
              >
                Start AI Analysis
              </button>
            </div>
          )}
        </motion.div>

        {/* ── Quick categories ──────────────────────────────────── */}
        {dynamicQuickLinks.length > 0 && (
          <div>
            <h2 className="text-raat font-semibold text-lg mb-4">Browse by need</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {dynamicQuickLinks.map((link, idx) => (
                <motion.button
                  key={link.label}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.1 + idx * 0.04 }}
                  onClick={() => navigate(link.url)}
                  className="bg-safed border border-megh/20 rounded-xl p-4 text-center hover:border-diya/50 transition-all"
                >
                  <div className="w-11 h-11 bg-dhoop rounded-lg flex items-center justify-center text-xl mx-auto mb-2.5">
                    {link.icon}
                  </div>
                  <h3 className="text-xs font-semibold text-raat">{link.label}</h3>
                </motion.button>
              ))}
            </div>
          </div>
        )}

        {/* ── All available policies ────────────────────────────── */}
        <div>
          <h2 className="text-raat font-semibold text-lg mb-4">All available policies ({allPolicies.length})</h2>
          <div className="bg-safed rounded-xl border border-megh/20 divide-y divide-megh/10">
            {allPolicies.length === 0 ? (
              <p className="text-center py-10 text-megh text-sm">No policies available. Admin needs to seed data.</p>
            ) : (
              allPolicies.map(p => (
                <div key={p.id} className="flex items-center gap-3 px-4 py-3 hover:bg-dhoop/40 transition">
                  <div className="w-9 h-9 bg-dhoop rounded-lg flex items-center justify-center text-lg">
                    {p.category === 'health' ? "❤️" : p.category === 'term' ? "🛡️" : "🚗"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-raat text-sm truncate">{p.name}</h4>
                    <p className="text-[10px] text-megh capitalize">{p.insurer} • {p.category}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-mono font-semibold text-raat text-xs">₹{Number(p.premium).toLocaleString('en-IN')}</p>
                    <button onClick={() => navigate('/chat', { state: { source: 'product-details', planName: p.name, insurer: p.insurer, category: p.category, premium: p.premium } })} className="text-[10px] text-diya-hover font-semibold hover:underline">
                      Details →
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ── Stats ─────────────────────────────────────────────── */}
        <div className="grid grid-cols-3 gap-3 pb-6">
          {[
            { label: "Policies viewed", value: Object.keys(getBehaviorData()?.productInterests || {}).length },
            { label: "AI chats", value: getBehaviorData()?.chatSessions || "—" },
            { label: "Saved plans", value: userProfile?.savedPlans?.length || "—" },
          ].map(s => (
            <div key={s.label} className="bg-safed rounded-xl p-4 border border-megh/20 text-center">
              <p className="font-mono text-2xl font-semibold text-raat">{s.value}</p>
              <p className="text-megh text-xs mt-1">{s.label}</p>
            </div>
          ))}
        </div>

      </div>
      <ChatWidget />
    </div>
  )
}