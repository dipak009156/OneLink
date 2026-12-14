const ExperienceSection = ({ experience }) => {
  return (
    <section>
      <h2 className="text-sm font-medium text-gray-900 dark:text-slate-50 mb-3">Experience</h2>
      <div className="space-y-3">
        {experience && experience.length > 0 ? (
          experience.map(exp => (
            <div key={exp.id} className="relative overflow-hidden group bg-white dark:bg-[#0a0f1c]/60 dark:backdrop-blur-xl rounded-2xl border border-black/[0.05] dark:border-white/5 p-5 hover:-translate-y-1 hover:border-violet-300 dark:hover:border-violet-500/30 hover:shadow-xl hover:shadow-violet-500/10 transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-r from-violet-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
              <div className="relative z-10 flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-violet-50 dark:bg-violet-500/10 flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 text-violet-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0M12 12.75h.008v.008H12v-.008z"/></svg>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-900 dark:text-slate-50">{exp.role}</h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">{exp.company}</p>
                  <p className="text-xs text-violet-600 dark:text-violet-400 mt-1.5 font-medium">{exp.years}</p>
                  {exp.description && (
                    <p className="text-xs text-gray-600 dark:text-slate-300 mt-2 leading-relaxed">{exp.description}</p>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="bg-white dark:bg-[#0a0f1c]/60 dark:backdrop-blur-xl rounded-xl border border-dashed border-gray-200 dark:border-white/10 p-8 text-center">
            <p className="text-sm text-gray-500 dark:text-slate-400">No experience added yet.</p>
          </div>
        )}
      </div>
    </section>
  )
}

export default ExperienceSection