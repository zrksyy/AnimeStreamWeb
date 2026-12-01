import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SectionState } from '../components/SectionState'
import { getAllAnimeIndex, getCatalogPage, getGenreList, getScheduleList, searchCatalog } from '../services/animeApi'
import fallbackPoster from '../assets/hero-nocturne.svg'
import { WatchlistControl } from '../components/WatchlistControl'

const TABS = [
  { id: 'ongoing', label: 'Ongoing' },
  { id: 'completed', label: 'Completed' },
  { id: 'genre', label: 'Genre' },
  { id: 'az', label: 'A–Z (semua)' },
]

const animeLink = (id) => `/provider/otakudesu/anime/${encodeURIComponent(id)}`

function useAsync(load, deps) {
  const [state, setState] = useState({ key: '', data: null, status: 'loading', error: '' })
  const [attempt, setAttempt] = useState(0)
  const key = JSON.stringify([deps, attempt])

  useEffect(() => {
    if (!load) return undefined
    const controller = new AbortController()
    load(controller.signal)
      .then((data) => setState({ key, data, status: 'success', error: '' }))
      .catch((error) => {
        if (error.name === 'AbortError') return
        setState({ key, data: null, status: 'error', error: error.message })
      })
    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const current = state.key === key ? state : { data: null, status: 'loading', error: '' }
  return { ...current, retry: () => setAttempt((value) => value + 1) }
}

function AnimeGrid({ items, kind }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {items.map((anime) => (
        <li key={anime.animeId}>
          <Link to={animeLink(anime.animeId)} className="poster-card lift group block rounded-glass-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70] focus-visible:ring-offset-4 focus-visible:ring-offset-[#09090c]">
            <div className="poster-shell">
              <div className="aspect-[3/4] overflow-hidden">
                <img
                  src={anime.poster || fallbackPoster}
                  alt=""
                  loading="lazy"
                  onError={(event) => { event.currentTarget.src = fallbackPoster }}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.045]"
                />
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            </div>
            <h3 className="mt-3 line-clamp-2 px-0.5 text-[13px] font-medium leading-snug text-stone-100 transition-colors group-hover:text-[#f5a58c]">{anime.title}</h3>
            <p className="mt-1 px-0.5 text-[10px] leading-[1.45] text-stone-500">
              {[
                anime.episodes && (kind ? `Episode ${anime.episodes}` : `${anime.episodes} eps`),
                kind === 'ongoing' ? 'Ongoing' : kind === 'completed' ? 'Completed' : anime.status,
                kind === 'ongoing' ? anime.releaseDay : null,
                kind === 'ongoing' ? anime.latestReleaseDate : kind === 'completed' ? anime.lastReleaseDate : null,
                anime.score && `★ ${anime.score}`,
              ].filter(Boolean).join(' · ')}
            </p>
          </Link>
          <WatchlistControl anime={{ title: anime.title, image: anime.poster || '', status: anime.status || 'Unknown', episodeCount: Number(anime.episodes) || null }} provider="otakudesu" animeId={anime.animeId} />
        </li>
      ))}
    </ul>
  )
}

function Pager({ pagination, page, onPage }) {
  const totalPages = pagination?.totalPages
  const hasNext = pagination ? pagination.hasNext : true
  const hasPrev = page > 1
  const buttonClass = 'glass-chip px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-300 transition duration-300 hover:border-[#f28b70]/55 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70] disabled:cursor-not-allowed disabled:opacity-35'
  return (
    <nav aria-label="Halaman" className="mt-8 flex items-center justify-center gap-3">
      <button type="button" className={buttonClass} disabled={!hasPrev} onClick={() => onPage(page - 1)}>← Sebelumnya</button>
      <span className="text-[10px] uppercase tracking-[0.16em] text-stone-400">Halaman {page}{totalPages ? ` / ${totalPages}` : ''}</span>
      <button type="button" className={buttonClass} disabled={!hasNext} onClick={() => onPage(page + 1)}>Berikutnya →</button>
    </nav>
  )
}

function PagedCatalog({ kind, genreId, page, onPage }) {
  const { data, status, error, retry } = useAsync(
    (signal) => getCatalogPage(kind, { page, genreId, signal }),
    [kind, genreId, page],
  )
  if (!data && status === 'loading') {
    return (
      <ul aria-label="Memuat anime" className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {Array.from({ length: 12 }, (_, index) => (
          <li key={index} className="animate-pulse">
            <div className="aspect-[3/4] rounded-glass-md border border-white/10 bg-white/[0.06]" />
            <div className="mt-2.5 h-3 w-4/5 rounded-full bg-white/[0.08]" />
            <div className="mt-1.5 h-2 w-2/3 rounded-full bg-white/[0.05]" />
          </li>
        ))}
      </ul>
    )
  }
  if (!data) return <SectionState status={status} error={error} onRetry={retry} emptyMessage="Tidak ada anime." loadingMessage="Memuat daftar anime…" />
  if (data.items.length === 0) {
    return <SectionState status="success" emptyMessage={`Belum ada anime ${kind === 'ongoing' ? 'sedang tayang' : kind === 'completed' ? 'selesai' : 'untuk genre ini'}.`} />
  }
  return (
    <>
      <AnimeGrid items={data.items} kind={kind} />
      <Pager pagination={data.pagination} page={page} onPage={onPage} />
    </>
  )
}

