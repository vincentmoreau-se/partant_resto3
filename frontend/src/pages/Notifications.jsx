import { useNotifications } from '../hooks/useNotifications'

const typeIcon = { new_proposal: '🍽️', reminder: '⏰', result: '📊', joined_team: '👋' }
const typeLabel = { new_proposal: 'Nouvelle proposition', reminder: 'Rappel', result: 'Résultat', joined_team: 'Nouvelle recrue' }

export default function Notifications() {
  const { notifications, markRead, markAllRead } = useNotifications()
  const unread = notifications.filter((n) => !n.is_read).length

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[#f5f0eb]" style={{ fontFamily: 'Syne, sans-serif' }}>Notifications</h1>
          {unread > 0 && <p className="text-[#a89f96] mt-1">{unread} non lue{unread > 1 ? 's' : ''}</p>}
        </div>
        {unread > 0 && (
          <button onClick={markAllRead} className="text-sm text-[#f97316] hover:underline">
            Tout marquer comme lu
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="text-center py-20">
          <span className="text-6xl">🔔</span>
          <p className="text-[#a89f96] mt-4">Aucune notification pour l'instant.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.is_read && markRead(n.id)}
              className={`flex gap-4 p-4 rounded-2xl border transition-all cursor-pointer ${
                n.is_read
                  ? 'bg-[#1a1a1a] border-white/5 opacity-60'
                  : 'bg-[#1a1a1a] border-[#f97316]/20 hover:border-[#f97316]/40'
              }`}
            >
              <span className="text-2xl flex-shrink-0 mt-0.5">{typeIcon[n.type] || '🔔'}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-semibold text-[#a89f96] uppercase tracking-wider">
                    {typeLabel[n.type] || n.type}
                  </span>
                  {!n.is_read && <span className="w-1.5 h-1.5 rounded-full bg-[#f97316] flex-shrink-0" />}
                </div>
                <p className={`text-sm leading-snug ${n.is_read ? 'text-[#a89f96]' : 'text-[#f5f0eb]'}`}>{n.message}</p>
                <p className="text-xs text-[#a89f96] mt-1">
                  {new Date(n.created_at).toLocaleString('fr-FR', {
                    weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
                  })}
                </p>
                {n.proposal_id && !n.is_read && (
                  <a
                    href={`/proposals/${n.proposal_id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="text-xs text-[#f97316] hover:underline mt-1 inline-block"
                  >
                    Voir la proposition →
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
