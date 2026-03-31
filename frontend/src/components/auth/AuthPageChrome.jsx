import { CheckCircle2, Shield, Leaf } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import AuthNav from '../AuthNav'

/** Full viewport shell — same palette as landing (#pricing: bg-slate-50) */
export function AuthPageShell({ children }) {
  return (
    <div className="min-h-dvh min-h-[100svh] relative overflow-x-hidden bg-slate-50">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute -top-32 -right-24 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl hidden sm:block" />
        <div className="absolute bottom-0 -left-20 h-64 w-64 rounded-full bg-emerald-600/5 blur-3xl hidden sm:block" />
      </div>
      <AuthNav />
      <div className="relative z-10 flex min-h-dvh min-h-[100svh] flex-col pt-16">
        {/* Mobile: scroll full page; desktop: centered with max height */}
        <div className="flex flex-1 w-full min-h-0 items-stretch justify-center px-0 sm:px-4 py-0 sm:py-4 lg:items-center overflow-y-auto overscroll-y-contain">
          <div className="w-full max-w-[min(100%,880px)] mx-auto flex flex-col min-h-0 lg:min-h-0 lg:max-h-[calc(100dvh-4.5rem)] lg:justify-center">
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}

/** One card — landing stats / pricing card vocabulary; mobile-first full-width */
export function AuthUnifiedLayout({ children }) {
  return (
    <div className="w-full flex flex-col lg:flex-row rounded-none sm:rounded-2xl overflow-hidden bg-white border-y border-slate-200/90 sm:border sm:border-slate-100 sm:shadow-xl min-h-0 flex-1 lg:flex-none lg:min-h-0 lg:max-h-[min(100%,calc(100dvh-4.5rem))]">
      <AuthMarketingColumn />
      <div className="flex-1 flex flex-col justify-start lg:justify-center min-w-0 min-h-0 overflow-y-auto lg:overflow-y-auto bg-white">
        <div className="px-4 py-5 sm:px-7 sm:py-7 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>
  )
}

export function AuthMarketingColumn() {
  const { t } = useTranslation()
  const items = ['line1', 'line2'].map((k) => t(`authChrome.${k}`))

  const BadgePill = ({ className = '' }) => (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/20 bg-white/10 backdrop-blur-sm ${className}`}
    >
      <Leaf className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden />
      <span className="text-[11px] sm:text-xs font-medium text-emerald-100/95 leading-tight">{t('authChrome.badge')}</span>
    </div>
  )

  return (
    <>
      <div className="lg:hidden shrink-0 px-4 py-3 sm:py-3.5 text-left sm:text-center bg-gradient-to-br from-slate-900 via-emerald-900 to-slate-900 text-white border-b border-white/10">
        <div className="max-w-lg sm:mx-auto flex flex-col sm:items-center gap-2">
          <BadgePill />
          <p className="text-[13px] sm:text-sm font-semibold leading-snug text-white/95">{t('authChrome.title')}</p>
        </div>
      </div>

      <aside className="hidden lg:flex lg:flex-col lg:justify-between lg:w-[min(100%,340px)] shrink-0 relative overflow-hidden bg-gradient-to-br from-slate-900 via-emerald-900 to-slate-900 text-white p-8 xl:p-9">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage: `radial-gradient(circle at 20% 20%, rgba(255,255,255,0.25) 0%, transparent 45%), radial-gradient(circle at 80% 80%, rgba(16,185,129,0.35) 0%, transparent 40%)`,
          }}
        />
        <div className="relative z-[1]">
          <Link to="/" className="inline-flex items-center gap-2.5 mb-7 group">
            <div className="p-2 rounded-xl bg-white/10 ring-1 ring-white/15 group-hover:bg-white/15 transition-colors">
              <Shield className="w-6 h-6 text-emerald-300" strokeWidth={1.75} />
            </div>
            <span className="font-bold text-xl tracking-tight">
              Veri<span className="text-emerald-400">Green</span>
            </span>
          </Link>
          <BadgePill className="mb-3" />
          <h2 className="text-xl xl:text-2xl font-bold leading-snug tracking-tight text-white mb-5">
            {t('authChrome.title')}
          </h2>
          <ul className="space-y-2.5">
            {items.map((text, i) => (
              <li key={i} className="flex gap-2.5 text-[13px] text-emerald-50/90 leading-snug">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" strokeWidth={2} />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative z-[1] text-[10px] text-emerald-200/55 leading-snug mt-6 pt-5 border-t border-white/10">
          {t('authChrome.footerHint')}
        </p>
      </aside>
    </>
  )
}

/** @deprecated Prefer AuthMarketingColumn inside AuthUnifiedLayout */
export function AuthMarketingAside() {
  return <AuthMarketingColumn />
}

export function AuthBrandHeader({ subtitle, title, icon: Icon = Shield }) {
  return (
    <header className="text-center mb-5 shrink-0">
      <div className="inline-flex rounded-2xl bg-gradient-to-br from-emerald-500/20 via-teal-500/10 to-transparent p-0.5 ring-1 ring-emerald-500/15 shadow-sm mb-3">
        <div className="rounded-[0.85rem] bg-white p-2.5 shadow-sm">
          <Icon className="w-6 h-6 text-emerald-600" strokeWidth={1.75} />
        </div>
      </div>
      {title ? (
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
      ) : (
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Veri<span className="text-emerald-500">Green</span>
        </h1>
      )}
      <p className="mt-1.5 text-slate-600 text-sm max-w-md mx-auto leading-relaxed">{subtitle}</p>
    </header>
  )
}

export function AuthFormHeading({ eyebrow, title }) {
  return (
    <div className="mb-4 sm:mb-5">
      {eyebrow ? (
        <span className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-700 text-[11px] font-semibold rounded-full mb-2.5 border border-emerald-100/80">
          {eyebrow}
        </span>
      ) : null}
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">{title}</h2>
    </div>
  )
}

export function AuthFormCard({ children, className = '' }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-slate-50 p-5 sm:p-6 ${className}`}>{children}</div>
  )
}

export function AuthSectionTitle({ icon: Icon, children }) {
  return (
    <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
      {Icon ? <Icon className="w-4 h-4 text-emerald-600 shrink-0" strokeWidth={2} /> : null}
      {children}
    </h3>
  )
}

export function AuthDivider({ label }) {
  return (
    <div className="relative py-2">
      <div className="absolute inset-0 flex items-center" aria-hidden>
        <span className="w-full border-t border-slate-200" />
      </div>
      <div className="relative flex justify-center">
        <span className="bg-white px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          {label}
        </span>
      </div>
    </div>
  )
}

export function AuthFieldLabel({ children }) {
  return (
    <label className="block text-xs font-semibold text-slate-600 mb-1.5 tracking-tight">{children}</label>
  )
}

/** Matches landing contact / globals: `.input-field` + room for left icon */
export function authInputClassName(extra = '') {
  return `input-field w-full pl-10 pr-4 py-3 text-sm text-slate-900 ${extra}`
}

/** Primary CTA — landing hero + pricing (emerald-500, shadow-xl) */
export function authPrimaryButtonClass() {
  return 'w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-sm sm:text-base rounded-xl transition-all shadow-xl shadow-emerald-500/30 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:shadow-lg'
}

/** Secondary — landing pricing non-featured plan buttons */
export function authSecondaryButtonClass() {
  return 'inline-flex items-center justify-center font-semibold rounded-xl py-3 px-4 text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors'
}