function GenreCatalog({ genreId, page, onGenre, onPage }) {
  const { data: genres, status, error, retry } = useAsync((signal) => getGenreList({ signal }), [])
  if (!genres && status === 'loading') {
    return (
      <div role="status" aria-label="Memuat daftar genre" className="mb-6 flex flex-wrap gap-2">
        {Array.from({ length: 14 }, (_, index) => (
          <span key={index} className="h-8 w-20 animate-pulse rounded-full border border-white/10 bg-white/[0.06]" />
        ))}
      </div>
    )
  }
  if (!genres) return <SectionState status={status} error={error} onRetry={retry} emptyMessage="Genre tidak ditemukan." loadingMessage="Memuat genre Otakudesu…" />
  return (
    <>
      <div className="mb-6 flex flex-wrap gap-2">
        {genres.map((genre) => (
          <button
            key={genre.genreId}
            type="button"
            onClick={() => onGenre(genre.genreId)}
            aria-pressed={genreId === genre.genreId}
            className={`rounded-full border px-3.5 py-1.5 text-[10px] uppercase tracking-[0.12em] transition duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70] ${genreId === genre.genreId ? 'border-[#f28b70] bg-[#f28b70] text-[#1b0d09]' : 'glass-chip text-stone-300 hover:border-[#f28b70]/40 hover:text-white'}`}
          >
            {genre.title}
          </button>
        ))}
      </div>
      {genreId
        ? <PagedCatalog kind="genre" genreId={genreId} page={page} onPage={onPage} />
        : <p className="text-sm text-stone-400">Pilih genre untuk menampilkan anime.</p>}
    </>
  )
}

function ReleaseSchedule() {
  const { data, status, error, retry } = useAsync((signal) => getScheduleList({ signal }), [])
  if (!data && status === 'loading') {
    return <SectionState status={status} loadingMessage="Memuat jadwal rilis…" />
  }
  if (!data) return <SectionState status={status} error={error} onRetry={retry} emptyMessage="Jadwal rilis tidak tersedia." />
  if (data.length === 0) return <SectionState status="success" emptyMessage="Jadwal rilis belum tersedia." />

  const weekdays = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu', 'minggu']
  const sortedDays = [...data].sort((first, second) => {
    const firstIndex = weekdays.findIndex((day) => first.title.toLowerCase().includes(day))
    const secondIndex = weekdays.findIndex((day) => second.title.toLowerCase().includes(day))
    return (firstIndex < 0 ? weekdays.length : firstIndex) - (secondIndex < 0 ? weekdays.length : secondIndex)
  })

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {sortedDays.map((day) => (
        <section key={day.title} className="glass rounded-glass-lg p-4">
          <h3 className="mb-3 border-b border-white/10 pb-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#ffad98]">{day.title}</h3>
          {day.animeList.length ? (
            <ul className="space-y-2">
              {day.animeList.map((anime) => (
                <li key={anime.animeId}>
                  <Link to={animeLink(anime.animeId)} className="text-xs text-stone-300 transition hover:text-white">{anime.title}</Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-stone-400">Tidak ada anime terjadwal.</p>
          )}
        </section>
      ))}
    </div>
  )
}

function AlphabetIndex() {
  const { data: groups, status, error, retry } = useAsync((signal) => getAllAnimeIndex({ signal }), [])
  const [filter, setFilter] = useState('')
  const [letter, setLetter] = useState('#')
  const [page, setPage] = useState(1)
  const pageSize = 100

  const visible = useMemo(() => {
    if (!groups) return []
    const needle = filter.trim().toLowerCase()
    return groups.flatMap((group) => group.animeList)
      .filter((anime) => {
        const first = anime.title.trim().charAt(0).toUpperCase()
        const initial = /^[A-Z]$/.test(first) ? first : '#'
        return initial === letter && (!needle || anime.title.toLowerCase().includes(needle))
      })
  }, [groups, filter, letter])

  if (!groups && status === 'loading') {
    return (
      <div role="status" aria-label="Memuat indeks anime">
        <div className="mb-5 flex flex-wrap gap-1">
          {Array.from({ length: 27 }, (_, index) => (
            <span key={index} className="h-7 w-7 animate-pulse rounded-lg border border-white/10 bg-white/[0.06]" />
          ))}
        </div>
        <ul className="columns-1 gap-6 sm:columns-2 lg:columns-3">
          {Array.from({ length: 18 }, (_, index) => (
            <li key={index} className="mb-3 h-3 animate-pulse break-inside-avoid bg-white/[0.06]" />
          ))}
        </ul>
      </div>
    )
  }
  if (!groups) return <SectionState status={status} error={error} onRetry={retry} emptyMessage="Daftar anime kosong." loadingMessage="Memuat seluruh daftar anime…" />

  const total = groups.reduce((sum, group) => sum + group.animeList.length, 0)
  const totalPages = Math.max(1, Math.ceil(visible.length / pageSize))
  const pageItems = visible.slice((page - 1) * pageSize, page * pageSize)
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={filter}
          onChange={(event) => {
            setFilter(event.target.value)
            setPage(1)
          }}
          placeholder={`Filter ${total} judul…`}
          className="glass-input w-full max-w-xs rounded-full px-4 py-2 text-sm text-white placeholder:text-stone-500 focus:border-[#f28b70]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]/70"
        />
      </div>
      <div className="mb-6 flex flex-wrap gap-1" aria-label="Pilih huruf awal">
          {['#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setLetter(value)
                setPage(1)
              }}
              aria-pressed={letter === value}
              className={`min-w-7 rounded-lg border px-2 py-1 text-[10px] uppercase transition duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70] ${letter === value ? 'border-[#f28b70] bg-[#f28b70] text-[#1b0d09]' : 'border-white/10 text-stone-400 hover:border-[#f28b70]/40 hover:text-white'}`}
            >
              {value}
            </button>
          ))}
      </div>
      {visible.length === 0 ? (
        <p role="status" className="border-y border-white/10 py-8 text-sm text-stone-400">Tidak ada anime berawalan {letter} yang cocok.</p>
      ) : (
        <>
          <ul className="columns-1 gap-6 sm:columns-2 lg:columns-3">
            {pageItems.map((item) => (
              <li key={item.animeId} className="break-inside-avoid py-1">
                <Link to={animeLink(item.animeId)} className="text-sm text-stone-300 transition hover:text-white">{item.title}</Link>
              </li>
            ))}
          </ul>
          <Pager pagination={{ totalPages, hasNext: page < totalPages }} page={page} onPage={setPage} />
        </>
      )}
    </>
  )
}

