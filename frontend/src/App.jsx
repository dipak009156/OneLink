import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom'
import { useAuth, useUser } from '@clerk/clerk-react'
import api, { setAuthTokenProvider } from './utils/api'
import { ThemeProvider } from './context/ThemeContext'

import Landing from './pages/Landing'
import Explore from './pages/Explore'
import Dashboard from './pages/Dashboard'
import PublicProfile from './pages/PublicProfile'
import DemoProfile from './pages/DemoProfile'
import Navbar from './components/layout/Navbar'

const ProtectedRoute = ({ children }) => {
  const { isSignedIn, isLoaded, getToken } = useAuth()
  const { user } = useUser()

  const userId = user?.id
  const userUsername = user?.username
  const userEmail = user?.primaryEmailAddress?.emailAddress
  const userFullName = user?.fullName
  const userImageUrl = user?.imageUrl

  useEffect(() => {
    setAuthTokenProvider(getToken)
    return () => setAuthTokenProvider(null)
  }, [getToken])

  useEffect(() => {
    if (!isSignedIn || !userId) return
    let cancelled = false

    const sync = async () => {
      try {
        const token = await getToken()
        if (!token || cancelled) return

        const email = userEmail || `${userId}@onelink.local`
        const fallbackUsername = userUsername || email.split('@')[0]

        await api.post('/api/users/sync', {
          username: fallbackUsername,
          email,
          name: userFullName || fallbackUsername,
          profilePicture: userImageUrl || '',
        })
      } catch (err) {
        console.error('User sync failed:', err)
      }
    }

    sync()
    return () => { cancelled = true }
  }, [isSignedIn, userId, userUsername, userEmail, userFullName, userImageUrl, getToken])

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-[#030712]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent" />
      </div>
    )
  }

  if (!isSignedIn) return <Navigate to="/" replace />

  return children
}

const NotFound = () => (
  <div className="min-h-screen bg-white dark:bg-[#030712] flex flex-col">
    <Navbar />
    <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
      <p className="text-sm font-semibold text-violet-600 dark:text-violet-400">404</p>
      <h1 className="mt-2 text-3xl font-bold text-gray-900 dark:text-slate-50">Page not found</h1>
      <p className="mt-2 text-sm text-gray-500 dark:text-slate-400 max-w-md">
        The page you are looking for does not exist or may have moved.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          to="/"
          className="rounded-lg bg-gradient-to-r from-violet-600 to-purple-600 px-5 py-2.5 text-sm font-medium text-white hover:from-violet-700 hover:to-purple-700"
        >
          Go Home
        </Link>
        <Link
          to="/explore"
          className="rounded-lg border border-black/[0.08] dark:border-white/10 px-5 py-2.5 text-sm font-medium text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-white/5"
        >
          Explore Developers
        </Link>
      </div>
    </div>
  </div>
)

const App = () => {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/demo" element={<DemoProfile />} />
          <Route path="/u/:username" element={<PublicProfile />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}

export default App
