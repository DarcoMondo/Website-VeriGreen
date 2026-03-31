import { useTranslation } from 'react-i18next'

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'it', label: 'Italiano' },
]

/**
 * Selettore lingua con <select> nativo: stesso pattern di molti siti istituzionali ed e-commerce,
 * accessibile da tastiera e screen reader, senza bandiere (le bandiere ≠ lingue — es. inglese non è solo UK).
 */
export default function LanguageSwitcher({ variant = 'default', light = false, className = '' }) {
  const { t, i18n } = useTranslation()

  const value =
    LANGUAGES.find((l) => i18n.resolvedLanguage?.startsWith(l.code))?.code ||
    LANGUAGES.find((l) => i18n.language?.startsWith(l.code))?.code ||
    'en'

  const compact = variant === 'compact'
  const padding = compact ? 'pl-3 pr-9 py-2' : 'pl-3.5 pr-10 py-2.5'
  const textSize = 'text-sm font-medium'

  const theme = light
    ? 'text-white border-white/35 bg-white/10 hover:bg-white/15 focus:border-white/55 focus:ring-emerald-400/50'
    : 'text-slate-800 border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/50 focus:border-emerald-400 focus:ring-emerald-500/25'

  return (
    <div className={className}>
      <label htmlFor="verigreen-lang-select" className="sr-only">
        {t('common.selectLanguage')}
      </label>
      <select
        id="verigreen-lang-select"
        value={value}
        onChange={(e) => i18n.changeLanguage(e.target.value)}
        title={t('common.selectLanguage')}
        aria-label={t('common.selectLanguage')}
        className={`${padding} ${textSize} w-full min-w-[8.5rem] max-w-full cursor-pointer rounded-lg border shadow-sm transition-colors focus:outline-none focus:ring-2 ${theme}`}
      >
        {LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.label}
          </option>
        ))}
      </select>
    </div>
  )
}
