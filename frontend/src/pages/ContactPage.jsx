import { useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Mail, Send, Shield, ArrowLeft, User, MessageSquare } from 'lucide-react'
import api from '../utils/axiosConfig'
import LanguageSwitcher from '../components/LanguageSwitcher'
import SeoHead from '../components/SeoHead'

const PLAN_OPTIONS = ['Free', 'Pro', 'Business', 'Enterprise']
const PLAN_KEYS = { Free: 'landing.pricing.free', Pro: 'landing.pricing.pro', Business: 'landing.pricing.business', Enterprise: 'landing.pricing.enterprise' }

export default function ContactPage() {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const planFromUrl = searchParams.get('plan') || ''

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [plan, setPlan] = useState(PLAN_OPTIONS.includes(planFromUrl) ? planFromUrl : 'Free')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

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
      setError(err.response?.data?.error || t('contact.sendError'))
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <>
        <SeoHead
          path="/contact"
          title={t('seo.contact.title')}
          description={t('seo.contact.description')}
        />
        <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50 relative">
        <div className="absolute top-4 right-4">
          <LanguageSwitcher variant="compact" />
        </div>
        <div className="w-full max-w-md text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 rounded-2xl mb-6">
            <Send className="w-8 h-8 text-emerald-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">{t('contact.success')}</h1>
          <p className="text-slate-600 mb-8">{t('contact.successDesc')}</p>
          <Link to="/" className="inline-flex items-center gap-2 text-emerald-600 hover:text-emerald-700 font-semibold">
            <ArrowLeft className="w-4 h-4" />
            {t('contact.backToHome')}
          </Link>
        </div>
      </div>
      </>
    )
  }

  return (
    <>
      <SeoHead
        path="/contact"
        title={t('seo.contact.title')}
        description={t('seo.contact.description')}
      />
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50 relative">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher variant="compact" />
      </div>
      <div className="w-full max-w-lg">
        <Link to="/" className="inline-flex items-center gap-2 text-slate-600 hover:text-emerald-600 mb-8 font-medium transition-colors">
          <ArrowLeft className="w-4 h-4" />
          {t('contact.backToHome')}
        </Link>
        <div className="card">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-emerald-100 rounded-xl">
              <Shield className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{t('contact.contactUs')}</h1>
              <p className="text-sm text-slate-500">{t('contact.contactSubtitle')}</p>
            </div>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {t('contact.name')} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input-field pl-10" placeholder={t('contact.placeholderName')} required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {t('contact.email')} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field pl-10" placeholder={t('contact.placeholderEmail')} required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('contact.planOfInterest')}</label>
              <select value={plan} onChange={(e) => setPlan(e.target.value)} className="input-field">
                {PLAN_OPTIONS.map((p) => (
                  <option key={p} value={p}>{t(PLAN_KEYS[p])}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('contact.message')}</label>
              <div className="relative">
                <MessageSquare className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                <textarea value={message} onChange={(e) => setMessage(e.target.value)} className="input-field pl-10 min-h-[120px] resize-y" placeholder={t('contact.placeholderMessage')} rows={4} />
              </div>
            </div>
            {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}
            <button type="submit" disabled={loading} className="w-full btn-primary py-3.5 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
              {loading ? <><span className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />{t('contact.sending')}</> : <><Send className="w-5 h-5" />{t('contact.sendMessage')}</>}
            </button>
          </form>
        </div>
      </div>
    </div>
    </>
  )
}
