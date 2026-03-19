import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import api from '../utils/axiosConfig'
import { ArrowRight, Mail, MessageSquare, Shield, User } from 'lucide-react'

const PLAN_OPTIONS = ['Free', 'Pro', 'Business', 'Enterprise']

export default function LandingContactForm() {
  const { user, isAuthenticated } = useAuth()

  const defaultEmail = useMemo(() => (isAuthenticated ? user?.email || '' : ''), [isAuthenticated, user?.email])
  const [name, setName] = useState('')
  const [email, setEmail] = useState(defaultEmail)
  const [plan, setPlan] = useState('Free')
  const [message, setMessage] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (isAuthenticated && user?.email) setEmail(user.email)
  }, [isAuthenticated, user?.email])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess(false)

    const safeName = name.trim()
    const safeEmail = email.trim()
    const safeMessage = message.trim()

    if (!safeName) return setError('Name is required')
    if (!safeEmail) return setError('Email is required')
    if (!safeMessage) return setError('Message is required')

    setLoading(true)
    try {
      await api.post('/api/contact', {
        name: safeName,
        email: safeEmail,
        message: safeMessage,
        plan,
        // Optional: include identity when the user is logged in
        userSub: isAuthenticated ? user?.sub : undefined,
        userEmail: isAuthenticated ? user?.email : undefined,
      })
      setSuccess(true)
      setMessage('')
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send. Please try again later.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="card max-w-2xl mx-auto text-center">
        <div className="mx-auto w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center mb-4">
          <Shield className="w-7 h-7 text-emerald-600" />
        </div>
        <h3 className="text-2xl font-bold text-slate-900 mb-1">Message sent</h3>
        <p className="text-slate-600 mb-6">
          We&apos;ll get back to you as soon as possible at the email address you provided.
        </p>
        <button
          type="button"
          onClick={() => setSuccess(false)}
          className="btn-secondary w-full py-3.5"
        >
          Send another message
        </button>
      </div>
    )
  }

  return (
    <div className="card max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-emerald-100 rounded-xl">
          <Shield className="w-6 h-6 text-emerald-600" />
        </div>
        <div className="text-left">
          <h3 className="text-2xl font-bold text-slate-900">Contact us</h3>
          <p className="text-sm text-slate-500">Send your request and we will reply soon.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Name <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field pl-10"
                placeholder="Your name"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Email <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field pl-10"
                placeholder="you@example.com"
                required
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Plan of interest
          </label>
          <select
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
            className="input-field"
          >
            {PLAN_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Message
          </label>
          <div className="relative">
            <MessageSquare className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="input-field pl-10 min-h-[120px] resize-y"
              placeholder="Describe your needs or request an upgrade..."
              rows={4}
              required
            />
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-start gap-2">
            <span className="mt-0.5">!</span>
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full btn-primary py-3.5 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <span className="inline-flex items-center gap-2">
              <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
              Sending...
            </span>
          ) : (
            <>
              Send message
              <ArrowRight className="w-5 h-5" />
            </>
          )}
        </button>

        <p className="text-xs text-slate-500 text-center">
          Prefer a dedicated page?{' '}
          <Link to="/contact" className="text-emerald-600 hover:text-emerald-700 font-medium">
            Open Contact Page
          </Link>
        </p>
      </form>
    </div>
  )
}

