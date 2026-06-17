import { useEffect, useState } from 'react'
import client from '../api/client'
import Modal from '../components/Modal'
import { useToast } from '../contexts/ToastContext'
import { useAuth } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'

function ProposalModal({ restaurant, teams, onClose, onCreated }) {
  const now = new Date()
  const defaultLunch = new Date(now); defaultLunch.setHours(12, 30, 0, 0)
  const defaultDeadline = new Date(now); defaultDeadline.setHours(11, 45, 0, 0)

  const toLocal = (d) => {
    const offset = d.getTimezoneOffset()
    return new Date(d - offset * 60000).toISOString().slice(0, 16)
  }

  const [form, setForm] = useState({
    team_id: teams[0]?.id || '',
    lunch_time: toLocal(defaultLunch),
    response_deadline: toLocal(defaultDeadline),
  })
  const [loading, setLoading] = useState(false)
  const { addToast } = useToast()

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await client.post('/proposals', {
        restaurant_id: restaurant.id,
        team_id: Number(form.team_id),
        lunch_time: new Date(form.lunch_time).toISOString(),
        response_deadline: new Date(form.response_deadline).toISOString(),
      })
      addToast('Proposition créée !', 'success')
      onCreated(res.data)
    } catch (err) { addToast(err.response?.data?.error || 'Erreur', 'error') }
    finally { setLoading(false) }
  }

  return (
    <Modal title={`Proposer « ${restaurant.name} »`} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div>
          <label className="block text-xs font-medium text-[#a89f96] uppercase tracking-wider mb-1.5">Équipe</label>
          <select
            value={form.team_id}
            onChange={(e) => setForm({ ...form, team_id: e.target.value })}
            required
            className="w-full px-3 py-2.5 bg-[#252525] border border-white/10 rounded-xl text-[#f5f0eb] text-sm focus:outline-none focus:border-[#f97316]"
          >
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        {[
          { label: 'Heure du déjeuner', field: 'lunch_time' },
          { label: 'Deadline de réponse', field: 'response_deadline' },
        ].map(({ label, field }) => (
          <div key={field}>
            <label className="block text-xs font-medium text-[#a89f96] uppercase tracking-wider mb-1.5">{label}</label>
            <input
              type="datetime-local"
              value={form[field]}
              onChange={(e) => setForm({ ...form, [field]: e.target.value })}
              required
              className="w-full px-3 py-2.5 bg-[#252525] border border-white/10 rounded-xl text-[#f5f0eb] text-sm focus:outline-none focus:border-[#f97316]"
            />
          </div>
        ))}
        <button type="submit" disabled={loading || !teams.length} className="py-2.5 bg-[#f97316] hover:bg-[#ea580c] text-white font-semibold rounded-xl transition-colors disabled:opacity-50">
          {teams.length === 0 ? 'Rejoins une équipe d\'abord' : 'Envoyer la proposition'}
        </button>
      </form>
    </Modal>
  )
}

