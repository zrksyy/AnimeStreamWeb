import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { searchCatalog } from '../services/animeApi'
import fallbackPoster from '../assets/hero-nocturne.svg'

export function PosterCard({
  item,
  rank,
  compact = false,
  fill = false,
  matchRecord = { status: 'matching' },
  onManualMatch,
}) {
  const [finderOpen, setFinderOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState(item.title)
  const [searchState, setSearchState] = useState({ items: [], status: 'idle', error: '' })
  const searchControllerRef = useRef(null)
  const searchInputId = `match-search-${item.id}-${useId()}`
  const matchedSlug = matchRecord.status === 'matched' ? matchRecord.match?.slug : null
  const cardTarget = matchedSlug
    ? `/start/otakudesu/${encodeURIComponent(matchedSlug)}`
    : `/anime/${item.id}`

  useEffect(() => () => searchControllerRef.current?.abort(), [])

  const searchForMatch = async (event) => {
    event.preventDefault()
    const query = searchQuery.trim()
    if (query.length < 2) return
    searchControllerRef.current?.abort()
    const controller = new AbortController()
    searchControllerRef.current = controller
    setSearchState({ items: [], status: 'loading', error: '' })
    try {
      const result = await searchCatalog(query, { signal: controller.signal })
      if (controller.signal.aborted) return
      setSearchState({ items: result.items, status: 'success', error: '' })
    } catch (error) {
      if (error.name === 'AbortError') return
      setSearchState({ items: [], status: 'error', error: error.message })
    }
  }

  return (
    <article
      className={`poster-card group relative shrink-0 snap-start overflow-hidden rounded-glass-xl border border-white/[0.09] bg-[#111116]/80 shadow-glass transition duration-300 hover:-translate-y-1 hover:border-[#ed8b72]/40 hover:shadow-[0_24px_60px_rgba(0,0,0,0.38)] ${
        fill ? 'w-full' : compact ? 'w-[178px]' : 'w-[212px]'
      }`}
    >
      <Link to={cardTarget} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#ff9b80]/70">
        <div className="relative overflow-hidden bg-[#19171b]">
          <img
            src={item.image || fallbackPoster}
            alt={`${item.title} poster`}
            loading="lazy"
            onError={(event) => {
              event.currentTarget.src = fallbackPoster
            }}
            className={`w-full object-cover transition duration-700 group-hover:scale-[1.045] ${compact ? 'h-[236px]' : 'h-[276px]'}`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0c0b10]/90 via-transparent to-black/15" />
          {rank && (
            <div className="absolute left-3 top-3 flex items-center gap-2 bg-[#100e12]/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#f28b70]" />
              {rank}
            </div>
          )}
          <div className="absolute right-2 top-2 max-w-[calc(100%-1rem)]">
            {matchRecord.status === 'matching' ? (
              <span role="status" aria-label="Checking Otakudesu availability" className="block h-5 w-20 animate-pulse rounded-sm bg-white/20" />
            ) : matchRecord.status === 'matched' ? (
              <span className="block max-w-full truncate border border-[#f28b70]/40 bg-[#140f10]/90 px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-[#ffb59e]">
                Available
              </span>
            ) : matchRecord.status === 'unavailable' ? (
              <span className="block border border-white/15 bg-[#100e12]/90 px-2 py-1 text-[9px] font-semibold text-stone-200">
                Belum tersedia
              </span>
            ) : matchRecord.status === 'error' ? (
              <span className="block border border-amber-200/30 bg-[#100e12]/90 px-2 py-1 text-[9px] font-semibold text-amber-100">
                Status unavailable
              </span>
            ) : null}
          </div>
          <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/85">{item.format ?? 'Series'}</span>
            {item.score && <span className="text-xs font-semibold text-[#ffd0a0]">★ {item.score}</span>}
          </div>
        </div>
        <div className="border-t border-white/[0.06] px-3.5 py-3">
          <h3 className="truncate text-[15px] font-semibold tracking-[-0.02em] text-white">{item.title}</h3>
          <p className="mt-1.5 truncate text-xs text-stone-400">{item.subtitle}</p>
          <div className="mt-3 flex items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-stone-500">
            <span>{item.year ?? '2025'}</span>
            <span className="h-0.5 w-0.5 rounded-full bg-stone-600" />
            <span>{item.episodes ?? '12 episodes'}</span>
          </div>
        </div>
      </Link>
      <div className="border-t border-white/[0.06] px-3.5 pb-3 pt-2">
        {matchedSlug ? (
          <Link
            to={cardTarget}
            className="flex min-h-9 items-center justify-center bg-[#f28b70] px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1b0d09] transition hover:bg-[#ffab8f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Watch
          </Link>
        ) : (
          <button
            type="button"
            disabled
            aria-label={matchRecord.status === 'unavailable' ? 'Belum tersedia' : 'Watch disabled until availability is confirmed'}
            className="flex min-h-9 w-full cursor-not-allowed items-center justify-center border border-white/10 bg-white/[0.03] px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-500 disabled:opacity-80"
          >
            {matchRecord.status === 'matching' ? 'Checking…' : matchRecord.status === 'unavailable' ? 'Belum tersedia' : 'Watch unavailable'}
          </button>
        )}
        {matchRecord.status === 'error' && (
          <p role="status" className="mt-2 text-[10px] leading-4 text-amber-100/80">{matchRecord.error}</p>
        )}
        <button
          type="button"
          aria-expanded={finderOpen}
          onClick={() => {
            searchControllerRef.current?.abort()
            setFinderOpen((open) => !open)
            setSearchQuery(item.title)
            setSearchState({ items: [], status: 'idle', error: '' })
          }}
          className="mt-2 min-h-8 w-full text-[9px] uppercase tracking-[0.13em] text-stone-400 underline decoration-white/20 underline-offset-4 transition hover:text-[#ffb59e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]"
        >
          {finderOpen ? 'Close title correction' : matchedSlug ? 'Correct match' : 'Find a title manually'}
        </button>
        {finderOpen && (
          <div className="mt-2 border-t border-white/[0.08] pt-2">
            <form onSubmit={searchForMatch}>
              <label htmlFor={searchInputId} className="sr-only">Search Otakudesu for {item.title}</label>
              <div className="flex gap-1.5">
                <input
                  id={searchInputId}
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  className="min-w-0 flex-1 border border-white/10 bg-[#09090c] px-2 py-1.5 text-xs text-white outline-none focus:border-[#f28b70]/60"
                />
                <button
                  type="submit"
                  disabled={searchQuery.trim().length < 2 || searchState.status === 'loading'}
                  className="border border-[#f28b70]/40 px-2 text-[9px] uppercase tracking-wider text-[#ffb59e] hover:bg-[#f28b70]/10 disabled:opacity-40"
                >
                  {searchState.status === 'loading' ? '…' : 'Search'}
                </button>
              </div>
            </form>
            {searchState.error && <p role="alert" className="mt-2 text-[10px] leading-4 text-rose-200">{searchState.error}</p>}
            {searchState.status === 'success' && searchState.items.length === 0 && (
              <p className="mt-2 text-[10px] leading-4 text-stone-400">No Otakudesu results. Try another title.</p>
            )}
            {searchState.items.length > 0 && (
              <ul className="mt-2 max-h-32 space-y-1 overflow-y-auto" aria-label="Otakudesu search results">
                {searchState.items.map((anime) => (
                  <li key={anime.animeId}>
                    <button
                      type="button"
                      onClick={() => {
                        onManualMatch?.(item.id, anime)
                        setFinderOpen(false)
                      }}
                      className="w-full border border-white/[0.07] px-2 py-1.5 text-left text-[10px] leading-4 text-stone-200 transition hover:border-[#f28b70]/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]"
                    >
                      {anime.title}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
