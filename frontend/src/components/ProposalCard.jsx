import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import client from '../api/client'
import { useToast } from '../contexts/ToastContext'

function useCountdown(deadline) {
  const [remaining, setRemaining] = useState(() => Math.max(0, new Date(deadline) - Date.now()))
  useEffect(() => {
    const t = setInterval(() => setRemaining(Math.max(0, new Date(deadline) - Date.now())), 1000)
    return () => clearInterval(t)
  }, [deadline])
  if (remaining <= 0) return { text: 'Fermée', urgent: false, expired: true }
  const s = Math.floor(remaining / 1000)
  const m = Math.floor(s / 60)
  const h = Math.floor(m / 60)
  const urgent = remaining < 5 * 60_000
  if (h > 0) return { text: `${h}h ${m % 60}m`, urgent, expired: false }
  if (m > 0) return { text: `${m}m ${s % 60}s`, urgent, expired: false }
  return { text: `${s}s`, urgent, expired: false }
}

export default function ProposalCard({ proposal, onRespond }) {
  const countdown = useCountdown(proposal.response_deadline)
  const navigate = useNavigate()
  const { addToast } = useToast()
  const [loading, setLoading] = useState(false)

  const respond = async (isAttending) => {
    setLoading(true)
    try {
      await client.post(`/proposals/${proposal.id}/respond`, { is_attending: isAttending })
      addToast(isAttending ? '🙋 Réponse enregistrée : partant !' : '❌ Réponse enregistrée : pas dispo', 'success')
      onRespond?.()
    } catch (e) {
      addToast(e.response?.data?.error || 'Erreur', 'error')
    } finally {
      setLoading(false)
    }
  }

  const statusColors = { open: 'text-emerald-400', closed: 'text-[#a89f96]', cancelled: 'text-red-400' }
  const statusLabels = { open: 'Ouverte', closed: 'Fermée', cancelled: 'Annulée' }

  return (
    <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-5 hover:border-[#f97316]/30 transition-all">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="font-semibold text-[#f5f0eb] truncate" style={{ fontFamily: 'Syne, sans-serif' }}>
            {proposal.restaurant?.name}
          </h3>
          <p className="text-[#a89f96] text-sm mt-0.5">{proposal.team?.name} · par {proposal.initiator?.name}</p>
        </div>
        <span className={`text-xs font-semibold px-2 py-1 rounded-full bg-white/5 flex-shrink-0 ${statusColors[proposal.status]}`}>
          {statusLabels[proposal.status]}
        </span>
      </div>

      <div className="flex gap-4 text-sm mb-4">
        <div>
          <p className="text-[#a89f96] text-xs uppercase tracking-wider">Déjeuner</p>
          <p className="text-[#f5f0eb]">
            {new Date(proposal.lunch_time).toLocaleString('fr-FR', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
        <div>
          <p className="text-[#a89f96] text-xs uppercase tracking-wider">Deadline</p>
          <p className={`font-mono font-bold ${countdown.urgent ? 'text-red-400 pulse-urgent' : 'text-[#f97316]'}`}>
            {countdown.text}
          </p>
        </div>
        <div className="ml-auto text-right">
          <p className="text-[#a89f96] text-xs uppercase tracking-wider">Partants</p>
          <p className="text-2xl font-bold text-[#f97316]">{proposal.attending_count}</p>
        </div>
      </div>

      {proposal.status === 'open' && !countdown.expired && (
        <div className="flex gap-2">
          <button
            disabled={loading}
            onClick={() => respond(true)}
            className="flex-1 py-2 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white font-semibold text-sm transition-colors disabled:opacity-50"
          >
            🙋 Je suis partant !
          </button>
          <button
            disabled={loading}
            onClick={() => respond(false)}
            className="flex-1 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-[#f5f0eb] font-semibold text-sm transition-colors disabled:opacity-50"
          >
            ❌ Pas dispo
          </button>
        </div>
      )}

      <button
        onClick={() => navigate(`/proposals/${proposal.id}`)}
        className="mt-2 w-full text-center text-xs text-[#a89f96] hover:text-[#f97316] transition-colors py-1"
      >
        Voir le détail →
      </button>
    </div>
  )
}
