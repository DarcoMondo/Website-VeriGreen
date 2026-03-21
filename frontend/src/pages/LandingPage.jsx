import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Shield, ChevronRight, Upload, Cpu, CheckCircle2,
  FileSearch, Wrench, BarChart3, AlertTriangle,
  ArrowRight, Zap, Globe, TrendingUp, Mail,
  Menu, X, Leaf, Scale, FileText, Eye,
  ChevronDown, BookOpen, Building2, LogOut, User,
  CreditCard, Headphones, Building, Sparkles
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../hooks/useAuth'
import heroVerigreen from '../hero-verigreen.jpeg'
import LandingContactForm from '../components/LandingContactForm'
import SeoHead from '../components/SeoHead'
import LanguageSwitcher from '../components/LanguageSwitcher'

// Intersection Observer hook for scroll animations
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

// Animated section wrapper
function AnimatedSection({ children, className = '', delay = 0 }) {
  const [ref, isInView] = useInView()
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ${
        isInView
          ? 'opacity-100 translate-y-0'
          : 'opacity-0 translate-y-8'
      } ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  )
}

const UNSPLASH = {
  hero: 'https://images.unsplash.com/photo-1497436072909-60f360e1d4b1?w=1920&q=80',
  forest: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1920&q=80',
  sustainability: 'https://images.unsplash.com/photo-1473773508845-188df298d2d1?w=800&q=80',
  compliance: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800&q=80',
}

const features = [
  {
    icon: Shield,
    title: 'AI-Powered Greenwashing Detection',
    description: 'Our AI engine scans your sustainability reports against CSRD and Green Claims Directive standards, flagging vague, misleading, or unsubstantiated environmental claims.',
    color: 'emerald',
  },
  {
    icon: FileSearch,
    title: 'CSRD Gap Analysis',
    description: 'Identifies missing ESRS disclosures, incomplete metrics, and non-compliant sections. Get a gap-by-gap breakdown mapped to the 12 European Sustainability Reporting Standards.',
    color: 'blue',
  },
  {
    icon: Wrench,
    title: 'Smart Remediation Engine',
    description: 'Don\'t just find problems — fix them. The AI generates precise text rewrites, suggests data sources, and provides a prioritized action plan to close compliance gaps.',
    color: 'violet',
  },
  {
    icon: Scale,
    title: 'Regulatory Fine Estimator',
    description: 'Calculate your potential exposure under CSRD Article 51 penalties (up to 5% of annual turnover). Understand your financial risk before submitting your report.',
    color: 'amber',
  },
  {
    icon: Eye,
    title: 'Evidence Locker',
    description: 'Cross-references your claims against real-world data — news articles, Wikipedia entries, and industry carbon benchmarks — to verify or challenge every statement in your report.',
    color: 'rose',
  },
  {
    icon: BarChart3,
    title: 'Confidence Scoring',
    description: 'A transparent 0–100 confidence score shows how compliant your report is, with visual breakdowns by category and ESRS standard so you know exactly where to focus.',
    color: 'cyan',
  },
]

const steps = [
  {
    step: '01',
    title: 'Upload Your Report',
    description: 'Drag and drop your sustainability report as a PDF. We support files up to 100MB.',
    icon: Upload,
  },
  {
    step: '02',
    title: 'AI Analyzes Everything',
    description: 'Our AI engine reads every claim, cross-references EU regulations, and checks external data sources.',
    icon: Cpu,
  },
  {
    step: '03',
    title: 'Get Actionable Results',
    description: 'Receive a detailed compliance dashboard with scores, identified gaps, risk levels, and a step-by-step remediation plan.',
    icon: CheckCircle2,
  },
]

// Only real, verifiable facts
const stats = [
  { value: '50,000+', label: 'Companies affected by CSRD', icon: Building2 },
  { value: '12', label: 'ESRS Standards Covered', icon: Globe },
  { value: '5%', label: 'Max Turnover Fine (Art. 51)', icon: AlertTriangle },
  { value: '100MB', label: 'Max Report Size Supported', icon: Upload },
]

