import { Link } from 'react-router-dom'
import { Shield, ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import LanguageSwitcher from '../components/LanguageSwitcher'

export default function AuthNav() {
  const { t } = useTranslation()
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-sm transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 gap-3">
          <div className="flex items-center gap-3 sm:gap-5 min-w-0">
            <Link to="/" className="flex items-center gap-2 group shrink-0">
              <div className="p-2 rounded-xl bg-emerald-100 transition-colors group-hover:bg-emerald-200">
                <Shield className="w-5 h-5 text-emerald-600" />
              </div>
              <span className="font-bold text-lg text-slate-900">
                Veri<span className="text-emerald-500">Green</span>
              </span>
            </Link>
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-emerald-600 transition-colors truncate"
            >
              <ArrowLeft className="w-4 h-4 shrink-0 opacity-70" aria-hidden />
              {t('authNav.backHome')}
            </Link>
          </div>
          <LanguageSwitcher variant="compact" />
        </div>
      </div>
    </nav>
  )
}
