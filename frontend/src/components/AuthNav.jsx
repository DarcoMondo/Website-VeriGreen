import { Link } from 'react-router-dom'
import { Shield } from 'lucide-react'
import LanguageSwitcher from '../components/LanguageSwitcher'

export default function AuthNav() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/85 backdrop-blur-xl border-b border-slate-200/60 shadow-sm shadow-slate-900/[0.03]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="p-2 rounded-xl bg-emerald-100 transition-colors group-hover:bg-emerald-200">
              <Shield className="w-5 h-5 text-emerald-600" />
            </div>
            <span className="font-bold text-lg text-slate-900">
              Veri<span className="text-emerald-500">Green</span>
            </span>
          </Link>
          <LanguageSwitcher variant="compact" />
        </div>
      </div>
    </nav>
  )
}
