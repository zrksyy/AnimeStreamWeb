import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import fallbackArt from '../assets/hero-nocturne.svg'
import { readLibrary, setWatchlistStatus, subscribeLibrary } from '../services/userLibrary'

const statusLabels = { planned: 'Ingin ditonton', watching: 'Sedang ditonton', completed: 'Selesai' }
const filters = [['all', 'Semua'], ...Object.entries(statusLabels)]

function detailLink(item) {
  return item.provider === 'anilist' ? `/anime/${encodeURIComponent(item.id)}` : `/provider/${item.provider}/anime/${encodeURIComponent(item.id)}`
}

function resumeLink(progress) {
  if (progress.provider === 'otakudesu' && progress.episodeId) {
    return `${detailLink(progress)}/episode/${progress.episode}?episodeId=${encodeURIComponent(progress.episodeId)}`
  }
  return `/watch/${encodeURIComponent(progress.id)}/${progress.episode}`
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

export function WatchlistPage() {
  const [library, setLibrary] = useState(readLibrary)
  const [filter, setFilter] = useState('all')

  useEffect(() => subscribeLibrary(() => setLibrary(readLibrary())), [])

  const counts = Object.fromEntries(filters.map(([key]) => [key, key === 'all' ? library.watchlist.length : library.watchlist.filter((item) => item.status === key).length]))
  const items = library.watchlist.filter((item) => filter === 'all' || item.status === filter)
  const progressByKey = new Map(library.progress.map((item) => [item.key, item]))
  const progressing = library.watchlist.filter((item) => progressByKey.has(item.key)).length

  return (
    <main className="mx-auto min-h-[70vh] max-w-[1600px] px-4 pb-16 pt-8 sm:px-8 sm:pt-12 lg:px-12">
      <header className="relative mb-8 overflow-hidden rounded-glass-xl border border-white/[0.07] bg-[radial-gradient(ellipse_at_85%_20%,rgba(242,139,112,.12),transparent_44%),linear-gradient(115deg,rgba(255,255,255,.035),rgba(255,255,255,.008))] px-5 py-7 sm:px-8 sm:py-9">
        <div className="relative z-10 max-w-2xl">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#f5a58c]">Koleksi pribadi <span aria-hidden="true">·</span> Tersimpan di perangkat ini</p>
          <h1 className="font-display text-4xl tracking-[-0.045em] text-white sm:text-5xl">Watchlist<span className="text-[#f28b70]">.</span></h1>
          <p className="mt-3 max-w-lg text-sm leading-6 text-stone-300">Semua cerita yang ingin kamu ikuti, sedang kamu tonton, atau sudah kamu tamatkan.</p>
        </div>
        <div className="relative z-10 mt-6 flex flex-wrap gap-x-7 gap-y-3 border-t border-white/[0.08] pt-5 sm:mt-7 sm:max-w-md">
          <p className="text-xs text-stone-400"><strong className="mr-1.5 font-display text-xl font-medium text-white">{library.watchlist.length}</strong> anime tersimpan</p>
          <p className="text-xs text-stone-400"><strong className="mr-1.5 font-display text-xl font-medium text-white">{progressing}</strong> punya progres</p>
        </div>
        <span aria-hidden="true" className="pointer-events-none absolute -right-3 -top-10 select-none font-display text-[13rem] leading-none text-white/[0.018]">夜</span>
      </header>

      <section aria-label="Daftar anime tersimpan">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.25em] text-stone-500">Perpustakaan</p>
            <h2 className="mt-1 font-display text-2xl tracking-[-0.035em] text-white">Koleksimu <span className="text-sm font-normal text-stone-500">({items.length})</span></h2>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter watchlist">
            {filters.map(([value, label]) => (
              <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)} className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-[11px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70] ${filter === value ? 'border-[#f28b70]/55 bg-[#f28b70]/[0.12] text-[#ffc0ae]' : 'border-white/[0.09] bg-white/[0.025] text-stone-400 hover:border-white/20 hover:text-white'}`}>
                {label}<span className={`text-[10px] tabular-nums ${filter === value ? 'text-[#f5a58c]' : 'text-stone-600'}`}>{counts[value]}</span>
              </button>
            ))}
          </div>
        </div>

        {items.length === 0 ? (
          <div className="relative overflow-hidden rounded-glass-xl border border-white/[0.08] bg-[linear-gradient(135deg,rgba(255,255,255,.035),rgba(255,255,255,.008))] px-5 py-12 text-center sm:py-16">
            <span aria-hidden="true" className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#f28b70]/20 bg-[#f28b70]/[0.07] font-display text-2xl text-[#f5a58c]">{library.watchlist.length ? '!' : '*'}</span>
            <h3 className="mt-5 font-display text-xl text-white">{library.watchlist.length ? 'Belum ada di kategori ini' : 'Mulai kumpulkan ceritamu'}</h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-stone-400">{library.watchlist.length ? 'Coba pilih status lain untuk melihat anime tersimpan.' : 'Simpan anime yang menarik perhatianmu. Daftarnya akan muncul di sini.'}</p>
            {!library.watchlist.length && <Link to="/browse" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-[#f28b70] px-5 text-xs font-semibold uppercase tracking-[0.13em] text-[#1b0d09] transition hover:bg-[#ffab8f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">Jelajahi anime <span aria-hidden="true" className="ml-2">↗</span></Link>}
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => {
              const progress = progressByKey.get(item.key)
              const hasKnownTotal = Number(item.episodeCount) > 0
              const percent = progress && hasKnownTotal ? Math.min(100, (progress.episode / item.episodeCount) * 100) : null
              return (
                <li key={item.key} className="group relative flex min-w-0 gap-4 overflow-hidden rounded-glass-xl border border-white/[0.08] bg-[linear-gradient(125deg,rgba(255,255,255,.045),rgba(255,255,255,.012))] p-3 transition duration-300 hover:border-[#f28b70]/25 hover:bg-white/[0.035] sm:p-4">
                  <Link to={detailLink(item)} aria-label={`Lihat detail ${item.title}`} className="relative h-36 w-24 shrink-0 overflow-hidden rounded-glass-md border border-white/[0.09] bg-[#151318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70] sm:h-40 sm:w-[6.75rem]">
                    <img src={item.image || fallbackArt} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" onError={(event) => { event.currentTarget.src = fallbackArt }} />
                    <span className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/50 to-transparent" aria-hidden="true" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col py-0.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className={`mt-0.5 inline-flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] ${item.status === 'completed' ? 'text-emerald-300/90' : item.status === 'watching' ? 'text-[#f5a58c]' : 'text-stone-400'}`}><span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />{statusLabels[item.status]}</span>
                      <button type="button" aria-label={`Hapus ${item.title} dari watchlist`} onClick={() => setWatchlistStatus(item, '')} className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-stone-500 transition hover:bg-white/[0.07] hover:text-[#ffad98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]" title="Hapus dari watchlist"><span aria-hidden="true" className="text-lg leading-none">x</span></button>
                    </div>
                    <Link to={detailLink(item)} className="mt-1 line-clamp-2 font-display text-[17px] leading-snug tracking-[-0.02em] text-white transition hover:text-[#ffb59e] focus-visible:outline-none focus-visible:text-[#ffb59e]">{item.title}</Link>
                    <p className="mt-1 truncate text-[11px] text-stone-500">{item.subtitle || 'Anime'}{item.episodeCount ? ` / ${item.episodeCount} episode` : ''}</p>
                    <div className="mt-auto pt-3">
                      {progress ? <>
                        <div className="mb-2 flex items-center justify-between gap-2 text-[10px]"><span className="text-stone-300">Episode <strong className="font-semibold text-white">{progress.episode}</strong>{hasKnownTotal ? <span className="text-stone-500"> / {item.episodeCount}</span> : null}</span><span className="text-stone-500">{progress.currentTime > 0 ? formatTime(progress.currentTime) : 'Progres tersimpan'}</span></div>
                        {percent !== null && <div className="mb-3 h-1 overflow-hidden rounded-full bg-white/[0.08]" role="progressbar" aria-label={`Progres ${item.title}`} aria-valuenow={Math.round(percent)} aria-valuemin="0" aria-valuemax="100"><span className="block h-full rounded-full bg-[#f28b70] transition-[width]" style={{ width: `${percent}%` }} /></div>}
                        <Link to={resumeLink(progress)} className="inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-full bg-[#f28b70] px-3 text-[10px] font-semibold uppercase tracking-[0.13em] text-[#1b0d09] transition hover:bg-[#ffab8f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">Lanjutkan <span aria-hidden="true">-&gt;</span></Link>
                        <label htmlFor={`status-${item.key}`} className="sr-only">Ubah status {item.title}</label>
                        <select id={`status-${item.key}`} value={item.status} onChange={(event) => setWatchlistStatus(item, event.target.value)} className="glass-chip mt-2 ml-auto flex min-h-9 w-fit max-w-full rounded-full px-3 text-[10px] text-stone-200 outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]">{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
                      </> : <div className="flex items-center justify-between gap-2"><label htmlFor={`status-${item.key}`} className="sr-only">Ubah status {item.title}</label><select id={`status-${item.key}`} value={item.status} onChange={(event) => setWatchlistStatus(item, event.target.value)} className="glass-chip min-h-9 min-w-0 flex-1 rounded-full px-3 text-[10px] text-stone-200 outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]">{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><Link to={detailLink(item)} className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full px-3 text-[10px] font-medium text-stone-400 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]">Detail <span aria-hidden="true">-&gt;</span></Link></div>}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </main>
  )
}
