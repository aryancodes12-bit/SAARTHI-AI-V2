import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import emailjs from '@emailjs/browser'
import { ArrowLeft, Mail, Send, CheckCircle, AlertCircle, Loader } from 'lucide-react'

const SERVICE_ID = 'service_n7mx59n'
const TEMPLATE_ID = 'template_nyqfwcv'
const PUBLIC_KEY = 'h8aFcNKUWZTN8_R4O'

export default function Support() {
  const navigate = useNavigate()
  const formRef = useRef()
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' })
  const [status, setStatus] = useState(null)

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus('loading')
    try {
      await emailjs.send(SERVICE_ID, TEMPLATE_ID, {
        name: formData.name,
        email: formData.email,
        subject: formData.subject,
        message: formData.message,
      }, PUBLIC_KEY)
      setStatus('success')
      setFormData({ name: '', email: '', subject: '', message: '' })
    } catch (err) {
      console.error(err)
      setStatus('error')
    }
  }

  return (
    <div className="min-h-screen bg-dhoop">
      <div className="bg-raat text-white px-6 py-4 flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="hover:text-diya">
          <ArrowLeft size={20} />
        </button>
        <span className="font-bold text-lg">SaarthiAI Support</span>
      </div>

      <div className="max-w-xl mx-auto px-6 py-12">
        <h1 className="text-3xl font-bold text-raat mb-2">Contact Us</h1>
        <p className="text-megh mb-8">Response within 24 hours • DPDP 2023 Compliant</p>

        {status === 'success' ? (
          <div className="bg-white rounded-2xl shadow p-10 text-center">
            <CheckCircle className="text-green-500 mx-auto mb-4" size={48} />
            <h3 className="text-xl font-bold text-raat mb-2">Message Sent! 🎉</h3>
            <p className="text-megh mb-6">We'll get back to you shortly.</p>
            <button onClick={() => setStatus(null)} className="text-diya font-medium hover:underline">
              Send another message
            </button>
          </div>
        ) : (
          <form ref={formRef} onSubmit={handleSubmit} className="bg-white rounded-2xl shadow p-8 space-y-5">
            <div>
              <label className="block text-sm font-medium text-raat/80 mb-1">Name *</label>
              <input name="name" value={formData.name} onChange={handleChange} required
                placeholder="John Doe"
                className="w-full border border-raat/15 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-diya/20 focus:border-diya" />
            </div>
            <div>
              <label className="block text-sm font-medium text-raat/80 mb-1">Email *</label>
              <input name="email" type="email" value={formData.email} onChange={handleChange} required
                placeholder="john@example.com"
                className="w-full border border-raat/15 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-diya/20 focus:border-diya" />
            </div>
            <div>
              <label className="block text-sm font-medium text-raat/80 mb-1">Subject *</label>
              <select name="subject" value={formData.subject} onChange={handleChange} required
                className="w-full border border-raat/15 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-diya/20 focus:border-diya bg-white">
                <option value="">-- Select a topic --</option>
                <option value="Policy Recommendation Issue">Issue with Policy Recommendation</option>
                <option value="Account Login Problem">Account / Login Problem</option>
                <option value="Data Privacy Request">Data Privacy Request (DPDP)</option>
                <option value="Voice Agent Issue">Voice Agent Issue</option>
                <option value="Billing / Refund">Billing / Refund</option>
                <option value="General Enquiry">General Enquiry</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-raat/80 mb-1">Message *</label>
              <textarea name="message" value={formData.message} onChange={handleChange} required rows={5}
                placeholder="Describe your issue here..."
                className="w-full border border-raat/15 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-diya/20 focus:border-diya resize-none" />
            </div>

            {status === 'error' && (
              <div className="flex items-center gap-2 text-sindoor bg-sindoor/10 rounded-lg px-4 py-3 text-sm">
                <AlertCircle size={16} /> Message could not be sent. Please try again.
              </div>
            )}

            <button type="submit" disabled={status === 'loading'}
              className="w-full bg-diya hover:bg-diya-hover disabled:opacity-60 text-raat font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all">
              {status === 'loading' ? <><Loader size={18} className="animate-spin" /> Sending...</> : <><Send size={18} /> Send Message</>}
            </button>
            <p className="text-megh text-xs text-center">🔒 DPDP 2023 Compliant • Your data is secure</p>
          </form>
        )}
      </div>
    </div>
  )
}