import { useTranslation } from 'react-i18next'
import { Check } from 'lucide-react'

/**
 * Lead-focused copy for landing contact section and /contact page (dark glass background).
 */
export default function ContactLeadIntro({ titleAs = 'h3', titleClassName }) {
  const { t } = useTranslation()
  const Title = titleAs
  const headingClass =
    titleClassName ||
    'text-xl sm:text-2xl font-bold text-white mt-4 mb-2'

  return (
    <>
      <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 text-xs font-semibold border border-emerald-400/30">
        {t('landing.contact.badge')}
      </span>
      <Title className={headingClass}>{t('landing.contact.title')}</Title>
      <p className="text-sm sm:text-base text-white/80 leading-relaxed mb-5">
        {t('landing.contact.subtitle')}
      </p>
      <ul className="space-y-2.5 mb-6">
        {['bullet1', 'bullet2', 'bullet3'].map((key) => (
          <li key={key} className="flex items-start gap-2.5 text-sm text-white/85">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/25 text-emerald-300">
              <Check className="w-3 h-3" strokeWidth={3} />
            </span>
            <span>{t(`landing.contact.${key}`)}</span>
          </li>
        ))}
      </ul>
    </>
  )
}
