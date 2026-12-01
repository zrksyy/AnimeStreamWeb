import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { SectionState } from '../components/SectionState'
import { getAnimeDetails as getAniListAnimeDetails } from '../services/anilist'
import { getProviderAnimeDetails, getProviderEpisodeDetails, getProviderServerUrl } from '../services/animeApi'
import { getEpisodeVideoSource } from '../services/videoSource'
import fallbackArt from '../assets/hero-nocturne.svg'
import { saveProgress } from '../services/userLibrary'

const formatTime = (time) => {
  if (!Number.isFinite(time)) return '0:00'
  const minutes = Math.floor(time / 60)
  const seconds = Math.floor(time % 60).toString().padStart(2, '0')
  return `${minutes}:${seconds}`
}

const NO_PROVIDER_EPISODES = []

function ControlButton({ label, onClick, children, disabled = false, className = '' }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`glass-chip specular relative flex h-10 min-w-10 items-center justify-center rounded-full px-2 text-stone-100 transition hover:border-[#f28b70]/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70] disabled:cursor-not-allowed disabled:opacity-35 ${className}`}
    >
      {children}
    </button>
  )
}

export function VideoPlayer({ anime, episode, source = getEpisodeVideoSource({ animeId: anime.id, episode }) }) {
  const videoRef = useRef(null)
  const frameRef = useRef(null)
  const [playback, setPlayback] = useState({ playing: false, time: 0, duration: 0, volume: 0.8, muted: false, speed: 1 })
  const [mediaError, setMediaError] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)

  useEffect(() => {
    if (!videoRef.current) return
    videoRef.current.volume = playback.volume
    videoRef.current.playbackRate = playback.speed
  }, [playback.speed, playback.volume])

  const togglePlayback = () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) video.play().catch(() => setMediaError(true))
    else video.pause()
  }

  const seek = (event) => {
    const video = videoRef.current
    if (video && video.duration) video.currentTime = Number(event.target.value)
  }

  const changeVolume = (event) => {
    const volume = Number(event.target.value)
    const video = videoRef.current
    if (!video) return
    video.volume = volume
    video.muted = volume === 0
    setPlayback((current) => ({ ...current, volume, muted: volume === 0 }))
  }

  const toggleMute = () => {
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    setPlayback((current) => ({ ...current, muted: video.muted }))
  }

  const changeSpeed = (event) => {
    const speed = Number(event.target.value)
    if (videoRef.current) videoRef.current.playbackRate = speed
    setPlayback((current) => ({ ...current, speed }))
  }

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.()
    else frameRef.current?.requestFullscreen?.()
  }

  if (!source.available) {
    return (
      <section
        ref={frameRef}
        aria-label={`${anime.title}, episode ${episode} video player`}
        className="relative overflow-hidden rounded-glass-xl border border-white/10 bg-[#030305] shadow-[0_30px_90px_rgba(0,0,0,.45)]"
      >
        <div className="flex aspect-video flex-col items-center justify-center px-6 text-center">
          <p className="text-[10px] uppercase tracking-[0.28em] text-[#f5a58c]">Episode tidak tersedia</p>
          <p role="status" className="mt-3 max-w-sm text-sm leading-6 text-stone-300">
            {source.message || 'Belum ada sumber video untuk episode ini. Kamu masih bisa menelusuri daftar episode.'}
          </p>
        </div>
      </section>
    )
  }

  if (source.type === 'embed') {
    return (
      <section
        ref={frameRef}
        aria-label={`${anime.title}, episode ${episode} video player`}
        className="overflow-hidden rounded-glass-xl border border-white/10 bg-[#030305] shadow-[0_30px_90px_rgba(0,0,0,.45)]"
      >
        <div className="aspect-video w-full">
          <iframe
            className="h-full w-full"
            src={source.url}
            title={source.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-[#111116] px-4 py-2.5 text-[9px] uppercase tracking-[0.16em] text-stone-500 sm:px-5">
          <span>{source.label}</span>
          {source.channelUrl && (
            <a href={source.channelUrl} target="_blank" rel="noreferrer" className="transition hover:text-[#f5a58c]">
              Buka kanal resmi ↗
            </a>
          )}
        </div>
      </section>
    )
  }

  return (
    <section
      ref={frameRef}
      aria-label={`${anime.title}, episode ${episode} video player`}
      className="group relative overflow-hidden rounded-glass-xl border border-white/10 bg-[#030305] shadow-[0_30px_90px_rgba(0,0,0,.45)]"
    >
      <div className="relative aspect-video w-full">
        <video
          key={`${source.url}-${loadAttempt}`}
          ref={videoRef}
          className="h-full w-full bg-black object-contain"
          src={source.url}
          poster={anime.bannerImage || anime.image || fallbackArt}
          preload="metadata"
          playsInline
          loop
          onPlay={() => setPlayback((current) => ({ ...current, playing: true }))}
          onPause={() => setPlayback((current) => ({ ...current, playing: false }))}
          onTimeUpdate={(event) => {
            const time = event.currentTarget.currentTime
            setPlayback((current) => ({ ...current, time }))
          }}
          onDurationChange={(event) => {
            const duration = event.currentTarget.duration || 0
            setPlayback((current) => ({ ...current, duration }))
          }}
          onVolumeChange={(event) => {
            const volume = event.currentTarget.volume
            const muted = event.currentTarget.muted
            setPlayback((current) => ({ ...current, volume, muted }))
          }}
          onError={() => setMediaError(true)}
          onLoadedData={() => setMediaError(false)}
          onClick={togglePlayback}
          aria-label={`${anime.title} episode ${episode} preview`}
        />

        {mediaError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#09090c]/90 px-6 text-center">
            <span className="mb-3 text-[10px] uppercase tracking-[0.28em] text-[#f5a58c]">Pratinjau tidak tersedia</span>
            <p role="alert" className="max-w-sm text-sm leading-6 text-stone-300">
              Klip demo lokal gagal dimuat. Pilihan episodemu tetap tersedia di bawah.
            </p>
            <button
              type="button"
              onClick={() => {
                setMediaError(false)
                setLoadAttempt((attempt) => attempt + 1)
              }}
              className="mt-4 border border-white/20 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white transition hover:border-[#f28b70]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]"
            >
              Coba lagi
            </button>
          </div>
        )}

        {!playback.playing && !mediaError && (
          <button
            type="button"
            onClick={togglePlayback}
            aria-label="Putar pratinjau"
            className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center border border-white/35 bg-black/55 text-white shadow-[0_0_45px_rgba(242,139,112,.18)] backdrop-blur-sm transition hover:scale-105 hover:border-[#f28b70] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]"
          >
            <svg viewBox="0 0 24 24" className="ml-1 h-6 w-6" fill="currentColor" aria-hidden="true"><path d="M7 4.8v14.4L19 12 7 4.8Z" /></svg>
          </button>
        )}

        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent px-3 pb-3 pt-12 sm:px-5 sm:pb-4">
          <label className="sr-only" htmlFor="video-seek">Geser video</label>
          <input
            id="video-seek"
            type="range"
            min="0"
            max={playback.duration || 0}
            step="0.1"
            value={Math.min(playback.time, playback.duration || 0)}
            onChange={seek}
            aria-valuetext={`${formatTime(playback.time)} of ${formatTime(playback.duration)}`}
            className="mb-2 h-1.5 w-full cursor-pointer accent-[#f28b70] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]"
          />
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <div className="flex items-center gap-2">
              <ControlButton label={playback.playing ? 'Jeda pratinjau' : 'Putar pratinjau'} onClick={togglePlayback}>
                {playback.playing
                  ? <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zm8 0h4v16h-4z" /></svg>
                  : <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M7 4.8v14.4L19 12 7 4.8Z" /></svg>}
              </ControlButton>
              <span className="min-w-[76px] font-mono text-[10px] tabular-nums text-stone-300" aria-live="off">
                {formatTime(playback.time)} <span className="text-stone-600">/</span> {formatTime(playback.duration)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ControlButton label={playback.muted ? 'Nyalakan suara' : 'Bisukan'} onClick={toggleMute}>
                {playback.muted || playback.volume === 0
                  ? <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Zm5 4 5 6m0-6-5 6" /></svg>
                  : <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Zm4 4a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12" /></svg>}
              </ControlButton>
              <label className="sr-only" htmlFor="video-volume">Volume</label>
              <input
                id="video-volume"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={playback.volume}
                onChange={changeVolume}
                className="w-14 cursor-pointer accent-[#f28b70] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70] sm:w-20"
              />
              <label className="sr-only" htmlFor="video-speed">Kecepatan putar</label>
              <select
                id="video-speed"
                value={playback.speed}
                onChange={changeSpeed}
                aria-label="Kecepatan putar"
                className="h-10 rounded-full border border-white/10 bg-white/[0.06] px-3 text-[10px] text-stone-200 outline-none transition hover:border-[#f28b70]/60 focus-visible:ring-2 focus-visible:ring-[#f28b70]"
              >
                {[0.5, 0.75, 1, 1.25, 1.5, 2].map((speed) => <option key={speed} value={speed}>{speed}×</option>)}
              </select>
              <ControlButton label="Layar penuh" onClick={toggleFullscreen}>
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4" /></svg>
              </ControlButton>
            </div>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-[#111116] px-4 py-2.5 text-[9px] uppercase tracking-[0.16em] text-stone-500 sm:px-5">
        <span>{source.label}</span>
        <span>Klip demo · bukan konten episode</span>
      </div>
    </section>
  )
}

export function WatchPage() {
  const { animeId, episode: episodeParam, provider, providerAnimeId } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [detail, setDetail] = useState({ animeId: null, anime: null, status: 'loading', error: '' })
  const [providerEpisode, setProviderEpisode] = useState({ episodeId: null, episode: null, status: 'idle', error: '' })
  const [attempt, setAttempt] = useState(0)
  const [serverChoice, setServerChoice] = useState({ episodeId: null, serverId: null })
  const [serverStream, setServerStream] = useState({ key: '', status: 'idle', url: '', error: '' })
  const providerRoute = Boolean(provider)
  const detailId = providerRoute ? `${provider}:${providerAnimeId}` : animeId
  const providerEpisodeId = searchParams.get('episodeId')
  const episode = Number(episodeParam)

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

  useEffect(() => {
    if (!providerRoute || !providerEpisodeId) return undefined
    const controller = new AbortController()

    getProviderEpisodeDetails(provider, providerEpisodeId, { signal: controller.signal })
      .then((result) => setProviderEpisode({
        episodeId: providerEpisodeId,
        episode: result.episode,
        defaultStreamingUrl: result.defaultStreamingUrl,
        servers: result.servers,
        status: 'success',
        error: '',
      }))
      .catch((error) => {
        if (error.name === 'AbortError') return
        setProviderEpisode({ episodeId: providerEpisodeId, episode: null, status: 'error', error: error.message })
      })

    return () => controller.abort()
  }, [provider, providerRoute, providerEpisodeId])

  const chosenServerId = serverChoice.episodeId === providerEpisodeId ? serverChoice.serverId : null
  const streamKey = `${providerEpisodeId}:${chosenServerId}`

  useEffect(() => {
    if (!providerRoute || !chosenServerId) return undefined
    const controller = new AbortController()

    getProviderServerUrl(provider, chosenServerId, { signal: controller.signal })
      .then((url) => setServerStream({ key: streamKey, status: 'success', url, error: '' }))
      .catch((error) => {
        if (error.name === 'AbortError') return
        setServerStream({ key: streamKey, status: 'error', url: '', error: error.message })
      })

    return () => controller.abort()
  }, [provider, providerRoute, chosenServerId, streamKey])

  const currentDetail = detail.animeId === detailId
    ? detail
    : { anime: null, status: 'loading', error: '' }
  const anime = currentDetail.anime
  useEffect(() => {
    if (!anime || !Number.isSafeInteger(episode) || episode < 1) return
    saveProgress({
      id: providerRoute ? providerAnimeId : String(anime.id || animeId),
      provider: providerRoute ? provider : 'anilist',
      title: anime.title,
      image: anime.image || '',
      status: anime.status || 'Unknown',
      subtitle: anime.subtitle || anime.format || 'Anime',
      episodeCount: anime.episodeCount || null,
    }, episode, providerEpisodeId || '')
  }, [anime, animeId, episode, provider, providerAnimeId, providerEpisodeId, providerRoute])
  const providerEpisodes = anime?.providerEpisodes || NO_PROVIDER_EPISODES
  const episodeCount = anime?.episodeCount
  const episodes = useMemo(() => {
    if (providerRoute) return providerEpisodes.map((item) => item.episode)
    if (episodeCount > 0) return Array.from({ length: episodeCount }, (_, index) => index + 1)
    return Number.isInteger(episode) && episode > 0 ? [episode] : []
  }, [providerEpisodes, providerRoute, episodeCount, episode])
  const validEpisode = Number.isInteger(episode) && episode > 0 && (
    providerRoute ? episodes.includes(episode) : (!episodeCount || episode <= episodeCount)
  )
  const selectedProviderEpisode = providerEpisodes.find((item) => item.episode === episode)
  const selectedProviderEpisodeDetails = providerEpisode.episodeId === providerEpisodeId
    ? providerEpisode
    : { episode: null, status: providerEpisodeId ? 'loading' : 'idle', error: '' }
  const episodeIndex = providerEpisodes.findIndex((item) => item.episode === episode)
  const previousEpisodeNumber = providerRoute ? providerEpisodes[episodeIndex - 1]?.episode : episode - 1
  const nextEpisodeNumber = providerRoute ? providerEpisodes[episodeIndex + 1]?.episode : episode + 1
  const providerServers = selectedProviderEpisodeDetails.servers || []
  const streamState = chosenServerId
    ? (serverStream.key === streamKey ? serverStream : { status: 'loading', url: '', error: '' })
    : { status: 'success', url: selectedProviderEpisodeDetails.defaultStreamingUrl || '', error: '' }
  const activeServerName = chosenServerId
    ? providerServers.find((item) => item.id === chosenServerId)?.name
    : 'Default'
  const providerSource = () => {
    if (!providerEpisodeId) return { available: false, message: 'ID episode provider tidak ditemukan. Buka episode dari halaman detail anime.' }
    if (selectedProviderEpisodeDetails.status === 'error') return { available: false, message: selectedProviderEpisodeDetails.error }
    if (selectedProviderEpisodeDetails.status !== 'success') return { available: false, message: 'Memuat sumber video…' }
    if (streamState.status === 'loading') return { available: false, message: 'Memuat server…' }
    if (streamState.status === 'error') return { available: false, message: streamState.error }
    if (!streamState.url) return { available: false, message: 'Server default tidak tersedia. Pilih server lain di bawah pemutar.' }
    return {
      available: true,
      provider: provider,
      type: 'embed',
      url: streamState.url,
      label: `${provider} · ${activeServerName || 'Server'}`,
      title: `${anime.title} episode ${episode}`,
    }
  }
  const source = anime && validEpisode
    ? (providerRoute ? providerSource() : getEpisodeVideoSource({ animeId: anime.id, episode }))
    : null

  const retry = () => {
    setDetail({ animeId: detailId, anime: null, status: 'loading', error: '' })
    setAttempt((current) => current + 1)
  }
  const goBack = () => {
    navigate(providerRoute ? `/provider/${provider}/anime/${encodeURIComponent(providerAnimeId)}` : `/anime/${animeId}`)
  }
  const goToEpisode = (number) => {
    if (providerRoute) {
      const target = providerEpisodes.find((item) => item.episode === number)
      if (!target) return
      navigate(`/provider/${provider}/anime/${encodeURIComponent(providerAnimeId)}/episode/${number}?episodeId=${encodeURIComponent(target.episodeId)}`)
      return
    }
    navigate(`/watch/${animeId}/${number}`)
  }
  const previousEpisode = () => {
    if (previousEpisodeNumber) goToEpisode(previousEpisodeNumber)
  }
  const nextEpisode = () => {
    if (nextEpisodeNumber) goToEpisode(nextEpisodeNumber)
  }

  return (
    <main className="min-h-screen text-stone-100">
      <div className="mx-auto max-w-[1600px] px-4 pb-16 pt-6 sm:px-7 sm:pt-9 lg:px-12">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={goBack}
            className="glass-chip inline-flex items-center gap-2 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.17em] text-stone-300 transition duration-300 hover:border-[#f28b70]/55 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]"
          >
            <span aria-hidden="true">←</span> Kembali ke detail
          </button>
          <Link to="/" className="text-[9px] font-semibold uppercase tracking-[0.25em] text-stone-500 transition hover:text-[#f5a58c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]">
AnimeStream <span className="text-stone-700">/</span> Tonton
          </Link>
        </div>

        {!anime ? (
          <SectionState
            status={currentDetail.status}
            error={currentDetail.error}
            onRetry={retry}
            emptyMessage="Anime ini tidak ditemukan."
            loadingMessage={providerRoute ? `Memuat detail anime dari ${provider}…` : 'Memuat detail anime…'}
          />
        ) : !validEpisode ? (
          <section role="alert" className="glass rise rounded-glass-xl border-[#ff8a70]/25 px-5 py-12 sm:px-8">
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#f5a58c]">Episode tidak tersedia</p>
            <h1 className="mt-3 font-display text-3xl text-white">Nomor episode di luar rentang.</h1>
            <p className="mt-3 text-sm text-stone-400">
              {providerRoute
                ? 'Pilih episode dari daftar episode provider.'
                : episodeCount ? `Pilih episode dari 1 sampai ${episodeCount}.` : 'Pilih nomor episode yang valid untuk melanjutkan.'}
            </p>
            {episodes.length > 0 && (
              <button type="button" onClick={() => goToEpisode(episodes[0])} className="mt-6 rounded-full bg-[#f28b70] px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#1b0d09] shadow-[0_10px_28px_rgba(242,139,112,0.3)] transition duration-300 hover:bg-[#ffab8f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                Ke episode {episodes[0]}
              </button>
            )}
          </section>
        ) : (
          <>
            <div className="relative mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5 before:absolute before:bottom-[-1px] before:left-0 before:h-px before:w-16 before:bg-[#f28b70]/75">
              <div className="min-w-0">
                <p className="mb-2 text-[9px] font-semibold uppercase tracking-[0.34em] text-[#f5a58c]">Sedang ditonton</p>
                <h1 className="max-w-4xl truncate font-display text-3xl leading-tight tracking-[-0.04em] text-white sm:text-4xl">
                  {anime.title}
                </h1>
                <p className="mt-2 text-xs uppercase tracking-[0.16em] text-stone-400">
                  Episode {episode} <span className="mx-2 text-stone-700">/</span> {episodeCount ? `${episodeCount} episode` : 'Jumlah episode tidak tersedia'}
                </p>
              </div>
              <div className="flex items-center gap-2 text-[9px] uppercase tracking-[0.17em] text-stone-500">
                <span className="h-1.5 w-1.5 bg-[#f28b70]" />
                {providerRoute ? 'Streaming provider' : source?.provider === 'youtube' ? 'Embed YouTube resmi' : 'Pemutar pratinjau'}
              </div>
            </div>

            <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_350px] xl:gap-6">
              <div className="glass min-w-0 rounded-glass-xl p-2 shadow-glass sm:p-3">
                <VideoPlayer key={`${anime.id}-${episode}-${streamState.url}`} anime={anime} episode={episode} source={source} />
                {providerRoute && providerServers.length > 0 && (
                  <section aria-label="Pilih server" className="glass mt-4 rounded-xl p-4">
                    <p className="mb-2 text-[9px] uppercase tracking-[0.2em] text-stone-400">Server (ganti jika video tidak muncul)</p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setServerChoice({ episodeId: providerEpisodeId, serverId: null })}
                        aria-pressed={!chosenServerId}
                        className={`rounded-full border px-3 py-2 text-[10px] uppercase tracking-[0.12em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70] ${!chosenServerId ? 'border-[#f28b70] bg-[#f28b70]/15 text-white' : 'border-white/15 text-stone-400 hover:border-white/30 hover:text-white'}`}
                      >
                        Default
                      </button>
                      {providerServers.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setServerChoice({ episodeId: providerEpisodeId, serverId: item.id })}
                          aria-pressed={chosenServerId === item.id}
                          className={`rounded-full border px-3 py-2 text-[10px] uppercase tracking-[0.12em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70] ${chosenServerId === item.id ? 'border-[#f28b70] bg-[#f28b70]/15 text-white' : 'border-white/15 text-stone-400 hover:border-white/30 hover:text-white'}`}
                        >
                          {item.quality ? `${item.quality} · ` : ''}{item.name}
                        </button>
                      ))}
                    </div>
                  </section>
                )}
                <section className="mt-3 flex flex-col justify-between gap-4 border-t border-white/[0.08] px-1 py-4 sm:flex-row sm:items-center sm:px-2">
                  <div className="flex items-center gap-3">
                    <img src={anime.image || fallbackArt} alt="" className="h-14 w-10 border border-white/10 object-cover" onError={(event) => { event.currentTarget.src = fallbackArt }} />
                    <div>
                      <p className="text-[9px] uppercase tracking-[0.2em] text-stone-400">Episode terpilih</p>
                      <p className="mt-1 text-sm font-medium text-white">
                        {selectedProviderEpisodeDetails.episode?.title || selectedProviderEpisode?.title || `Episode ${episode}`}
                      </p>
                      <p className="mt-0.5 text-[10px] text-stone-500">
                        {providerRoute ? 'Detail episode provider' : 'Judul episode tidak disediakan AniList'}
                      </p>
                      {providerRoute && selectedProviderEpisodeDetails.status === 'error' && (
                        <p role="alert" className="mt-2 max-w-xs text-[10px] leading-5 text-[#ffad98]">{selectedProviderEpisodeDetails.error}</p>
                      )}
                      {providerRoute && !providerEpisodeId && (
                        <p role="status" className="mt-2 max-w-xs text-[10px] leading-5 text-stone-500">
                          ID episode provider tidak ada; hanya menampilkan metadata daftar.
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={previousEpisode}
                      disabled={!previousEpisodeNumber}
                      aria-label={`Ke episode sebelumnya${previousEpisodeNumber ? ` ${previousEpisodeNumber}` : ''}`}
                      className="glass-chip rounded-glass-md px-4 py-3 text-left text-[9px] font-semibold uppercase tracking-[0.14em] text-stone-300 transition duration-300 hover:border-[#f28b70]/55 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <span className="mb-1 block text-stone-500">← Sebelumnya</span>
                      {previousEpisodeNumber ? `Episode ${previousEpisodeNumber}` : 'Awal'}
                    </button>
                    <button
                      type="button"
                      onClick={nextEpisode}
                      disabled={!nextEpisodeNumber}
                      aria-label={`Ke episode berikutnya${nextEpisodeNumber ? ` ${nextEpisodeNumber}` : ''}`}
                      className="glass-chip rounded-glass-md px-4 py-3 text-right text-[9px] font-semibold uppercase tracking-[0.14em] text-stone-300 transition duration-300 hover:border-[#f28b70]/55 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <span className="mb-1 block text-stone-500">Berikutnya →</span>
                      {nextEpisodeNumber ? `Episode ${nextEpisodeNumber}` : 'Akhir'}
                    </button>
                  </div>
                </section>
              </div>

              <aside className="glass overflow-hidden rounded-glass-xl shadow-glass">
                <div className="flex items-end justify-between border-b border-white/10 px-4 py-4">
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.25em] text-[#f5a58c]">Seri ini</p>
                    <h2 className="mt-1 font-display text-xl text-white">Episode</h2>
                  </div>
                  <span className="pb-0.5 text-[9px] uppercase tracking-[0.16em] text-stone-400">
                    {episodeCount ? `${episodeCount} total` : 'Jumlah tidak diketahui'}
                  </span>
                </div>
                <div className="no-scrollbar max-h-[470px] overflow-y-auto p-2" aria-label="Episode list">
                  {episodes.map((number) => {
                    const selected = number === episode
                    return (
                      <button
                        key={number}
                        type="button"
                        onClick={() => goToEpisode(number)}
                        aria-current={selected ? 'true' : undefined}
                        className={`group my-0.5 flex w-full items-center gap-3 rounded-xl border-l-2 px-3 py-3 text-left transition duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#f28b70] ${
                          selected
                            ? 'border-[#f28b70] bg-[linear-gradient(90deg,rgba(242,139,112,.18),rgba(242,139,112,.04)_70%,transparent)] shadow-[inset_3px_0_18px_rgba(242,139,112,.1)]'
                            : 'border-transparent hover:border-white/25 hover:bg-white/[0.05]'
                        }`}
                      >
                        <span className={`w-8 font-mono text-[11px] ${selected ? 'text-[#f5a58c]' : 'text-stone-500'}`}>
                          {String(number).padStart(2, '0')}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block text-xs font-medium ${selected ? 'text-white' : 'text-stone-300'}`}>
                            {providerRoute ? providerEpisodes.find((item) => item.episode === number)?.title : `Episode ${number}`}
                          </span>
                          <span className="mt-0.5 block text-[9px] uppercase tracking-[0.12em] text-stone-600">
                            {providerRoute ? provider : 'Judul episode tidak tersedia'}
                          </span>
                        </span>
                        {selected && <span className="h-1.5 w-1.5 bg-[#f28b70]" aria-hidden="true" />}
                      </button>
                    )
                  })}
                </div>
                {!episodeCount && (
                  <p className="border-t border-white/[0.08] px-4 py-3 text-[10px] leading-5 text-stone-500">
                    AniList tidak mencantumkan jumlah episode untuk seri ini.
                  </p>
                )}
              </aside>
            </div>

            {source?.provider === 'localDemo' && (
              <p className="mt-8 border-l border-[#f28b70]/60 pl-3 text-[10px] leading-5 text-stone-500">
Mode pratinjau: pemutar ini memakai klip abstrak lokal, bukan episode anime. Tidak ada layanan video eksternal yang terhubung.
              </p>
            )}
          </>
        )}
      </div>
    </main>
  )
}
