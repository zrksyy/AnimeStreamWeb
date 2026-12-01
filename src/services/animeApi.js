// Default '/api' dilayani proxy Vite (dev & preview) ke server lokal di ./server.
// Untuk deploy, set VITE_ANIME_API_BASE_URL ke URL API milik sendiri.
const API_BASE_URL = (import.meta.env.VITE_ANIME_API_BASE_URL || '/api')
  .replace(/\/+$/, '')
const API_PROVIDERS = new Set(['otakudesu'])
const MAX_CONCURRENT_SEARCHES = 3
const GENRE_CACHE_KEY = 'animestream-otakudesu-genres-v1'
const ANIME_INDEX_CACHE_KEY = 'animestream-otakudesu-index-v1'
let genreListCache = null
let animeIndexCache = null
let activeSearches = 0
const waitingSearches = []

function scheduleSearch(work, signal) {
  return new Promise((resolve, reject) => {
    const abortError = () => {
      const error = new Error('The operation was aborted.')
      error.name = 'AbortError'
      return error
    }
    const removeFromQueue = (entry) => {
      const index = waitingSearches.indexOf(entry)
      if (index >= 0) waitingSearches.splice(index, 1)
      signal?.removeEventListener('abort', entry.onAbort)
    }
    const start = (entry) => {
      removeFromQueue(entry)
      if (signal?.aborted) {
        reject(abortError())
        return
      }
      activeSearches += 1
      Promise.resolve()
        .then(work)
        .then(resolve, reject)
        .finally(() => {
          activeSearches -= 1
          const next = waitingSearches.shift()
          if (next) next.start(next)
        })
    }
    const entry = {
      start,
      onAbort: () => {
        removeFromQueue(entry)
        reject(abortError())
      },
    }
    if (signal?.aborted) {
      reject(abortError())
    } else if (activeSearches < MAX_CONCURRENT_SEARCHES) {
      start(entry)
    } else {
      waitingSearches.push(entry)
      signal?.addEventListener('abort', entry.onAbort, { once: true })
    }
  })
}

function providerPath(provider, resource, id) {
  if (!API_PROVIDERS.has(provider)) {
    throw new Error(`The Anime API does not support the "${provider}" provider.`)
  }

  return `/${provider}/${resource}/${encodeURIComponent(id)}`
}

async function request(path, { signal } = {}) {
  return scheduleSearch(async () => {
    let response

    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        headers: { Accept: 'application/json' },
        signal,
      })
    } catch (error) {
      if (error.name === 'AbortError') throw error
      throw new Error('Could not reach the Anime API. Check your internet connection and try again.')
    }

    if (!response.ok) {
      throw new Error(`Anime API request to ${path} failed (${response.status}). Please try again.`)
    }

    try {
      return await response.json()
    } catch (error) {
      if (error.name === 'AbortError') throw error
      throw new Error('Anime API returned an invalid response. Please try again.')
    }
  }, signal)
}

export async function getOngoingAnimeList({ page = 1, signal } = {}) {
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new TypeError('Anime API page must be a positive integer.')
  }

  const payload = await request(`/otakudesu/ongoing?page=${page}`, { signal })
  const animeList = payload?.data?.animeList

  if (!Array.isArray(animeList)) {
    throw new Error('Anime API returned an unexpected anime list response.')
  }

  return animeList
}

function normalizeEpisode(episode, index, context) {
  if (
    !episode
    || typeof episode !== 'object'
    || typeof episode.title !== 'string'
    || typeof episode.episodeId !== 'string'
    || episode.episodeId.trim() === ''
  ) {
    throw new Error(`Anime API returned a malformed ${context} episode.`)
  }

  const numberMatch = episode.title.match(/\d+/)
  const number = numberMatch ? Number(numberMatch[0]) : index + 1
  if (!Number.isSafeInteger(number) || number < 1) {
    throw new Error(`Anime API returned a malformed ${context} episode number.`)
  }

  return {
    episode: number,
    title: /^\d+$/.test(episode.title.trim()) ? `Episode ${number}` : episode.title.trim(),
    episodeId: episode.episodeId,
    thumbnail: null,
  }
}

function requireDetails(payload) {
  const details = payload?.data?.details
  if (!details || typeof details !== 'object' || Array.isArray(details)) {
    throw new Error('Anime API returned an unexpected anime detail response.')
  }

  if (typeof details.title !== 'string' || details.title.trim() === '') {
    throw new Error('Anime API returned malformed detail data.')
  }

  return details
}

function validateOptionalStrings(details, fields, context) {
  for (const field of fields) {
    if (details[field] !== undefined && details[field] !== null && typeof details[field] !== 'string') {
      throw new Error(`Anime API returned malformed ${context} ${field} data.`)
    }
  }
}

