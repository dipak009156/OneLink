import { Link } from 'react-router-dom'

const Footer = () => {
  return (
    <footer className="border-t border-black/[0.04] dark:border-white/5 px-6 py-12 md:px-12 lg:px-20 mt-20">
      <div className="flex flex-col items-center justify-between gap-8 md:flex-row">
        <div className="flex flex-col items-center gap-2 md:items-start">
          <Link to="/" className="text-lg font-bold text-gray-900 dark:text-slate-50">oneLink</Link>
          <p className="text-sm text-[#737373] dark:text-slate-400">Your developer identity, unified.</p>
        </div>
        <div className="flex gap-6 text-sm text-[#737373] dark:text-slate-400">
          <Link to="/explore" className="hover:text-[#0a0a0a] dark:hover:text-white transition-colors">Explore</Link>
          <Link to="/demo" className="hover:text-[#0a0a0a] dark:hover:text-white transition-colors">Demo Profile</Link>
          <Link to="/dashboard" className="hover:text-[#0a0a0a] dark:hover:text-white transition-colors">Dashboard</Link>
        </div>
      </div>
      <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-black/[0.04] dark:border-white/5 pt-8 md:flex-row">
        <p className="text-xs text-[#737373] dark:text-slate-400 opacity-75">© {new Date().getFullYear()} oneLink. All rights reserved.</p>
      </div>
    </footer>
  )
}

export default Footer
