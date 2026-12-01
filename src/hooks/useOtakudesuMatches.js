import { useEffect, useRef, useState } from 'react'
import { searchCatalog } from '../services/animeApi'

const MATCH_CACHE_KEY = 'animestream-otakudesu-matches-v1'
const MAX_CONCURRENT_MATCHES = 3
const configuredThreshold = Number(import.meta.env.VITE_OTAKUDESU_MATCH_THRESHOLD || 0.76)

// Override with VITE_OTAKUDESU_MATCH_THRESHOLD (0–1) to tune fuzzy title matching.
export const MATCH_SIMILARITY_THRESHOLD = Number.isFinite(configuredThreshold)
  ? Math.min(1, Math.max(0, configuredThreshold))
  : 0.76

function readCache() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(MATCH_CACHE_KEY) || '{}')
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {}
    return Object.fromEntries(Object.entries(stored).filter(([, record]) => (
      record
      && (record.match === null || (
        typeof record.match?.slug === 'string'
        && typeof record.match?.title === 'string'
      ))
    )))
  } catch {
    return {}
  }
}

function persistRecord(id, record) {
  try {
    const stored = readCache()
    stored[id] = record
    window.localStorage.setItem(MATCH_CACHE_KEY, JSON.stringify(stored))
  } catch {
    // Matching remains available in memory when browser storage is unavailable.
  }
}

function normalizeTitle(title) {
  return title
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\bsubtitle\s+indonesia\b|\bsub\s+indo\b/gi, ' ')
    .replace(/\bseason(?:\s+(?:\d+|[ivxlcdm]+))?\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function similarity(first, second) {
  const left = normalizeTitle(first)
  const right = normalizeTitle(second)
  if (!left || !right) return 0
  if (left === right) return 1

  const previous = Array.from({ length: right.length + 1 }, (_, index) => index)
  for (let row = 1; row <= left.length; row += 1) {
    let diagonal = previous[0]
    previous[0] = row
    for (let column = 1; column <= right.length; column += 1) {
      const above = previous[column]
      previous[column] = Math.min(
        previous[column] + 1,
        previous[column - 1] + 1,
        diagonal + (left[row - 1] === right[column - 1] ? 0 : 1),
      )
      diagonal = above
    }
  }
  return 1 - previous[right.length] / Math.max(left.length, right.length)
}

async function findMatch(item, signal) {
  const variants = [...new Set((item.titleVariants || [item.title])
    .filter((title) => typeof title === 'string' && title.trim())
    .map((title) => title.trim()))]
  let bestMatch = null

  for (const variant of variants) {
    const results = await searchCatalog(variant, { signal })
    for (const anime of results.items) {
      if (typeof anime.animeId !== 'string' || typeof anime.title !== 'string') continue
      const score = similarity(variant, anime.title)
      if (!bestMatch || score > bestMatch.similarity) {
        bestMatch = {
          match: { slug: anime.animeId, title: anime.title },
          similarity: score,
        }
      }
    }
    if (bestMatch?.similarity >= MATCH_SIMILARITY_THRESHOLD) break
  }

  if (bestMatch?.similarity >= MATCH_SIMILARITY_THRESHOLD) return bestMatch
  return { match: null, similarity: bestMatch?.similarity ?? 0 }
}

function recordState(record) {
  if (record.status) return record
  return {
    status: record.match ? 'matched' : 'unavailable',
    match: record.match,
    similarity: record.similarity ?? null,
  }
}

export function useOtakudesuMatches(items) {
  const [records, setRecords] = useState(readCache)
  const queueRef = useRef([])
  const activeRef = useRef(new Map())
  const mountedRef = useRef(true)
  const pumpRef = useRef(null)

  const signature = JSON.stringify(items.map((item) => ({
    id: item.id,
    title: item.title,
    titleVariants: item.titleVariants || [item.title],
  })))

  useEffect(() => {
    mountedRef.current = true
    const activeJobs = activeRef.current
    const pump = () => {
      while (mountedRef.current && activeJobs.size < MAX_CONCURRENT_MATCHES && queueRef.current.length) {
        const item = queueRef.current.shift()
        const id = String(item.id)
        if (activeJobs.has(id)) continue
        const controller = new AbortController()
        activeJobs.set(id, { controller })
        setRecords((current) => ({ ...current, [id]: { status: 'matching', match: null, error: '' } }))

        findMatch(item, controller.signal)
          .then((result) => {
            if (!mountedRef.current || controller.signal.aborted) return
            const record = {
              status: result.match ? 'matched' : 'unavailable',
              match: result.match,
              similarity: result.similarity,
            }
            persistRecord(id, record)
            setRecords((current) => ({ ...current, [id]: record }))
          })
          .catch((error) => {
            if (!mountedRef.current || error.name === 'AbortError') return
            setRecords((current) => ({ ...current, [id]: { status: 'error', match: null, error: error.message } }))
          })
          .finally(() => {
            activeJobs.delete(id)
            pumpRef.current?.()
          })
      }
    }
    pumpRef.current = pump
    return () => {
      mountedRef.current = false
      queueRef.current = []
      activeJobs.forEach(({ controller }) => controller.abort())
      activeJobs.clear()
      pumpRef.current = null
    }
  }, [])

  useEffect(() => {
    const currentItems = JSON.parse(signature)
    const cached = readCache()
    const candidates = new Map()
    currentItems.forEach((item) => {
      const id = String(item.id)
      if (!candidates.has(id)) candidates.set(id, item)
    })

    setRecords((current) => {
      const next = { ...current }
      candidates.forEach((item, id) => {
        if (cached[id]) {
          next[id] = recordState(cached[id])
        } else if (!activeRef.current.has(id)) {
          next[id] = { status: 'matching', match: null, error: '' }
        }
      })
      return next
    })

    candidates.forEach((item, id) => {
      if (cached[id] || activeRef.current.has(id) || queueRef.current.some((queued) => String(queued.id) === id)) return
      queueRef.current.push(item)
    })
    pumpRef.current?.()
  }, [signature])

  const saveManualMatch = (id, anime) => {
    const key = String(id)
    activeRef.current.get(key)?.controller.abort()
    activeRef.current.delete(key)
    queueRef.current = queueRef.current.filter((item) => String(item.id) !== key)
    const record = {
      status: 'matched',
      match: { slug: anime.animeId, title: anime.title },
      similarity: 1,
      manual: true,
    }
    persistRecord(key, record)
    setRecords((current) => ({ ...current, [key]: record }))
    pumpRef.current?.()
  }

  return { matches: records, saveManualMatch }
}
