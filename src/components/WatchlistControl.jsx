import { useEffect, useState } from 'react'
import { readLibrary, setWatchlistStatus, subscribeLibrary } from '../services/userLibrary'

const labels = { planned: 'Ingin ditonton', watching: 'Sedang ditonton', completed: 'Selesai' }

export function WatchlistControl({ anime, provider, animeId }) {
  const [status, setStatus] = useState('')
  const [feedback, setFeedback] = useState('')
  useEffect(() => {
    const sync = () => {
      const key = `${provider}:${animeId}`
      setStatus(readLibrary().watchlist.find((item) => item.key === key)?.status || '')
    }
    sync()
    return subscribeLibrary(sync)
  }, [provider, animeId])

  const update = (event) => {
    const next = event.target.value
    const stored = setWatchlistStatus({
      id: animeId,
      provider,
      title: anime.title,
      image: anime.image || '',
      subtitle: anime.subtitle || anime.format || 'Anime',
      episodeCount: anime.episodeCount || null,
    }, next)
    if (stored) {
      setStatus(next)
      setFeedback(next ? `${anime.title} ditambahkan: ${labels[next]}.` : `${anime.title} dihapus dari watchlist.`)
    } else {
      setFeedback('Penyimpanan browser tidak tersedia. Perubahan belum tersimpan.')
    }
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <label className={`group relative inline-flex min-h-11 items-center gap-2.5 rounded-full border px-4 transition focus-within:ring-2 focus-within:ring-[#f28b70] ${status ? 'border-[#f28b70]/35 bg-[#f28b70]/[0.09] text-[#ffc0ae]' : 'border-white/[0.12] bg-white/[0.035] text-stone-200 hover:border-[#f28b70]/40 hover:text-white'}`}>
        <span aria-hidden="true" className="font-display text-base leading-none text-[#f5a58c]">{status ? '\u2713' : '+'}</span>
        <span className="text-[10px] font-semibold uppercase tracking-[0.12em]">{status ? labels[status] : 'Simpan anime'}</span>
        <span aria-hidden="true" className="ml-1 text-[9px] text-stone-500">v</span>
        <select value={status} onChange={update} aria-label={`Status watchlist untuk ${anime.title}`} className="absolute inset-0 h-full w-full cursor-pointer appearance-none rounded-full opacity-0 focus:outline-none">
          <option value="">Hapus dari watchlist</option>
          {Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <span aria-live="polite" role={feedback.includes('tidak tersedia') ? 'alert' : 'status'} className="sr-only">{feedback}</span>
    </div>
  )
}
