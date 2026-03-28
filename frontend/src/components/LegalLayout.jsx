import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, FileText } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import LanguageSwitcher from './LanguageSwitcher'

export default function LegalLayout({ title, children }) {
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <Link
            to={isAuthenticated ? '/dashboard' : '/'}
            className="inline-flex items-center gap-2 text-slate-600 hover:text-emerald-600 font-medium text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            {isAuthenticated ? t('legal.backApp') : t('legal.backHome')}
          </Link>
          <LanguageSwitcher variant="compact" />
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="mb-8 flex items-start gap-3">
          <div className="p-2.5 bg-emerald-100 rounded-xl shrink-0">
            <FileText className="w-7 h-7 text-emerald-700" />
          </div>
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 leading-tight">{title}</h1>
          </div>
        </div>
        <div className="space-y-8 text-slate-700 leading-relaxed">{children}</div>
      </main>
    </div>
  )
}
