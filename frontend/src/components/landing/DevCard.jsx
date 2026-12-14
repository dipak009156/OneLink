import { Link } from 'react-router-dom'

const DevCard = ({ dev }) => {
  return (
    <Link
      to={`/u/${dev.username}`}
      className="group p-6 rounded-xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#0a0f1c]/70 dark:backdrop-blur-xl hover:border-violet-300 dark:hover:border-violet-500/40 hover:shadow-md dark:shadow-2xl dark:shadow-black/40 transition-all flex flex-col justify-between"
    >
      <div>
        <div className="flex items-start gap-4">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full ${dev.profilePicture ? 'bg-gray-100 dark:bg-slate-800' : dev.avatarColor} text-white text-sm font-semibold shadow-inner`}>
            {dev.profilePicture ? (
              <img src={dev.profilePicture} alt={dev.name} className="h-full w-full object-cover" />
            ) : (
              dev.initials
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-gray-900 dark:text-slate-50 group-hover:text-violet-600 dark:group-hover:text-violet-400 truncate">
                {dev.name}
              </h3>
              {dev.isOpenToWork && (
                <span className="shrink-0 rounded-full bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                  Open
                </span>
              )}
            </div>
            <p className="text-sm text-[#737373] dark:text-slate-400 truncate">{dev.title}</p>
          </div>
        </div>
        {dev.skills && dev.skills.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {dev.skills.map(skill => (
              <span key={skill} className="px-2.5 py-1 text-xs font-medium rounded-full bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-slate-300 border border-black/[0.04] dark:border-white/5">
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="mt-4 pt-4 border-t border-black/[0.04] dark:border-white/5 flex items-center justify-between text-sm text-[#737373] dark:text-slate-400">
        <span>{dev.repos} repos</span>
        <span className="text-emerald-600 dark:text-emerald-400 font-medium tracking-tight">LeetCode: {dev.leetcode}</span>
      </div>
    </Link>
  )
}

export default DevCard
