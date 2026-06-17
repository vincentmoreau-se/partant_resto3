import { useEffect, useState } from 'react'
import client from '../api/client'
import Modal from '../components/Modal'
import { useToast } from '../contexts/ToastContext'
import { useAuth } from '../contexts/AuthContext'

function TeamCard({ team, onLeave, onDelete, onRename, onOpenMembers }) {
  return (
    <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-5">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <h3 className="font-semibold text-[#f5f0eb]" style={{ fontFamily: 'Syne, sans-serif' }}>{team.name}</h3>
          {team.description && <p className="text-[#a89f96] text-sm mt-0.5 line-clamp-2">{team.description}</p>}
        </div>
        <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${team.role === 'admin' ? 'bg-[#f97316]/15 text-[#f97316]' : 'bg-white/5 text-[#a89f96]'}`}>
          {team.role === 'admin' ? 'Admin' : 'Membre'}
        </span>
      </div>
      <p className="text-[#a89f96] text-xs mb-4">{team.member_count} membre{team.member_count > 1 ? 's' : ''}</p>
      <div className="flex gap-2 flex-wrap">
        <button onClick={() => onOpenMembers(team)} className="text-xs px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[#f5f0eb] transition-colors">
          👥 Membres
        </button>
        {team.role === 'admin' && (
          <>
            <button onClick={() => onRename(team)} className="text-xs px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[#f5f0eb] transition-colors">
              ✏️ Renommer
            </button>
            <button onClick={() => onDelete(team)} className="text-xs px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors">
              🗑 Supprimer
            </button>
          </>
        )}
        <button onClick={() => onLeave(team)} className="text-xs px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[#a89f96] transition-colors ml-auto">
          Quitter
        </button>
      </div>
    </div>
  )
}

export default function Teams() {
  const [teams, setTeams] = useState([])
  const [members, setMembers] = useState([])
  const [showCreate, setShowCreate] = useState(false)
  const [showJoin, setShowJoin] = useState(false)
  const [showMembers, setShowMembers] = useState(null)
  const [showRename, setShowRename] = useState(null)
  const [form, setForm] = useState({ name: '', description: '' })
  const [joinId, setJoinId] = useState('')
  const [renameVal, setRenameVal] = useState('')
  const [loading, setLoading] = useState(false)
  const { addToast } = useToast()
  const { user } = useAuth()

  const load = async () => {
    const res = await client.get('/teams')
    setTeams(res.data)
  }
  useEffect(() => { load() }, [])

  const createTeam = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await client.post('/teams', form)
      addToast('Équipe créée !', 'success')
      setShowCreate(false)
      setForm({ name: '', description: '' })
      load()
    } catch (err) { addToast(err.response?.data?.error || 'Erreur', 'error') }
    finally { setLoading(false) }
  }

  const joinTeam = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await client.post(`/teams/${joinId}/join`)
      addToast('Équipe rejointe !', 'success')
      setShowJoin(false)
      setJoinId('')
      load()
    } catch (err) { addToast(err.response?.data?.error || 'Erreur', 'error') }
    finally { setLoading(false) }
  }

  const leaveTeam = async (team) => {
    if (!confirm(`Quitter « ${team.name} » ?`)) return
    try {
      await client.post(`/teams/${team.id}/leave`)
      addToast('Tu as quitté l\'équipe.', 'info')
      load()
    } catch (err) { addToast(err.response?.data?.error || 'Erreur', 'error') }
  }

  const deleteTeam = async (team) => {
    if (!confirm(`Supprimer « ${team.name} » ? Cette action est irréversible.`)) return
    try {
      await client.delete(`/teams/${team.id}`)
      addToast('Équipe supprimée.', 'info')
      load()
    } catch (err) { addToast(err.response?.data?.error || 'Erreur', 'error') }
  }

  const openMembers = async (team) => {
    const res = await client.get(`/teams/${team.id}/members`)
    setMembers(res.data)
    setShowMembers(team)
  }

  const kickMember = async (memberId) => {
    if (!confirm('Expulser ce membre ?')) return
    try {
      await client.delete(`/teams/${showMembers.id}/members/${memberId}`)
      addToast('Membre expulsé.', 'info')
      openMembers(showMembers)
      load()
    } catch (err) { addToast(err.response?.data?.error || 'Erreur', 'error') }
  }

  const renameTeam = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await client.put(`/teams/${showRename.id}`, { name: renameVal })
      addToast('Équipe renommée.', 'success')
      setShowRename(null)
      load()
    } catch (err) { addToast(err.response?.data?.error || 'Erreur', 'error') }
    finally { setLoading(false) }
  }

  const curTeam = teams.find((t) => t.id === showMembers?.id)

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[#f5f0eb]" style={{ fontFamily: 'Syne, sans-serif' }}>Équipes</h1>
          <p className="text-[#a89f96] mt-1">Tes groupes de collègues du midi</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowJoin(true)} className="px-4 py-2 text-sm rounded-xl bg-white/5 hover:bg-white/10 text-[#f5f0eb] border border-white/10 transition-colors">
            Rejoindre
          </button>
          <button onClick={() => setShowCreate(true)} className="px-4 py-2 text-sm rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white font-semibold transition-colors">
            + Créer
          </button>
        </div>
      </div>

      {teams.length === 0 ? (
        <div className="text-center py-20">
          <span className="text-6xl">👥</span>
          <p className="text-[#a89f96] mt-4">Tu n'as pas encore d'équipe. Crée-en une ou rejoins-en une !</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {teams.map((t) => (
            <TeamCard
              key={t.id}
              team={t}
              onLeave={leaveTeam}
              onDelete={deleteTeam}
              onRename={(team) => { setShowRename(team); setRenameVal(team.name) }}
              onOpenMembers={openMembers}
            />
          ))}
        </div>
      )}

      {showCreate && (
        <Modal title="Créer une équipe" onClose={() => setShowCreate(false)}>
          <form onSubmit={createTeam} className="flex flex-col gap-4">
            <div>
              <label className="block text-xs font-medium text-[#a89f96] uppercase tracking-wider mb-1.5">Nom *</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                className="w-full px-3 py-2.5 bg-[#252525] border border-white/10 rounded-xl text-[#f5f0eb] text-sm focus:outline-none focus:border-[#f97316] transition-colors"
                placeholder="Les Gourmands du 3ème"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#a89f96] uppercase tracking-wider mb-1.5">Description</label>
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2.5 bg-[#252525] border border-white/10 rounded-xl text-[#f5f0eb] text-sm focus:outline-none focus:border-[#f97316] transition-colors"
                placeholder="Les collègues du bureau 301"
              />
            </div>
            <button type="submit" disabled={loading} className="py-2.5 bg-[#f97316] hover:bg-[#ea580c] text-white font-semibold rounded-xl transition-colors disabled:opacity-50">
              Créer
            </button>
          </form>
        </Modal>
      )}

      {showJoin && (
        <Modal title="Rejoindre une équipe" onClose={() => setShowJoin(false)}>
          <form onSubmit={joinTeam} className="flex flex-col gap-4">
            <div>
              <label className="block text-xs font-medium text-[#a89f96] uppercase tracking-wider mb-1.5">ID de l'équipe</label>
              <input
                type="number"
                value={joinId}
                onChange={(e) => setJoinId(e.target.value)}
                required
                className="w-full px-3 py-2.5 bg-[#252525] border border-white/10 rounded-xl text-[#f5f0eb] text-sm focus:outline-none focus:border-[#f97316] transition-colors"
                placeholder="42"
              />
              <p className="text-xs text-[#a89f96] mt-1">Demande l'ID à l'admin de l'équipe.</p>
            </div>
            <button type="submit" disabled={loading} className="py-2.5 bg-[#f97316] hover:bg-[#ea580c] text-white font-semibold rounded-xl transition-colors disabled:opacity-50">
              Rejoindre
            </button>
          </form>
        </Modal>
      )}

      {showMembers && (
        <Modal title={`Membres — ${showMembers.name}`} onClose={() => setShowMembers(null)}>
          <div className="flex flex-col gap-2">
            {members.map((m) => (
              <div key={m.user_id} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                <div>
                  <p className="text-sm font-medium text-[#f5f0eb]">{m.user?.name}</p>
                  <p className="text-xs text-[#a89f96]">{m.user?.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${m.role === 'admin' ? 'bg-[#f97316]/15 text-[#f97316]' : 'bg-white/5 text-[#a89f96]'}`}>
                    {m.role}
                  </span>
                  {curTeam?.role === 'admin' && m.user_id !== user?.id && (
                    <button onClick={() => kickMember(m.user_id)} className="text-xs text-red-400 hover:text-red-300 transition-colors">
                      Expulser
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-[#a89f96] mt-4">ID de l'équipe : <span className="font-mono text-[#f97316]">{showMembers.id}</span></p>
        </Modal>
      )}

      {showRename && (
        <Modal title="Renommer l'équipe" onClose={() => setShowRename(null)}>
          <form onSubmit={renameTeam} className="flex flex-col gap-4">
            <input
              value={renameVal}
              onChange={(e) => setRenameVal(e.target.value)}
              required
              className="w-full px-3 py-2.5 bg-[#252525] border border-white/10 rounded-xl text-[#f5f0eb] text-sm focus:outline-none focus:border-[#f97316] transition-colors"
            />
            <button type="submit" disabled={loading} className="py-2.5 bg-[#f97316] hover:bg-[#ea580c] text-white font-semibold rounded-xl transition-colors disabled:opacity-50">
              Sauvegarder
            </button>
          </form>
        </Modal>
      )}
    </div>
  )
}
