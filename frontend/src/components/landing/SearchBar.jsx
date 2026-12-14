const SearchBar = ({ value, onChange }) => {
  return (
    <div className="max-w-2xl mx-auto relative">
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="absolute left-4 top-1/2 -translate-y-1/2 text-[#737373] dark:text-slate-400">
        <circle cx="11" cy="11" r="8"/>
        <path d="m21 21-4.3-4.3"/>
      </svg>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search developers by name, username, or skill..."
        aria-label="Search developers"
        className="w-full pl-12 pr-4 py-4 text-base rounded-full border border-black/[0.08] dark:border-white/10 bg-gray-50/70 dark:bg-slate-900/80 text-gray-900 dark:text-slate-50 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-400/50 transition-all"
      />
    </div>
  )
}

export default SearchBar
