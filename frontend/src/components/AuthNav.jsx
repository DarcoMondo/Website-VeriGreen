import LanguageSwitcher from '../components/LanguageSwitcher'
import BrandMarkLink from './BrandMarkLink'

export default function AuthNav() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-sm transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <BrandMarkLink to="/" />
          <LanguageSwitcher variant="compact" />
        </div>
      </div>
    </nav>
  )
}
