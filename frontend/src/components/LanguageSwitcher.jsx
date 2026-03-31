import { useState, useRef, useEffect, useId } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown } from 'lucide-react'

const LANGUAGES = [
  { code: 'en', flagUrl: 'https://flagcdn.com/w40/gb.png', label: 'English' },
  { code: 'it', flagUrl: 'https://flagcdn.com/w40/it.png', label: 'Italiano' },
]

export default function LanguageSwitcher({ variant = 'default', light = false, className = '' }) {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)
  const labelId = useId()

  const currentLang =
    LANGUAGES.find((l) => i18n.resolvedLanguage?.startsWith(l.code)) ||
    LANGUAGES.find((l) => i18n.language?.startsWith(l.code)) ||
    LANGUAGES[0]

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSelect = (lang) => {
    i18n.changeLanguage(lang.code)
    setOpen(false)
  }

  const compact = variant === 'compact'
  const baseClasses = compact
    ? 'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors border'
    : 'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors border'

  const themeClasses = light
    ? 'text-slate-900 bg-white/95 border-slate-200/90 shadow-md hover:bg-white hover:border-slate-300'
    : 'text-slate-700 hover:text-emerald-700 bg-white border-slate-200 hover:border-emerald-200 hover:bg-emerald-50/60 shadow-sm'

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <span id={labelId} className="sr-only">
        {t('common.selectLanguage')}
      </span>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`${baseClasses} ${themeClasses}`}
        title={t('common.selectLanguage')}
        aria-labelledby={labelId}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <img src={currentLang.flagUrl} alt="" className="w-5 h-4 object-cover rounded-sm shrink-0" />
        <span>{currentLang.label}</span>
        <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="listbox"
          aria-labelledby={labelId}
          className="absolute right-0 mt-1.5 min-w-[11rem] py-1 bg-white rounded-xl shadow-xl border border-slate-200 z-[100]"
        >
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              role="option"
              aria-selected={currentLang.code === lang.code}
              onClick={() => handleSelect(lang)}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left text-sm transition-colors ${
                currentLang.code === lang.code
                  ? 'bg-emerald-50 text-emerald-800 font-medium'
                  : 'text-slate-800 hover:bg-slate-50'
              }`}
            >
              <img src={lang.flagUrl} alt="" className="w-6 h-5 object-cover rounded-sm shrink-0" />
              <span>{lang.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
