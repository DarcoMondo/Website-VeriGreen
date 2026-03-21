import { useTranslation } from 'react-i18next'
import { Globe } from 'lucide-react'

export default function LanguageSwitcher({ variant = 'default', className = '' }) {
  const { i18n, t } = useTranslation()

  const toggle = () => {
    const next = i18n.language?.startsWith('it') ? 'en' : 'it'
    i18n.changeLanguage(next)
  }

  const label = i18n.language?.startsWith('it') ? 'IT' : 'EN'
  const nextLabel = i18n.language?.startsWith('it') ? 'EN' : 'IT'

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={toggle}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-medium text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 transition-colors ${className}`}
        title={`Switch to ${nextLabel}`}
        aria-label={`Switch language to ${nextLabel}`}
      >
        <Globe className="w-4 h-4" />
        <span>{label}</span>
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 transition-colors ${className}`}
      title={`Switch to ${nextLabel}`}
      aria-label={`Switch language to ${nextLabel}`}
    >
      <Globe className="w-4 h-4" />
      <span>{label}</span>
      <span className="text-slate-400">/</span>
      <span className="text-slate-400">{nextLabel}</span>
    </button>
  )
}
