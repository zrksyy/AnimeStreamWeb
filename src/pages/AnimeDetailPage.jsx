import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { SectionState } from '../components/SectionState'
import { getAnimeDetails as getAniListAnimeDetails } from '../services/anilist'
import { getProviderAnimeDetails } from '../services/animeApi'
import fallbackArt from '../assets/hero-nocturne.svg'
import { WatchlistControl } from '../components/WatchlistControl'

export function AnimeDetailPage() {
  const { animeId, provider, providerAnimeId } = useParams()
  const navigate = useNavigate()
  const [detail, setDetail] = useState({ animeId: null, anime: null, status: 'loading', error: '' })
  const [attempt, setAttempt] = useState(0)
  const providerRoute = Boolean(provider)
  const detailId = providerRoute ? `${provider}:${providerAnimeId}` : animeId

  useEffect(() => {
    const controller = new AbortController()
    const fetchDetails = providerRoute
      ? getProviderAnimeDetails(provider, providerAnimeId, { signal: controller.signal })
      : getAniListAnimeDetails(animeId, { signal: controller.signal })

    fetchDetails
      .then((anime) => setDetail({ animeId: detailId, anime, status: 'success', error: '' }))
      .catch((error) => {
        if (error.name === 'AbortError') return
        setDetail({ animeId: detailId, anime: null, status: 'error', error: error.message })
      })

    return () => controller.abort()
  }, [animeId, provider, providerAnimeId, providerRoute, detailId, attempt])

  const currentDetail = detail.animeId === detailId
    ? detail
    : { anime: null, status: 'loading', error: '' }
  const goBack = () => {
    if (window.history.length > 1) {
      navigate(-1)
      return
    }
    navigate('/')
  }

  const anime = currentDetail.anime
  const banner = anime?.bannerImage || anime?.image || fallbackArt

  return (
    <main className="mx-auto min-h-[70vh] max-w-[1600px] px-4 py-7 sm:px-8 sm:py-9 lg:px-12">
      <button
        type="button"
        onClick={goBack}
        className="glass-chip mb-7 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-stone-200 transition duration-300 hover:border-[#ff8a70]/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9b80]/70"
      >
        <span aria-hidden="true">←</span> Kembali
      </button>

      {!anime ? (
        <SectionState
          status={currentDetail.status}
          error={currentDetail.error}
          onRetry={() => {
            setDetail({ animeId: detailId, anime: null, status: 'loading', error: '' })
            setAttempt((current) => current + 1)
          }}
          emptyMessage="Detail anime tidak tersedia."
          loadingMessage={providerRoute ? `Memuat detail anime dari ${provider}…` : 'Memuat detail anime…'}
        />
      ) : (
        <>
        <article className="relative isolate overflow-hidden rounded-glass-2xl border border-white/[0.11] bg-[#111116]/75 shadow-glass-lg">
          <div className="absolute inset-0 -z-20 h-[420px]">
            <img src={banner} alt="" aria-hidden="true" className="h-full w-full object-cover object-[center_35%] opacity-40" />
          </div>
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#09090c_0%,rgba(9,9,12,.9)_43%,rgba(9,9,12,.56)_100%),linear-gradient(0deg,#09090c_10%,rgba(9,9,12,.45)_68%,rgba(9,9,12,.1)_100%)]" />

          <div className="grid gap-7 p-5 pt-7 sm:p-8 lg:grid-cols-[260px_1fr] lg:gap-12 lg:p-10 xl:grid-cols-[280px_1fr] xl:gap-14 xl:p-12">
            <div className="mx-auto w-full max-w-[250px] overflow-hidden rounded-glass-xl border border-white/20 bg-[#19171b] shadow-[0_28px_76px_rgba(0,0,0,.62)] ring-1 ring-black/30 lg:mx-0 lg:max-w-none">
              <img
                src={anime.image || fallbackArt}
                alt={`${anime.title} cover`}
                className="aspect-[2/3] w-full object-cover"
                onError={(event) => {
                  event.currentTarget.src = fallbackArt
                }}
              />
            </div>

            <div className="glass specular relative flex flex-col justify-center rounded-glass-xl p-5 sm:p-7 lg:p-8">
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.35em] text-[#f5a58c]">Detail anime</p>
              <h1 className="max-w-4xl font-display text-4xl leading-[1.02] tracking-[-0.045em] text-white sm:text-5xl xl:text-6xl">
                {anime.title}
              </h1>

              {anime.alternativeTitles.length > 0 && (
                <p className="mt-3 text-sm text-stone-400">
                  Judul lain: {anime.alternativeTitles.join(' · ')}
                </p>
              )}

              <div className="mt-5 flex flex-wrap gap-2 text-[9px] uppercase tracking-[0.14em] text-stone-300 sm:text-[10px]">
                <span className="glass-chip rounded-full px-2.5 py-1.5">{anime.status}</span>
                <span className="glass-chip rounded-full px-2.5 py-1.5">{anime.year}</span>
                <span className="glass-chip rounded-full px-2.5 py-1.5">{anime.format}</span>
                {anime.score && <span className="rounded-full border border-[#ffd0a0]/30 bg-[#ffd0a0]/[0.08] px-2.5 py-1.5 text-[#ffd0a0]">★ {anime.score} / 10</span>}
              </div>

              {anime.genres.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {anime.genres.map((genre) => (
                    <span key={genre} className="glass-chip rounded-full px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] text-stone-200">
                      {genre}
                    </span>
                  ))}
                </div>
              )}

              <p className="mt-5 max-w-3xl whitespace-pre-line text-sm leading-7 text-stone-200/90 sm:text-base">
                {anime.description || 'Belum ada deskripsi untuk judul ini.'}
              </p>

              <WatchlistControl anime={anime} provider={providerRoute ? provider : 'anilist'} animeId={providerRoute ? providerAnimeId : String(animeId)} />

              <dl className="mt-7 grid grid-cols-2 gap-4 border-y border-white/10 py-5 sm:grid-cols-3 sm:gap-6">
                <div>
                  <dt className="text-[9px] uppercase tracking-[0.2em] text-stone-500">Episode</dt>
                  <dd className="mt-1 font-display text-lg text-white">{anime.episodeCount ?? 'Tidak diketahui'}</dd>
                </div>
                <div>
                  <dt className="text-[9px] uppercase tracking-[0.2em] text-stone-500">Durasi</dt>
                  <dd className="mt-1 font-display text-base text-white">
                    {anime.duration ? providerRoute ? anime.duration : `${anime.duration} min / episode` : 'Tidak diketahui'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[9px] uppercase tracking-[0.2em] text-stone-500">Skor rata-rata</dt>
                  <dd className="mt-1 font-display text-base text-white">
                    {anime.score ? providerRoute ? anime.score : `${anime.score} / 10` : 'Belum dinilai'}
                  </dd>
                </div>
              </dl>

              {providerRoute && anime.providerEpisodes.length > 0 && (
                <button
                  type="button"
                  onClick={() => navigate(`/provider/${provider}/anime/${encodeURIComponent(providerAnimeId)}/episode/${anime.providerEpisodes[0].episode}?episodeId=${encodeURIComponent(anime.providerEpisodes[0].episodeId)}`)}
                  className="mt-7 w-fit rounded-full bg-[#f28b70] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#1b0d09] shadow-[0_10px_30px_rgba(242,139,112,0.32)] transition duration-300 hover:bg-[#ffab8f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  Tonton {anime.providerEpisodes[0].title}
                </button>
              )}

              {!providerRoute && anime.episodeCount > 0 && (
                <button
                  type="button"
                  onClick={() => navigate(`/watch/${animeId}/1`)}
                  className="mt-7 w-fit rounded-full bg-[#f28b70] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#1b0d09] shadow-[0_10px_30px_rgba(242,139,112,0.32)] transition duration-300 hover:bg-[#ffab8f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  Tonton Episode 1
                </button>
              )}
            </div>
          </div>
        </article>
        <section id="episodes" className="mt-10">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="mb-2 text-[9px] uppercase tracking-[0.28em] text-[#f5a58c]">Panduan episode</p>
              <h2 className="font-display text-2xl text-white sm:text-3xl">Episode</h2>
            </div>
            <span className="text-[10px] uppercase tracking-[0.16em] text-stone-400">
              {providerRoute
                ? `${anime.providerEpisodes.length} episode · ${provider}`
                : anime.episodeCount ? `${anime.episodeCount} episode · AniList` : 'Jumlah episode tidak tersedia'}
            </span>
          </div>
          {providerRoute ? (
            anime.providerEpisodes.length > 0 ? (
            <div className="grid max-h-[520px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {anime.providerEpisodes.map((episode) => (
                <button
                  key={episode.episodeId}
                  type="button"
                  onClick={() => navigate(`/provider/${provider}/anime/${encodeURIComponent(providerAnimeId)}/episode/${episode.episode}?episodeId=${encodeURIComponent(episode.episodeId)}`)}
                  className="glass group flex items-center gap-3 rounded-glass-md px-3 py-2.5 text-left transition duration-300 hover:border-[#f28b70]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70] sm:px-4 sm:py-3"
                >
                  <span className="font-mono text-xs text-[#f5a58c]">{String(episode.episode).padStart(2, '0')}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-stone-200 transition group-hover:text-white">{episode.title}</span>
                    <span className="mt-0.5 block text-[9px] uppercase tracking-[0.14em] text-stone-600">{provider}</span>
                  </span>
                  <span aria-hidden="true" className="text-xs text-stone-600 transition group-hover:text-[#f5a58c]">↗</span>
                </button>
              ))}
            </div>
            ) : (
              <p role="status" className="border-y border-white/10 py-6 text-sm leading-6 text-stone-400">
                Belum ada episode provider untuk anime ini.
              </p>
            )
          ) : anime.episodeCount ? (
            <div className="grid max-h-[520px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: anime.episodeCount }, (_, index) => index + 1).map((episode) => (
                <button
                  key={episode}
                  type="button"
                  onClick={() => navigate(`/watch/${animeId}/${episode}`)}
                  className="glass group flex items-center gap-3 rounded-glass-md px-3 py-2.5 text-left transition duration-300 hover:border-[#f28b70]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70] sm:px-4 sm:py-3"
                >
                  <span className="font-mono text-xs text-[#f5a58c]">{String(episode).padStart(2, '0')}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-stone-200 transition group-hover:text-white">
                      Episode {episode}
                    </span>
                    <span className="mt-0.5 block text-[9px] uppercase tracking-[0.14em] text-stone-600">
                      {anime.duration ? `${anime.duration} min` : 'Episode'}
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-xs text-stone-600 transition group-hover:text-[#f5a58c]">↗</span>
                </button>
              ))}
            </div>
          ) : (
            <p role="status" className="border-y border-white/10 py-6 text-sm leading-6 text-stone-400">
              AniList tidak menyediakan jumlah episode untuk anime ini, sehingga daftar episode tidak dapat dibuat.
            </p>
          )}
          {!providerRoute && (
            <p className="mt-3 text-xs leading-5 text-stone-500">
              Tidak ada ID provider untuk judul AniList ini; panduan episode di atas memakai metadata AniList.
            </p>
          )}
        </section>
        </>
      )}
    </main>
  )
}
