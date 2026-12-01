import { Link } from 'react-router-dom'

export function GenreTile({ item }) {
  return (
    <Link
      to="/browse?tab=genre"
      className={`group flex min-h-[122px] flex-col justify-between overflow-hidden border border-white/10 bg-gradient-to-br ${item.tone} px-4 py-4 text-left transition duration-300 hover:-translate-y-1 hover:border-[#f28b70]/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9b80]/70`}
    >
      <span aria-hidden="true" className="font-display text-2xl text-white/90 transition group-hover:text-[#ffad98]">{item.icon}</span>
      <div className="flex items-end justify-between gap-3">
        <span className="text-base font-semibold text-white">{item.name}</span>
        <span aria-hidden="true" className="border border-white/10 bg-black/10 px-2 py-1 text-[9px] uppercase tracking-[0.15em] text-stone-200/80 transition group-hover:border-[#f28b70]/40 group-hover:text-white">
          →
        </span>
      </div>
    </Link>
  )
}
