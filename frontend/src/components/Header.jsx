import { Link, useNavigate } from 'react-router-dom'
import { LogOut, Shield, User } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

export default function Header() {
  const { isAuthenticated, user, signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = () => {
    signOut()
    navigate('/login')
  }

  if (!isAuthenticated) {
    return null
  }

  return (
    <header className="bg-white border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center gap-2 text-slate-900 hover:text-emerald-600 transition-colors">
            <Shield className="w-6 h-6 text-emerald-600" />
            <span className="font-bold text-lg">AI Greenwashing Risk Scanner</span>
          </Link>
          
          <div className="flex items-center gap-4">
            {user && (
              <div className="flex items-center gap-2 text-slate-600">
                <User className="w-4 h-4" />
                <span className="text-sm">{user.email}</span>
              </div>
            )}
            <button
              onClick={handleSignOut}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 hover:text-red-600 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}