function SearchResults({ query }) {
  const { data, status, error, retry } = useAsync((signal) => searchCatalog(query, { signal }), [query])
  if (!data) return <SectionState status={status} error={error} onRetry={retry} emptyMessage={`Tidak ada hasil untuk “${query}”.`} loadingMessage="Mencari…" />
  if (data.items.length === 0) return <SectionState status="success" emptyMessage={`Tidak ada hasil untuk “${query}”.`} />
  return <AnimeGrid items={data.items} />
}

export function BrowsePage() {
  const [params, setParams] = useSearchParams()
  const tab = TABS.some((item) => item.id === params.get('tab')) ? params.get('tab') : 'ongoing'
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1)
  const genreId = params.get('genre') || ''
  const query = params.get('q') || ''

  const update = (changes) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value === '' || value === null || value === undefined) next.delete(key)
      else next.set(key, String(value))
    }
    setParams(next)
  }

  return (
    <main className="min-h-screen text-stone-100">
      <div className="mx-auto max-w-[1600px] px-4 pb-14 pt-6 sm:px-7 sm:pt-8 lg:px-12">
        <h1 className="mb-6 font-display text-3xl tracking-[-0.04em] text-white sm:text-4xl">
          {query ? `Hasil untuk “${query}”` : 'Katalog OtakuDesu'}
        </h1>

        {query ? (
          <>
            <Link to="/" className="mb-6 inline-block text-[10px] uppercase tracking-[0.16em] text-[#f5a58c] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]">Hapus pencarian ×</Link>
            <SearchResults query={query} />
          </>
        ) : (
          <>
            <div role="tablist" className="mb-6 flex flex-wrap gap-2">
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.id}
                  onClick={() => update({ tab: item.id, page: '', genre: '' })}
                  className={`rounded-full px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.15em] transition duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70] ${tab === item.id ? 'bg-[#f28b70] text-[#1b0d09] shadow-[0_8px_24px_rgba(242,139,112,0.3)]' : 'glass-chip text-stone-300 hover:border-[#f28b70]/40 hover:text-white'}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {(tab === 'ongoing' || tab === 'completed') && (
              <>
                {tab === 'ongoing' && (
                  <section className="mb-9" aria-labelledby="schedule-title">
                    <h2 id="schedule-title" className="mb-3 font-display text-2xl tracking-[-0.04em] text-white">Jadwal Rilis Mingguan</h2>
                    <ReleaseSchedule />
                  </section>
                )}
                <PagedCatalog kind={tab} page={page} onPage={(value) => update({ page: value === 1 ? '' : value })} />
              </>
            )}
            {tab === 'genre' && (
              <GenreCatalog genreId={genreId} page={page} onGenre={(value) => update({ genre: value, page: '' })} onPage={(value) => update({ page: value === 1 ? '' : value })} />
            )}
            {tab === 'az' && <AlphabetIndex />}
          </>
        )}
      </div>
    </main>
  )
}
