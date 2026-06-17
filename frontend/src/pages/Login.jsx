import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const { addToast } = useToast()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await login(email, password)
      navigate('/')
    } catch (err) {
      addToast(err.response?.data?.error || 'Identifiants incorrects', 'error')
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
            Partant ?
          </h1>
          <p className="text-[#a89f96] mt-1 text-sm">Connecte-toi pour voir les propositions du midi</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-6 flex flex-col gap-4">
          <div>
            <label className="block text-xs font-medium text-[#a89f96] uppercase tracking-wider mb-1.5">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3 py-2.5 bg-[#252525] border border-white/10 rounded-xl text-[#f5f0eb] text-sm focus:outline-none focus:border-[#f97316] transition-colors placeholder:text-[#a89f96]"
              placeholder="toi@exemple.fr"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#a89f96] uppercase tracking-wider mb-1.5">Mot de passe</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-3 py-2.5 bg-[#252525] border border-white/10 rounded-xl text-[#f5f0eb] text-sm focus:outline-none focus:border-[#f97316] transition-colors placeholder:text-[#a89f96]"
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-[#f97316] hover:bg-[#ea580c] text-white font-semibold rounded-xl transition-colors disabled:opacity-50 mt-1"
          >
            {loading ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>

        <p className="text-center text-sm text-[#a89f96] mt-4">
          Pas encore de compte ?{' '}
          <Link to="/register" className="text-[#f97316] hover:underline font-medium">S'inscrire</Link>
        </p>
      </div>
    </div>
  )
}
