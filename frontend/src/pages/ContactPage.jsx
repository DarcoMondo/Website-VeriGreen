import { useSearchParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft } from 'lucide-react'
import LanguageSwitcher from '../components/LanguageSwitcher'
import SeoHead from '../components/SeoHead'
import LandingContactForm from '../components/LandingContactForm'
import ContactLeadIntro from '../components/ContactLeadIntro'
import BrandMarkLink from '../components/BrandMarkLink'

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
        <div className="absolute top-4 right-4 z-20">
          <LanguageSwitcher variant="compact" light />
        </div>

        <div className="relative z-10 min-h-screen py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto w-full">
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-4">
              <button
                type="button"
                onClick={handleBack}
                aria-label={t('contact.backAria')}
                className="inline-flex w-fit items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white shadow-sm backdrop-blur-md transition-all duration-200 hover:border-white/40 hover:bg-white/18 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/90 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900/80 active:scale-[0.98]"
              >
                <ArrowLeft className="h-4 w-4 shrink-0 opacity-90" strokeWidth={2.25} aria-hidden />
                {t('contact.back')}
              </button>
              <div className="hidden h-8 w-px shrink-0 bg-white/20 sm:block" aria-hidden />
              <BrandMarkLink to="/" variant="light" className="sm:pl-1" />
            </div>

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
