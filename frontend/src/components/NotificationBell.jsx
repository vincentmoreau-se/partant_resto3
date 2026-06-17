import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useNotifications } from '../hooks/useNotifications'

export default function NotificationBell() {
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleClick = async (notif) => {
    if (!notif.is_read) await markRead(notif.id)
    if (notif.proposal_id) navigate(`/proposals/${notif.proposal_id}`)
    setOpen(false)
  }

  const typeIcon = { new_proposal: '🍽️', reminder: '⏰', result: '📊', joined_team: '👋' }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative p-2 text-[#a89f96] hover:text-[#f97316] transition-colors"
        aria-label="Notifications"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-[#f97316] text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold leading-none">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-[#1a1a1a] border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
            <span className="font-semibold text-sm text-[#f5f0eb]">Notifications</span>
            {unreadCount > 0 && (
              <button onClick={markAllRead} className="text-xs text-[#f97316] hover:underline">
                Tout lire
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {notifications.slice(0, 5).length === 0 ? (
              <p className="text-[#a89f96] text-sm text-center py-8">Aucune notification</p>
            ) : (
              notifications.slice(0, 5).map((n) => (
                <button
                  key={n.id}
                  onClick={() => handleClick(n)}
                  className={`w-full text-left px-4 py-3 border-b border-white/5 hover:bg-white/5 transition-colors ${!n.is_read ? 'bg-[#f97316]/5' : ''}`}
                >
                  <div className="flex gap-2">
                    <span className="text-lg flex-shrink-0">{typeIcon[n.type] || '🔔'}</span>
                    <div className="min-w-0">
                      <p className={`text-sm leading-snug ${!n.is_read ? 'text-[#f5f0eb] font-medium' : 'text-[#a89f96]'}`}>
                        {n.message}
                      </p>
                      <p className="text-xs text-[#a89f96] mt-0.5">
                        {new Date(n.created_at).toLocaleString('fr-FR', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}
                      </p>
                    </div>
                    {!n.is_read && <div className="w-2 h-2 rounded-full bg-[#f97316] flex-shrink-0 mt-1.5" />}
                  </div>
                </button>
              ))
            )}
          </div>
          <div className="px-4 py-3 border-t border-white/10">
            <a href="/notifications" onClick={() => setOpen(false)} className="text-xs text-[#f97316] hover:underline">
              Voir toutes les notifications →
            </a>
          </div>
        </div>
      )}
    </div>
  )
}
