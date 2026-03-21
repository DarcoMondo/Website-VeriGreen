import { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown } from 'lucide-react'

const LANGUAGES = [
  { code: 'en', flag: '🇬🇧', label: 'English' },
  { code: 'it', flag: '🇮🇹', label: 'Italiano' },
]

export default function LanguageSwitcher({ variant = 'default', className = '' }) {
  const { i18n } = useTranslation()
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
    ? 'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors'
    : 'inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors'

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`${baseClasses} text-slate-600 hover:text-emerald-600 hover:bg-emerald-50`}
        title="Select language"
        aria-label="Select language"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="text-lg leading-none" aria-hidden>{currentLang.flag}</span>
        <span>{currentLang.label}</span>
        <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute right-0 mt-1.5 min-w-[140px] py-1 bg-white rounded-xl shadow-lg border border-slate-200 z-50"
        >
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              role="option"
              aria-selected={currentLang.code === lang.code}
              onClick={() => handleSelect(lang)}
              className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-sm transition-colors ${
                currentLang.code === lang.code
                  ? 'bg-emerald-50 text-emerald-700 font-medium'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="text-lg leading-none">{lang.flag}</span>
              <span>{lang.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
