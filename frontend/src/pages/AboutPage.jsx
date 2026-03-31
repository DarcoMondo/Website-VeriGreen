import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Shield, Target, FileText, AlertCircle, ArrowLeft } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import LanguageSwitcher from '../components/LanguageSwitcher'
import SeoHead from '../components/SeoHead'

export default function AboutPage() {
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()

  return (
    <>
      <SeoHead
        path="/about"
        title={t('seo.about.title')}
        description={t('seo.about.description')}
        keywords={t('seo.about.keywords')}
      />
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-50">
        {!isAuthenticated ? (
          <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
            <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
              <Link
                to="/"
                className="inline-flex items-center gap-2 text-slate-600 hover:text-emerald-600 font-medium text-sm transition-colors"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                {t('contact.backToHome')}
              </Link>
              <LanguageSwitcher variant="compact" />
            </div>
          </header>
        ) : null}
        <main className="max-w-4xl mx-auto p-4 sm:p-6">
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-slate-900 mb-2 flex items-center gap-3">
              <Shield className="w-10 h-10 text-emerald-600" />
              {t('aboutPage.title')}
            </h1>
            <p className="text-lg text-slate-600">{t('aboutPage.subtitle')}</p>
          </div>

          <div className="space-y-6">
            <div className="card">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <Target className="w-6 h-6 text-emerald-600" />
                {t('aboutPage.missionTitle')}
              </h2>
              <p className="text-slate-700 leading-relaxed">{t('aboutPage.missionBody')}</p>
            </div>

            <div className="card">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">{t('aboutPage.featuresTitle')}</h2>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="flex items-start gap-3">
                  <FileText className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-slate-800 mb-1">{t('aboutPage.featureCsrdTitle')}</h3>
                    <p className="text-sm text-slate-600">{t('aboutPage.featureCsrdDesc')}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-slate-800 mb-1">{t('aboutPage.featureGwTitle')}</h3>
                    <p className="text-sm text-slate-600">{t('aboutPage.featureGwDesc')}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Shield className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-slate-800 mb-1">{t('aboutPage.featureRegTitle')}</h3>
                    <p className="text-sm text-slate-600">{t('aboutPage.featureRegDesc')}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Target className="w-5 h-5 text-emerald-600 mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-slate-800 mb-1">{t('aboutPage.featureEvTitle')}</h3>
                    <p className="text-sm text-slate-600">{t('aboutPage.featureEvDesc')}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">{t('aboutPage.techTitle')}</h2>
              <div className="space-y-3 text-slate-700">
                <p>
                  <strong className="text-slate-900">{t('aboutPage.techAiLabel')}</strong>{' '}
                  {t('aboutPage.techAiText')}
                </p>
                <p>
                  <strong className="text-slate-900">{t('aboutPage.techBackendLabel')}</strong>{' '}
                  {t('aboutPage.techBackendText')}
                </p>
                <p>
                  <strong className="text-slate-900">{t('aboutPage.techFrontendLabel')}</strong>{' '}
                  {t('aboutPage.techFrontendText')}
                </p>
                <p>
                  <strong className="text-slate-900">{t('aboutPage.techSecurityLabel')}</strong>{' '}
                  {t('aboutPage.techSecurityText')}
                </p>
              </div>
            </div>

            <div className="card bg-emerald-50 border-emerald-200">
              <h2 className="text-2xl font-semibold text-slate-800 mb-4">{t('aboutPage.complianceTitle')}</h2>
              <div className="space-y-2 text-slate-700">
                <p>{t('aboutPage.complianceIntro')}</p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>{t('aboutPage.complianceCsrd')}</li>
                  <li>{t('aboutPage.complianceGcd')}</li>
                  <li>{t('aboutPage.complianceArt51')}</li>
                </ul>
              </div>
            </div>

            <div className="card bg-slate-50 border-slate-200">
              <h2 className="text-xl font-semibold text-slate-800 mb-3">{t('aboutPage.disclaimerTitle')}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{t('aboutPage.disclaimerBody')}</p>
            </div>
          </div>
        </main>
      </div>
    </>
  )
}
