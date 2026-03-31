import { useTranslation } from 'react-i18next'
import SeoHead from '../components/SeoHead'
import LegalLayout from '../components/LegalLayout'

const SECTIONS = [1, 2, 3, 4, 5, 6]

export default function TermsPage() {
  const { t } = useTranslation()

  return (
    <>
      <SeoHead
        path="/terms"
        title={t('seo.terms.title')}
        description={t('seo.terms.description')}
        keywords={t('seo.terms.keywords')}
      />
      <LegalLayout title={t('legal.terms.title')}>
        <div className="card bg-amber-50/80 border-amber-200 text-sm text-amber-950">
          {t('legal.terms.templateNotice')}
        </div>
        {SECTIONS.map((n) => (
          <section key={n}>
            <h2 className="text-lg font-semibold text-slate-900 mb-2">
              {t(`legal.terms.sections.h${n}`)}
            </h2>
            <p className="text-sm sm:text-base whitespace-pre-line">{t(`legal.terms.sections.t${n}`)}</p>
          </section>
        ))}
      </LegalLayout>
    </>
  )
}
