import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

/**
 * Trust badge with prominent “GDPR” wordmark (informational; not an official EU mark).
 * Links to the privacy policy.
 */
export default function GdprComplianceBadge({
  variant = 'dark',
  className = '',
}) {
  const { t } = useTranslation()
  const title = t('landing.footer.gdprCompliant')
  const caption = t('landing.footer.gdprBadgeCaption')

  const shell =
    variant === 'dark'
      ? 'inline-flex items-stretch overflow-hidden rounded-xl border border-slate-500/70 shadow-md shadow-black/25 hover:border-emerald-400/50 transition-colors'
      : 'inline-flex items-stretch overflow-hidden rounded-xl border border-slate-300 shadow-md hover:border-emerald-300 transition-colors'

  const rightPanel =
    variant === 'dark'
      ? 'bg-slate-800/95 text-slate-100 border-l border-slate-600/80'
      : 'bg-slate-50 text-slate-800 border-l border-slate-200'

  return (
    <Link
      to="/privacy"
      className={`${shell} ${className}`}
      title={label}
    >
      <span className="flex items-center justify-center px-4 py-3 sm:px-5 sm:py-3.5 bg-[#003399] border-r-2 border-[#FFCC00]/90">
        <span className="text-white font-black text-lg sm:text-xl tracking-[0.2em] leading-none select-none">
          GDPR
        </span>
      </span>
      <span
        className={`flex items-center px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold leading-snug text-left max-w-[11rem] sm:max-w-[13rem] ${rightPanel}`}
      >
        {caption}
      </span>
    </Link>
  )
}
