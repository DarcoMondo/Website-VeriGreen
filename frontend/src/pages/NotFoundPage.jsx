import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Home, LogIn, LayoutDashboard, Compass } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import SeoHead from '../components/SeoHead'
import AuthNav from '../components/AuthNav'

export default function NotFoundPage() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const { isAuthenticated, loading } = useAuth()

  return (
    <>
      <SeoHead
        path={pathname || '/404'}
        title={t('seo.notFound.title')}
        description={t('seo.notFound.description')}
        keywords={t('seo.notFound.keywords')}
        robots="noindex, nofollow"
      />
      <div className="min-h-dvh min-h-[100svh] relative overflow-x-hidden bg-slate-50">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <div className="absolute -top-32 -right-24 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl hidden sm:block" />
          <div className="absolute bottom-0 -left-20 h-64 w-64 rounded-full bg-emerald-600/5 blur-3xl hidden sm:block" />
        </div>
        {!isAuthenticated && !loading ? <AuthNav /> : null}
        <div
          className={`relative z-10 flex min-h-dvh min-h-[100svh] flex-col items-center justify-center px-5 sm:px-8 ${isAuthenticated && !loading ? 'pt-20 pb-16' : 'pt-24 pb-20'}`}
        >
          <div className="w-full max-w-lg text-center page-enter">
            <div className="inline-flex rounded-2xl bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-transparent p-1 ring-1 ring-emerald-500/20 shadow-sm mb-6">
              <div className="rounded-[0.9rem] bg-white px-6 py-5 shadow-sm">
                <Compass className="w-12 h-12 text-emerald-600 mx-auto" strokeWidth={1.5} aria-hidden />
                <p className="mt-3 text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                  {t('notFound.code')}
                </p>
              </div>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-3">
              {t('notFound.title')}
            </h1>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed mb-10 max-w-md mx-auto">
              {t('notFound.description')}
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              <Link
                to="/"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-sm sm:text-base shadow-xl shadow-emerald-500/30 transition-all hover:-translate-y-0.5 active:translate-y-0"
              >
                <Home className="w-5 h-5 shrink-0" />
                {t('notFound.ctaHome')}
              </Link>
              {!loading && isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-slate-200 bg-white text-slate-800 font-semibold text-sm sm:text-base shadow-sm hover:bg-slate-50 hover:border-slate-300 transition-colors"
                >
                  <LayoutDashboard className="w-5 h-5 shrink-0 text-emerald-600" />
                  {t('notFound.ctaDashboard')}
                </Link>
              ) : !loading ? (
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-slate-200 bg-white text-slate-800 font-semibold text-sm sm:text-base shadow-sm hover:bg-slate-50 hover:border-slate-300 transition-colors"
                >
                  <LogIn className="w-5 h-5 shrink-0 text-emerald-600" />
                  {t('notFound.ctaLogin')}
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
