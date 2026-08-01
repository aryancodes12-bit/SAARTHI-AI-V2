import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  FileText, Plus, ChevronRight, 
  Clock, CheckCircle2, AlertCircle, XCircle, 
  ArrowLeft, Send, Link as LinkIcon,
  X, Phone
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { db } from '../firebase/config'
import { getPurchasedPolicies } from '../firebase/firestore'
import { 
  collection, addDoc, getDocs, query, 
  where, orderBy, serverTimestamp 
} from 'firebase/firestore'

// ─── Constants ────────────────────────────────────────────────────
const STATUS_CONFIG = {
  submitted:    { label: 'Submitted',    color: 'text-diya',   bg: 'bg-diya/10',   icon: <Send size={14} /> },
  under_review: { label: 'Under Review', color: 'text-diya', bg: 'bg-diya/10', icon: <Clock size={14} /> },
  approved:     { label: 'Approved',     color: 'text-green-600',  bg: 'bg-green-50',  icon: <CheckCircle2 size={14} /> },
  rejected:     { label: 'Rejected',     color: 'text-sindoor',    bg: 'bg-sindoor/10',    icon: <XCircle size={14} /> },
}

const generateClaimId = () => `C-${Math.floor(100000 + Math.random() * 900000)}`

// ─── Main Component ───────────────────────────────────────────────
export default function ClaimsTracker() {
  const { user, userProfile } = useAuth()
  const navigate = useNavigate()
  
  const [claims,    setClaims]    = useState([])
  const [loading,   setLoading]   = useState(true)
  const [showForm,  setShowForm]  = useState(false)
  const [error,     setError]     = useState(null)
  const [successId, setSuccessId] = useState(null)

  const [formData, setFormData] = useState({
    policyId:     '',
    incidentDate: '',
    claimAmount:  '',
    description:  '',
    providerName: '',
    contactNumber: '',
  })
  const [submitting,    setSubmitting]    = useState(false)
  const [purchasedPolicies, setPurchasedPolicies] = useState([])

  useEffect(() => {
    if (userProfile) {
      const mobile = userProfile.mobileNumber || userProfile.phoneNumber || userProfile.mobile || ''
      setFormData(prev => ({ ...prev, contactNumber: mobile }))
    }
  }, [userProfile])

  useEffect(() => {
    if (!user) return
    getPurchasedPolicies(user.uid)
      .then(policies => setPurchasedPolicies(policies))
      .catch(err => console.error('Failed to load purchased policies:', err))
  }, [user])

  const fetchClaims = useCallback(async (useOrderBy = true) => {
    if (!user) return
    setError(null)
    try {
      let q
      if (useOrderBy) {
        q = query(
          collection(db, 'claims'),
          where('uid', '==', user.uid),
          orderBy('createdAt', 'desc')
        )
      } else {
        q = query(
          collection(db, 'claims'),
          where('uid', '==', user.uid)
        )
      }
      const snap = await getDocs(q)
      let fetchedClaims = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      
      if (!useOrderBy) {
        fetchedClaims.sort((a, b) => {
          const t1 = a.createdAt?.toMillis?.() || 0
          const t2 = b.createdAt?.toMillis?.() || 0
          return t2 - t1
        })
      }
      
      setClaims(fetchedClaims)
    } catch (err) {
      console.error('Error fetching claims:', err)
      
      if (useOrderBy && (err.code === 'failed-precondition' || err.message?.toLowerCase().includes('index'))) {
        console.warn('Index building... falling back to manual sort.')
        return fetchClaims(false)
      }

      if (err.code === 'permission-denied' || err.message?.toLowerCase().includes('permission')) {
        setError('permission')
      } else {
        setError('generic')
      }
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    if (user) fetchClaims()
  }, [user, fetchClaims])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      const claimId = generateClaimId()
      const policyId = formData.policyId || null
      const selectedPolicy = purchasedPolicies.find(p => p.id === policyId || p.productId === policyId)

      const newClaim = {
        uid:           user.uid,
        userName:      userProfile?.displayName || user.email || 'Unknown',
        userEmail:     userProfile?.email || user.email || '',
        claimId,
        ...formData,
        policyId,
        policyType:    selectedPolicy?.type || selectedPolicy?.category || 'health',
        policyName:    selectedPolicy?.planName || selectedPolicy?.name || null,
        status:        'submitted',
        attachments:   [],
        timeline: [
          { status: 'submitted', date: new Date().toISOString(), note: 'Claim submitted by customer.' }
        ],
        createdAt: serverTimestamp()
      }

      await addDoc(collection(db, 'claims'), newClaim)

      setSuccessId(claimId)
      setShowForm(false)
      setFormData({ policyId: '', incidentDate: '', claimAmount: '', description: '', providerName: '', contactNumber: userProfile?.mobileNumber || '' })
      fetchClaims()

      setTimeout(() => setSuccessId(null), 10000)
    } catch (err) {
      console.error('Claim submit error:', err)
      if (err.code === 'permission-denied' || err.message?.toLowerCase().includes('permission')) {
        setError('permission')
      } else {
        setError('submit')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  return (
    <div className="p-4 md:p-10 max-w-5xl mx-auto font-sans min-h-screen pb-32 bg-dhoop">
      
      {/* Header */}
      <div className="mb-8">
        <button 
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-1.5 text-megh hover:text-raat transition-colors mb-4 text-sm font-medium"
        >
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-raat font-sans">Claims Tracker</h1>
            <p className="text-megh text-sm mt-1 font-medium">Manage and track your insurance claim requests.</p>
          </div>
          <button 
            onClick={() => { setShowForm(!showForm); setError(null); setSuccessId(null) }}
            className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-raat font-bold shadow-lg bg-gradient-to-br from-diya to-diya-hover hover:scale-105 transition-all active:scale-95"
          >
            {showForm ? <><X size={18} /> Cancel</> : <><Plus size={20} /> File New Claim</>}
          </button>
        </div>
      </div>

      {/* Success Banner */}
      {successId && (
        <div className="mb-6 p-5 bg-green-50 border border-green-200 rounded-2xl flex items-start gap-4 animate-in fade-in">
          <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="text-green-600" size={28} />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-green-800 text-lg">Claim Submitted Successfully!</h3>
            <p className="text-green-700 text-sm mt-1">
              Your team will review this in <strong>3–5 business days</strong>. 
              Track using Claim ID: <span className="font-black text-green-900 bg-green-100 px-2 py-0.5 rounded-lg">#{successId}</span>
            </p>
          </div>
          <button onClick={() => setSuccessId(null)} className="text-green-400 hover:text-green-700 transition-colors">
            <X size={18} />
          </button>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="mb-6 p-5 bg-sindoor/10 border border-sindoor/30 rounded-2xl flex items-start gap-4">
          <AlertCircle className="text-sindoor flex-shrink-0 mt-0.5" size={22} />
          <div>
            {error === 'permission' ? (
              <>
                <p className="font-bold text-sindoor">Firebase Permission Denied</p>
                <p className="text-sindoor text-sm mt-1">
                  The security rules for the claims collection have not been configured. 
                  Please add the required Firestore rules in the Firebase Console.<br />
                  <span className="text-xs text-sindoor mt-1 block">If this error persists, contact support at support@saarthi-ai.com</span>
                </p>
              </>
            ) : error === 'submit' ? (
              <>
                <p className="font-bold text-sindoor">Failed to submit claim.</p>
                <p className="text-sindoor text-sm mt-1">Please try again. If the error persists, contact support at support@saarthi-ai.com</p>
              </>
            ) : (
              <>
                <p className="font-bold text-sindoor">Could not load claims.</p>
                <p className="text-sindoor text-sm mt-1">Check your internet connection or contact support at support@saarthi-ai.com</p>
              </>
            )}
          </div>
          <button onClick={() => setError(null)} className="text-sindoor hover:text-sindoor transition-colors ml-auto">
            <X size={18} />
          </button>
        </div>
      )}

      {/* ── Claim Form ── */}
      {showForm && (
        <div className="bg-white rounded-3xl p-6 md:p-8 border border-raat/10 shadow-sm mb-8">
          <h2 className="text-xl font-bold text-raat font-sans mb-6 flex items-center gap-2">
            <FileText className="text-diya" /> Submit New Claim
          </h2>
          
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* LEFT COL */}
            <div className="space-y-4">
              {/* Policy */}
              <div>
                <label className="block text-xs font-black uppercase tracking-widest text-megh mb-2">Your Policy *</label>
                <select 
                  name="policyId" value={formData.policyId} onChange={handleInputChange}
                  className="w-full bg-dhoop border border-raat/10 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-diya/20 focus:border-diya transition-all font-medium text-raat/80"
                  required
                >
                  <option value="">Select a purchased policy…</option>
                  {purchasedPolicies.length === 0 && (
                    <option value="" disabled>No purchased policies yet — visit My Policies</option>
                  )}
                  {purchasedPolicies.map(p => (
                    <option key={p.id || p.productId || p.planName || p.name} value={p.id || p.productId || p.planName}>
                      {p.planName || p.name || p.productName} {p.insurer ? `— ${p.insurer}` : ''}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-megh mt-1.5">
                  Claim will be attached to this policy (policyId stored on the claim).
                </p>
              </div>

              {/* Incident Date */}
              <div>
                <label className="block text-xs font-black uppercase tracking-widest text-megh mb-2">Incident Date *</label>
                <input 
                  type="date" name="incidentDate" value={formData.incidentDate} onChange={handleInputChange}
                  max={new Date().toISOString().split('T')[0]}
                  className="w-full bg-dhoop border border-raat/10 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-diya/20 focus:border-diya transition-all font-medium text-raat/80"
                  required
                />
              </div>

              {/* Claim Amount */}
              <div>
                <label className="block text-xs font-black uppercase tracking-widest text-megh mb-2">Estimated Claim Amount (₹) *</label>
                <input 
                  type="number" name="claimAmount" placeholder="e.g. 50000" value={formData.claimAmount} onChange={handleInputChange}
                  min="1"
                  className="w-full bg-dhoop border border-raat/10 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-diya/20 focus:border-diya transition-all font-medium text-raat/80"
                  required
                />
              </div>

              {/* Hospital / Provider */}
              <div>
                <label className="block text-xs font-black uppercase tracking-widest text-megh mb-2">Hospital / Provider Name</label>
                <input 
                  type="text" name="providerName" placeholder="e.g. Apollo Hospitals, Delhi" value={formData.providerName} onChange={handleInputChange}
                  className="w-full bg-dhoop border border-raat/10 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-diya/20 focus:border-diya transition-all font-medium text-raat/80"
                />
              </div>

              {/* Contact Number */}
              <div>
                <label className="block text-xs font-black uppercase tracking-widest text-megh mb-2 flex items-center gap-1">
                  <Phone size={10} /> Contact Number
                </label>
                <input 
                  type="tel" name="contactNumber" placeholder="+91 9XXXXXXXXX" value={formData.contactNumber} onChange={handleInputChange}
                  className="w-full bg-dhoop border border-raat/10 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-diya/20 focus:border-diya transition-all font-medium text-raat/80"
                />
              </div>
            </div>

            {/* RIGHT COL */}
            <div className="space-y-4">
              {/* Description */}
              <div>
                <label className="block text-xs font-black uppercase tracking-widest text-megh mb-2">Brief Description *</label>
                <textarea 
                  name="description" rows="8" placeholder="Tell us what happened..."
                  value={formData.description} onChange={handleInputChange}
                  className="w-full bg-dhoop border border-raat/10 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-diya/20 focus:border-diya transition-all font-medium text-raat/80 resize-none"
                  required
                />
              </div>
            </div>

            {/* Submit */}
            <div className="md:col-span-2 pt-4 border-t border-dhoop flex justify-end">
              <button 
                type="submit" 
                disabled={submitting}
                className="flex items-center gap-2 px-12 py-3 rounded-xl text-raat font-bold shadow-lg bg-gradient-to-br from-diya to-diya-hover hover:scale-105 transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting 
                  ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Submitting...</>
                  : <><Send size={18} /> Submit Claim</>
                }
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Claims List ── */}
      {!showForm && (
        <div className="space-y-6">
          {loading ? (
            <div className="grid gap-4">
              {[1, 2].map(i => (
                <div key={i} className="bg-white h-44 rounded-3xl animate-pulse border border-dhoop" />
              ))}
            </div>
          ) : claims.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl border border-raat/10 shadow-sm">
              <div className="w-20 h-20 bg-dhoop rounded-full flex items-center justify-center mx-auto mb-4 border border-raat/10">
                <FileText className="text-megh-light" size={40} />
              </div>
              <h3 className="text-xl font-bold text-raat font-sans">No claims found</h3>
              <p className="text-megh text-sm mt-1">You haven't filed any insurance claims yet.</p>
              <button 
                onClick={() => setShowForm(true)}
                className="mt-6 px-8 py-3 rounded-xl text-raat font-bold bg-gradient-to-br from-diya to-diya-hover shadow-lg hover:scale-105 transition-all"
              >
                File Your First Claim
              </button>
            </div>
          ) : (
            claims.map(claim => (
              <ClaimCard key={claim.id} claim={claim} />
            ))
          )}
        </div>
      )}

      {/* Footer */}
      <div className="mt-12 p-6 bg-diya/10 rounded-2xl border border-dashed border-diya/20">
        <p className="text-xs text-diya-hover leading-relaxed font-medium">
          Note: This is a claim tracking simulation for advisory purposes. SaarthiAI assists in processing but final claim approval rests with the respective insurance provider.
        </p>
      </div>
    </div>
  )
}

// ─── Claim Card ───────────────────────────────────────────────────
function ClaimCard({ claim }) {
  const navigate = useNavigate()
  const cfg = STATUS_CONFIG[claim.status] || STATUS_CONFIG.submitted
  const STEPS = ['submitted', 'under_review', 'approved']

  return (
    <div className="bg-white rounded-3xl border border-raat/10 shadow-sm overflow-hidden group hover:border-diya/30 hover:shadow-md transition-all">
      <div className="p-6 md:p-8">

        {/* Top row */}
        <div className="flex flex-col md:flex-row justify-between gap-4 mb-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 bg-raat/5 rounded-2xl flex items-center justify-center text-raat flex-shrink-0">
              <FileText size={28} />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-lg font-bold text-raat font-sans capitalize">{claim.policyType} Claim</h3>
                <span className="text-[10px] bg-dhoop/70 text-megh px-2 py-0.5 rounded-md font-bold font-mono tracking-tighter">#{claim.claimId}</span>
              </div>
              <p className="text-sm font-medium text-megh">
                Filed {claim.createdAt?.toDate ? new Date(claim.createdAt.toDate()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
              </p>
              {claim.providerName && (
                <p className="text-xs text-megh mt-0.5">🏥 {claim.providerName}</p>
              )}
            </div>
          </div>
          
          <div className="flex flex-col md:items-end gap-2">
            <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${cfg.bg} ${cfg.color}`}>
              {cfg.icon} {cfg.label}
            </span>
            <p className="text-2xl font-black text-raat font-sans">₹{Number(claim.claimAmount).toLocaleString('en-IN')}</p>
          </div>
        </div>

        {/* Timeline */}
        <div className="relative pt-2 overflow-x-auto">
          <div className="flex items-center min-w-[400px] mb-10 px-2">
            {STEPS.map((step, idx) => {
              const isDone       = claim.timeline?.some(t => t.status === step)
              const isRejected   = claim.status === 'rejected' && idx === 2
              const dateEntry    = claim.timeline?.find(t => t.status === step)
              
              return (
                <div key={step} className="flex-1 flex items-center relative">
                  <div className={`z-10 w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all flex-shrink-0 ${
                    isDone      ? 'bg-diya border-diya text-raat shadow-lg shadow-diya/20' 
                    : isRejected ? 'bg-sindoor border-sindoor text-white' 
                    : 'bg-white border-raat/15 text-megh-light'
                  }`}>
                    {isDone ? <CheckCircle2 size={16} /> : isRejected ? <XCircle size={16} /> : idx + 1}
                  </div>
                  {idx < STEPS.length - 1 && (
                    <div className={`flex-1 h-0.5 ${
                      isDone && claim.timeline?.some(t => t.status === STEPS[idx + 1]) 
                        ? 'bg-diya' 
                        : 'bg-dhoop/70'
                    }`} />
                  )}
                  <div className="absolute top-10 left-0 w-24">
                    <p className={`text-[10px] font-black uppercase tracking-wider whitespace-nowrap ${isDone ? 'text-raat' : 'text-megh-light'}`}>
                      {step.replace('_', ' ')}
                    </p>
                    {isDone && dateEntry && (
                      <p className="text-[9px] text-megh font-medium">
                        {new Date(dateEntry.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Footer bar */}
      <div className="bg-dhoop px-6 py-4 flex justify-between items-center border-t border-raat/10">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/my-policies')}
            className="text-xs font-bold text-raat hover:text-diya flex items-center gap-1.5 transition-colors"
          >
            <LinkIcon size={14} /> View Policy
          </button>
          <button 
            onClick={() => navigate('/support')}
            className="text-xs font-bold text-raat hover:text-diya flex items-center gap-1.5 transition-colors"
          >
            <AlertCircle size={14} /> Contact Support
          </button>
        </div>
        <ChevronRight size={18} className="text-megh-light group-hover:text-diya transition-colors" />
      </div>
    </div>
  )
}
