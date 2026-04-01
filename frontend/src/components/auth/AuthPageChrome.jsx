import { Shield } from 'lucide-react'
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
        {/* flex-col + min-h-full + justify-center: short forms centered; tall forms grow past viewport so this area scrolls.
            (flex-row + default align-items:stretch made the inner as tall as the viewport only → scrollHeight never grew → scroll locked.) */}
        <div className="flex flex-1 w-full min-h-0 flex-col overflow-y-auto overscroll-y-contain [scrollbar-gutter:stable]">
          <div className="w-full max-w-md mx-auto shrink-0 min-h-full flex flex-col justify-center px-5 sm:px-8 box-border py-8 sm:py-10 pb-[max(8rem,calc(env(safe-area-inset-bottom,0px)+6rem))] sm:pb-[max(10rem,calc(env(safe-area-inset-bottom,0px)+7rem))]">
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Single centered card — aligned with landing pricing / contact panels */
export function AuthUnifiedLayout({ children }) {
  return (
    <div className="w-full max-w-md mx-auto mb-6 sm:mb-10 rounded-2xl overflow-hidden bg-white border border-slate-200/90 shadow-xl shadow-slate-200/40 ring-1 ring-emerald-500/10 min-h-0">
      <div className="h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600" aria-hidden />
      <div className="px-5 py-7 sm:px-8 sm:py-9 pb-[max(2rem,calc(env(safe-area-inset-bottom,0px)+1.25rem))]">{children}</div>
    </div>
  )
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
    <div className="mb-5 sm:mb-6">
      {eyebrow ? (
        <span className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-full mb-3 border border-emerald-100">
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
