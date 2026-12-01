import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getOngoingAnimeList } from '../services/animeApi'

export function AnimeApiPreview() {
  const [result, setResult] = useState({ items: [], status: 'loading', error: '' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    getOngoingAnimeList({ signal: controller.signal })
      .then((items) => setResult({ items, status: 'success', error: '' }))
      .catch((error) => {
        if (error.name === 'AbortError') return
        setResult({ items: [], status: 'error', error: error.message })
      })

    return () => controller.abort()
  }, [attempt])

  const retry = () => {
    setResult({ items: [], status: 'loading', error: '' })
    setAttempt((current) => current + 1)
  }

  return (
    <section className="mt-12" aria-labelledby="anime-api-title">
      <div className="mb-5 border-b border-white/10 pb-4">
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#ff9d7d]">Provider connection test</p>
        <h2 id="anime-api-title" className="text-2xl font-semibold tracking-[-0.04em] text-white sm:text-3xl">
          OtakuDesu API
        </h2>
        <Link to="/browse" className="mt-3 inline-block text-xs font-semibold uppercase tracking-[0.14em] text-[#f5a58c] transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]">
          Jelajahi semua anime →
        </Link>
      </div>

      {result.status === 'loading' && (
        <p role="status" className="border-y border-white/10 py-8 text-sm text-stone-400">
          Loading ongoing anime from the Anime API…
        </p>
      )}

      {result.status === 'error' && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-4 border-y border-[#ff8a70]/20 py-6">
          <p className="text-sm text-stone-300">{result.error}</p>
          <button
            type="button"
            onClick={retry}
            className="border border-white/20 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:border-[#ff8a70]/60 hover:text-[#ffad98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9b80]/70"
          >
            Try again
          </button>
        </div>
      )}

      {result.status === 'success' && result.items.length === 0 && (
        <p role="status" className="border-y border-white/10 py-8 text-sm text-stone-400">
          The Anime API responded successfully, but no ongoing anime were returned.
        </p>
      )}

      {result.status === 'success' && result.items.length > 0 && (
        <ul className="divide-y divide-white/10 border-y border-white/10">
          {result.items.slice(0, 5).map((anime) => (
            <li key={anime.animeId} className="flex items-center gap-4 py-3">
              <Link
                to={`/provider/otakudesu/anime/${encodeURIComponent(anime.animeId)}`}
                className="flex min-w-0 items-center gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]"
              >
                {anime.poster && (
                  <img
                    src={anime.poster}
                    alt=""
                    loading="lazy"
                    className="h-16 w-11 shrink-0 object-cover"
                  />
                )}
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-medium text-stone-100">{anime.title}</h3>
                  <p className="mt-1 text-xs text-stone-400">
                    {anime.episodes ? `${anime.episodes} episodes` : 'Episode count unavailable'}
                    {anime.latestReleaseDate ? ` · Latest: ${anime.latestReleaseDate}` : ''}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