function RestaurantCard({ resto, myId, onEdit, onDelete, onPropose }) {
  return (
    <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-5 hover:border-[#f97316]/30 transition-all flex flex-col">
      <div className="flex items-start justify-between gap-2 mb-3">
        <h3 className="font-semibold text-[#f5f0eb] leading-tight" style={{ fontFamily: 'Syne, sans-serif' }}>{resto.name}</h3>
        {resto.created_by === myId && (
          <div className="flex gap-1 flex-shrink-0">
            <button onClick={() => onEdit(resto)} className="text-xs p-1.5 rounded-lg text-[#a89f96] hover:text-[#f5f0eb] hover:bg-white/5 transition-colors">✏️</button>
            <button onClick={() => onDelete(resto)} className="text-xs p-1.5 rounded-lg text-[#a89f96] hover:text-red-400 hover:bg-red-500/10 transition-colors">🗑</button>
          </div>
        )}
      </div>
      {resto.address && <p className="text-[#a89f96] text-sm mb-1">📍 {resto.address}</p>}
      {resto.phone && <p className="text-[#a89f96] text-sm mb-1">📞 {resto.phone}</p>}
      {resto.reservation_link && (
        <a href={resto.reservation_link} target="_blank" rel="noreferrer" className="text-[#f97316] text-sm hover:underline mb-1 truncate">
          🔗 Réserver
        </a>
      )}
      <p className="text-xs text-[#a89f96] mt-auto pt-2">par {resto.creator_name}</p>
      <button
        onClick={() => onPropose(resto)}
        className="mt-3 w-full py-2 bg-[#f97316]/15 hover:bg-[#f97316]/25 text-[#f97316] font-semibold text-sm rounded-xl transition-colors"
      >
        🍽 Proposer pour midi
      </button>
    </div>
  )
}

export default function Restaurants() {
  const [restos, setRestos] = useState([])
  const [teams, setTeams] = useState([])
  const [showAdd, setShowAdd] = useState(false)
  const [editResto, setEditResto] = useState(null)
  const [proposeResto, setProposeResto] = useState(null)
  const [form, setForm] = useState({ name: '', address: '', phone: '', reservation_link: '' })
  const [loading, setLoading] = useState(false)
  const { addToast } = useToast()
  const { user } = useAuth()
  const navigate = useNavigate()

  const loadRestos = async () => {
    const res = await client.get('/restaurants')
    setRestos(res.data)
  }
  useEffect(() => {
    loadRestos()
    client.get('/teams').then((r) => setTeams(r.data))
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (editResto) {
        await client.put(`/restaurants/${editResto.id}`, form)
        addToast('Restaurant modifié.', 'success')
        setEditResto(null)
      } else {
        await client.post('/restaurants', form)
        addToast('Restaurant ajouté !', 'success')
        setShowAdd(false)
      }
      setForm({ name: '', address: '', phone: '', reservation_link: '' })
      loadRestos()
    } catch (err) { addToast(err.response?.data?.error || 'Erreur', 'error') }
    finally { setLoading(false) }
  }

  const deleteResto = async (resto) => {
    if (!confirm(`Supprimer « ${resto.name} » ?`)) return
    try {
      await client.delete(`/restaurants/${resto.id}`)
      addToast('Restaurant supprimé.', 'info')
      loadRestos()
    } catch (err) { addToast(err.response?.data?.error || 'Erreur', 'error') }
  }

  const openEdit = (resto) => {
    setForm({ name: resto.name, address: resto.address, phone: resto.phone, reservation_link: resto.reservation_link })
    setEditResto(resto)
  }

  const fields = [
    { label: 'Nom *', field: 'name', ph: 'Le Petit Bistrot', required: true },
    { label: 'Adresse', field: 'address', ph: '12 rue de la Paix, Paris' },
    { label: 'Téléphone', field: 'phone', ph: '01 23 45 67 89' },
    { label: 'Lien réservation', field: 'reservation_link', ph: 'https://...' },
  ]

  const RestaurantForm = ({ onClose, title }) => (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {fields.map(({ label, field, ph, required }) => (
          <div key={field}>
            <label className="block text-xs font-medium text-[#a89f96] uppercase tracking-wider mb-1.5">{label}</label>
            <input
              value={form[field]}
              onChange={(e) => setForm({ ...form, [field]: e.target.value })}
              required={required}
              className="w-full px-3 py-2.5 bg-[#252525] border border-white/10 rounded-xl text-[#f5f0eb] text-sm focus:outline-none focus:border-[#f97316] transition-colors"
              placeholder={ph}
            />
          </div>
        ))}
        <button type="submit" disabled={loading} className="py-2.5 bg-[#f97316] hover:bg-[#ea580c] text-white font-semibold rounded-xl transition-colors disabled:opacity-50">
          {loading ? 'Enregistrement…' : 'Sauvegarder'}
        </button>
      </form>
    </Modal>
  )

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[#f5f0eb]" style={{ fontFamily: 'Syne, sans-serif' }}>Restaurants</h1>
          <p className="text-[#a89f96] mt-1">Tous les spots connus de l'équipe</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="px-4 py-2 text-sm rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white font-semibold transition-colors">
          + Ajouter
        </button>
      </div>

      {restos.length === 0 ? (
        <div className="text-center py-20">
          <span className="text-6xl">🍜</span>
          <p className="text-[#a89f96] mt-4">Aucun restaurant encore. Sois le premier à en ajouter un !</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {restos.map((r) => (
            <RestaurantCard
              key={r.id}
              resto={r}
              myId={user?.id}
              onEdit={openEdit}
              onDelete={deleteResto}
              onPropose={(resto) => setProposeResto(resto)}
            />
          ))}
        </div>
      )}

      {showAdd && <RestaurantForm title="Ajouter un restaurant" onClose={() => setShowAdd(false)} />}
      {editResto && <RestaurantForm title={`Modifier « ${editResto.name} »`} onClose={() => setEditResto(null)} />}
      {proposeResto && (
        <ProposalModal
          restaurant={proposeResto}
          teams={teams}
          onClose={() => setProposeResto(null)}
          onCreated={(p) => { setProposeResto(null); navigate(`/proposals/${p.id}`) }}
        />
      )}
    </div>
  )
}