export default function LandingPage() {
  const { isAuthenticated, user, signOut, loading } = useAuth()
  const navigate = useNavigate()
  const [isScrolled, setIsScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    setMobileMenuOpen(false)
  }

  const handleSignOut = () => {
    signOut()
    setMobileMenuOpen(false)
  }

  const { t } = useTranslation()
  const navLinks = [
    { labelKey: 'nav.csrdGreenClaims', id: 'regulation' },
    { labelKey: 'nav.features', id: 'features' },
    { labelKey: 'nav.howItWorks', id: 'how-it-works' },
    { labelKey: 'nav.pricing', id: 'pricing' },
  ]

  // Primary CTA destination based on auth state
  const primaryCta = isAuthenticated ? '/upload' : '/signup'
  const primaryCtaLabel = isAuthenticated ? t('common.uploadReport') : t('common.getStarted')

  const baseUrl = import.meta.env.VITE_APP_URL || 'https://verigreen.ddns.net'
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: 'VeriGreen',
        url: baseUrl,
        description: 'AI-powered CSRD and Green Claims Directive compliance auditing.',
        logo: `${baseUrl}/og-image.jpg`,
      },
      {
        '@type': 'WebApplication',
        name: 'VeriGreen',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        url: baseUrl,
        description: 'Scan sustainability reports, detect greenwashing, and get actionable remediation plans — all in one upload.',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
        featureList: 'CSRD compliance audit, greenwashing detection, ESRS gap analysis, remediation plans',
      },
    ],
  }

  return (
    <>
      <SeoHead path="/" jsonLd={jsonLd} />
      <main className="min-h-screen bg-white overflow-x-hidden">

      {/* ========== NAVIGATION ========== */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        isScrolled
          ? 'bg-white/95 backdrop-blur-md shadow-lg border-b border-slate-100'
          : 'bg-transparent'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            {/* Logo */}
            <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex items-center gap-2.5 group">
              <div className={`p-2 rounded-xl transition-all duration-300 ${
                isScrolled ? 'bg-emerald-100' : 'bg-white/20 backdrop-blur-sm'
              }`}>
                <Shield className={`w-6 h-6 transition-colors duration-300 ${
                  isScrolled ? 'text-emerald-600' : 'text-white'
                }`} />
              </div>
              <span className={`font-bold text-lg tracking-tight transition-colors duration-300 ${
                isScrolled ? 'text-slate-900' : 'text-white'
              }`}>
                Veri<span className="text-emerald-400">Green</span>
              </span>
            </button>

            {/* Desktop Nav */}
            <div className="hidden md:flex items-center gap-8">
              {navLinks.map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollToSection(item.id)}
                  className={`text-sm font-medium transition-colors duration-300 hover:text-emerald-400 ${
                    isScrolled ? 'text-slate-600' : 'text-white/80'
                  }`}
                >
                  {t(item.labelKey)}
                </button>
              ))}
              <LanguageSwitcher variant="compact" className={isScrolled ? 'text-slate-600' : 'text-white/80'} />
              <div className="flex items-center gap-3 ml-4">
                {isAuthenticated ? (
                  <>
                    <Link
                      to="/upload"
                      className="text-sm font-semibold px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-all duration-300 shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40"
                    >
                      {t('common.uploadReport')}
                    </Link>
                    <button
                      onClick={handleSignOut}
                      className={`text-sm font-semibold px-4 py-2.5 rounded-lg transition-all duration-300 ${
                        isScrolled
                          ? 'text-red-600 hover:text-red-700 hover:bg-red-50'
                          : 'text-white/90 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {t('common.logout')}
                    </button>
                  </>
                ) : (
                  <Link
                    to="/signup"
                    className="text-sm font-semibold px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-all duration-300 shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40"
                  >
                    {t('common.getStarted')}
                  </Link>
                )}
              </div>
            </div>

            {/* Mobile menu button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`md:hidden p-2 rounded-lg transition-colors ${
                isScrolled ? 'text-slate-700' : 'text-white'
              }`}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-slate-100 shadow-xl">
            <div className="px-4 py-6 space-y-4">
              {navLinks.map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollToSection(item.id)}
                  className="block w-full text-left text-slate-700 font-medium py-2 hover:text-emerald-600"
                >
                  {t(item.labelKey)}
                </button>
              ))}
              <div className="py-2">
                <LanguageSwitcher variant="compact" className="w-full justify-start" />
              </div>
              <hr className="border-slate-200" />
              {isAuthenticated ? (
                <>
                  <Link
                    to="/upload"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block w-full text-center py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-lg"
                  >
                    {t('common.uploadReport')}
                  </Link>
                  <button
                    onClick={handleSignOut}
                    className="block w-full text-center py-2.5 text-red-600 font-semibold hover:text-red-700"
                  >
                    {t('common.logout')}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block w-full text-center py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-lg"
                  >
                    {t('common.getStarted')}
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* ========== HERO SECTION ========== */}
      <section className="relative min-h-screen flex items-center overflow-hidden">
        {/* Background Image */}
        <div className="absolute inset-0">
          <img
            src={UNSPLASH.hero}
            alt="Green mountains landscape"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900/80 via-emerald-900/60 to-slate-900/80" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 via-transparent to-transparent" />
        </div>

        {/* Floating particles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full bg-emerald-400/10 landing-float"
              style={{
                width: `${60 + i * 40}px`,
                height: `${60 + i * 40}px`,
                left: `${10 + i * 15}%`,
                top: `${20 + (i % 3) * 25}%`,
                animationDelay: `${i * 0.8}s`,
                animationDuration: `${6 + i * 2}s`,
              }}
            />
          ))}
        </div>

        {/* Content */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-20">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              {/* Badge */}
              <div className="landing-fade-in inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-md rounded-full border border-white/20">
                <Leaf className="w-4 h-4 text-emerald-400" />
                <span className="text-sm font-medium text-emerald-200">CSRD & Green Claims Directive Compliance</span>
              </div>

              {/* Headline */}
              <h1 className="landing-fade-in-delay-1 text-5xl sm:text-6xl lg:text-7xl font-extrabold text-white leading-[1.08] tracking-tight">
                Stop
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-emerald-500"> Greenwashing </span>
                Before It Stops You
              </h1>

              {/* Subtitle */}
              <p className="landing-fade-in-delay-2 text-xl text-slate-300 leading-relaxed max-w-xl">
                AI-powered compliance auditing that scans your sustainability reports, detects misleading claims, and generates a remediation plan — all in one upload.
              </p>

              {/* CTA Buttons — session-aware */}
              <div className="landing-fade-in-delay-3 flex flex-col sm:flex-row gap-4">
                {isAuthenticated ? (
                  <>
                    <Link
                      to="/upload"
                      className="group inline-flex items-center justify-center gap-2 px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-lg rounded-xl transition-all duration-300 shadow-2xl shadow-emerald-500/30 hover:shadow-emerald-400/40 hover:-translate-y-0.5"
                    >
                      Upload New Report
                      <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                    </Link>
                    <Link
                      to="/history"
                      className="group inline-flex items-center justify-center gap-2 px-8 py-4 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white font-semibold text-lg rounded-xl transition-all duration-300 border border-white/20"
                    >
                      Audit History
                      <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/signup"
                      className="group inline-flex items-center justify-center gap-2 px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-lg rounded-xl transition-all duration-300 shadow-2xl shadow-emerald-500/30 hover:shadow-emerald-400/40 hover:-translate-y-0.5"
                    >
                      Start Your Audit
                      <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                    </Link>
                    <button
                      onClick={() => scrollToSection('how-it-works')}
                      className="group inline-flex items-center justify-center gap-2 px-8 py-4 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white font-semibold text-lg rounded-xl transition-all duration-300 border border-white/20"
                    >
                      See How It Works
                      <ChevronDown className="w-5 h-5 transition-transform group-hover:translate-y-1" />
                    </button>
                  </>
                )}
              </div>

              {/* Mini trust bar */}
              <div className="landing-fade-in-delay-3 flex items-center gap-6 pt-4">
                {isAuthenticated ? (
                  <div className="flex items-center gap-2">
                    <User className="w-5 h-5 text-emerald-400" />
                    <span className="text-sm text-slate-300">Logged in as <strong className="text-white">{user?.email}</strong></span>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      <span className="text-sm text-slate-300">No credit card required</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Zap className="w-5 h-5 text-emerald-400" />
                      <span className="text-sm text-slate-300">Powered by AI</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Hero Image / Dashboard Preview */}
            <div className="landing-fade-in-delay-2 mt-10 lg:mt-0">
              <div className="relative">
                {/* Glow effect */}
                <div className="absolute -inset-4 bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 rounded-2xl blur-2xl" />
                <div className="relative bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 p-2 shadow-2xl">
                  <img
                    src={heroVerigreen}
                    alt="Compliance analytics dashboard"
                    className="rounded-xl w-full h-auto"
                  />
                  {/* Floating badge */}
                  <div className="absolute -bottom-4 -left-4 bg-white rounded-xl shadow-xl px-4 py-3 flex items-center gap-3 landing-float" style={{ animationDuration: '4s' }}>
                    <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                      <Shield className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">Compliance Score</div>
                      <div className="text-xs text-emerald-600 font-semibold">0–100 Scale</div>
                    </div>
                  </div>
                  {/* Another floating badge */}
                  <div className="absolute -top-4 -right-4 bg-white rounded-xl shadow-xl px-4 py-3 flex items-center gap-3 landing-float" style={{ animationDelay: '1s', animationDuration: '5s' }}>
                    <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
                      <Wrench className="w-5 h-5 text-amber-600" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">Auto-Remediation</div>
                      <div className="text-xs text-amber-600 font-semibold">AI-Generated Fixes</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10">
          <button
            onClick={() => scrollToSection('stats')}
            className="landing-bounce text-white/50 hover:text-white transition-colors"
          >
            <ChevronDown className="w-8 h-8" />
          </button>
        </div>
      </section>

      {/* ========== STATS BAR ========== */}
      <section id="stats" className="relative -mt-16 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <AnimatedSection>
            <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-8 grid grid-cols-2 md:grid-cols-4 gap-8">
              {stats.map((stat, i) => {
                const Icon = stat.icon
                return (
                  <div key={i} className="text-center">
                    <div className="inline-flex items-center justify-center w-12 h-12 bg-emerald-50 rounded-xl mb-3">
                      <Icon className="w-6 h-6 text-emerald-600" />
                    </div>
                    <div className="text-3xl font-extrabold text-slate-900">{stat.value}</div>
                    <div className="text-sm text-slate-500 mt-1">{stat.label}</div>
                  </div>
                )
              })}
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* ========== REGULATION CONTEXT ========== */}
      <section id="regulation" className="py-24 sm:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <AnimatedSection>
            <div className="max-w-3xl mx-auto text-center mb-20">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-red-50 text-red-600 text-sm font-semibold rounded-full mb-6">
                <AlertTriangle className="w-4 h-4" />
                The Regulatory Landscape
              </span>
              <h2 className="text-4xl sm:text-5xl font-extrabold text-slate-900 leading-tight mb-6">
                EU Sustainability Reporting
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-orange-500"> Is Now Mandatory</span>
              </h2>
              <p className="text-xl text-slate-600 leading-relaxed">
                The <strong className="text-slate-900">Corporate Sustainability Reporting Directive (CSRD)</strong> and the proposed <strong className="text-slate-900">Green Claims Directive</strong> are transforming how companies report on sustainability. Non-compliance carries penalties of up to <strong className="text-slate-900">5% of annual turnover</strong> under Article 51.
              </p>
            </div>
          </AnimatedSection>

          <div className="grid md:grid-cols-2 gap-12 items-center">
            <AnimatedSection delay={100}>
              <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                <img
                  src={UNSPLASH.compliance}
                  alt="EU regulatory compliance documentation"
                  className="w-full h-80 object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent" />
                <div className="absolute bottom-6 left-6 right-6">
                  <div className="bg-white/95 backdrop-blur-sm rounded-xl p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
                      <span className="text-sm font-semibold text-red-600">Example: Greenwash Claim Detected</span>
                    </div>
                    <p className="text-sm text-slate-600">
                      "Our carbon footprint was reduced by 50%" — <span className="text-red-600 font-medium">No baseline year, methodology, or third-party verification provided</span>
                    </p>
                  </div>
                </div>
              </div>
            </AnimatedSection>

            <AnimatedSection delay={200}>
              <div className="space-y-6">
                {[
                  {
                    icon: BookOpen,
                    color: 'red',
                    title: 'CSRD applies to 50,000+ EU companies',
                    desc: 'From FY2024, large companies must report under the 12 European Sustainability Reporting Standards (ESRS), with SMEs following from 2026.',
                  },
                  {
                    icon: FileText,
                    color: 'amber',
                    title: 'Green Claims Directive bans vague language',
                    desc: 'Terms like "eco-friendly", "green", or "climate neutral" are prohibited without robust scientific evidence and third-party verification.',
                  },
                  {
                    icon: Scale,
                    color: 'emerald',
                    title: 'Penalties up to 5% of annual turnover',
                    desc: 'CSRD Article 51 empowers Member States to impose financial penalties proportionate to turnover for non-compliant reporting.',
                  },
                ].map((item, i) => {
                  const Icon = item.icon
                  const colorClasses = {
                    red: 'bg-red-50 text-red-600',
                    amber: 'bg-amber-50 text-amber-600',
                    emerald: 'bg-emerald-50 text-emerald-600',
                  }
                  return (
                    <div key={i} className="flex gap-4 p-4 rounded-xl hover:bg-slate-50 transition-colors">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${colorClasses[item.color]}`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 mb-1">{item.title}</h3>
                        <p className="text-sm text-slate-500">{item.desc}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </AnimatedSection>
          </div>
        </div>
      </section>

      {/* ========== FEATURES SECTION ========== */}
      <section id="features" className="py-24 sm:py-32 bg-gradient-to-b from-slate-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <AnimatedSection>
            <div className="max-w-3xl mx-auto text-center mb-20">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-50 text-emerald-600 text-sm font-semibold rounded-full mb-6">
                <Zap className="w-4 h-4" />
                Features
              </span>
              <h2 className="text-4xl sm:text-5xl font-extrabold text-slate-900 leading-tight mb-6">
                Everything You Need for
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-emerald-700"> Full Compliance</span>
              </h2>
              <p className="text-xl text-slate-600 leading-relaxed">
                A complete compliance toolkit powered by AI. From detection to remediation, every angle covered.
              </p>
            </div>
          </AnimatedSection>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, i) => {
              const Icon = feature.icon
              const colorMap = {
                emerald: { bg: 'bg-emerald-50', icon: 'text-emerald-600', border: 'hover:border-emerald-200' },
                blue: { bg: 'bg-blue-50', icon: 'text-blue-600', border: 'hover:border-blue-200' },
                violet: { bg: 'bg-violet-50', icon: 'text-violet-600', border: 'hover:border-violet-200' },
                amber: { bg: 'bg-amber-50', icon: 'text-amber-600', border: 'hover:border-amber-200' },
                rose: { bg: 'bg-rose-50', icon: 'text-rose-600', border: 'hover:border-rose-200' },
                cyan: { bg: 'bg-cyan-50', icon: 'text-cyan-600', border: 'hover:border-cyan-200' },
              }
              const colors = colorMap[feature.color]

              return (
                <AnimatedSection key={i} delay={i * 100}>
                  <div className={`group relative bg-white rounded-2xl p-8 border border-slate-200 ${colors.border} transition-all duration-300 hover:shadow-xl hover:-translate-y-1 h-full`}>
                    <div className={`w-14 h-14 ${colors.bg} rounded-2xl flex items-center justify-center mb-6 transition-transform duration-300 group-hover:scale-110`}>
                      <Icon className={`w-7 h-7 ${colors.icon}`} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-3">{feature.title}</h3>
                    <p className="text-slate-500 leading-relaxed">{feature.description}</p>
                  </div>
                </AnimatedSection>
              )
            })}
          </div>
        </div>
      </section>

      {/* ========== HOW IT WORKS ========== */}
      <section id="how-it-works" className="py-24 sm:py-32 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <AnimatedSection>
            <div className="max-w-3xl mx-auto text-center mb-20">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-50 text-emerald-600 text-sm font-semibold rounded-full mb-6">
                <Cpu className="w-4 h-4" />
                How It Works
              </span>
              <h2 className="text-4xl sm:text-5xl font-extrabold text-slate-900 leading-tight mb-6">
                From Upload to Compliance
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-emerald-700"> in 3 Steps</span>
              </h2>
              <p className="text-xl text-slate-600 leading-relaxed">
                No complex setup. No consultants. Upload your report and get instant, actionable compliance insights.
              </p>
            </div>
          </AnimatedSection>

          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Connecting line */}
            <div className="hidden md:block absolute top-24 left-[20%] right-[20%] h-0.5 bg-gradient-to-r from-emerald-200 via-emerald-400 to-emerald-200" />

            {steps.map((step, i) => {
              const Icon = step.icon
              return (
                <AnimatedSection key={i} delay={i * 150}>
                  <div className="relative text-center group">
                    {/* Step icon */}
                    <div className="relative z-10 mx-auto w-20 h-20 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl flex items-center justify-center mb-8 shadow-xl shadow-emerald-500/25 group-hover:shadow-emerald-500/40 transition-all duration-300 group-hover:scale-110 group-hover:-translate-y-1">
                      <Icon className="w-9 h-9 text-white" />
                    </div>
                    {/* Step number */}
                    <div className="absolute -top-2 -right-2 md:right-auto md:left-1/2 md:translate-x-6 w-8 h-8 bg-slate-900 text-white text-sm font-bold rounded-full flex items-center justify-center z-20">
                      {step.step}
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-3">{step.title}</h3>
                    <p className="text-slate-500 leading-relaxed max-w-xs mx-auto">{step.description}</p>
                  </div>
                </AnimatedSection>
              )
            })}
          </div>

          <div className="mt-12 text-center">
            <h3 className="text-2xl font-extrabold text-slate-900">
              Ready to get your audit?
            </h3>
            <p className="text-slate-600 mt-2 max-w-2xl mx-auto">
              Upload your PDF and receive compliance insights with a clear remediation plan.
            </p>
            <div className="mt-6 flex items-center justify-center">
              <Link
                to={primaryCta}
                className="group inline-flex items-center justify-center gap-2 px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-lg rounded-xl transition-all duration-300 shadow-lg shadow-emerald-500/25 hover:shadow-emerald-400/40"
              >
                {primaryCtaLabel}
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ========== PRICING ========== */}
      <section id="pricing" className="py-24 sm:py-32 bg-gradient-to-b from-slate-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <AnimatedSection>
            <div className="max-w-3xl mx-auto text-center mb-16">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-50 text-emerald-600 text-sm font-semibold rounded-full mb-6">
                <CreditCard className="w-4 h-4" />
                Plans
              </span>
              <h2 className="text-4xl sm:text-5xl font-extrabold text-slate-900 leading-tight mb-6">
                Choose the plan
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-emerald-700"> that fits you</span>
              </h2>
              <p className="text-xl text-slate-600 leading-relaxed">
                From first steps in compliance to enterprise use. Limits adjustable on request.
              </p>
            </div>
          </AnimatedSection>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-4">
            {/* Free */}
            <AnimatedSection delay={0}>
              <div className="relative h-full flex flex-col bg-white rounded-2xl border-2 border-slate-200 p-6 lg:p-6 hover:border-emerald-200 hover:shadow-xl transition-all duration-300">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-slate-600" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">Free</h3>
                </div>
                <p className="text-3xl font-extrabold text-slate-900 mb-1">€0</p>
                <p className="text-sm text-slate-500 mb-6">/month</p>
                <ul className="space-y-3 mb-6 flex-1">
                  <li className="flex items-center gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    3 documents / day
                  </li>
                  <li className="flex items-center gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    3 scans / day
                  </li>
                  <li className="flex items-center gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ESRS & Green Claims report
                  </li>
                  <li className="flex items-center gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    PDF export
                  </li>
                </ul>
                <Link
                  to={isAuthenticated ? '/upload' : '/signup'}
                  className="block w-full text-center py-3.5 rounded-xl font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
                >
                  Get started
                </Link>
              </div>
            </AnimatedSection>

            {/* Pro */}
            <AnimatedSection delay={100}>
              <div className="relative h-full flex flex-col bg-white rounded-2xl border-2 border-emerald-200 p-6 lg:p-6 shadow-lg hover:shadow-xl hover:border-emerald-300 transition-all duration-300">
                <div className="absolute top-4 right-4 px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-full">Popular</div>
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                    <Zap className="w-5 h-5 text-emerald-600" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">Pro</h3>
                </div>
                <p className="text-3xl font-extrabold text-slate-900 mb-1">€20</p>
                <p className="text-sm text-slate-500 mb-6">/month</p>
                <ul className="space-y-3 mb-6 flex-1">
                  <li className="flex items-center gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    50 documents / day
                  </li>
                  <li className="flex items-center gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    50 scans / day
                  </li>
                  <li className="flex items-center gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    Everything in Free
                  </li>
                  <li className="flex items-center gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    Priority processing
                  </li>
                  <li className="flex items-center gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    Extended audit history
                  </li>
                </ul>
                <Link
                  to="/contact?plan=Pro"
                  className="block w-full text-center py-3.5 rounded-xl font-semibold bg-emerald-500 text-white hover:bg-emerald-600 transition-colors"
                >
                  Start Pro
                </Link>
              </div>
            </AnimatedSection>

            {/* Business */}
            <AnimatedSection delay={200}>
              <div className="relative h-full flex flex-col bg-white rounded-2xl border-2 border-slate-200 p-6 lg:p-6 hover:border-emerald-200 hover:shadow-xl transition-all duration-300">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-10 h-10 bg-violet-100 rounded-xl flex items-center justify-center">
                    <Building className="w-5 h-5 text-violet-600" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">Business</h3>
                </div>
                <p className="text-3xl font-extrabold text-slate-900 mb-1">€50</p>
                <p className="text-sm text-slate-500 mb-6">/month</p>
                <ul className="space-y-3 mb-6 flex-1">
                  <li className="flex items-center gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    200 documents / day
                  </li>
                  <li className="flex items-center gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    200 scans / day
                  </li>
                  <li className="flex items-center gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    Everything in Pro
                  </li>
                  <li className="flex items-center gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    Dedicated technical support
                  </li>
                  <li className="flex items-center gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    Custom onboarding
                  </li>
                </ul>
                <Link
                  to="/contact?plan=Business"
                  className="block w-full text-center py-3.5 rounded-xl font-semibold bg-slate-800 text-white hover:bg-slate-900 transition-colors"
                >
                  Start Business
                </Link>
              </div>
            </AnimatedSection>

            {/* Enterprise */}
            <AnimatedSection delay={300}>
              <div className="relative h-full flex flex-col bg-slate-900 rounded-2xl border-2 border-slate-700 p-6 lg:p-6 text-white hover:border-emerald-500/50 hover:shadow-2xl transition-all duration-300">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-10 h-10 bg-emerald-500/20 rounded-xl flex items-center justify-center">
                    <Shield className="w-5 h-5 text-emerald-400" />
                  </div>
                  <h3 className="text-lg font-bold text-white">Enterprise</h3>
                </div>
                <p className="text-3xl font-extrabold text-white mb-1">Custom pricing</p>
                <p className="text-sm text-slate-400 mb-6">tailored</p>
                <ul className="space-y-3 mb-6 flex-1">
                  <li className="flex items-center gap-2 text-sm text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    Unlimited documents
                  </li>
                  <li className="flex items-center gap-2 text-sm text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    Unlimited scans
                  </li>
                  <li className="flex items-center gap-2 text-sm text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    Everything in Business
                  </li>
                  <li className="flex items-center gap-2 text-sm text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    Dedicated account manager
                  </li>
                  <li className="flex items-center gap-2 text-sm text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    SLA & custom integrations
                  </li>
                </ul>
                <Link
                  to="/contact?plan=Enterprise"
                  className="block w-full text-center py-3.5 rounded-xl font-semibold bg-emerald-500 text-white hover:bg-emerald-400 transition-colors"
                >
                  Start Enterprise
                </Link>
              </div>
            </AnimatedSection>
          </div>
        </div>
      </section>

      {/* ========== TRUST & FAQ ========== */}
      <section id="trust" className="py-24 sm:py-32 bg-gradient-to-b from-white to-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-50 text-emerald-600 text-sm font-semibold rounded-full mb-6">
              <Shield className="w-4 h-4" />
              Trust & clarity
            </span>
            <h2 className="text-4xl sm:text-5xl font-extrabold text-slate-900 leading-tight mb-6">
              Everything you need to move forward
            </h2>
            <p className="text-xl text-slate-600 leading-relaxed">
              Clear limits, evidence-backed outputs, and a simple upgrade path.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 h-full">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-emerald-50 rounded-xl">
                  <Cpu className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">Fast audit output</h3>
                  <p className="text-sm text-slate-600 mt-2">
                    Upload your report and get instant compliance insights: score, risk level, gaps, and remediation guidance.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 h-full">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-emerald-50 rounded-xl">
                  <Eye className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">Evidence locker</h3>
                  <p className="text-sm text-slate-600 mt-2">
                    Claims are cross-referenced so you can verify what stands and what needs stronger support.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 h-full">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-emerald-50 rounded-xl">
                  <FileText className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">PDFs are cleaned up</h3>
                  <p className="text-sm text-slate-600 mt-2">
                    After analysis, the uploaded file is removed from the server. Your audit results remain linked to your account.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 h-full">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-emerald-50 rounded-xl">
                  <Headphones className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">Upgrade when you need it</h3>
                  <p className="text-sm text-slate-600 mt-2">
                    Daily limits depend on your plan. When you hit them, you&apos;ll be prompted to contact us for an upgrade.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-14 grid md:grid-cols-2 gap-6">
            {[
              {
                q: 'Which file types are supported?',
                a: 'Only PDF files, up to 100MB per upload.',
                icon: FileSearch,
              },
              {
                q: 'Do I need a credit card to try?',
                a: 'No credit card needed. Start with Free and upload your first report.',
                icon: CreditCard,
              },
              {
                q: 'What triggers the limit popup?',
                a: 'When daily document/scan limits are reached, the upload returns LIMIT_EXCEEDED and you&apos;ll get an upgrade CTA.',
                icon: AlertTriangle,
              },
              {
                q: 'What do I receive after the audit?',
                a: 'A compliance overview with scoring, detected gaps, and a prioritized remediation plan you can use in your report.',
                icon: Sparkles,
              },
            ].map((item, i) => (
              <div key={i} className="bg-white rounded-2xl border border-slate-200 p-6">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-emerald-50 rounded-xl">
                    <item.icon className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">{item.q}</h3>
                    <p className="text-sm text-slate-600 mt-2">{item.a}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========== WHY SECTION ========== */}
      <section className="py-24 sm:py-32 bg-gradient-to-b from-white to-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <AnimatedSection>
              <div className="relative">
                <div className="absolute -inset-4 bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 rounded-3xl blur-2xl" />
                <img
                  src={UNSPLASH.sustainability}
                  alt="Green sustainable landscape"
                  className="relative rounded-2xl shadow-2xl w-full h-auto object-cover"
                />
              </div>
            </AnimatedSection>

            <AnimatedSection delay={200}>
              <div className="space-y-8">
                <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-50 text-emerald-600 text-sm font-semibold rounded-full">
                  <Shield className="w-4 h-4" />
                  What you get
                </span>
                <h2 className="text-4xl sm:text-5xl font-extrabold text-slate-900 leading-tight">
                  Actionable compliance insights
                </h2>
                <p className="text-lg text-slate-600 leading-relaxed">
                  VeriGreen doesn&apos;t just flag issues. It generates a remediation plan with clear mapping to ESRS, plus evidence to support your claims.
                </p>
                <div className="space-y-4">
                  {[
                    'Covers all 12 ESRS standards (E1–E5, S1–S4, G1, ESRS 1 & 2)',
                    'Cross-references claims against real-world news and data',
                    'AI-generated text rewrites for non-compliant sections',
                    'Prioritized remediation plan with ESRS standard mapping',
                  ].map((item, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-emerald-100 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      </div>
                      <span className="text-slate-700 font-medium">{item}</span>
                    </div>
                  ))}
                </div>
                <Link
                  to={primaryCta}
                  className="group inline-flex items-center gap-2 px-8 py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-lg rounded-xl transition-all duration-300 shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40"
                >
                  {primaryCtaLabel}
                  <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </AnimatedSection>
          </div>
        </div>
      </section>

      {/* ========== FINAL CTA ========== */}
      <section className="relative py-24 sm:py-32 overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0">
          <img
            src={UNSPLASH.forest}
            alt="Misty forest landscape"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900/90 via-emerald-900/80 to-slate-900/90" />
        </div>

        {/* Content */}
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <AnimatedSection>
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-md rounded-full border border-white/20 mb-8">
              <Zap className="w-4 h-4 text-emerald-400" />
              <span className="text-sm font-medium text-emerald-200">Upload, scan, and fix — all in one platform</span>
            </div>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white leading-tight mb-8">
              Ready to Audit Your
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-emerald-500"> Sustainability Report?</span>
            </h2>
            <p className="text-xl text-slate-300 leading-relaxed mb-12 max-w-2xl mx-auto">
              {isAuthenticated
                ? 'Upload your sustainability report and receive a full CSRD compliance analysis with remediation guidance.'
                : 'Create an account, upload your PDF, and receive a full CSRD compliance analysis with remediation guidance — no credit card needed.'
              }
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {isAuthenticated ? (
                <Link
                  to="/upload"
                  className="group inline-flex items-center justify-center gap-2 px-10 py-5 bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-lg rounded-xl transition-all duration-300 shadow-2xl shadow-emerald-500/30 hover:shadow-emerald-400/40 hover:-translate-y-0.5"
                >
                  Upload New Report
                  <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/signup"
                    className="group inline-flex items-center justify-center gap-2 px-10 py-5 bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-lg rounded-xl transition-all duration-300 shadow-2xl shadow-emerald-500/30 hover:shadow-emerald-400/40 hover:-translate-y-0.5"
                  >
                    Create Your Account
                    <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                  </Link>
                  <Link
                    to="/login"
                    className="group inline-flex items-center justify-center gap-2 px-10 py-5 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white font-semibold text-lg rounded-xl transition-all duration-300 border border-white/20"
                  >
                    Sign In
                    <ChevronRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                  </Link>
                </>
              )}
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* ========== CONTACT FORM ========== */}
      <section className="py-20 sm:py-28 bg-gradient-to-b from-white to-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center mb-10">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-50 text-emerald-600 text-sm font-semibold rounded-full mb-6">
              <Mail className="w-4 h-4" />
              Contact
            </span>
            <h2 className="text-4xl sm:text-5xl font-extrabold text-slate-900 leading-tight mb-4">
              Send us your request
            </h2>
          </div>

          <LandingContactForm />
        </div>
      </section>

      {/* ========== FOOTER ========== */}
      <footer className="bg-slate-900 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid md:grid-cols-3 gap-12">
            {/* Brand */}
            <div className="md:col-span-2">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="p-2 bg-emerald-500/10 rounded-xl">
                  <Shield className="w-6 h-6 text-emerald-400" />
                </div>
                <span className="font-bold text-lg text-white">
                  Veri<span className="text-emerald-400">Green</span>
                </span>
              </div>
              <p className="text-slate-400 leading-relaxed max-w-md mb-6">
                AI-powered CSRD compliance auditing. Detect greenwashing, identify regulatory gaps, and generate remediation plans — all in one platform.
              </p>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 rounded-lg">
                  <Cpu className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs text-slate-400">Powered by AI</span>
                </div>
              </div>
            </div>

            {/* Navigation Links — session-aware */}
            <div>
              <h4 className="text-white font-semibold mb-4">Navigation</h4>
              <ul className="space-y-3">
                <li>
                  <button onClick={() => scrollToSection('features')} className="text-slate-400 hover:text-emerald-400 transition-colors text-sm">
                    Features
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection('how-it-works')} className="text-slate-400 hover:text-emerald-400 transition-colors text-sm">
                    How It Works
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection('pricing')} className="text-slate-400 hover:text-emerald-400 transition-colors text-sm">
                    Pricing
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection('regulation')} className="text-slate-400 hover:text-emerald-400 transition-colors text-sm">
                    Regulation
                  </button>
                </li>
                {isAuthenticated ? (
                  <>
                    <li>
                      <Link to="/upload" className="text-slate-400 hover:text-emerald-400 transition-colors text-sm">
                        New Audit
                      </Link>
                    </li>
                    <li>
                      <Link to="/history" className="text-slate-400 hover:text-emerald-400 transition-colors text-sm">
                        Audit History
                      </Link>
                    </li>
                    <li>
                      <Link to="/account" className="text-slate-400 hover:text-emerald-400 transition-colors text-sm">
                        Account
                      </Link>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link to="/login" className="text-slate-400 hover:text-emerald-400 transition-colors text-sm">
                        Sign In
                      </Link>
                    </li>
<li>
                  <Link to="/signup" className="text-slate-400 hover:text-emerald-400 transition-colors text-sm">
                    Create Account
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="text-slate-400 hover:text-emerald-400 transition-colors text-sm">
                    Contact us
                  </Link>
                </li>
                  </>
                )}
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-800 mt-12 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
            <p className="text-sm text-slate-500">
              © {new Date().getFullYear()} VeriGreen. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </main>
    </>
  )
}
