import { useLayoutEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft } from 'lucide-react'
import LanguageSwitcher from '../components/LanguageSwitcher'
import SeoHead from '../components/SeoHead'
import LandingContactForm from '../components/LandingContactForm'
import ContactLeadIntro from '../components/ContactLeadIntro'

const VALID_PLANS = ['Free', 'Pro', 'Business', 'Enterprise']

function planFromQueryParam(raw) {
  if (!raw) return 'Free'
  const trimmed = raw.trim()
  if (VALID_PLANS.includes(trimmed)) return trimmed
  const q = trimmed.toLowerCase()
  const map = { free: 'Free', pro: 'Pro', business: 'Business', enterprise: 'Enterprise' }
  return map[q] || 'Free'
}

const CONTACT_BG =
  'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1920&q=80'

export default function ContactPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const initialPlan = planFromQueryParam(searchParams.get('plan'))

  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
  }, [])

  const handleBack = () => {
    const idx = typeof window !== 'undefined' ? window.history.state?.idx : undefined
    if (typeof idx === 'number' && idx > 0) {
      navigate(-1)
      return
    }
    navigate('/')
  }

  return (
    <>
      <SeoHead
        path="/contact"
        title={t('seo.contact.title')}
        description={t('seo.contact.description')}
        keywords={t('seo.contact.keywords')}
      />
      <div className="min-h-screen relative overflow-hidden">
        <img
          src={CONTACT_BG}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900/92 via-emerald-900/85 to-slate-900/92" />

        <header className="absolute top-0 left-0 right-0 z-20 px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5">
          <div className="max-w-4xl mx-auto w-full flex flex-row items-center justify-between gap-3 rounded-2xl border border-white/40 bg-white/95 px-3 py-2.5 shadow-lg shadow-black/20 backdrop-blur-md sm:px-4">
            <button
              type="button"
              onClick={handleBack}
              aria-label={t('contact.backAria')}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 shadow-sm transition-colors hover:bg-slate-100 hover:border-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
            >
              <ArrowLeft className="h-4 w-4 shrink-0 text-emerald-700" strokeWidth={2.25} aria-hidden />
              {t('contact.back')}
            </button>
            <div className="shrink-0">
              <LanguageSwitcher variant="compact" light={false} />
            </div>
          </div>
        </header>

        <div className="relative z-10 min-h-screen px-4 sm:px-6 lg:px-8 pt-[4.75rem] sm:pt-[5.25rem] pb-12 sm:pb-16">
          <div className="max-w-4xl mx-auto w-full">
            <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6 sm:p-8 text-left">
              <ContactLeadIntro titleAs="h1" />
              <LandingContactForm
                showHeader={false}
                showPlanSelect
                initialPlan={initialPlan}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
