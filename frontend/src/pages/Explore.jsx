import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Loader2, SearchX, AlertCircle } from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import SearchBar from '../components/landing/SearchBar'
import FilterChips from '../components/landing/FilterChips'
import DevCard from '../components/landing/DevCard'
import { FILTER_CHIPS } from '../constants'
import api from '../utils/api'

const Explore = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const queryParam = searchParams.get('q') || ''

  const [search, setSearch] = useState(queryParam)
  const [activeFilter, setActiveFilter] = useState(() => {
    const match = FILTER_CHIPS.find(c => c.toLowerCase() === queryParam.toLowerCase())
    return match || 'All'
  })
  const [devs, setDevs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setSearch(queryParam)
    const match = FILTER_CHIPS.find(c => c.toLowerCase() === queryParam.toLowerCase())
    setActiveFilter(match || 'All')
  }, [queryParam])

  const fetchDevs = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const res = await api.get('/api/users/explore', { params: { q: queryParam } })
      setDevs(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      console.error('Failed to fetch devs:', err)
      setError('Failed to load developers. Please check your connection and retry.')
    } finally {
      setLoading(false)
    }
  }, [queryParam])

  useEffect(() => {
    fetchDevs()
  }, [fetchDevs])

  useEffect(() => {
    const handler = setTimeout(() => {
      const trimmed = search.trim()
      if (trimmed !== queryParam) {
        if (trimmed) {
          setSearchParams({ q: trimmed })
        } else {
          setSearchParams({})
        }
      }
    }, 350)
    return () => clearTimeout(handler)
  }, [search, queryParam, setSearchParams])

  const handleChipSelect = (filter) => {
    setActiveFilter(filter)
    if (filter === 'All') {
      setSearch('')
      setSearchParams({})
    } else {
      setSearch(filter)
      setSearchParams({ q: filter })
    }
  }

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-[#030712]">
      <Navbar />

      <main className="relative flex-1 px-6 md:px-12 lg:px-20 py-12 md:py-16 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-96 bg-violet-100/30 dark:bg-violet-500/10 blur-[120px] -z-10 rounded-full" />

        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4 bg-gradient-to-r from-violet-600 to-indigo-600 dark:from-violet-400 dark:to-indigo-400 bg-clip-text text-transparent">
            Discover Developers
          </h1>
          <p className="text-[#737373] dark:text-slate-400 text-lg max-w-2xl mx-auto">
            Find top talent, explore stunning portfolios, and connect with creative developers.
          </p>
        </div>

        <div className="max-w-4xl mx-auto mb-12 space-y-6">
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-violet-400 to-indigo-400 rounded-full blur opacity-20 group-hover:opacity-30 transition-opacity pointer-events-none" />
            <SearchBar value={search} onChange={setSearch} />
          </div>
          <FilterChips active={activeFilter} onSelect={handleChipSelect} />
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="animate-spin text-violet-600 dark:text-violet-400" size={32} />
          </div>
        ) : error ? (
          <div className="max-w-md mx-auto rounded-2xl border border-red-200 dark:border-red-500/20 bg-red-50/50 dark:bg-red-500/5 p-8 text-center">
            <AlertCircle className="mx-auto text-red-500 mb-3" size={32} />
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            <button
              onClick={fetchDevs}
              className="mt-4 px-6 py-2.5 text-sm font-medium bg-violet-600 text-white rounded-xl hover:bg-violet-700 transition-colors"
            >
              Retry
            </button>
          </div>
        ) : devs.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 max-w-7xl mx-auto">
            {devs.map(dev => (
              <DevCard key={dev.username} dev={dev} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center border border-black/[0.05] dark:border-white/10 rounded-3xl bg-white/50 dark:bg-[#0a0f1c]/60 backdrop-blur-sm shadow-sm max-w-2xl mx-auto">
            <div className="p-4 bg-gray-50 dark:bg-slate-800/50 rounded-2xl mb-6">
              <SearchX size={48} className="text-gray-300 dark:text-slate-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-slate-50 mb-2">No developers found</h3>
            <p className="text-[#737373] dark:text-slate-400 max-w-sm mb-8">
              We couldn't find anyone matching your current search. Try a different skill, username, or clear your filters.
            </p>
            <button
              onClick={() => handleChipSelect('All')}
              className="px-8 py-3 font-semibold bg-violet-600 text-white rounded-xl hover:bg-violet-700 shadow-lg shadow-violet-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              Clear all filters
            </button>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}

export default Explore
