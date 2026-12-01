import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Navbar } from './Navbar'
import { readLibrary, saveProgress } from '../services/userLibrary'

export function SiteLayout() {
  const location = useLocation()

  useEffect(() => {
    const providerMatch = location.pathname.match(/^\/provider\/([^/]+)\/anime\/([^/]+)\/episode\/(\d+)$/)
    const animeMatch = location.pathname.match(/^\/watch\/([^/]+)\/(\d+)$/)
    if (!providerMatch && !animeMatch) return
    const provider = providerMatch?.[1] || 'anilist'
    const animeId = decodeURIComponent(providerMatch?.[2] || animeMatch?.[1])
    const episode = Number(providerMatch?.[3] || animeMatch?.[2])
    const episodeId = new URLSearchParams(location.search).get('episodeId') || ''

    let lastSavedAt = 0
    const savePlaybackPosition = (event) => {
      const video = event.target
      if (!(video instanceof HTMLVideoElement)) return
      const now = Date.now()
      if (event.type === 'timeupdate' && now - lastSavedAt < 5000) return
      lastSavedAt = now
      const existing = readLibrary().progress.find((item) => item.key === `${provider}:${animeId}`)
      if (existing) saveProgress(existing, episode, episodeId || existing.episodeId, video.currentTime)
    }

    document.addEventListener('timeupdate', savePlaybackPosition, true)
    document.addEventListener('pause', savePlaybackPosition, true)
    document.addEventListener('ended', savePlaybackPosition, true)
    return () => {
      document.removeEventListener('timeupdate', savePlaybackPosition, true)
      document.removeEventListener('pause', savePlaybackPosition, true)
      document.removeEventListener('ended', savePlaybackPosition, true)
    }
  }, [location.pathname, location.search])

  return (
    <>
      <Navbar />
      <Outlet />
    </>
  )
}
