/**
 * Shared layout for authenticated app pages: subtle depth, safe bottom inset
 * for MacBook / mobile toolbars, without changing analysis logic or APIs.
 */
export default function AppBackofficeShell({ children, className = '' }) {
  return (
    <div
      className={`relative isolate min-h-[calc(100dvh-3.5rem)] min-h-[calc(100svh-3.5rem)] w-full overflow-x-hidden px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8 pb-[max(5rem,calc(env(safe-area-inset-bottom,0px)+4rem))] sm:pb-[max(6rem,calc(env(safe-area-inset-bottom,0px)+4.5rem))] page-enter ${className}`}
    >
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden>
        <div className="absolute -top-20 right-[-15%] w-[min(42rem,120vw)] h-[min(28rem,45vh)] rounded-full bg-emerald-400/[0.085] blur-3xl" />
        <div className="absolute bottom-[-10%] left-[-20%] w-[min(32rem,90vw)] h-[min(26rem,42vh)] rounded-full bg-teal-600/[0.06] blur-3xl" />
        <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-emerald-300/35 to-transparent" />
      </div>
      <div className="relative z-0">{children}</div>
    </div>
  )
}
