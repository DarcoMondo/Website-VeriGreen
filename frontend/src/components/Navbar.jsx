import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Menu, X, Shield, User, LogOut, Upload, BarChart3, Home, History } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import LanguageSwitcher from './LanguageSwitcher'

export default function Navbar() {
  const { isAuthenticated, user, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const handleSignOut = () => {
    signOut()
    navigate('/')
    setIsMenuOpen(false)
  }

  if (!isAuthenticated) {
    return null
  }

  const { t } = useTranslation()
  const menuItems = [
    { path: '/upload', labelKey: 'nav.uploadReport', icon: Upload },
    { path: '/dashboard', labelKey: 'nav.results', icon: BarChart3 },
    { path: '/history', labelKey: 'nav.history', icon: History },
    { path: '/account', labelKey: 'nav.account', icon: User },
  ]

  const isActive = (path) => location.pathname === path

  return (
    <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-14">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center gap-2 group"
            onClick={() => setIsMenuOpen(false)}
          >
            <div className="p-1.5 bg-emerald-100 rounded-lg group-hover:bg-emerald-200 transition-colors">
              <Shield className="w-4.5 h-4.5 text-emerald-600" />
            </div>
            <span className="font-bold text-base text-slate-900 tracking-tight hidden sm:inline">
              Veri<span className="text-emerald-600">Green</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-0.5">
            {menuItems.map((item) => {
              const Icon = item.icon
              const active = isActive(item.path)
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`relative flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    active
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-emerald-600' : ''}`} />
                  {t(item.labelKey)}
                  {active && (
                    <span className="absolute bottom-0 left-3 right-3 h-0.5 bg-emerald-600 rounded-full" />
                  )}
                </Link>
              )
            })}
            <div className="w-px h-6 bg-slate-200 mx-1.5 shrink-0" />
            <div className="shrink-0">
              <LanguageSwitcher variant="compact" />
            </div>
            {user?.email && (
              <span className="text-xs text-slate-400 mr-1.5 hidden lg:block max-w-[140px] truncate">
                {user.email}
              </span>
            )}
            <button
              onClick={handleSignOut}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all duration-200"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden lg:inline">{t('common.logout')}</span>
            </button>
          </div>

          {/* Mobile: Hamburger */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="md:hidden p-2 text-slate-600 hover:text-emerald-600 transition-colors rounded-lg hover:bg-slate-50"
            aria-label={t('common.toggleMenu')}
          >
            {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden border-t border-slate-200 py-3 pb-4">
            <nav className="flex flex-col gap-0.5">
              <Link
                to="/"
                onClick={() => setIsMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 text-slate-600 hover:bg-slate-50 hover:text-emerald-600 rounded-lg transition-colors"
              >
                <Home className="w-5 h-5" />
                <span>{t('nav.home')}</span>
              </Link>
              <div className="px-4 py-2">
                <LanguageSwitcher variant="compact" className="w-full justify-start" />
              </div>
              {menuItems.map((item) => {
                const Icon = item.icon
                const active = isActive(item.path)
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors ${
                      active
                        ? 'bg-emerald-50 text-emerald-700 font-semibold'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-emerald-600'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{t(item.labelKey)}</span>
                  </Link>
                )
              })}
              {user?.email && (
                <div className="px-4 py-2 text-xs text-slate-400 mt-2">
                  {user.email}
                </div>
              )}
              <div className="border-t border-slate-200 mt-2 pt-2">
                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-3 px-4 py-2.5 text-slate-600 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors text-left w-full"
                >
                  <LogOut className="w-5 h-5" />
                  <span>{t('common.logout')}</span>
                </button>
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  )
}