export async function getProviderAnimeDetails(provider, providerAnimeId, { signal } = {}) {
  if (typeof providerAnimeId !== 'string' || providerAnimeId.trim() === '') {
    throw new TypeError('A provider anime ID is required.')
  }

  const path = providerPath(provider, 'anime', providerAnimeId)
  const payload = await request(path, { signal })
  const details = requireDetails(payload)
  if (!Array.isArray(details.episodeList)) {
    throw new Error('Anime API returned malformed anime episode data.')
  }
  validateOptionalStrings(details, ['japanese', 'type', 'poster', 'status', 'score', 'aired', 'duration'], 'anime')
  const providerEpisodes = details.episodeList
    .map((episode, index) => normalizeEpisode(episode, index, 'anime'))
    .sort((first, second) => first.episode - second.episode)
  const synopsis = details.synopsis?.paragraphList

  if (
    details.synopsis !== undefined
    && (!details.synopsis || typeof details.synopsis !== 'object' || Array.isArray(details.synopsis))
  ) {
    throw new Error('Anime API returned malformed anime synopsis data.')
  }

  if (synopsis !== undefined && (!Array.isArray(synopsis) || synopsis.some((line) => typeof line !== 'string'))) {
    throw new Error('Anime API returned malformed anime synopsis data.')
  }

  if (details.genreList !== undefined && !Array.isArray(details.genreList)) {
    throw new Error('Anime API returned malformed anime genre data.')
  }

  return {
    id: providerAnimeId,
    provider,
    title: details.title,
    alternativeTitles: typeof details.japanese === 'string' && details.japanese ? [details.japanese] : [],
    subtitle: details.type || 'Anime',
    image: typeof details.poster === 'string' ? details.poster : '',
    bannerImage: typeof details.poster === 'string' ? details.poster : '',
    description: Array.isArray(synopsis) ? synopsis.join('\n\n') : '',
    genres: (details.genreList || []).map((genre) => {
      if (!genre || typeof genre.title !== 'string') {
        throw new Error('Anime API returned malformed anime genre data.')
      }
      return genre.title
    }),
    format: details.type || 'Anime',
    status: details.status || 'Unknown',
    score: details.score || null,
    year: details.aired || 'Year unavailable',
    duration: details.duration || null,
    episodeCount: providerEpisodes.length,
    providerEpisodes,
  }
}

export async function getProviderEpisodeDetails(provider, providerEpisodeId, { signal } = {}) {
  if (typeof providerEpisodeId !== 'string' || providerEpisodeId.trim() === '') {
    throw new TypeError('A provider episode ID is required.')
  }

  const path = providerPath(provider, 'episode', providerEpisodeId)
  const payload = await request(path, { signal })
  const details = requireDetails(payload)

  if (
    typeof details.animeId !== 'string'
    || details.animeId.trim() === ''
    || typeof details.title !== 'string'
    || details.title.trim() === ''
    || !Array.isArray(details.info?.episodeList)
  ) {
    throw new Error('Anime API returned malformed episode details.')
  }
  validateOptionalStrings(details, ['releaseTime'], 'episode')

  const servers = []
  const qualityList = Array.isArray(details.server?.qualityList) ? details.server.qualityList : []
  for (const quality of qualityList) {
    for (const item of Array.isArray(quality?.serverList) ? quality.serverList : []) {
      if (item && typeof item.serverId === 'string' && item.serverId) {
        servers.push({ id: item.serverId, name: String(item.title || 'Server'), quality: String(quality.title || '') })
      }
    }
  }

  return {
    defaultStreamingUrl: typeof details.defaultStreamingUrl === 'string' ? details.defaultStreamingUrl : '',
    servers,
    episode: {
      episode: null,
      title: details.title,
      episodeId: providerEpisodeId,
      thumbnail: null,
    },
    animeId: details.animeId,
    releaseTime: details.releaseTime || '',
    previousEpisodeId: details.prevEpisode?.episodeId || null,
    nextEpisodeId: details.nextEpisode?.episodeId || null,
    episodes: details.info.episodeList.map((episode, index) => normalizeEpisode(episode, index, 'episode')),
  }
}

export async function getProviderServerUrl(provider, serverId, { signal } = {}) {
  if (typeof serverId !== 'string' || serverId.trim() === '') {
    throw new TypeError('A server ID is required.')
  }

  const payload = await request(providerPath(provider, 'server', serverId), { signal })
  const url = payload?.data?.details?.url ?? payload?.data?.url

  if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) {
    throw new Error('Server ini tidak mengembalikan tautan video. Coba server lain.')
  }

  return url
}

function listPayload(payload, key) {
  const items = payload?.data?.[key]
  if (!Array.isArray(items)) throw new Error('Anime API returned an unexpected anime list response.')
  const pg = payload?.pagination
  return {
    items,
    pagination: pg ? { page: pg.currentPage || 1, totalPages: pg.totalPages || pg.currentPage || 1, hasNext: Boolean(pg.hasNextPage), hasPrev: Boolean(pg.hasPrevPage) } : null,
  }
}

