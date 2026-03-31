import { useSearchParams, Link } from 'react-router-dom'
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
  const [searchParams] = useSearchParams()
  const initialPlan = planFromQueryParam(searchParams.get('plan'))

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
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-white/90 hover:text-white mb-8 font-medium transition-colors text-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              {t('contact.backToHome')}
            </Link>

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
