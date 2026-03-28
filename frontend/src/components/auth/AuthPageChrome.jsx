import { CheckCircle2, Shield } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import AuthNav from '../AuthNav'

/** Full-page backdrop with soft gradient orbs */
export function AuthPageShell({ children }) {
  return (
    <div className="min-h-screen relative overflow-x-hidden bg-slate-50">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute -top-32 -right-20 h-[28rem] w-[28rem] rounded-full bg-emerald-400/25 blur-3xl" />
        <div className="absolute top-1/3 -left-24 h-72 w-72 rounded-full bg-teal-300/20 blur-3xl" />
        <div className="absolute bottom-0 right-1/3 h-80 w-80 rounded-full bg-emerald-600/15 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(16,185,129,0.12),transparent)]" />
      </div>
      <AuthNav />
      {/* Tight vertical fit for ~13-inch laptops (100dvh minus nav) */}
      <div className="relative z-10 flex min-h-[100dvh] flex-col pt-16">
        <div className="flex flex-1 items-center justify-center px-4 py-3 sm:py-4 min-h-0 max-h-[calc(100dvh-4rem)] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  )
}

export function AuthMarketingAside() {
  const { t } = useTranslation()
  const items = ['line1', 'line2', 'line3'].map((k) => t(`authChrome.${k}`))

  return (
    <aside className="hidden lg:flex lg:w-[min(100%,340px)] shrink-0 flex-col justify-center rounded-2xl bg-gradient-to-br from-emerald-800 via-emerald-900 to-slate-900 px-6 py-7 text-white shadow-xl shadow-emerald-900/20 ring-1 ring-white/10">
      <p className="text-emerald-300/95 text-[10px] font-bold uppercase tracking-[0.18em] mb-2">
        {t('authChrome.badge')}
      </p>
      <h2 className="text-lg font-bold leading-snug tracking-tight mb-4">{t('authChrome.title')}</h2>
      <ul className="space-y-2">
        {items.map((text, i) => (
          <li key={i} className="flex gap-2 text-xs text-emerald-50/90 leading-snug">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </aside>
  )
}

export function AuthBrandHeader({ subtitle, title, icon: Icon = Shield }) {
  return (
    <header className="text-center mb-3 sm:mb-4 shrink-0">
      <div className="inline-flex rounded-xl bg-gradient-to-br from-emerald-500/25 via-teal-500/15 to-emerald-600/10 p-0.5 ring-1 ring-emerald-500/20 shadow-md shadow-emerald-900/5 mb-2">
        <div className="rounded-[0.65rem] bg-white p-2 shadow-sm">
          <Icon className="w-6 h-6 sm:w-7 sm:h-7 text-emerald-600" strokeWidth={1.75} />
        </div>
      </div>
      {title ? (
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
      ) : (
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Veri
          <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 bg-clip-text text-transparent">
            Green
          </span>
        </h1>
      )}
      <p className="mt-1 text-slate-600 text-sm sm:text-[15px] max-w-md mx-auto leading-snug line-clamp-2">
        {subtitle}
      </p>
    </header>
  )
}

export function AuthFormCard({ children, className = '' }) {
  return (
    <div
      className={`rounded-xl border border-slate-200/80 bg-white/90 backdrop-blur-md p-4 sm:p-5 shadow-[0_20px_40px_-16px_rgba(15,23,42,0.1)] ring-1 ring-slate-900/[0.04] ${className}`}
    >
      {children}
    </div>
  )
}

export function AuthSectionTitle({ icon: Icon, children }) {
  return (
    <h2 className="text-base sm:text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
      {Icon ? <Icon className="w-5 h-5 text-emerald-600 shrink-0" strokeWidth={2} /> : null}
      {children}
    </h2>
  )
}

export function AuthDivider({ label }) {
  return (
    <div className="relative py-1">
      <div className="absolute inset-0 flex items-center" aria-hidden>
        <span className="w-full border-t border-slate-200/90" />
      </div>
      <div className="relative flex justify-center">
        <span className="bg-white/95 backdrop-blur-sm px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 rounded-full border border-slate-100">
          {label}
        </span>
      </div>
    </div>
  )
}

export function AuthFieldLabel({ children }) {
  return <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1">{children}</label>
}

/** Inputs aligned with auth card: slightly larger radius */
export function authInputClassName(extra = '') {
  return `w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white/80 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-all duration-200 placeholder:text-slate-400 shadow-sm ${extra}`
}
