import { Link } from 'react-router-dom'

export function SectionHeader({ eyebrow, title, action = 'Lihat semua', actionHref = '/browse' }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
      <div>
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#ff9d7d]">{eyebrow}</p>
        <h2 className="font-display text-2xl tracking-[-0.035em] text-white sm:text-3xl">{title}</h2>
      </div>
      <Link
        to={actionHref}
        className="shrink-0 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-stone-200 transition hover:border-[#f28b70]/45 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]/70"
      >
        {action}
      </Link>
    </div>
  )
}
