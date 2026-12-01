const ANILIST_ENDPOINT = 'https://graphql.anilist.co'

const MEDIA_QUERY = `
  query AnimeCatalog(
    $page: Int!
    $perPage: Int!
    $sort: [MediaSort]
    $status: MediaStatus
    $search: String
  ) {
    Page(page: $page, perPage: $perPage) {
      media(
        type: ANIME
        isAdult: false
        sort: $sort
        status: $status
        search: $search
      ) {
        id
        title {
          romaji
          english
          native
        }
        coverImage {
          extraLarge
          large
        }
        bannerImage
        description(asHtml: false)
        genres
        format
        episodes
        duration
        averageScore
        seasonYear
        status
        nextAiringEpisode {
          episode
          airingAt
        }
      }
    }
  }
`

const ANIME_DETAIL_QUERY = `
  query AnimeDetails($id: Int!) {
    Media(id: $id, type: ANIME) {
      id
      title {
        romaji
        english
        native
      }
      coverImage {
        extraLarge
        large
      }
      bannerImage
      description(asHtml: false)
      genres
      format
      episodes
      duration
      averageScore
      seasonYear
      startDate {
        year
      }
      status
    }
  }
`

function formatLabel(format) {
  if (!format) return 'Anime'
  return format.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function cleanDescription(description = '') {
  const parser = new DOMParser()
  return parser.parseFromString(description, 'text/html').body.textContent
    .replace(/\s+/g, ' ')
    .trim()
}

function mapAnime(media, { fullDescription = false } = {}) {
  const title = media.title.english || media.title.romaji || media.title.native || 'Untitled anime'
  const synopsis = cleanDescription(media.description)
  const episodeCount = Number.isSafeInteger(media.episodes) && media.episodes > 0
    ? media.episodes
    : null

  return {
    id: media.id,
    title,
    titleVariants: [media.title.romaji, media.title.english, media.title.native]
      .filter((alternative, index, titles) => alternative && titles.indexOf(alternative) === index),
    alternativeTitles: [media.title.english, media.title.romaji, media.title.native]
      .filter((alternative, index, titles) => alternative && alternative !== title && titles.indexOf(alternative) === index),
    subtitle: media.genres.slice(0, 2).join(' · ') || formatLabel(media.format),
    image: media.coverImage.extraLarge || media.coverImage.large || media.bannerImage,
    bannerImage: media.bannerImage || media.coverImage.extraLarge || media.coverImage.large,
    description: fullDescription || synopsis.length <= 280 ? synopsis : `${synopsis.slice(0, 277).trimEnd()}…`,
    genres: media.genres,
    format: formatLabel(media.format),
    episodes: episodeCount ? `${episodeCount} episodes` : 'Episode count unavailable',
    episodeCount,
    status: media.status?.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()) || 'Unknown',
    score: media.averageScore ? (media.averageScore / 10).toFixed(1) : null,
    year: media.seasonYear || media.startDate?.year ? String(media.seasonYear || media.startDate.year) : 'Year unknown',
    duration: media.duration,
    nextAiringEpisode: media.nextAiringEpisode,
  }
}

async function requestAniList(query, variables, signal) {
  let response

  try {
    response = await fetch(ANILIST_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query, variables }),
      signal,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('Could not reach AniList. Check your internet connection and try again.')
  }

  if (!response.ok) {
    throw new Error(`AniList request failed (${response.status}). Please try again.`)
  }

  const payload = await response.json()
  if (payload.errors?.length) {
    throw new Error(payload.errors.map((error) => error.message).join(' '))
  }

  return payload.data
}

async function fetchAnime({ sort, status, search, signal, perPage = 12 }) {
  const data = await requestAniList(
    MEDIA_QUERY,
    { page: 1, perPage, sort, status, search },
    signal,
  )
  return data.Page.media.map((media) => mapAnime(media))
}

export async function getAnimeDetails(id, options = {}) {
  const data = await requestAniList(ANIME_DETAIL_QUERY, { id: Number(id) }, options.signal)
  if (!data.Media) throw new Error('Anime title was not found.')
  return mapAnime(data.Media, { fullDescription: true })
}

export function getTrendingAnime(options = {}) {
  return fetchAnime({ sort: ['TRENDING_DESC'], ...options })
}

export function getPopularAnime(options = {}) {
  return fetchAnime({ sort: ['POPULARITY_DESC'], ...options })
}

export function getCurrentlyAiringAnime(options = {}) {
  return fetchAnime({ sort: ['POPULARITY_DESC'], status: 'RELEASING', ...options })
}

export function searchAnime(search, options = {}) {
  return fetchAnime({ sort: ['SEARCH_MATCH'], search, ...options })
}
