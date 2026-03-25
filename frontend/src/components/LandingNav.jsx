import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Shield, Menu, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../hooks/useAuth'
import LanguageSwitcher from '../components/LanguageSwitcher'

const NAV_LINKS = [
  { labelKey: 'nav.csrdGreenClaims', hash: 'regulation' },
  { labelKey: 'nav.features', hash: 'features' },
  { labelKey: 'nav.howItWorks', hash: 'how-it-works' },
  { labelKey: 'nav.pricing', hash: 'pricing' },
  { labelKey: 'nav.faq', hash: 'faq' },
  { labelKey: 'nav.contact', hash: 'contact' },
]

export default function LandingNav({ solid = false, onMobileMenuChange }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated, signOut } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpenState] = useState(false)

  const setMobileMenuOpen = (open) => {
    setMobileMenuOpenState(open)
    onMobileMenuChange?.(open)
  }

  const primaryCta = isAuthenticated ? '/upload' : '/signup'
  const primaryCtaLabel = isAuthenticated ? t('common.uploadReport') : t('common.getStarted')

  const scrollToSection = (id) => {
    setMobileMenuOpen(false)
    if (location.pathname === '/') {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    } else {
      navigate(`/#${id}`)
    }
  }

  const handleLogoClick = (e) => {
    if (location.pathname === '/') {
      e.preventDefault()
      window.scrollTo({ top: 0, behavior: 'smooth' })
      setMobileMenuOpen(false)
    }
  }

  const NavLink = ({ item, mobile }) => (
    <button
      type="button"
      onClick={() => scrollToSection(item.hash)}
      className={`text-sm font-medium hover:text-emerald-500 transition-colors ${
        mobile ? 'text-slate-700' : solid ? 'text-slate-600' : 'text-white/90'
      } ${mobile ? 'block w-full text-left py-3 border-b border-slate-100 last:border-0' : ''}`}
    >
      {t(item.labelKey)}
    </button>
  )

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      solid ? 'bg-white/95 backdrop-blur-md shadow-md border-b border-slate-100' : 'bg-transparent'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link
            to="/"
            onClick={handleLogoClick}
            className="flex items-center gap-2 group"
          >
            <div className={`p-2 rounded-xl transition-colors ${solid ? 'bg-emerald-100' : 'bg-white/20 backdrop-blur-sm'}`}>
              <Shield className={`w-5 h-5 ${solid ? 'text-emerald-600' : 'text-white'}`} />
            </div>
            <span className={`font-bold text-lg ${solid ? 'text-slate-900' : 'text-white'}`}>
              Veri<span className="text-emerald-500">Green</span>
            </span>
          </Link>

          <div className="hidden lg:flex items-center gap-6">
            {NAV_LINKS.map((item) => (
              <NavLink key={item.hash} item={item} />
            ))}
            <Link
              to="/about"
              className={`text-sm font-medium hover:text-emerald-500 transition-colors ${solid ? 'text-slate-600' : 'text-white/90'}`}
            >
              {t('nav.about')}
            </Link>
            <LanguageSwitcher variant="compact" light={!solid} />
            <Link
              to={primaryCta}
              className="ml-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-sm rounded-lg transition-colors shadow-lg shadow-emerald-500/20"
            >
              {primaryCtaLabel}
            </Link>
            {isAuthenticated && (
              <button
                onClick={signOut}
                className={`text-sm font-medium ${solid ? 'text-slate-500 hover:text-red-600' : 'text-white/80 hover:text-white'}`}
              >
                {t('common.logout')}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <LanguageSwitcher variant="compact" light={!solid} />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`p-2 rounded-lg ${solid ? 'text-slate-700' : 'text-white'}`}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-t border-slate-100 shadow-xl">
          <div className="px-4 py-5 space-y-1">
            {NAV_LINKS.map((item) => (
              <NavLink key={item.hash} item={item} mobile />
            ))}
            <Link
              to="/about"
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full text-left py-3 border-b border-slate-100 text-sm font-medium text-slate-700 hover:text-emerald-600"
            >
              {t('nav.about')}
            </Link>
            <Link
              to={primaryCta}
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full mt-4 py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-center rounded-xl"
            >
              {primaryCtaLabel}
            </Link>
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => { signOut(); setMobileMenuOpen(false); }}
                className="block w-full py-3 text-red-600 font-medium"
              >
                {t('common.logout')}
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}
