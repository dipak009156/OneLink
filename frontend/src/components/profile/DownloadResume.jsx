import { useState } from 'react'
import api, { API_BASE_URL } from '../../utils/api'

const DownloadResume = ({ username }) => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleDownload = async () => {
    try {
      setLoading(true)
      setError('')
      const response = await api.get(`/api/resume/download/${encodeURIComponent(username)}`, {
        responseType: 'blob',
      })
      const blob = new Blob([response.data], { type: 'application/pdf' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${username}_resume.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Download failed:', err)
      setError('Resume PDF unavailable — use Preview HTML instead.')
      setTimeout(() => setError(''), 4000)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2">
      {error && (
        <div className="rounded-xl border border-red-200 dark:border-red-500/30 bg-white dark:bg-[#0a0f1c] px-4 py-2 text-xs font-medium text-red-600 dark:text-red-400 shadow-lg">
          {error}
        </div>
      )}
      <div className="flex items-center gap-2">
        <a
          href={`${API_BASE_URL}/api/resume/preview/${encodeURIComponent(username)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-3 text-xs font-semibold text-gray-700 dark:text-slate-200 bg-white/95 dark:bg-[#0a0f1c]/95 backdrop-blur border border-black/[0.08] dark:border-white/10 rounded-full shadow-lg hover:scale-105 transition-all"
        >
          Preview Resume
        </a>
        <button
          onClick={handleDownload}
          disabled={loading}
          className="flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-gradient-to-r from-violet-600 to-indigo-600 rounded-full shadow-2xl hover:scale-105 active:scale-95 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Generating...
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"/>
              </svg>
              Download Resume
            </>
          )}
        </button>
      </div>
    </div>
  )
}

export default DownloadResume
