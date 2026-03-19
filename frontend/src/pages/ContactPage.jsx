import { useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Mail, Send, Shield, ArrowLeft, User, MessageSquare } from 'lucide-react'
import api from '../utils/axiosConfig'

const PLAN_OPTIONS = ['Free', 'Pro', 'Business', 'Enterprise']

export default function ContactPage() {
  const [searchParams] = useSearchParams()
  const planFromUrl = searchParams.get('plan') || ''

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [plan, setPlan] = useState(
    PLAN_OPTIONS.includes(planFromUrl) ? planFromUrl : 'Free'
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  // Keep plan in sync with URL when user navigates with ?plan=
  useEffect(() => {
    if (planFromUrl && PLAN_OPTIONS.includes(planFromUrl)) {
      setPlan(planFromUrl)
    }
  }, [planFromUrl])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await api.post('/api/contact', {
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
        plan,
      })
      setSuccess(true)
    } catch (err) {
      setError(err.response?.data?.error || 'Invio fallito. Riprova più tardi.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50">
        <div className="w-full max-w-md text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 rounded-2xl mb-6">
            <Send className="w-8 h-8 text-emerald-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Messaggio inviato</h1>
          <p className="text-slate-600 mb-8">
            Ti risponderemo al più presto all&apos;indirizzo indicato.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-emerald-600 hover:text-emerald-700 font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            Torna alla home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50">
      <div className="w-full max-w-lg">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-slate-600 hover:text-emerald-600 mb-8 font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Torna alla home
        </Link>

        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-emerald-100 rounded-xl">
              <Shield className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Contattaci</h1>
              <p className="text-sm text-slate-500">
                Richiedi un piano o maggiori informazioni
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Nome <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field pl-10"
                  placeholder="Il tuo nome"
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
                  placeholder="tua@email.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Piano di interesse
              </label>
              <select
                value={plan}
                onChange={(e) => setPlan(e.target.value)}
                className="input-field"
              >
                {PLAN_OPTIONS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Messaggio
              </label>
              <div className="relative">
                <MessageSquare className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="input-field pl-10 min-h-[120px] resize-y"
                  placeholder="Descrivi la tua esigenza o la richiesta di upgrade..."
                  rows={4}
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary py-3.5 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <span className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                  Invio in corso...
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  Invia messaggio
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
