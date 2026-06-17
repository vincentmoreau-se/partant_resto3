import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import NotificationBell from './NotificationBell'

export default function Navbar() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const links = [
    { to: '/', label: 'Dashboard' },
    { to: '/teams', label: 'Équipes' },
    { to: '/restaurants', label: 'Restaurants' },
  ]

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <nav className="sticky top-0 z-40 bg-[#0f0f0f]/90 backdrop-blur-md border-b border-white/10">
      <div className="max-w-6xl mx-auto px-4 flex items-center gap-6 h-14">
        <Link to="/" className="font-bold text-lg tracking-tight text-[#f97316]" style={{ fontFamily: 'Syne, sans-serif' }}>
          🍽 Partant ?
        </Link>

        <div className="flex gap-1 flex-1">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                location.pathname === l.to
                  ? 'bg-[#f97316]/15 text-[#f97316]'
                  : 'text-[#a89f96] hover:text-[#f5f0eb] hover:bg-white/5'
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <NotificationBell />
          <span className="text-sm text-[#a89f96] hidden sm:block">{user?.name}</span>
          <button
            onClick={handleLogout}
            className="text-xs text-[#a89f96] hover:text-[#f97316] transition-colors"
          >
            Déco
          </button>
        </div>
      </div>
    </nav>
  )
}
