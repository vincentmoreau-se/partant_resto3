import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'

export default function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const { addToast } = useToast()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (password.length < 6) { addToast('Mot de passe trop court (6 min)', 'error'); return }
    setLoading(true)
    try {
      await register(name, email, password)
      navigate('/')
    } catch (err) {
      addToast(err.response?.data?.error || 'Erreur lors de l\'inscription', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#0f0f0f] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <span className="text-5xl">🍽</span>
          <h1 className="mt-3 text-3xl font-bold text-[#f5f0eb]" style={{ fontFamily: 'Syne, sans-serif' }}>
            Créer un compte
          </h1>
          <p className="text-[#a89f96] mt-1 text-sm">Rejoint ton équipe pour manger ensemble</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-6 flex flex-col gap-4">
          {[
            { label: 'Prénom & Nom', type: 'text', val: name, set: setName, ph: 'Marie Dupont' },
            { label: 'Email', type: 'email', val: email, set: setEmail, ph: 'toi@exemple.fr' },
            { label: 'Mot de passe', type: 'password', val: password, set: setPassword, ph: '••••••••' },
          ].map(({ label, type, val, set, ph }) => (
            <div key={label}>
              <label className="block text-xs font-medium text-[#a89f96] uppercase tracking-wider mb-1.5">{label}</label>
              <input
                type={type}
                value={val}
                onChange={(e) => set(e.target.value)}
                required
                className="w-full px-3 py-2.5 bg-[#252525] border border-white/10 rounded-xl text-[#f5f0eb] text-sm focus:outline-none focus:border-[#f97316] transition-colors placeholder:text-[#a89f96]"
                placeholder={ph}
              />
            </div>
          ))}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-[#f97316] hover:bg-[#ea580c] text-white font-semibold rounded-xl transition-colors disabled:opacity-50 mt-1"
          >
            {loading ? 'Inscription…' : 'Créer mon compte'}
          </button>
        </form>

        <p className="text-center text-sm text-[#a89f96] mt-4">
          Déjà un compte ?{' '}
          <Link to="/login" className="text-[#f97316] hover:underline font-medium">Se connecter</Link>
        </p>
      </div>
    </div>
  )
}
