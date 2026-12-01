const STORAGE_KEY = 'animestream-user-library-v1'
const LEGACY_PROGRESS_KEY = 'animestream-last-watched-otakudesu'
const CHANGE_EVENT = 'animestream:library-change'

const emptyLibrary = () => ({ version: 1, watchlist: [], progress: [] })

function validAnime(item) {
  return item && typeof item.id === 'string' && typeof item.provider === 'string'
    && typeof item.title === 'string' && typeof item.status === 'string'
}

export function readLibrary() {
  let result = emptyLibrary()
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null')
    if (value?.version === 1 && Array.isArray(value.watchlist) && Array.isArray(value.progress)) {
      result = {
        version: 1,
        watchlist: value.watchlist.filter(validAnime),
        progress: value.progress.filter((item) => validAnime(item)
          && Number.isSafeInteger(item.episode) && item.episode > 0
          && Number.isFinite(item.watchedAt)),
      }
    }
  } catch {
    // Browser storage can be disabled or contain malformed data.
  }
  if (result.progress.length === 0) {
    try {
      const legacy = JSON.parse(window.localStorage.getItem(LEGACY_PROGRESS_KEY) || 'null')
      if (legacy && typeof legacy.anime === 'string' && Number.isSafeInteger(legacy.episode) && typeof legacy.episodeId === 'string') {
        const title = legacy.anime.replaceAll('-', ' ')
        result.progress.push({
          key: `otakudesu:${legacy.anime}`, id: legacy.anime, provider: 'otakudesu', title,
          image: '', status: 'Unknown', episode: legacy.episode, episodeId: legacy.episodeId,
          currentTime: Number.isFinite(legacy.currentTime) ? legacy.currentTime : 0,
          watchedAt: Number.isFinite(legacy.watchedAt) ? legacy.watchedAt : Date.now(),
        })
      }
    } catch { /* Ignore invalid legacy data. */ }
  }
  return result
}

function writeLibrary(library) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(library))
    window.dispatchEvent(new Event(CHANGE_EVENT))
    return true
  } catch {
    return false
  }
}

export function libraryItemId(provider, id) {
  return `${provider}:${id}`
}

export function setWatchlistStatus(anime, status) {
  if (!anime?.id || !anime?.provider) return false
  const library = readLibrary()
  const id = libraryItemId(anime.provider, anime.id)
  const existing = library.watchlist.find((item) => item.key === id)
  if (!status) library.watchlist = library.watchlist.filter((item) => item.key !== id)
  else if (['planned', 'watching', 'completed'].includes(status)) {
    const item = { ...existing, ...anime, key: id, status, updatedAt: Date.now() }
    library.watchlist = [item, ...library.watchlist.filter((entry) => entry.key !== id)]
  } else return false
  return writeLibrary(library)
}

export function saveProgress(anime, episode, episodeId = '', currentTime = 0) {
  if (!anime?.id || !anime?.provider || !Number.isSafeInteger(episode) || episode < 1) return false
  const library = readLibrary()
  const key = libraryItemId(anime.provider, anime.id)
  const record = {
    ...anime,
    key,
    episode,
    episodeId,
    currentTime: Number.isFinite(currentTime) && currentTime >= 0 ? currentTime : 0,
    watchedAt: Date.now(),
  }
  library.progress = [record, ...library.progress.filter((item) => item.key !== key)]
  const saved = writeLibrary(library)
  if (saved && anime.provider === 'otakudesu') {
    try {
      window.localStorage.setItem(LEGACY_PROGRESS_KEY, JSON.stringify({
        anime: anime.id, episode, episodeId, currentTime: record.currentTime, watchedAt: record.watchedAt,
      }))
    } catch { /* Legacy resume storage is optional. */ }
  }
  return saved
}

export function subscribeLibrary(callback) {
  window.addEventListener(CHANGE_EVENT, callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback)
    window.removeEventListener('storage', callback)
  }
}
