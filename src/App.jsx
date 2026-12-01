import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { SectionState } from './components/SectionState'
import { getCatalogPage } from './services/animeApi'
import heroArt from './assets/hero-nocturne.svg'
import { readLibrary, subscribeLibrary } from './services/userLibrary'
import { WatchlistControl } from './components/WatchlistControl'

const animeLink = (animeId) => `/provider/otakudesu/anime/${encodeURIComponent(animeId)}`
function formatPlaybackTime(seconds) {
  const minutes = Math.floor(seconds / 60)
  const remainder = Math.floor(seconds % 60).toString().padStart(2, '0')
  return `${minutes}:${remainder}`
}

function CardSkeleton() {
  return (
    <li className="animate-pulse">
      <div className="aspect-[3/4] rounded-glass-md border border-white/10 bg-white/[0.06]" />
      <div className="mt-2.5 h-3 w-4/5 rounded-full bg-white/[0.08]" />
      <div className="mt-1.5 h-2 w-2/3 rounded-full bg-white/[0.05]" />
    </li>
  )
}

function AnimeCards({ items, kind }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {items.map((anime) => (
        <li key={anime.animeId}>
          <Link
            to={animeLink(anime.animeId)}
            className="poster-card lift group block rounded-glass-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70] focus-visible:ring-offset-4 focus-visible:ring-offset-[#09090c]"
          >
            <div className="poster-shell">
              <div className="aspect-[3/4] overflow-hidden">
                <img
                  src={anime.poster || heroArt}
                  alt=""
                  loading="lazy"
                  onError={(event) => { event.currentTarget.src = heroArt }}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.045]"
                />
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            </div>
            <h3 className="mt-3 line-clamp-2 px-0.5 text-[13px] font-medium leading-snug text-stone-100 transition-colors group-hover:text-[#f5a58c]">{anime.title}</h3>
            <p className="mt-1 px-0.5 text-[10px] leading-[1.45] text-stone-400">
              {[
                anime.episodes && `${anime.episodes} eps`,
                kind === 'ongoing' ? 'Sedang tayang' : kind === 'completed' ? 'Selesai' : anime.status,
                anime.releaseDay,
                anime.latestReleaseDate || anime.lastReleaseDate,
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

function App() {
  const [library, setLibrary] = useState(readLibrary)
  const lastWatched = library.progress[0]
  const [collections, setCollections] = useState({
    ongoing: { items: [], status: 'loading', error: '' },
    completed: { items: [], status: 'loading', error: '' },
  })
  const [collectionAttempt, setCollectionAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    ;['ongoing', 'completed'].forEach((kind) => {
      getCatalogPage(kind, { signal: controller.signal })
        .then(({ items }) => setCollections((current) => ({
          ...current,
          [kind]: { items, status: 'success', error: '' },
        })))
        .catch((error) => {
          if (error.name === 'AbortError') return
          setCollections((current) => ({
            ...current,
            [kind]: { ...current[kind], status: 'error', error: error.message },
          }))
        })
    })
    return () => controller.abort()
  }, [collectionAttempt])

  useEffect(() => subscribeLibrary(() => setLibrary(readLibrary())), [])

  const retryCollection = (key) => {
    setCollections((current) => ({
      ...current,
      [key]: { ...current[key], status: 'loading', error: '' },
    }))
    setCollectionAttempt((attempt) => attempt + 1)
  }

  return (
    <div className="min-h-screen text-stone-100">
      <div className="mx-auto max-w-[1600px] px-4 pb-16 pt-4 sm:px-6 sm:pt-6 lg:px-8">
        <main>
          <section
            id="discover"
            className="relative isolate min-h-[390px] overflow-hidden rounded-glass-2xl border border-white/[0.08] bg-[rgba(13,17,27,0.55)] shadow-glass-lg backdrop-blur-[30px] saturate-[190%] sm:min-h-[440px] lg:min-h-[490px]"
          >
            <img src={heroArt} alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full object-cover object-[67%_center] opacity-80 sm:object-[68%_center] [mask-image:linear-gradient(90deg,transparent_0%,black_24%,black_100%)]" />
            <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(14,11,22,.86)_0%,rgba(17,13,25,.8)_30%,rgba(20,15,28,.58)_52%,rgba(12,14,25,.34)_100%),linear-gradient(0deg,rgba(10,10,16,.5)_0%,transparent_48%,rgba(16,13,24,.26)_100%)] max-sm:bg-[linear-gradient(90deg,rgba(14,11,22,.84)_0%,rgba(17,13,25,.82)_58%,rgba(15,14,23,.6)_100%),linear-gradient(0deg,rgba(10,10,16,.46)_0%,transparent_58%)]" />
            <div className="absolute inset-0 -z-10 bg-[radial-gradient(48%_70%_at_78%_34%,rgba(242,139,112,.15),transparent_72%),radial-gradient(60%_80%_at_8%_100%,rgba(74,42,83,.2),transparent_76%)]" />

            <div className="flex min-h-[390px] items-end px-5 py-8 sm:min-h-[440px] sm:px-10 sm:py-10 lg:min-h-[490px] lg:items-center lg:px-14">
              <div className="max-w-[660px] py-3 sm:py-5">
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-black/25 px-3 py-2 backdrop-blur-md">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#f28b70] shadow-[0_0_12px_rgba(242,139,112,.8)]" aria-hidden="true" />
                  <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-stone-200">AnimeStream <span className="mx-1 text-stone-600">/</span> Otakudesu</p>
                </div>
                <h1 className="max-w-[13ch] font-display text-[2.65rem] leading-[1.02] tracking-[-0.05em] text-white sm:text-6xl lg:text-[4.5rem]">
                  Temukan anime untuk ditonton <span className="text-[#f5a58c]">malam ini.</span>
                </h1>
                <p className="mt-5 max-w-lg text-sm leading-6 text-stone-300 sm:text-base sm:leading-7">
                  Jelajahi anime yang sedang tayang dan koleksi lengkap untuk menemukan cerita berikutnya.
                </p>
                <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                  <Link
                    to="/browse"
                    className="btn-liquid"
                  >
                    Jelajahi katalog <span aria-hidden="true">&gt;</span>
                  </Link>
                  <Link
                    to="/browse?tab=ongoing"
                    className="glass-chip inline-flex min-h-12 items-center justify-center px-6 text-[10px] font-semibold uppercase tracking-[0.15em] text-stone-100 transition duration-300 hover:border-[#f28b70]/55 hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]"
                  >
                    Lihat yang sedang tayang
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {lastWatched && (
            <section className="glass rise mt-6 overflow-hidden rounded-glass-xl border border-white/[0.09]">
              <div className="flex items-center gap-4 p-4 sm:gap-5 sm:p-5">
                <div className="relative h-[84px] w-16 shrink-0 overflow-hidden rounded-glass-md border border-white/10 bg-[#151318] sm:h-24 sm:w-[72px]">
                  <img src={lastWatched.image || heroArt} alt="" className="h-full w-full object-cover" onError={(event) => { event.currentTarget.src = heroArt }} />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#ff9d7d]">Lanjut menonton</p>
                  <h2 className="mt-1 truncate font-display text-lg text-white sm:text-xl">{lastWatched.title}</h2>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-stone-400">
                    <span>Episode {lastWatched.episode}{lastWatched.episodeCount ? ` / ${lastWatched.episodeCount}` : ''}</span>
                    {lastWatched.currentTime > 0 && <><span className="text-stone-700">/</span><span>Posisi {formatPlaybackTime(lastWatched.currentTime)}</span></>}
                  </div>
                  {lastWatched.episodeCount > 0 && <div className="mt-3 h-1 max-w-sm overflow-hidden rounded-full bg-white/[0.08]" role="progressbar" aria-label={`Progres ${lastWatched.title}`} aria-valuenow={Math.min(100, Math.round((lastWatched.episode / lastWatched.episodeCount) * 100))} aria-valuemin="0" aria-valuemax="100"><span className="block h-full rounded-full bg-[#f28b70]" style={{ width: `${Math.min(100, (lastWatched.episode / lastWatched.episodeCount) * 100)}%` }} /></div>}
                </div>
                <Link
                  to={lastWatched.provider === 'otakudesu' && lastWatched.episodeId
                    ? `${animeLink(lastWatched.id)}/episode/${lastWatched.episode}?episodeId=${encodeURIComponent(lastWatched.episodeId)}`
                    : `/watch/${encodeURIComponent(lastWatched.id)}/${lastWatched.episode}`}
                  aria-label={`Lanjutkan ${lastWatched.title}, episode ${lastWatched.episode}`}
                  className="btn-liquid inline-flex h-11 w-11 shrink-0 items-center justify-center gap-0 px-0 text-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#111116] sm:h-auto sm:w-auto sm:gap-2 sm:px-5 sm:py-3"
                >
                  <span aria-hidden="true" className="ml-0.5 text-lg leading-none sm:ml-0">&gt;</span><span className="hidden text-[10px] font-semibold uppercase tracking-[0.14em] sm:inline">Lanjutkan</span>
                </Link>
              </div>
            </section>
          )}

          {[
            ['ongoing', 'Sedang Tayang', 'Rilisan terbaru', 'Anime yang sedang mengikuti jadwal rilis.'],
            ['completed', 'Anime Selesai', 'Koleksi lengkap', 'Anime dengan episode yang telah selesai dirilis.'],
          ].map(([key, title, eyebrow, emptyMessage]) => (
            <section id={key === 'ongoing' ? 'trending' : 'popular'} className="mt-12" key={key}>
              <div className="mb-5 flex items-end justify-between gap-4">
                <div>
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#ff9d7d]">{eyebrow}</p>
                  <h2 className="font-display text-2xl tracking-[-0.04em] text-white sm:text-3xl">{title}</h2>
                </div>
                <Link
                  to={`/browse?tab=${key}`}
                  className="glass-chip shrink-0 px-4 py-2 text-xs font-medium text-stone-200 transition duration-300 hover:border-[#f28b70]/45 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]/70"
                >
                  Lihat semua
                </Link>
              </div>
              {collections[key].items.length ? (
                <AnimeCards items={collections[key].items.slice(0, 6)} kind={key} />
              ) : collections[key].status === 'loading' ? (
                <ul aria-label="Memuat anime" className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {Array.from({ length: 6 }, (_, index) => <CardSkeleton key={index} />)}
                </ul>
              ) : (
                <SectionState
                  status={collections[key].status}
                  error={collections[key].error}
                  onRetry={() => retryCollection(key)}
                  emptyMessage={emptyMessage}
                  loadingMessage={`Memuat daftar ${title.toLowerCase()} dari Otakudesu…`}
                />
              )}
            </section>
          ))}
        </main>

        <footer id="watchlist" className="mt-16 border-t border-white/10 pt-8 text-stone-400">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-3">
                <div className="glass-chip flex h-9 w-9 items-center justify-center font-display text-lg text-[#ffad98]">夜</div>
                <span className="text-xs font-semibold uppercase tracking-[0.24em] text-stone-300">AnimeStream</span>
              </div>
              <p className="text-sm">Cerita anime pilihan untuk malam hari.</p>
            </div>
            <div className="flex flex-wrap items-center gap-5 text-xs uppercase tracking-[0.15em]">
              <a href="#discover" className="transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]">Beranda</a>
              <a href="#popular" className="transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]">Jelajahi</a>
              <a href="#trending" className="transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]">Sedang Tayang</a>
              <a href="#popular" className="transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]">Selesai</a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}

export default App
