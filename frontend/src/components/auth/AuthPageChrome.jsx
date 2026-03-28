import { CheckCircle2, Shield } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import AuthNav from '../AuthNav'

/** Full viewport shell — calm gradient, grid texture, fits ~13″ laptops */
export function AuthPageShell({ children }) {
  return (
    <div className="min-h-dvh relative overflow-x-hidden bg-[#f4f7f5]">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%2310b981' fill-opacity='0.06'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />
        <div className="absolute -top-40 -right-32 h-[22rem] w-[22rem] rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="absolute top-1/2 -left-28 h-64 w-64 rounded-full bg-teal-400/15 blur-3xl" />
        <div className="absolute bottom-[-20%] right-1/4 h-72 w-72 rounded-full bg-emerald-600/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_60%_at_50%_-10%,rgba(16,185,129,0.08),transparent_55%)]" />
      </div>
      <AuthNav />
      <div className="relative z-10 flex min-h-dvh flex-col pt-14">
        <div className="flex flex-1 items-center justify-center px-3 py-3 sm:px-4 sm:py-4 min-h-0 max-h-[calc(100dvh-3.5rem)] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  )
}

/** One card: mobile strip + desktop left rail + form column */
export function AuthUnifiedLayout({ children }) {
  return (
    <div className="w-full max-w-[min(100%,880px)] mx-auto flex flex-col lg:flex-row rounded-2xl sm:rounded-3xl overflow-hidden bg-white shadow-[0_24px_48px_-12px_rgba(15,23,42,0.12),0_0_0_1px_rgba(15,23,42,0.04)] min-h-0">
      <AuthMarketingColumn />
      <div className="flex-1 flex flex-col justify-center min-w-0 min-h-0 lg:max-h-[calc(100dvh-5rem)] lg:overflow-y-auto">
        <div className="px-5 py-6 sm:px-8 sm:py-8">{children}</div>
      </div>
    </div>
  )
}

export function AuthMarketingColumn() {
  const { t } = useTranslation()
  const items = ['line1', 'line2', 'line3'].map((k) => t(`authChrome.${k}`))

  return (
    <>
      <div className="lg:hidden shrink-0 px-4 py-3.5 text-center bg-gradient-to-r from-[#0c4a3e] via-emerald-900 to-teal-900 text-white border-b border-white/[0.08]">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-200/95">
          {t('authChrome.badge')}
        </p>
        <p className="text-[13px] font-semibold mt-1 leading-snug text-white/95 max-w-sm mx-auto">
          {t('authChrome.title')}
        </p>
      </div>

      <aside className="hidden lg:flex lg:flex-col lg:justify-between lg:w-[min(100%,380px)] shrink-0 relative overflow-hidden bg-gradient-to-b from-[#0a3d32] via-emerald-900 to-slate-950 text-white p-8 xl:p-9">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage: `radial-gradient(circle at 20% 20%, rgba(255,255,255,0.25) 0%, transparent 45%), radial-gradient(circle at 80% 80%, rgba(16,185,129,0.35) 0%, transparent 40%)`,
          }}
        />
        <div className="relative z-[1]">
          <Link to="/" className="inline-flex items-center gap-2.5 mb-8 group">
            <div className="p-2 rounded-xl bg-white/10 ring-1 ring-white/15 group-hover:bg-white/15 transition-colors">
              <Shield className="w-6 h-6 text-emerald-300" strokeWidth={1.75} />
            </div>
            <span className="font-bold text-xl tracking-tight">
              Veri<span className="text-emerald-400">Green</span>
            </span>
          </Link>
          <p className="text-emerald-300/95 text-[10px] font-bold uppercase tracking-[0.2em] mb-2">
            {t('authChrome.badge')}
          </p>
          <h2 className="text-[1.35rem] xl:text-2xl font-bold leading-snug tracking-tight text-white mb-6">
            {t('authChrome.title')}
          </h2>
          <ul className="space-y-3">
            {items.map((text, i) => (
              <li key={i} className="flex gap-3 text-[13px] text-emerald-50/90 leading-snug">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" strokeWidth={2} />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative z-[1] text-[11px] text-emerald-200/60 leading-relaxed mt-8 pt-6 border-t border-white/10">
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
          Veri
          <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 bg-clip-text text-transparent">
            Green
          </span>
        </h1>
      )}
      <p className="mt-1.5 text-slate-600 text-sm max-w-md mx-auto leading-relaxed">{subtitle}</p>
    </header>
  )
}

export function AuthFormHeading({ eyebrow, title }) {
  return (
    <div className="mb-6">
      {eyebrow ? (
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-600/90 mb-1.5">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="text-2xl sm:text-[1.65rem] font-bold tracking-tight text-slate-900">{title}</h2>
    </div>
  )
}

export function AuthFormCard({ children, className = '' }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200/70 bg-slate-50/40 p-5 sm:p-6 ring-1 ring-slate-900/[0.03] ${className}`}
    >
      {children}
    </div>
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

export function authInputClassName(extra = '') {
  return `w-full pl-9 pr-3 py-2.5 text-sm text-slate-900 border border-slate-200/90 rounded-xl bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] focus:outline-none focus:ring-2 focus:ring-emerald-500/35 focus:border-emerald-500 transition-shadow duration-200 placeholder:text-slate-400 ${extra}`
}

/** Primary CTA — consistent across login / signup */
export function authPrimaryButtonClass() {
  return 'w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white text-sm font-semibold py-2.5 px-4 shadow-md shadow-emerald-900/15 ring-1 ring-emerald-700/30 transition-all duration-200 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100'
}
