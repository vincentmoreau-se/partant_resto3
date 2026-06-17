import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import client from '../api/client'
import { useToast } from '../contexts/ToastContext'
import { useAuth } from '../contexts/AuthContext'

function Countdown({ deadline }) {
  const [rem, setRem] = useState(() => Math.max(0, new Date(deadline) - Date.now()))
  useEffect(() => {
    const t = setInterval(() => setRem(Math.max(0, new Date(deadline) - Date.now())), 1000)
    return () => clearInterval(t)
  }, [deadline])
  if (rem <= 0) return <span className="text-[#a89f96]">Deadline passée</span>
  const s = Math.floor(rem / 1000)
  const m = Math.floor(s / 60)
  const h = Math.floor(m / 60)
  const urgent = rem < 5 * 60_000
  const text = h > 0 ? `${h}h ${m % 60}m ${s % 60}s` : m > 0 ? `${m}m ${s % 60}s` : `${s}s`
  return <span className={`font-mono font-bold text-2xl ${urgent ? 'text-red-400 pulse-urgent' : 'text-[#f97316]'}`}>{text}</span>
}

function ResponseSection({ title, emoji, users, emptyMsg }) {
  return (
    <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-5">
      <h3 className="font-semibold text-[#f5f0eb] mb-3" style={{ fontFamily: 'Syne, sans-serif' }}>
        {emoji} {title} <span className="text-[#f97316]">({users.length})</span>
      </h3>
      {users.length === 0 ? (
        <p className="text-[#a89f96] text-sm">{emptyMsg}</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {users.map((u) => (
            <span key={u.user_id || u.id} className="px-3 py-1 bg-white/5 rounded-full text-sm text-[#f5f0eb]">
              {u.user_name || u.name}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export default function ProposalDetail() {
  const { id } = useParams()
  const [proposal, setProposal] = useState(null)
  const [loading, setLoading] = useState(true)
  const [responding, setResponding] = useState(false)
  const { addToast } = useToast()
  const { user } = useAuth()
  const navigate = useNavigate()

  const load = async () => {
    try {
      const res = await client.get(`/proposals/${id}`)
      setProposal(res.data)
    } catch { navigate('/') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [id])

  const respond = async (isAttending) => {
    setResponding(true)
    try {
      await client.post(`/proposals/${id}/respond`, { is_attending: isAttending })
      addToast(isAttending ? '🙋 Partant !' : '❌ Pas dispo', 'success')
      load()
    } catch (err) { addToast(err.response?.data?.error || 'Erreur', 'error') }
    finally { setResponding(false) }
  }

  const closeProposal = async () => {
    if (!confirm('Fermer cette proposition maintenant ?')) return
    try {
      await client.post(`/proposals/${id}/close`)
      addToast('Proposition fermée.', 'info')
      load()
    } catch (err) { addToast(err.response?.data?.error || 'Erreur', 'error') }
  }

  const cancelProposal = async () => {
    if (!confirm('Annuler cette proposition ?')) return
    try {
      await client.delete(`/proposals/${id}`)
      addToast('Proposition annulée.', 'info')
      navigate('/')
    } catch (err) { addToast(err.response?.data?.error || 'Erreur', 'error') }
  }

  if (loading) return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl h-64 animate-pulse" />
    </div>
  )
  if (!proposal) return null

  const attending = proposal.responses?.filter((r) => r.is_attending) || []
  const notAttending = proposal.responses?.filter((r) => !r.is_attending) || []
  const noResponse = proposal.no_response || []
  const myResponse = proposal.responses?.find((r) => r.user_id === user?.id)
  const isInitiator = proposal.initiator_id === user?.id
  const statusColors = { open: 'text-emerald-400 bg-emerald-400/10', closed: 'text-[#a89f96] bg-white/5', cancelled: 'text-red-400 bg-red-400/10' }
  const statusLabels = { open: 'Ouverte', closed: 'Fermée', cancelled: 'Annulée' }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <button onClick={() => navigate('/')} className="text-[#a89f96] hover:text-[#f5f0eb] text-sm mb-6 flex items-center gap-1 transition-colors">
        ← Retour
      </button>

      {/* Header */}
      <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-6 mb-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h1 className="text-2xl font-bold text-[#f5f0eb]" style={{ fontFamily: 'Syne, sans-serif' }}>
              {proposal.restaurant?.name}
            </h1>
            <p className="text-[#a89f96] text-sm mt-1">
              Équipe : {proposal.team?.name} · Proposé par {proposal.initiator?.name}
            </p>
          </div>
          <span className={`text-xs font-semibold px-3 py-1 rounded-full flex-shrink-0 ${statusColors[proposal.status]}`}>
            {statusLabels[proposal.status]}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div>
            <p className="text-[#a89f96] text-xs uppercase tracking-wider mb-1">Déjeuner</p>
            <p className="text-[#f5f0eb]">{new Date(proposal.lunch_time).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
          </div>
          {proposal.status === 'open' && (
            <div>
              <p className="text-[#a89f96] text-xs uppercase tracking-wider mb-1">Temps restant</p>
              <Countdown deadline={proposal.response_deadline} />
            </div>
          )}
          <div>
            <p className="text-[#a89f96] text-xs uppercase tracking-wider mb-1">Partants</p>
            <p className="text-3xl font-bold text-[#f97316]">{proposal.attending_count}</p>
          </div>
        </div>

        {proposal.restaurant?.address && (
          <p className="text-[#a89f96] text-sm mt-4">📍 {proposal.restaurant.address}</p>
        )}

        {/* Actions */}
        <div className="flex gap-3 mt-5 flex-wrap">
          {proposal.status === 'open' && (
            <>
              <button
                disabled={responding}
                onClick={() => respond(true)}
                className={`px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors ${myResponse?.is_attending === true ? 'bg-[#f97316] text-white ring-2 ring-[#f97316]/50' : 'bg-[#f97316]/15 text-[#f97316] hover:bg-[#f97316]/25'}`}
              >
                🙋 Je suis partant !
              </button>
              <button
                disabled={responding}
                onClick={() => respond(false)}
                className={`px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors ${myResponse?.is_attending === false ? 'bg-white/20 text-[#f5f0eb] ring-2 ring-white/20' : 'bg-white/5 text-[#f5f0eb] hover:bg-white/10'}`}
              >
                ❌ Pas dispo
              </button>
            </>
          )}
          {isInitiator && proposal.status === 'open' && (
            <button onClick={closeProposal} className="px-5 py-2.5 rounded-xl font-semibold text-sm bg-amber-500/15 text-amber-400 hover:bg-amber-500/25 transition-colors ml-auto">
              🔒 Fermer maintenant
            </button>
          )}
          {(isInitiator) && proposal.status === 'open' && (
            <button onClick={cancelProposal} className="px-5 py-2.5 rounded-xl font-semibold text-sm bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors">
              Annuler
            </button>
          )}
        </div>
      </div>

      {/* Response sections */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <ResponseSection title="Partants" emoji="🙋" users={attending} emptyMsg="Personne pour l'instant" />
        <ResponseSection title="Pas dispos" emoji="❌" users={notAttending} emptyMsg="Personne" />
        <ResponseSection title="Sans réponse" emoji="🤷" users={noResponse} emptyMsg="Tout le monde a répondu !" />
      </div>
    </div>
  )
}
