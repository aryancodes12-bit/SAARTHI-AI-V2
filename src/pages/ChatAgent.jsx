import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { ArrowLeft, Send, Loader, Shield, AlertTriangle, Mic, Sparkles, Phone, Trash2, Download, Search, X } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { chatWithClaude } from '../ai/claudeAgent'
import { processLifeEvents } from '../ai/lifeEventDetector'
import { saveChatMessage, getChatHistory, deleteChatHistory } from '../firebase/firestore'
import { containsPII } from '../utils/piiMasker'
import VoiceCallButton from '../components/VoiceCallButton'

const QUICK_REPLIES = [
  "Main shaadi karne wala hoon 💍",
  "Mere baby hua hai 👶",
  "Main naya ghar kharid raha hoon 🏠",
  "Health insurance dikhao ❤️",
  "Retirement planning chahiye 🌅",
]

const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  content: "Namaste! 🙏 Main **SaarthiAI** hoon, aapka personal insurance advisor.\n\nAap mujhe apni life events ke baare mein bata sakte hain ya insurance ke baare mein kuch bhi pooch sakte hain. Main Hindi aur English dono samajhta hoon!\n\n*Sabhi conversations private aur DPDP 2023 compliant hain.* 🛡️",
  timestamp: new Date(),
}