function pageQuery(page) {
  if (!Number.isSafeInteger(page) || page < 1) throw new TypeError('Anime API page must be a positive integer.')
  return `page=${page}`
}

export async function getCatalogPage(kind, { page = 1, genreId, signal } = {}) {
  if (kind === 'ongoing' || kind === 'completed') {
    return listPayload(await request(`/otakudesu/${kind}?${pageQuery(page)}`, { signal }), 'animeList')
  }
  if (kind === 'genre') {
    if (!genreId) throw new TypeError('A genre ID is required.')
    return listPayload(await request(`/otakudesu/genre/${encodeURIComponent(genreId)}?${pageQuery(page)}`, { signal }), 'animeList')
  }
  throw new Error(`Unknown catalog "${kind}".`)
}

export async function searchCatalog(query, { signal } = {}) {
  const q = query.trim().slice(0, 50)
  if (!q) throw new TypeError('A search query is required.')
  const result = listPayload(
    await request(`/otakudesu/search?q=${encodeURIComponent(q)}`, { signal }),
    'animeList',
  )
  if (result.items.some((anime) => (
    !anime
    || typeof anime.animeId !== 'string'
    || !anime.animeId.trim()
    || typeof anime.title !== 'string'
    || !anime.title.trim()
  ))) {
    throw new Error('Anime API returned malformed Otakudesu search results.')
  }
  return result
}

export async function getAllAnimeIndex({ signal } = {}) {
  if (animeIndexCache) return animeIndexCache

  try {
    const cached = JSON.parse(window.sessionStorage.getItem(ANIME_INDEX_CACHE_KEY) || 'null')
    if (Array.isArray(cached) && cached.every((group) => (
      group
      && typeof group.startWith === 'string'
      && Array.isArray(group.animeList)
      && group.animeList.every((anime) => (
        anime && typeof anime.animeId === 'string' && typeof anime.title === 'string'
      ))
    ))) {
      animeIndexCache = cached
      return cached
    }
  } catch {
    // Continue with the API request when session storage is unavailable.
  }

  const payload = await request('/otakudesu/anime', { signal })
  const groups = payload?.data?.list
  if (!Array.isArray(groups)) throw new Error('Anime API returned an unexpected anime index response.')
  if (groups.some((group) => (
    !group
    || typeof group.startWith !== 'string'
    || !Array.isArray(group.animeList)
    || group.animeList.some((anime) => (
      !anime || typeof anime.animeId !== 'string' || typeof anime.title !== 'string'
    ))
  ))) {
    throw new Error('Anime API returned malformed anime index data.')
  }

  animeIndexCache = groups
  try {
    window.sessionStorage.setItem(ANIME_INDEX_CACHE_KEY, JSON.stringify(groups))
  } catch {
    // The in-memory cache remains available for this app session.
  }
  return groups
}

export async function getGenreList({ signal } = {}) {
  if (genreListCache) return genreListCache

  try {
    const cached = JSON.parse(window.sessionStorage.getItem(GENRE_CACHE_KEY) || 'null')
    if (Array.isArray(cached) && cached.every((genre) => (
      genre && typeof genre.genreId === 'string' && typeof genre.title === 'string'
    ))) {
      genreListCache = cached
      return cached
    }
  } catch {
    // Continue with the API request when session storage is unavailable.
  }

  const payload = await request('/otakudesu/genre', { signal })
  const genres = payload?.data?.genreList
  if (!Array.isArray(genres)) throw new Error('Anime API returned an unexpected genre response.')
  if (genres.some((genre) => (
    !genre || typeof genre.genreId !== 'string' || typeof genre.title !== 'string'
  ))) {
    throw new Error('Anime API returned malformed genre data.')
  }

  genreListCache = genres
  try {
    window.sessionStorage.setItem(GENRE_CACHE_KEY, JSON.stringify(genres))
  } catch {
    // The in-memory cache remains available for this app session.
  }
  return genres
}

export async function getScheduleList({ signal } = {}) {
  const payload = await request('/otakudesu/schedule', { signal })
  const scheduleList = payload?.data?.scheduleList
  if (!Array.isArray(scheduleList)) {
    throw new Error('Anime API returned an unexpected schedule response.')
  }
  if (scheduleList.some((day) => (
    !day
    || typeof day.title !== 'string'
    || !Array.isArray(day.animeList)
    || day.animeList.some((anime) => (
      !anime || typeof anime.title !== 'string' || typeof anime.animeId !== 'string'
    ))
  ))) {
    throw new Error('Anime API returned malformed schedule data.')
  }
  return scheduleList
}
