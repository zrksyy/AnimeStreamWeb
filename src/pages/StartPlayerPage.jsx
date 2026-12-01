import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getProviderAnimeDetails } from '../services/animeApi'

export function StartPlayerPage() {
  const { providerAnimeId } = useParams()
  const navigate = useNavigate()
  const [requestError, setRequestError] = useState({ id: '', message: '' })

  useEffect(() => {
    const controller = new AbortController()
    getProviderAnimeDetails('otakudesu', providerAnimeId, { signal: controller.signal })
      .then((anime) => {
        const firstEpisode = anime.providerEpisodes[0]
        if (!firstEpisode) {
          throw new Error('Episode pertama belum tersedia untuk anime ini.')
        }
        const query = new URLSearchParams({ episodeId: firstEpisode.episodeId })
        navigate(
          `/provider/otakudesu/anime/${encodeURIComponent(providerAnimeId)}/episode/${firstEpisode.episode}?${query}`,
          { replace: true },
        )
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setRequestError({ id: providerAnimeId, message: requestError.message })
        }
      })
    return () => controller.abort()
  }, [navigate, providerAnimeId])

  const error = requestError.id === providerAnimeId ? requestError.message : ''

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-10 text-stone-100">
      <section className="glass rise w-full max-w-md rounded-glass-2xl p-7 text-center sm:p-9">
        {error ? (
          <>
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#f5a58c]">Tidak dapat membuka anime</p>
            <p role="alert" className="mt-3 text-sm leading-6 text-stone-300">{error}</p>
            <Link to="/" className="glass-chip mt-6 inline-flex px-4 py-2 text-xs uppercase tracking-[0.14em] text-white transition duration-300 hover:border-[#f28b70]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f28b70]">
              Kembali ke beranda
            </Link>
          </>
        ) : (
          <>
            <span className="mx-auto block h-7 w-7 animate-spin rounded-full border-2 border-white/15 border-t-[#f28b70]" aria-hidden="true" />
            <p role="status" className="mt-4 text-xs uppercase tracking-[0.2em] text-stone-300">Mencari episode pertama…</p>
          </>
        )}
      </section>
    </main>
  )
}