export default function ChatAgent() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, userProfile } = useAuth()

  // ── Session cache: survives navigating away and back to /chat ──────
  const cacheKey = user ? `saarthi_chat_${user.uid}` : null
  const readCache = () => {
    if (!cacheKey) return null
    try {
      const raw = sessionStorage.getItem(cacheKey)
      if (!raw) return null
      const parsed = JSON.parse(raw)
      return parsed.map(m => ({ ...m, timestamp: new Date(m.timestamp) }))
    } catch {
      return null
    }
  }

  const [messages, setMessages] = useState(() => readCache() || [WELCOME_MESSAGE])
  const [input, setInput] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const hasAutoPrompted = useRef(false)

  // Persist every message change to sessionStorage so switching pages
  // and coming back to /chat never shows a blank history again.
  useEffect(() => {
    if (cacheKey) {
      try {
        sessionStorage.setItem(cacheKey, JSON.stringify(messages))
      } catch {
        // storage full/unavailable — non-fatal
      }
    }
  }, [messages, cacheKey])

  // Handle Calculator Redirect Auto-prompt
  useEffect(() => {
    if (location.state?.source === 'calculator' && !hasAutoPrompted.current && user) {
      hasAutoPrompted.current = true
      const { planName, insurer, sumAssuredDisplay, premium } = location.state
      const autoMessage = `I want to know more about the **${planName}** plan from **${insurer}**. The quote shows a cover of **${sumAssuredDisplay}** for an annual premium of ₹${Math.round(premium).toLocaleString('en-IN')}. Is this a good choice for me?`
      
      // Small delay to ensure UI is ready
      setTimeout(() => {
        sendMessage(autoMessage)
      }, 1500)
    }

    // Handle Product Details Redirect Auto-prompt
    if (location.state?.source === 'product-details' && !hasAutoPrompted.current && user) {
      hasAutoPrompted.current = true
      const { planName, insurer, category, premium } = location.state
      const autoMessage = `Tell me about **${planName}** from **${insurer}**. It's listed at ₹${Number(premium).toLocaleString('en-IN')}. Is this a good fit for me, and how does it compare to similar ${category} plans?`

      setTimeout(() => {
        sendMessage(autoMessage)
      }, 1500)
    }

    // Handle Notification Redirect Auto-prompt
    if (location.state?.source === 'notification' && !hasAutoPrompted.current && user) {
      hasAutoPrompted.current = true
      const { eventType, eventLabel } = location.state
      
      let eventMsg = ""
      const type = eventType.toLowerCase()
      
      if (type === 'marriage') {
        eventMsg = "I recently got **Married**! 💍 I want to update my insurance coverage to include my spouse. What are the best family floater or joint term plans you recommend?"
      } else if (type === 'baby') {
        eventMsg = "We just welcomed a **New Baby** to the family! 👶 I'm looking for a child education plan or a way to increase my current life cover to secure my child's future."
      } else if (type === 'home' || type === 'home_purchase') {
        eventMsg = "I just bought a **New Home**! 🏠 I need to protect my investment with home insurance. Can you suggest plans for fire, theft, and natural disasters?"
      } else if (type === 'car' || type === 'car_purchase') {
        eventMsg = "I've purchased a **New Car**! 🚗 I'm looking for comprehensive motor insurance with zero depreciation and roadside assistance."
      } else {
        eventMsg = `I have a new life event: **${eventLabel || eventType}**. How should I update my insurance portfolio for this?`
      }

      setTimeout(() => {
        sendMessage(eventMsg)
      }, 1500)
    }
  }, [location.state, user])
  const [loading, setLoading] = useState(false)
  const [lifeEventAlert, setLifeEventAlert] = useState(null)
  const [piiWarning, setPiiWarning] = useState(false)
  const [showVoicePanel, setShowVoicePanel] = useState(false)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)
  const historyLoaded = useRef(false)

  useEffect(() => {
    if (user && !historyLoaded.current) {
      historyLoaded.current = true
      loadHistory()
    }
  }, [user])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Auto-focus input on mount
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const loadHistory = async () => {
    if (!user) return

    try {
      const history = await getChatHistory(user.uid, 50)

      if (history.length === 0) return

      const processedMessages = history.map((msg, idx) => ({
        id: msg.id || `hist-${idx}-${Date.now()}`,
        role: msg.role,
        content: msg.content,
        timestamp: msg.timestamp?.toDate?.() || new Date()
      }))

      setMessages([WELCOME_MESSAGE, ...processedMessages])
    } catch (err) {
      console.error('Chat history load error:', err)
    }
  }

  const handleClearChat = async () => {
    if (!window.confirm('Delete this entire conversation? This cannot be undone.')) return
    setMessages([WELCOME_MESSAGE])
    if (cacheKey) sessionStorage.removeItem(cacheKey)
    if (user) {
      try {
        await deleteChatHistory(user.uid)
      } catch (err) {
        console.error('Failed to delete chat history:', err)
      }
    }
  }

  const handleExportChat = () => {
    const lines = messages.map(m => {
      const who = m.role === 'user' ? 'You' : 'SaarthiAI'
      const time = m.timestamp?.toLocaleString?.('en-IN') || ''
      const text = m.content.replace(/\*\*|\*/g, '')
      return `[${time}] ${who}: ${text}`
    })
    const blob = new Blob([lines.join('\n\n')], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `saarthi-chat-${new Date().toISOString().slice(0, 10)}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  const visibleMessages = searchTerm.trim()
    ? messages.filter(m => m.content.toLowerCase().includes(searchTerm.trim().toLowerCase()))
    : messages

  const sendMessage = async (text = input.trim()) => {
    if (!text || loading) return

    // PII check
    if (containsPII(text)) {
      setPiiWarning(true)
      setTimeout(() => setPiiWarning(false), 4000)
    }

    const userMsg = { 
      id: `msg-${Date.now()}`, 
      role: 'user', 
      content: text, 
      timestamp: new Date() 
    }
    
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    if (user) {
      saveChatMessage(user.uid, { role: 'user', content: text })
    }

    try {
      // Life event detection
      if (user) {
        processLifeEvents(user.uid, text, { email: user.email, displayName: userProfile?.displayName }).then(({ events, products }) => {
          if (events.length > 0) {
            setLifeEventAlert({ events, products })
            setTimeout(() => setLifeEventAlert(null), 8000)
          }
        })
      }

      const userContext = {
        name: userProfile?.displayName?.split(' ')[0] || 'Customer',
        ageGroup: userProfile?.ageGroup || 'unknown',
        occupation: userProfile?.occupation || 'unknown',
        dependents: userProfile?.dependents || 'unknown',
        lifeEvents: userProfile?.lifeEvents?.map(e => e.label) || [],
      }

      const history = messages
        .filter(m => m.id !== 'welcome')
        .slice(-10)
        .map(m => ({ role: m.role, content: m.content }))

      history.push({ role: 'user', content: text })

      const result = await chatWithClaude(history, userContext, user?.uid)

      const assistantMsg = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: result.success ? result.text : "Kshama kijiye, kuch technical issue aa gaya. Kya aap dobara try kar sakte hain?",
        timestamp: new Date(),
        biasWarning: result.biasWarning,
        requiresConsent: result.requiresConsent,
      }

      setMessages(prev => [...prev, assistantMsg])

      if (user) {
        saveChatMessage(user.uid, { role: 'assistant', content: assistantMsg.content })
      }
    } catch (err) {
      console.error('Chat error:', err)
      setMessages(prev => [...prev, {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: 'Apologies, technical issue ho gaya. Please try again.',
        timestamp: new Date(),
      }])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  const formatMessage = (text) => {
    // Convert markdown links [text](url) → clickable anchor tags
    let formatted = text.replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer" style="color:#d9972f;text-decoration:underline;font-weight:600;cursor:pointer;">$1 ↗</a>'
    )
    formatted = formatted
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br/>')
    return formatted
  }

  return (
    <div className="h-[calc(100vh-56px)] flex flex-col bg-dhoop overflow-hidden">
      {/* Header */}
      <div className="bg-raat px-4 py-3.5 flex items-center gap-3">
        <button onClick={() => navigate('/dashboard')} className="text-megh-light hover:text-dhoop hover:bg-white/5 p-2 rounded-lg transition" title="Back to dashboard">
          <ArrowLeft size={20} />
        </button>
        <img
          src="https://i.ibb.co/DywMwv9/Saarthie-1-removebg-preview.png"
          alt="SaarthiAI Logo"
          className="w-9 h-9 object-contain"
        />
        <div className="flex-1">
          <p className="text-dhoop font-semibold text-sm flex items-center gap-1.5">
            SaarthiAI Assistant
            <Sparkles size={12} className="text-diya" />
          </p>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 bg-diya rounded-full animate-pulse"></div>
            <p className="text-dhoop/60 text-xs font-medium">AI Agent Active</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setShowSearch(v => !v)} title="Search chat"
            className="text-megh-light hover:text-dhoop hover:bg-white/5 p-2 rounded-lg transition">
            <Search size={16} />
          </button>
          <button onClick={handleExportChat} title="Export chat"
            className="text-megh-light hover:text-dhoop hover:bg-white/5 p-2 rounded-lg transition">
            <Download size={16} />
          </button>
          <button onClick={handleClearChat} title="Clear chat"
            className="text-megh-light hover:text-sindoor-light hover:bg-white/5 p-2 rounded-lg transition">
            <Trash2 size={16} />
          </button>
          <div className="font-mono text-[10px] uppercase tracking-wider text-dhoop/70 flex items-center gap-1 bg-white/5 border border-white/10 px-2.5 py-1 rounded-full">
            <Shield size={10} /> DPDP 2023
          </div>
        </div>
      </div>

      {showSearch && (
        <div className="bg-dhoop border-b border-megh/20 px-4 py-2.5 flex items-center gap-2 animate-slideDown">
          <Search size={14} className="text-megh" />
          <input
            autoFocus
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Search this conversation..."
            className="flex-1 bg-transparent text-sm focus:outline-none text-raat placeholder:text-megh/60"
          />
          <button onClick={() => { setShowSearch(false); setSearchTerm('') }} className="text-megh hover:text-raat">
            <X size={14} />
          </button>
        </div>
      )}

      {/* PII Warning */}
      {piiWarning && (
        <div className="bg-diya/10 border-b border-diya/30 px-4 py-2.5 flex items-center gap-2 text-diya-hover text-xs animate-slideDown">
          <AlertTriangle size={14} />
          Personal info detected & masked for your privacy (DPDP 2023) 🛡️
        </div>
      )}

      {/* Life Event Alert */}
      {lifeEventAlert && (
        <div className="bg-raat px-4 py-3 mx-4 mt-3 rounded-xl animate-slideDown">
          <p className="text-dhoop text-xs font-semibold mb-1 flex items-center gap-1.5">
            🎯 Life event detected: {lifeEventAlert.events.map(e => e.label).join(', ')}
          </p>
          <p className="text-dhoop/60 text-xs">
            Suggested: {lifeEventAlert.products.join(' • ')}
          </p>
        </div>
      )}

      {/* Messages — the conversation is the road */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="relative max-w-3xl mx-auto">
          {/* The chariot trail running down the conversation */}
          <div className="absolute left-[13px] top-1 bottom-6 w-px border-l-2 border-dashed border-megh/40" aria-hidden />

          {visibleMessages.map(msg => (
            <div key={msg.id} className={`relative mb-7 ${msg.role === 'user' ? 'flex justify-end' : ''}`}>
              {/* Bead on the road */}
              <span
                aria-hidden
                className={`absolute top-1 w-[22px] h-[22px] rounded-full border-[3px] border-diya bg-safed ${
                  msg.role === 'assistant'
                    ? 'left-[13px] -translate-x-1/2'
                    : 'right-0'
                }`}
              />
              <div
                className={`rounded-lg px-5 py-3.5 ${
                  msg.role === 'user'
                    ? 'max-w-[78%] ml-auto bg-raat text-dhoop mr-9'
                    : 'max-w-[78%] bg-safed border border-megh/25 text-raat ml-10'
                }`}
              >
                <p
                  className={`text-sm leading-relaxed ${msg.role === 'user' ? 'text-dhoop' : 'text-raat'}`}
                  dangerouslySetInnerHTML={{ __html: formatMessage(msg.content) }}
                />
                {msg.biasWarning && (
                  <div className="mt-2 text-xs text-diya-hover bg-diya/10 rounded-lg px-2 py-1 flex items-center gap-1">
                    <AlertTriangle size={10} />
                    Fairness check applied
                  </div>
                )}
                <p className={`font-mono text-[10px] mt-2 ${msg.role === 'user' ? 'text-dhoop/50' : 'text-megh'}`}>
                  {msg.timestamp?.toLocaleTimeString?.('en-IN', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          ))}

          {/* Typing Indicator */}
          {loading && (
            <div className="relative mb-7">
              <span aria-hidden className="absolute top-1 left-[13px] -translate-x-1/2 w-[22px] h-[22px] rounded-full border-[3px] border-diya bg-safed" />
              <div className="bg-safed border border-megh/25 rounded-lg px-5 py-3.5 ml-10 inline-block">
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-diya rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 bg-diya rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 bg-diya rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Quick Replies */}
      {messages.length === 1 && !loading && (
        <div className="px-4 pb-3 flex gap-2 flex-wrap border-t border-megh/15 pt-3 bg-safed">
          <p className="text-xs text-megh w-full mb-1">Quick start:</p>
          {QUICK_REPLIES.map(qr => (
            <button key={qr} onClick={() => sendMessage(qr.replace(/[💍👶🏠❤️🌅]/g, '').trim())}
              className="text-xs bg-dhoop/60 border border-megh/25 text-raat px-4 py-2 rounded-full hover:border-diya hover:text-diya-hover transition-all">
              {qr}
            </button>
          ))}
        </div>
      )}

      {/* Voice Panel — opens below navbar when phone icon clicked */}
      {showVoicePanel && (
        <div className="fixed top-16 right-4 z-50 w-72 animate-slideDown">
          <div className="relative">
            <button
              onClick={() => setShowVoicePanel(false)}
              className="absolute -top-2 -right-2 w-6 h-6 bg-megh/20 hover:bg-megh/40 rounded-full flex items-center justify-center text-raat text-xs z-10"
            >✕</button>
            <VoiceCallButton userProfile={userProfile} />
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="bg-safed border-t border-megh/20 px-4 py-4">
        <div className="flex justify-end mb-2">
          <button
            onClick={() => setShowVoicePanel(v => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
              showVoicePanel ? 'bg-diya text-raat border-diya' : 'bg-safed text-raat border-megh/40 hover:bg-diya hover:text-raat hover:border-diya'
            }`}
          >
            <Phone size={13} /> Call Me
          </button>
        </div>
        <div className="flex gap-2 items-end">
          <div className="flex-1 bg-dhoop/60 border border-megh/25 rounded-lg px-4 py-3 flex items-center gap-2 focus-within:border-diya transition-all">
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
              placeholder="Hindi ya English mein likhiye..."
              className="flex-1 bg-transparent text-sm focus:outline-none text-raat placeholder:text-megh/60"
            />
            <button className="text-megh hover:text-diya transition" title="Voice input">
              <Mic size={18} />
            </button>
          </div>
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            className="w-12 h-12 bg-diya text-raat rounded-full flex items-center justify-center hover:bg-diya-hover hover:scale-105 transition-all disabled:opacity-40 disabled:scale-100"
            title="Send"
          >
            {loading ? (
              <Loader size={20} className="animate-spin" />
            ) : (
              <Send size={20} />
            )}
          </button>
        </div>
        <p className="text-center text-xs text-megh mt-3 flex items-center justify-center gap-1">
          <Shield size={11} className="text-diya-hover" />
          Messages are PII-masked • DPDP 2023 compliant • Bias-free
        </p>
      </div>
    </div>
  )
}
