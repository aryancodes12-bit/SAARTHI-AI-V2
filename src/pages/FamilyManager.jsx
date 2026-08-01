import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, Plus, User, Users, AlertCircle, Heart, ShieldAlert, Sparkles, CheckCircle } from 'lucide-react'

// Dummy data for family to show off the UI immediately
const INITIAL_FAMILY = [
  { id: 1, name: 'Aryan Jaiswal', relation: 'Self', age: 29, status: 'covered' },
  { id: 2, name: 'Priya Jaiswal', relation: 'Spouse', age: 27, status: 'covered' },
  { id: 3, name: 'Ramesh Jaiswal', relation: 'Father', age: 62, status: 'uncovered' },
  { id: 4, name: 'Sunita Jaiswal', relation: 'Mother', age: 58, status: 'uncovered' }
]

export default function FamilyManager() {
  const navigate = useNavigate()
  const [members, setMembers] = useState(INITIAL_FAMILY)
  const [showAddModal, setShowAddModal] = useState(false)
  const [newMember, setNewMember] = useState({ name: '', relation: '', age: '' })

  const handleAddMember = (e) => {
    e.preventDefault()
    if (!newMember.name || !newMember.relation || !newMember.age) return
    
    setMembers([
      ...members, 
      { 
        id: Date.now(), 
        ...newMember, 
        age: parseInt(newMember.age),
        status: parseInt(newMember.age) > 50 ? 'uncovered' : 'warning' 
      }
    ])
    setShowAddModal(false)
    setNewMember({ name: '', relation: '', age: '' })
  }

  const uncoveredParents = members.filter(m => (m.relation === 'Father' || m.relation === 'Mother') && m.status === 'uncovered')
  const uncoveredKids = members.filter(m => m.relation === 'Child' && m.status !== 'covered')

  return (
    <div className="min-h-screen bg-dhoop pb-20">
      
      {/* ── Header ── */}
      <nav className="sticky top-0 z-40 bg-white border-b border-raat/10 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/dashboard')} className="text-megh hover:text-raat transition-colors p-2 -ml-2 rounded-full hover:bg-dhoop/70">
            <ChevronLeft size={24} />
          </button>
          <div>
            <h1 className="text-raat font-bold text-lg leading-tight">Family & Dependents</h1>
            <p className="text-megh text-xs font-medium">Manage protection for your loved ones</p>
          </div>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="bg-raat text-white w-8 h-8 rounded-full flex items-center justify-center hover:bg-raat-light transition shadow-sm"
        >
          <Plus size={20} />
        </button>
      </nav>

      <div className="max-w-4xl mx-auto px-4 mt-6 space-y-6">

        {/* AI Analysis Engine Header */}
        {(uncoveredParents.length > 0 || uncoveredKids.length > 0) && (
          <div className="bg-gradient-to-r from-diya/10 to-diya/5 border border-diya/20 rounded-2xl p-6 relative overflow-hidden animate-fade-in">
            <div className="absolute top-0 right-0 p-4 opacity-10 text-diya">
              <ShieldAlert size={100} />
            </div>
            
            <div className="flex items-center gap-2 text-diya mb-3 relative z-10">
              <Sparkles size={20} />
              <h2 className="font-bold font-sans text-lg">AI Coverage Analysis</h2>
            </div>
            
            <div className="space-y-3 relative z-10">
              {uncoveredParents.length > 0 && (
                <div className="bg-white/80 backdrop-blur-sm p-4 rounded-xl border border-diya/30 flex gap-4 items-start shadow-sm">
                  <div className="w-10 h-10 rounded-full bg-sindoor/20 text-sindoor flex items-center justify-center shrink-0 mt-1">
                    <Heart size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-raat text-sm">Senior Coverage Gap Detected</h3>
                    <p className="text-sm text-megh mt-1 leading-relaxed">
                      Your parents (<span className="font-semibold">{uncoveredParents.map(p => p.name).join(' & ')}</span>) are currently uninsured. Medical inflation for seniors is 14%. 
                    </p>
                    <button onClick={() => navigate('/compare?category=health')} className="mt-3 text-sm font-bold text-sindoor hover:text-sindoor flex items-center gap-1">
                      View Senior Citizen Plans &rarr;
                    </button>
                  </div>
                </div>
              )}

              {uncoveredKids.length > 0 && (
                <div className="bg-white/80 backdrop-blur-sm p-4 rounded-xl border border-diya/30 flex gap-4 items-start shadow-sm">
                  <div className="w-10 h-10 rounded-full bg-diya/10 text-diya flex items-center justify-center shrink-0 mt-1">
                    <Users size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-raat text-sm">Child Dependents Vulnerable</h3>
                    <p className="text-sm text-megh mt-1 leading-relaxed">
                      You've added children to your profile but haven't expanded your base Health or Term covers to account for them.
                    </p>
                    <button onClick={() => navigate('/chat?context=child_addition_advice')} className="mt-3 text-sm font-bold text-diya hover:text-diya-hover flex items-center gap-1">
                      Ask AI for Advice &rarr;
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Members List */}
        <h2 className="text-raat font-bold text-lg pt-2 px-1">Registered Members</h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {members.map(member => (
            <div key={member.id} className="bg-white border border-raat/10 rounded-2xl p-5 shadow-sm hover:shadow-md transition flex items-center gap-4">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 border-2 
                ${member.status === 'covered' ? 'bg-green-50 border-green-100 text-green-600' : 
                  member.status === 'warning' ? 'bg-yellow-50 border-yellow-100 text-yellow-600' : 
                  'bg-dhoop border-raat/15 text-megh'}`}
              >
                <User size={24} />
              </div>
              
              <div className="flex-1">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-raat leading-tight">{member.name}</h3>
                    <p className="text-xs text-megh font-medium">{member.relation} • {member.age} yrs</p>
                  </div>
                  
                  {member.status === 'covered' && <CheckCircle size={18} className="text-green-500" />}
                  {member.status === 'warning' && <AlertCircle size={18} className="text-yellow-500" />}
                  {member.status === 'uncovered' && <AlertCircle size={18} className="text-sindoor" />}
                </div>
                
                <div className="mt-3 flex items-center">
                  {member.status === 'covered' ? (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-green-700 bg-green-50 px-2 py-1 rounded inline-block">Safeguarded</span>
                  ) : member.status === 'warning' ? (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-yellow-700 bg-yellow-50 px-2 py-1 rounded inline-block">Partial Cover</span>
                  ) : (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sindoor bg-sindoor/10 px-2 py-1 rounded inline-block">At Risk</span>
                  )}
                </div>
              </div>
            </div>
          ))}

          {/* Add New Button Card */}
          <button 
            onClick={() => setShowAddModal(true)}
            className="border-2 border-dashed border-raat/15 rounded-2xl p-6 text-center hover:bg-dhoop hover:border-raat/25 transition group flex flex-col items-center justify-center gap-2 min-h-[120px]"
          >
            <div className="w-10 h-10 rounded-full bg-diya/10 text-diya flex items-center justify-center group-hover:scale-110 transition-transform">
              <Plus size={24} />
            </div>
            <span className="text-sm font-bold text-megh">Add Dependent</span>
          </button>
        </div>

      </div>

      {/* Add Member Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-slideUp">
            <div className="bg-raat p-6 text-white text-center relative">
              <h2 className="text-xl font-bold">Add Family Member</h2>
              <p className="text-megh-light text-sm mt-1">Our AI will analyze their risk profile</p>
            </div>
            
            <form onSubmit={handleAddMember} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-megh uppercase tracking-wider mb-2">Full Name</label>
                <input 
                  type="text" 
                  autoFocus
                  required
                  value={newMember.name}
                  onChange={e => setNewMember({...newMember, name: e.target.value})}
                  className="w-full bg-dhoop border border-raat/15 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-diya outline-none transition" 
                  placeholder="e.g. Priya Sharma" 
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-megh uppercase tracking-wider mb-2">Relationship</label>
                  <select 
                    required
                    value={newMember.relation}
                    onChange={e => setNewMember({...newMember, relation: e.target.value})}
                    className="w-full bg-dhoop border border-raat/15 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-diya outline-none transition"
                  >
                    <option value="">Select...</option>
                    <option value="Spouse">Spouse</option>
                    <option value="Child">Child</option>
                    <option value="Father">Father</option>
                    <option value="Mother">Mother</option>
                    <option value="Sibling">Sibling</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-megh uppercase tracking-wider mb-2">Age</label>
                  <input 
                    type="number"
                    required
                    min="0"
                    max="120"
                    value={newMember.age}
                    onChange={e => setNewMember({...newMember, age: e.target.value})}
                    className="w-full bg-dhoop border border-raat/15 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-diya outline-none transition" 
                    placeholder="e.g. 29" 
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-3 bg-dhoop/70 text-raat/80 rounded-xl font-bold hover:bg-dhoop transition">Cancel</button>
                <button type="submit" className="flex-1 py-3 btn-gradient text-raat rounded-xl font-bold shadow-lg shadow-diya/20">Save Profile</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
