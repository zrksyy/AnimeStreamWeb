import { Link } from 'react-router-dom'

export function EpisodeCard({ item }) {
  return (
    <Link to={`/anime/${item.id}`} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#ff9b80]/70">
      <article className="glass interactive-glass group flex min-w-[290px] snap-start gap-3 rounded-glass-lg p-2.5 transition duration-300 hover:-translate-y-1 sm:min-w-[320px]">
        <div className="relative h-24 w-32 shrink-0 overflow-hidden rounded-glass-md bg-[#19171b]">
          <img src={item.image} alt={`${item.title} episode still`} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.06]" />
          <div className="absolute inset-0 bg-gradient-to-tr from-[#0c0d12]/65 via-transparent to-[#ff785f]/10" />
          <span className="absolute bottom-2 left-2 bg-black/65 px-1.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-white">{item.episode}</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="border border-[#ff7c64]/30 bg-[#ff7c64]/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#ffc1b5]">
              {item.status}
            </span>
            <span className="text-[10px] uppercase tracking-[0.12em] text-stone-500">{item.timeLabel || 'Just in'}</span>
          </div>
          <h3 className="truncate text-sm font-semibold text-white">{item.title}</h3>
          <p className="mt-1 text-xs text-stone-400">{item.runtime} · English subtitles</p>
        </div>
      </article>
    </Link>
  )
}
