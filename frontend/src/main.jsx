import { Component, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ClerkProvider } from '@clerk/clerk-react'
import './index.css'
import App from './App.jsx'

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-white dark:bg-[#030712] p-6 text-center">
          <div className="max-w-md rounded-2xl border border-red-200 dark:border-red-500/20 bg-red-50/40 dark:bg-red-500/5 p-6">
            <h1 className="text-lg font-semibold text-gray-900 dark:text-slate-50">Application Startup Error</h1>
            <p className="mt-2 text-sm text-red-700 dark:text-red-300 break-words">
              {this.state.error.message || 'An unexpected error occurred.'}
            </p>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppErrorBoundary>
      {publishableKey ? (
        <ClerkProvider publishableKey={publishableKey}>
          <App />
        </ClerkProvider>
      ) : (
        <div className="min-h-screen flex items-center justify-center bg-white dark:bg-[#030712] p-6 text-center">
          <div className="max-w-md rounded-2xl border border-black/[0.08] dark:border-white/10 p-6">
            <h1 className="text-lg font-semibold text-gray-900 dark:text-slate-50">Clerk Configuration Required</h1>
            <p className="mt-2 text-sm text-gray-600 dark:text-slate-400">
              Set <code className="font-mono text-xs">VITE_CLERK_PUBLISHABLE_KEY</code> in <code className="font-mono text-xs">frontend/.env</code> and restart the dev server.
            </p>
          </div>
        </div>
      )}
    </AppErrorBoundary>
  </StrictMode>
)
