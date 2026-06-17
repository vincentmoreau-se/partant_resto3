import { useEffect, useState } from 'react'
import client from '../api/client'
import ProposalCard from '../components/ProposalCard'

export default function Dashboard() {
  const [proposals, setProposals] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    try {
      const res = await client.get('/proposals?status=open')
      setProposals(res.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#f5f0eb]" style={{ fontFamily: 'Syne, sans-serif' }}>
          C'est l'heure du midi 🕛
        </h1>
        <p className="text-[#a89f96] mt-1">Propositions ouvertes, triées par deadline</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-[#1a1a1a] border border-white/10 rounded-2xl h-44 animate-pulse" />
          ))}
        </div>
      ) : proposals.length === 0 ? (
        <div className="text-center py-20">
          <span className="text-6xl">😴</span>
          <p className="text-[#a89f96] mt-4 text-lg">Aucune proposition ouverte pour l'instant.</p>
          <p className="text-[#a89f96] text-sm mt-1">Va dans <a href="/restaurants" className="text-[#f97316] hover:underline">Restaurants</a> pour en créer une !</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {proposals.map((p) => (
            <ProposalCard key={p.id} proposal={p} onRespond={load} />
          ))}
        </div>
      )}
    </div>
  )
}
