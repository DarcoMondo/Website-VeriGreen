import { useTranslation } from 'react-i18next'

/**
 * Short intro above the contact form (landing + /contact, dark glass background).
 */
export default function ContactLeadIntro({ titleAs = 'h3', titleClassName }) {
  const { t } = useTranslation()
  const Title = titleAs
  const headingClass =
    titleClassName ||
    'text-xl sm:text-2xl font-bold text-white mt-3 mb-2'

  return (
    <>
      <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 text-xs font-semibold border border-emerald-400/30">
        {t('landing.contact.badge')}
      </span>
      <Title className={headingClass}>{t('landing.contact.title')}</Title>
      <p className="text-sm text-white/75 leading-relaxed mb-4">
        {t('landing.contact.subtitle')}
      </p>
    </>
  )
}
