import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  Shield, ChevronRight, Upload, Cpu, CheckCircle2,
  FileSearch, Wrench, BarChart3, AlertTriangle,
  ArrowRight, Zap, ChevronDown, BookOpen, FileText,
  Scale, Menu, X, Leaf, CreditCard, Sparkles,
  Building, Headphones, Eye
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../hooks/useAuth'
import LandingContactForm from '../components/LandingContactForm'
import SeoHead from '../components/SeoHead'
import LanguageSwitcher from '../components/LanguageSwitcher'

function useInView(options = {}) {
  const ref = useRef(null)
  const [isInView, setIsInView] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsInView(true)
        observer.unobserve(entry.target)
      }
    }, { threshold: 0.1, ...options })
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return [ref, isInView]
}

function AnimatedSection({ children, className = '', delay = 0 }) {
  const [ref, isInView] = useInView()
  return (
    <div
      ref={ref}
      className={`transition-all duration-600 ${isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  )
}

const UNSPLASH = {
  hero: 'https://images.unsplash.com/photo-1497436072909-60f360e1d4b1?w=1920&q=80',
  forest: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1920&q=80',
  compliance: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800&q=80',
}

// Top 4 features only — cleaner grid
const FEATURE_KEYS = [
  { key: 'f1', color: 'emerald', icon: Shield },
  { key: 'f2', color: 'blue', icon: FileSearch },
  { key: 'f3', color: 'violet', icon: Wrench },
  { key: 'f4', color: 'amber', icon: BarChart3 },
]

const STEP_KEYS = [
  { step: '01', key: 'step1', icon: Upload },
  { step: '02', key: 'step2', icon: Cpu },
  { step: '03', key: 'step3', icon: CheckCircle2 },
]

const STAT_KEYS = [
  { value: '50,000+', labelKey: 'landing.stats.companies', icon: Building },
  { value: '12', labelKey: 'landing.stats.esrs', icon: FileText },
  { value: '5%', labelKey: 'landing.stats.fine', icon: AlertTriangle },
  { value: '100MB', labelKey: 'landing.stats.size', icon: Upload },
]

export default function LandingPage() {
  const { isAuthenticated, user, signOut } = useAuth()
  const [isScrolled, setIsScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [showStickyCta, setShowStickyCta] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
      setShowStickyCta(window.scrollY > 600)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    setMobileMenuOpen(false)
  }

  const { t } = useTranslation()
  const primaryCta = isAuthenticated ? '/upload' : '/signup'
  const primaryCtaLabel = isAuthenticated ? t('common.uploadReport') : t('common.getStarted')

  const navLinks = [
    { labelKey: 'nav.csrdGreenClaims', id: 'regulation' },
    { labelKey: 'nav.features', id: 'features' },
    { labelKey: 'nav.howItWorks', id: 'how-it-works' },
    { labelKey: 'nav.pricing', id: 'pricing' },
    { labelKey: 'nav.faq', id: 'faq' },
    { labelKey: 'nav.contact', id: 'contact' },
  ]

  const baseUrl = import.meta.env.VITE_APP_URL || 'https://verigreen.ddns.net'
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', name: 'VeriGreen', url: baseUrl, description: 'AI-powered CSRD and Green Claims Directive compliance auditing.', logo: `${baseUrl}/og-image.jpg` },
      { '@type': 'WebApplication', name: 'VeriGreen', applicationCategory: 'BusinessApplication', operatingSystem: 'Web', url: baseUrl, description: 'Scan sustainability reports, detect greenwashing, and get actionable remediation plans.', offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' } },
    ],
  }

  return (
    <>
      <SeoHead path="/" jsonLd={jsonLd} />
      <main className="min-h-screen bg-white overflow-x-hidden">

        {/* ========== STICKY CTA BAR ========== */}
        {showStickyCta && !mobileMenuOpen && (
          <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 py-3 px-4 shadow-lg transition-all duration-300">
            <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
              <p className="text-sm font-medium text-slate-700 truncate hidden sm:block">
                {isAuthenticated ? t('landing.uploadNewReport') : t('landing.finalCta.anonymous')}
              </p>
              <Link
                to={primaryCta}
                className="shrink-0 inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl transition-all shadow-lg shadow-emerald-500/25"
              >
                {primaryCtaLabel}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}

        {/* ========== NAV ========== */}
        <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled ? 'bg-white/95 backdrop-blur-md shadow-md border-b border-slate-100' : 'bg-transparent'
        }`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16 lg:h-18">
              <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex items-center gap-2 group">
                <div className={`p-2 rounded-xl transition-colors ${isScrolled ? 'bg-emerald-100' : 'bg-white/20 backdrop-blur-sm'}`}>
                  <Shield className={`w-5 h-5 ${isScrolled ? 'text-emerald-600' : 'text-white'}`} />
                </div>
                <span className={`font-bold text-lg ${isScrolled ? 'text-slate-900' : 'text-white'}`}>
                  Veri<span className="text-emerald-500">Green</span>
                </span>
              </button>

              <div className="hidden lg:flex items-center gap-6">
                {navLinks.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => scrollToSection(item.id)}
                    className={`text-sm font-medium hover:text-emerald-500 transition-colors ${isScrolled ? 'text-slate-600' : 'text-white/90'}`}
                  >
                    {t(item.labelKey)}
                  </button>
                ))}
                <LanguageSwitcher variant="compact" className={isScrolled ? '' : 'text-white/90'} />
                <Link
                  to={primaryCta}
                  className="ml-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-sm rounded-lg transition-colors shadow-lg shadow-emerald-500/20"
                >
                  {primaryCtaLabel}
                </Link>
                {isAuthenticated && (
                  <button onClick={signOut} className={`text-sm font-medium ${isScrolled ? 'text-slate-500 hover:text-red-600' : 'text-white/80 hover:text-white'}`}>
                    {t('common.logout')}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 lg:hidden">
                <LanguageSwitcher variant="compact" />
                <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className={`p-2 rounded-lg ${isScrolled ? 'text-slate-700' : 'text-white'}`}>
                  {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
              </div>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="lg:hidden bg-white border-t border-slate-100 shadow-xl">
              <div className="px-4 py-5 space-y-1">
                {navLinks.map((item) => (
                  <button key={item.id} onClick={() => scrollToSection(item.id)} className="block w-full text-left py-3 text-slate-700 font-medium hover:text-emerald-600 border-b border-slate-100 last:border-0">
                    {t(item.labelKey)}
                  </button>
                ))}
                <Link to={primaryCta} onClick={() => setMobileMenuOpen(false)} className="block w-full mt-4 py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-center rounded-xl">
                  {primaryCtaLabel}
                </Link>
                {isAuthenticated && (
                  <button onClick={() => { signOut(); setMobileMenuOpen(false); }} className="block w-full py-3 text-red-600 font-medium">
                    {t('common.logout')}
                  </button>
                )}
              </div>
            </div>
          )}
        </nav>

        {/* ========== HERO ========== */}
        <section className="relative min-h-[90vh] flex items-center overflow-hidden">
          <div className="absolute inset-0">
            <img src={UNSPLASH.hero} alt="Green mountains landscape" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900/85 via-emerald-900/65 to-slate-900/85" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/50 via-transparent to-transparent" />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16">
            <div className="grid lg:grid-cols-2 gap-10 items-center">
              <div className="space-y-6">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-md rounded-full border border-white/20">
                  <Leaf className="w-4 h-4 text-emerald-400" />
                  <span className="text-sm font-medium text-emerald-200">{t('landing.badge')}</span>
                </div>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white leading-tight tracking-tight">
                  {t('landing.heroTitle', { highlight: t('landing.heroHighlight') })}
                </h1>
                <p className="text-lg text-slate-300 leading-relaxed max-w-xl">
                  {t('landing.heroSubtitle')}
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Link to={primaryCta} className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-lg rounded-xl transition-all shadow-xl shadow-emerald-500/30 hover:-translate-y-0.5">
                    {isAuthenticated ? t('landing.uploadNewReport') : t('landing.startAudit')}
                    <ArrowRight className="w-5 h-5" />
                  </Link>
                  {!isAuthenticated && (
                    <button onClick={() => scrollToSection('how-it-works')} className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl border border-white/20 transition-colors">
                      {t('landing.seeHowItWorks')}
                      <ChevronDown className="w-5 h-5" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-6 pt-2 text-sm text-slate-300">
                  {isAuthenticated ? (
                    <span className="flex items-center gap-2"><span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />{t('landing.loggedInAs')} <strong className="text-white">{user?.email}</strong></span>
                  ) : (
                    <>
                      <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" />{t('landing.noCreditCard')}</span>
                      <span className="flex items-center gap-2"><Zap className="w-4 h-4 text-emerald-400" />{t('landing.poweredByAI')}</span>
                    </>
                  )}
                </div>
              </div>
              <div className="relative mt-6 lg:mt-0">
                <div className="relative bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 p-2 shadow-2xl">
                  <img src="/hero-verigreen.jpeg" alt="Compliance dashboard" className="rounded-xl w-full" />
                  <div className="absolute -bottom-3 -left-3 bg-white rounded-xl shadow-xl px-4 py-2 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-emerald-600" />
                    <span className="text-sm font-bold text-slate-900">{t('landing.heroBadges.complianceScore')}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <button onClick={() => scrollToSection('stats')} className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/50 hover:text-white transition-colors">
            <ChevronDown className="w-8 h-8 animate-bounce" />
          </button>
        </section>

        {/* ========== STATS ========== */}
        <section id="stats" className="relative -mt-12 z-20">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <AnimatedSection>
              <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-6 grid grid-cols-2 md:grid-cols-4 gap-6">
                {STAT_KEYS.map((stat, i) => {
                  const Icon = stat.icon
                  return (
                    <div key={i} className="text-center">
                      <Icon className="w-6 h-6 text-emerald-600 mx-auto mb-2" />
                      <div className="text-2xl font-extrabold text-slate-900">{stat.value}</div>
                      <div className="text-xs text-slate-500">{t(stat.labelKey)}</div>
                    </div>
                  )
                })}
              </div>
            </AnimatedSection>
          </div>
        </section>

        {/* ========== REGULATION (compact) ========== */}
        <section id="regulation" className="py-16 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <AnimatedSection>
              <div className="flex flex-col md:flex-row gap-10 items-center">
                <div className="flex-1">
                  <span className="inline-flex items-center gap-2 px-3 py-1 bg-red-50 text-red-600 text-xs font-semibold rounded-full mb-4">
                    <AlertTriangle className="w-3.5 h-3.5" />{t('landing.regulation.badge')}
                  </span>
                  <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-4">
                    {t('landing.regulation.title', { highlight: t('landing.regulation.titleHighlight') })}
                  </h2>
                  <p className="text-slate-600 mb-6">{t('landing.regulation.intro')}</p>
                  <div className="space-y-3">
                    {[
                      { icon: BookOpen, titleKey: 'landing.regulationBullets.csrdTitle', descKey: 'landing.regulationBullets.csrdDesc' },
                      { icon: FileText, titleKey: 'landing.regulationBullets.greenClaimsTitle', descKey: 'landing.regulationBullets.greenClaimsDesc' },
                      { icon: Scale, titleKey: 'landing.regulationBullets.penaltiesTitle', descKey: 'landing.regulationBullets.penaltiesDesc' },
                    ].map((item, i) => {
                      const Icon = item.icon
                      return (
                        <div key={i} className="flex gap-3 p-3 rounded-lg bg-slate-50">
                          <Icon className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                          <div>
                            <h4 className="font-semibold text-slate-900 text-sm">{t(item.titleKey)}</h4>
                            <p className="text-xs text-slate-500">{t(item.descKey)}</p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
                <div className="flex-1 relative rounded-2xl overflow-hidden shadow-xl">
                  <img src={UNSPLASH.compliance} alt="EU compliance" className="w-full h-72 object-cover" />
                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-slate-900/90 to-transparent">
                    <p className="text-sm text-white font-medium">{t('landing.regulationExample.label')}</p>
                    <p className="text-xs text-slate-200 mt-1">{t('landing.regulationExample.claim')} — {t('landing.regulationExample.issue')}</p>
                  </div>
                </div>
              </div>
            </AnimatedSection>
          </div>
        </section>

        {/* ========== FEATURES (4 cards) ========== */}
        <section id="features" className="py-16 sm:py-20 bg-slate-50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <AnimatedSection>
              <div className="text-center mb-12">
                <span className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-600 text-xs font-semibold rounded-full mb-4">{t('landing.features.badge')}</span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3">
                  {t('landing.features.title', { highlight: t('landing.features.titleHighlight') })}
                </h2>
                <p className="text-slate-600 max-w-2xl mx-auto">{t('landing.features.subtitle')}</p>
              </div>
            </AnimatedSection>
            <div className="grid md:grid-cols-2 gap-6">
              {FEATURE_KEYS.map((feature, i) => {
                const Icon = feature.icon
                const colorMap = { emerald: 'bg-emerald-50 text-emerald-600', blue: 'bg-blue-50 text-blue-600', violet: 'bg-violet-50 text-violet-600', amber: 'bg-amber-50 text-amber-600' }
                return (
                  <AnimatedSection key={i} delay={i * 80}>
                    <div className="bg-white rounded-2xl p-6 border border-slate-200 hover:border-emerald-200 hover:shadow-lg transition-all">
                      <div className={`w-12 h-12 ${colorMap[feature.color]} rounded-xl flex items-center justify-center mb-4`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 mb-2">{t(`landing.features.${feature.key}Title`)}</h3>
                      <p className="text-slate-500 text-sm">{t(`landing.features.${feature.key}Desc`)}</p>
                    </div>
                  </AnimatedSection>
                )
              })}
            </div>
          </div>
        </section>

        {/* ========== HOW IT WORKS ========== */}
        <section id="how-it-works" className="py-16 sm:py-20">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <AnimatedSection>
              <div className="text-center mb-12">
                <span className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-600 text-xs font-semibold rounded-full mb-4">{t('landing.howItWorks.badge')}</span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3">
                  {t('landing.howItWorks.title', { highlight: t('landing.howItWorks.titleHighlight') })}
                </h2>
                <p className="text-slate-600">{t('landing.howItWorks.subtitle')}</p>
              </div>
            </AnimatedSection>
            <div className="grid md:grid-cols-3 gap-8 relative">
              <div className="hidden md:block absolute top-12 left-[16%] right-[16%] h-0.5 bg-gradient-to-r from-emerald-200 via-emerald-400 to-emerald-200" />
              {STEP_KEYS.map((step, i) => {
                const Icon = step.icon
                return (
                  <AnimatedSection key={i} delay={i * 100}>
                    <div className="relative text-center">
                      <div className="relative z-10 mx-auto w-16 h-16 bg-emerald-500 rounded-2xl flex items-center justify-center mb-5 shadow-lg">
                        <Icon className="w-8 h-8 text-white" />
                      </div>
                      <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-6 h-6 bg-slate-900 text-white text-xs font-bold rounded-full flex items-center justify-center">{step.step}</div>
                      <h3 className="font-bold text-slate-900 mb-2">{t(`landing.howItWorks.${step.key}`)}</h3>
                      <p className="text-sm text-slate-500">{t(`landing.howItWorks.${step.key}Desc`)}</p>
                    </div>
                  </AnimatedSection>
                )
              })}
            </div>
            <div className="mt-10 text-center">
              <Link to={primaryCta} className="inline-flex items-center gap-2 px-8 py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/25 transition-all">
                {primaryCtaLabel}
                <ArrowRight className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </section>

        {/* ========== PRICING ========== */}
        <section id="pricing" className="py-16 sm:py-20 bg-slate-50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <AnimatedSection>
              <div className="text-center mb-10">
                <span className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-600 text-xs font-semibold rounded-full mb-4">{t('landing.pricing.badge')}</span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-2">
                  {t('landing.pricing.title', { highlight: t('landing.pricing.titleHighlight') })}
                </h2>
                <p className="text-slate-600">{t('landing.pricing.subtitle')}</p>
              </div>
            </AnimatedSection>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { name: 'free', price: '€0', keys: ['free1', 'free2', 'free3', 'free4'], icon: Sparkles, popular: false, dark: false },
                { name: 'pro', price: '€20', keys: ['pro1', 'pro2', 'pro3', 'pro4', 'pro5'], icon: Zap, popular: true, dark: false },
                { name: 'business', price: '€50', keys: ['business1', 'business2', 'business3', 'business4', 'business5'], icon: Building, popular: false, dark: false },
                { name: 'enterprise', price: t('landing.pricing.customPricing'), keys: ['enterprise1', 'enterprise2', 'enterprise3', 'enterprise4', 'enterprise5'], icon: Shield, popular: false, dark: true },
              ].map((plan, i) => {
                const Icon = plan.icon
                return (
                  <AnimatedSection key={i} delay={i * 60}>
                    <div className={`relative rounded-2xl p-5 h-full flex flex-col ${plan.dark ? 'bg-slate-900 text-white border-2 border-slate-700' : 'bg-white border-2 border-slate-200 hover:border-emerald-200'}`}>
                      {plan.popular && <div className="absolute -top-2 right-4 px-2 py-0.5 bg-emerald-500 text-white text-xs font-bold rounded-full">{t('landing.pricing.popular')}</div>}
                      <div className="flex items-center gap-2 mb-3">
                        <Icon className={`w-5 h-5 ${plan.dark ? 'text-emerald-400' : 'text-emerald-600'}`} />
                        <h3 className="font-bold">{t(`landing.pricing.${plan.name}`)}</h3>
                      </div>
                      <p className={`text-2xl font-extrabold mb-1 ${plan.dark ? 'text-white' : 'text-slate-900'}`}>{plan.price}</p>
                      <p className={`text-xs mb-4 ${plan.dark ? 'text-slate-400' : 'text-slate-500'}`}>{t('landing.pricing.perMonth')}</p>
                      <ul className="space-y-2 mb-6 flex-1">
                        {plan.keys.map((k) => (
                          <li key={k} className={`flex items-center gap-2 text-sm ${plan.dark ? 'text-slate-300' : 'text-slate-600'}`}>
                            <CheckCircle2 className={`w-4 h-4 shrink-0 ${plan.dark ? 'text-emerald-400' : 'text-emerald-500'}`} />
                            {t(`landing.pricingFeatures.${k}`)}
                          </li>
                        ))}
                      </ul>
                      <Link
                        to={plan.name === 'free' ? primaryCta : `/contact?plan=${plan.name.charAt(0).toUpperCase() + plan.name.slice(1)}`}
                        className={`block w-full text-center py-3 rounded-xl font-semibold transition-colors ${
                          plan.dark ? 'bg-emerald-500 hover:bg-emerald-400 text-white' : plan.popular ? 'bg-emerald-500 hover:bg-emerald-600 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        {plan.name === 'free' ? t('landing.pricing.getStarted') : t(`landing.pricing.start${plan.name.charAt(0).toUpperCase() + plan.name.slice(1)}`)}
                      </Link>
                    </div>
                  </AnimatedSection>
                )
              })}
            </div>
          </div>
        </section>

        {/* ========== FAQ + TRUST (merged) ========== */}
        <section id="faq" className="py-16 sm:py-20">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <AnimatedSection>
              <div className="text-center mb-10">
                <span className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-600 text-xs font-semibold rounded-full mb-4">{t('landing.trust.badge')}</span>
                <h2 className="text-3xl font-extrabold text-slate-900 mb-2">{t('landing.trust.title')}</h2>
                <p className="text-slate-600 text-sm">{t('landing.trust.subtitle')}</p>
              </div>
            </AnimatedSection>
            <div className="grid sm:grid-cols-2 gap-4 mb-10">
              {[
                { icon: Cpu, titleKey: 'landing.trustCards.fastTitle', descKey: 'landing.trustCards.fastDesc' },
                { icon: Eye, titleKey: 'landing.trustCards.evidenceTitle', descKey: 'landing.trustCards.evidenceDesc' },
                { icon: FileText, titleKey: 'landing.trustCards.pdfTitle', descKey: 'landing.trustCards.pdfDesc' },
                { icon: Headphones, titleKey: 'landing.trustCards.upgradeTitle', descKey: 'landing.trustCards.upgradeDesc' },
              ].map((card, i) => {
                const Icon = card.icon
                return (
                  <div key={i} className="flex gap-3 p-4 rounded-xl border border-slate-200 bg-white">
                    <Icon className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-slate-900 text-sm">{t(card.titleKey)}</h4>
                      <p className="text-xs text-slate-500 mt-1">{t(card.descKey)}</p>
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="space-y-3">
              {[
                { qKey: 'landing.faq.fileTypesQ', aKey: 'landing.faq.fileTypesA' },
                { qKey: 'landing.faq.creditCardQ', aKey: 'landing.faq.creditCardA' },
                { qKey: 'landing.faq.afterAuditQ', aKey: 'landing.faq.afterAuditA' },
              ].map((item, i) => (
                <div key={i} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                  <h4 className="font-semibold text-slate-900 text-sm">{t(item.qKey)}</h4>
                  <p className="text-sm text-slate-600 mt-2">{t(item.aKey)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ========== FINAL CTA + CONTACT ========== */}
        <section id="contact" className="relative py-20 overflow-hidden">
          <div className="absolute inset-0">
            <img src={UNSPLASH.forest} alt="Forest" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900/92 via-emerald-900/85 to-slate-900/92" />
          </div>
          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">
              {t('landing.finalCta.title', { highlight: t('landing.finalCta.titleHighlight') })}
            </h2>
            <p className="text-slate-300 mb-8 max-w-xl mx-auto">
              {isAuthenticated ? t('landing.finalCta.authenticated') : t('landing.finalCta.anonymous')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
              <Link to={primaryCta} className="inline-flex items-center justify-center gap-2 px-10 py-4 bg-emerald-500 hover:bg-emerald-400 text-white font-bold rounded-xl shadow-xl transition-all hover:-translate-y-0.5">
                {isAuthenticated ? t('landing.uploadNewReport') : t('landing.finalCta.createAccount')}
                <ArrowRight className="w-5 h-5" />
              </Link>
              {!isAuthenticated && (
                <Link to="/login" className="inline-flex items-center justify-center gap-2 px-10 py-4 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl border border-white/20 transition-colors">
                  {t('landing.finalCta.signIn')}
                </Link>
              )}
            </div>
            <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-8 text-left">
              <h3 className="text-xl font-bold text-white mb-2">{t('landing.contact.title')}</h3>
              <LandingContactForm />
            </div>
          </div>
        </section>

        {/* ========== FOOTER ========== */}
        <footer className="bg-slate-900 border-t border-slate-800 py-12">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-emerald-400" />
                <span className="font-bold text-white">Veri<span className="text-emerald-400">Green</span></span>
              </div>
              <p className="text-slate-400 text-sm text-center md:text-left max-w-md">{t('landing.footer.tagline')}</p>
              <div className="flex flex-wrap justify-center gap-4">
                <button onClick={() => scrollToSection('features')} className="text-slate-400 hover:text-emerald-400 text-sm transition-colors">{t('nav.features')}</button>
                <button onClick={() => scrollToSection('pricing')} className="text-slate-400 hover:text-emerald-400 text-sm transition-colors">{t('nav.pricing')}</button>
                <Link to="/contact" className="text-slate-400 hover:text-emerald-400 text-sm transition-colors">{t('nav.contact')}</Link>
                <Link to={primaryCta} className="text-emerald-400 hover:text-emerald-300 font-semibold text-sm">{primaryCtaLabel}</Link>
              </div>
            </div>
            <div className="mt-8 pt-8 border-t border-slate-800 text-center">
              <p className="text-sm text-slate-500">{t('landing.footer.copyright', { year: new Date().getFullYear() })}</p>
            </div>
          </div>
        </footer>
      </main>
    </>
  )
}
