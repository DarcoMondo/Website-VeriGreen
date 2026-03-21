import { useState, useRef, useEffect } from 'react'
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

  const currentLang = LANGUAGES.find(l => i18n.language?.startsWith(l.code)) || LANGUAGES[0]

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

  const baseClasses = variant === 'compact'
    ? 'flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors border'
    : 'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors border'

  const themeClasses = light
    ? 'text-white/90 hover:text-white hover:bg-white/10 border-white/30 hover:border-white/50'
    : 'text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 border-slate-200 hover:border-emerald-200'

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`${baseClasses} ${themeClasses}`}
        title={t('common.selectLanguage')}
        aria-label={t('common.selectLanguage')}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <img
          src={currentLang.flagUrl}
          alt=""
          className="w-5 h-4 object-cover rounded-sm"
        />
        <span>{currentLang.label}</span>
        <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute right-0 mt-1.5 min-w-[160px] py-1 bg-white rounded-xl shadow-xl border border-slate-200 z-[100]"
        >
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              role="option"
              aria-selected={currentLang.code === lang.code}
              onClick={() => handleSelect(lang)}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left text-sm transition-colors ${
                currentLang.code === lang.code
                  ? 'bg-emerald-50 text-emerald-700 font-medium'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <img
                src={lang.flagUrl}
                alt=""
                className="w-6 h-5 object-cover rounded-sm"
              />
              <span>{lang.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
