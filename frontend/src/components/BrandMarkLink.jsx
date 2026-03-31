import { Link } from 'react-router-dom'
import { Shield } from 'lucide-react'

/** Logo + VeriGreen — primary navigation home (no separate “back to home” link). */
export default function BrandMarkLink({
  to = '/',
  variant = 'default',
  className = '',
  'aria-label': ariaLabel = 'VeriGreen — home',
  title,
}) {
  const light = variant === 'light'
  return (
    <Link
      to={to}
      title={title}
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-2 group shrink-0 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${light ? 'focus-visible:ring-offset-slate-900' : 'focus-visible:ring-offset-white'} ${className}`}
    >
      <div
        className={`p-2 rounded-xl transition-colors ${
          light ? 'bg-white/15 ring-1 ring-white/20 group-hover:bg-white/25' : 'bg-emerald-100 group-hover:bg-emerald-200'
        }`}
      >
        <Shield className={`w-5 h-5 ${light ? 'text-emerald-300' : 'text-emerald-600'}`} />
      </div>
      <span className={`font-bold text-lg tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
        Veri<span className={light ? 'text-emerald-300' : 'text-emerald-500'}>Green</span>
      </span>
    </Link>
  )
}
