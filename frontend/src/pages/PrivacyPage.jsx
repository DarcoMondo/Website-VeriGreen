import { useTranslation } from 'react-i18next'
import SeoHead from '../components/SeoHead'
import LegalLayout from '../components/LegalLayout'

const SECTIONS = [1, 2, 3, 4, 5, 6, 7]

export default function PrivacyPage() {
  const { t } = useTranslation()

  return (
    <>
      <SeoHead
        path="/privacy"
        title={t('seo.privacy.title')}
        description={t('seo.privacy.description')}
        keywords={t('seo.privacy.keywords')}
      />
      <LegalLayout title={t('legal.privacy.title')}>
        <div className="card bg-amber-50/80 border-amber-200 text-sm text-amber-950">
          {t('legal.privacy.templateNotice')}
        </div>
        {SECTIONS.map((n) => (
          <section key={n}>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">
              {t(`legal.privacy.sections.h${n}`)}
            </h2>
            <p className="text-sm sm:text-base whitespace-pre-line">{t(`legal.privacy.sections.t${n}`)}</p>
          </section>
        ))}
      </LegalLayout>
    </>
  )
}
