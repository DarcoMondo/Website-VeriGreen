import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Home, Leaf, Shield } from 'lucide-react'
import SeoHead from '../components/SeoHead'

export default function NotFoundPage() {
  const { t } = useTranslation()
  const { pathname } = useLocation()

  return (
    <>
      <SeoHead
        path={pathname || '/404'}
        title={t('seo.notFound.title')}
        description={t('seo.notFound.description')}
        keywords={t('seo.notFound.keywords')}
        robots="noindex, nofollow"
      />
      <div className="min-h-dvh min-h-[100svh] relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-emerald-50/50">
        <div
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(148_163_184/0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgb(148_163_184/0.07)_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_80%_70%_at_50%_40%,black,transparent)]"
          aria-hidden
        />
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <div className="absolute -top-40 left-1/2 h-[28rem] w-[48rem] -translate-x-1/2 rounded-full bg-gradient-to-b from-emerald-400/20 via-teal-400/10 to-transparent blur-3xl" />
          <div className="absolute top-1/3 -right-32 h-96 w-96 rounded-full bg-emerald-500/15 blur-3xl" />
          <div className="absolute bottom-0 -left-24 h-80 w-80 rounded-full bg-teal-600/10 blur-3xl" />
        </div>

        <main className="relative z-10 flex min-h-dvh min-h-[100svh] flex-col items-center justify-center px-5 sm:px-8 py-16 pb-[max(4rem,env(safe-area-inset-bottom,0px)+2rem)]">
          <div className="w-full max-w-lg text-center page-enter">
            <div className="relative mb-2 sm:mb-4">
              <p
                className="select-none text-[clamp(4.5rem,18vw,9rem)] font-black leading-[0.85] tracking-[-0.06em] text-transparent bg-clip-text bg-gradient-to-br from-emerald-600 via-teal-500 to-emerald-800 drop-shadow-sm"
                aria-hidden
              >
                {t('notFound.code')}
              </p>
              <div className="absolute -right-2 top-1/2 -translate-y-1/2 translate-x-1/4 opacity-[0.12] sm:opacity-20">
                <Leaf className="w-24 h-24 sm:w-32 sm:h-32 text-emerald-600 rotate-12" strokeWidth={1} />
              </div>
            </div>

            <div className="relative -mt-6 sm:-mt-10 mx-auto">
              <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-emerald-500/20 via-teal-500/15 to-emerald-600/20 blur-xl opacity-80" aria-hidden />
              <div className="relative overflow-hidden rounded-3xl border border-white/80 bg-white/90 shadow-2xl shadow-emerald-900/10 ring-1 ring-emerald-500/10 backdrop-blur-xl px-6 py-8 sm:px-10 sm:py-10">
                <div
                  className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-emerald-400/10 blur-2xl"
                  aria-hidden
                />
                <div className="inline-flex rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-[1px] shadow-lg shadow-emerald-500/25 mb-5">
                  <div className="rounded-[0.9rem] bg-white px-4 py-3">
                    <Shield className="w-8 h-8 text-emerald-600" strokeWidth={1.5} aria-hidden />
                  </div>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 mb-2">
                  {t('notFound.title')}
                </h1>
                <p className="text-slate-600 text-sm sm:text-[0.9375rem] leading-relaxed mb-8 max-w-sm mx-auto">
                  {t('notFound.description')}
                </p>
                <Link
                  to="/"
                  className="group inline-flex w-full sm:w-auto min-w-[14rem] items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-8 py-4 text-white font-bold text-base shadow-xl shadow-emerald-600/35 transition-all duration-300 hover:shadow-2xl hover:shadow-emerald-600/40 hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                >
                  <Home className="w-5 h-5 shrink-0 transition-transform duration-300 group-hover:scale-110" aria-hidden />
                  {t('notFound.ctaHome')}
                </Link>
              </div>
            </div>

            <p className="mt-10 text-xs font-medium tracking-wide text-slate-400">
              Veri<span className="text-emerald-600">Green</span>
            </p>
          </div>
        </main>
      </div>
    </>
  )
}
