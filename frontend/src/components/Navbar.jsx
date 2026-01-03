import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Menu, X, Shield, User, Info, LogOut, LayoutDashboard } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

export default function Navbar() {
  const { isAuthenticated, user, signOut } = useAuth()
  const navigate = useNavigate()
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const handleSignOut = () => {
    signOut()
    navigate('/login')
    setIsMenuOpen(false)
  }

  if (!isAuthenticated) {
    return null
  }

  const menuItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/account', label: 'Account', icon: User },
    { path: '/about', label: 'About', icon: Info },
  ]

  return (
    <header className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link 
            to="/" 
            className="flex items-center gap-2 text-slate-900 hover:text-emerald-600 transition-colors"
            onClick={() => setIsMenuOpen(false)}
          >
            <Shield className="w-6 h-6 text-emerald-600" />
            <span className="font-bold text-lg">AI Greenwashing Risk Scanner</span>
          </Link>
          
          {/* Hamburger Button - Always Visible */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="p-2 text-slate-700 hover:text-emerald-600 transition-colors"
            aria-label="Toggle menu"
          >
            {isMenuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>

        {/* Menu - Always visible when open */}
        {isMenuOpen && (
          <div className="border-t border-slate-200 py-4">
            <nav className="flex flex-col gap-4">
              {menuItems.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-2 text-slate-700 hover:bg-emerald-50 hover:text-emerald-600 rounded-lg transition-colors"
                  >
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
              <button
                onClick={handleSignOut}
                className="flex items-center gap-3 px-4 py-2 text-slate-700 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors text-left border-t border-slate-200 pt-4 mt-4"
              >
                <LogOut className="w-5 h-5" />
                <span>Logout</span>
              </button>
            </nav>
          </div>
        )}
      </div>
    </header>
  )
}

