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
      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 pt-20 pb-10 sm:pt-24 sm:pb-14">
        {children}
      </div>
    </div>
  )
}

export function AuthMarketingAside() {
  const { t } = useTranslation()
  const items = ['line1', 'line2', 'line3'].map((k) => t(`authChrome.${k}`))

  return (
    <aside className="hidden lg:flex lg:w-[min(100%,380px)] shrink-0 flex-col justify-center rounded-3xl bg-gradient-to-br from-emerald-800 via-emerald-900 to-slate-900 p-10 text-white shadow-2xl shadow-emerald-900/20 ring-1 ring-white/10">
      <p className="text-emerald-300/95 text-[11px] font-bold uppercase tracking-[0.2em] mb-5">
        {t('authChrome.badge')}
      </p>
      <h2 className="text-2xl font-bold leading-snug tracking-tight mb-8">{t('authChrome.title')}</h2>
      <ul className="space-y-4">
        {items.map((text, i) => (
          <li key={i} className="flex gap-3 text-sm text-emerald-50/90 leading-relaxed">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </aside>
  )
}

export function AuthBrandHeader({ subtitle, title, icon: Icon = Shield }) {
  return (
    <header className="text-center mb-8 sm:mb-10">
      <div className="inline-flex rounded-2xl bg-gradient-to-br from-emerald-500/25 via-teal-500/15 to-emerald-600/10 p-1 ring-1 ring-emerald-500/20 shadow-lg shadow-emerald-900/5 mb-6">
        <div className="rounded-[0.85rem] bg-white p-3.5 shadow-sm">
          <Icon className="w-9 h-9 text-emerald-600" strokeWidth={1.75} />
        </div>
      </div>
      {title ? (
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">{title}</h1>
      ) : (
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
          Veri
          <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 bg-clip-text text-transparent">
            Green
          </span>
        </h1>
      )}
      <p className="mt-2.5 text-slate-600 text-[15px] sm:text-base max-w-md mx-auto leading-relaxed">{subtitle}</p>
    </header>
  )
}

export function AuthFormCard({ children, className = '' }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200/80 bg-white/90 backdrop-blur-md p-6 sm:p-8 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.12)] ring-1 ring-slate-900/[0.04] ${className}`}
    >
      {children}
    </div>
  )
}

export function AuthSectionTitle({ icon: Icon, children }) {
  return (
    <h2 className="text-lg sm:text-xl font-bold text-slate-800 mb-6 flex items-center gap-2.5">
      {Icon ? <Icon className="w-6 h-6 text-emerald-600 shrink-0" strokeWidth={2} /> : null}
      {children}
    </h2>
  )
}

export function AuthDivider({ label }) {
  return (
    <div className="relative py-2">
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
  return <label className="block text-sm font-semibold text-slate-700 mb-2">{children}</label>
}

/** Inputs aligned with auth card: slightly larger radius */
export function authInputClassName(extra = '') {
  return `w-full pl-10 pr-4 py-3.5 border border-slate-200 rounded-xl bg-white/80 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-all duration-200 placeholder:text-slate-400 shadow-sm ${extra}`
}
