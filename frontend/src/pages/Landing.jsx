import { useState, useEffect, useCallback } from 'react'
import { ArrowRight, Loader2, SearchX, AlertCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import Hero from '../components/landing/Hero'
import SearchBar from '../components/landing/SearchBar'
import FilterChips from '../components/landing/FilterChips'
import DevCard from '../components/landing/DevCard'
import api from '../utils/api'

const Landing = () => {
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('All')
  const [devs, setDevs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchDevs = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const res = await api.get('/api/users/explore?limit=6')
      setDevs(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      console.error('Failed to fetch devs:', err)
      setError('Unable to load featured developers right now.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDevs()
  }, [fetchDevs])

  const filtered = devs.filter(dev => {
    const q = search.trim().toLowerCase()
    const matchesSearch = !q ||
      dev.name.toLowerCase().includes(q) ||
      dev.username.toLowerCase().includes(q) ||
      (dev.title || '').toLowerCase().includes(q) ||
      (dev.skills || []).some(s => s.toLowerCase().includes(q))

    const matchesFilter = activeFilter === 'All' ||
      (dev.skills || []).some(s => s.toLowerCase() === activeFilter.toLowerCase())

    return matchesSearch && matchesFilter
  })

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 px-6 md:px-12 lg:px-20">
        <Hero />
        <section className="py-12 md:py-16">
          <SearchBar value={search} onChange={setSearch} />
          <FilterChips active={activeFilter} onSelect={setActiveFilter} />

          <div className="mt-12">
            {loading ? (
              <div className="flex justify-center items-center py-10">
                <Loader2 className="animate-spin text-violet-600 dark:text-violet-400" size={32} />
              </div>
            ) : error ? (
              <div className="max-w-md mx-auto rounded-2xl border border-red-200 dark:border-red-500/20 bg-red-50/50 dark:bg-red-500/5 p-6 text-center">
                <AlertCircle className="mx-auto text-red-500 mb-2" size={28} />
                <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
                <button
                  onClick={fetchDevs}
                  className="mt-4 rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-700 transition-colors"
                >
                  Retry
                </button>
              </div>
            ) : filtered.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map(dev => (
                  <DevCard key={dev.username} dev={dev} />
                ))}
              </div>
            ) : (
              <div className="max-w-lg mx-auto rounded-2xl border border-dashed border-gray-200 dark:border-white/10 p-10 text-center">
                <SearchX className="mx-auto text-gray-400 dark:text-slate-500 mb-3" size={32} />
                <p className="text-sm font-medium text-gray-900 dark:text-slate-50">
                  {devs.length === 0 ? 'No developer profiles published yet' : 'No matching developers'}
                </p>
                <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                  {devs.length === 0
                    ? 'Check out the interactive demo profile or create your own oneLink.'
                    : 'Try another search term or reset your active filter.'}
                </p>
                <div className="mt-4 flex justify-center gap-3">
                  {(search || activeFilter !== 'All') && (
                    <button
                      onClick={() => { setSearch(''); setActiveFilter('All') }}
                      className="rounded-lg border border-black/[0.08] dark:border-white/10 px-4 py-2 text-xs font-medium text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-white/5"
                    >
                      Clear filters
                    </button>
                  )}
                  <Link
                    to="/demo"
                    className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-700"
                  >
                    View Demo Profile
                  </Link>
                </div>
              </div>
            )}
          </div>

          <div className="mt-10 text-center">
            <Link
              to="/explore"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-md hover:from-violet-700 hover:to-purple-700 transition-colors"
            >
              Explore All Developers
              <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}

export default Landing
