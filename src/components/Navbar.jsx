import { useCallback, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'

const navItems = [
  { label: 'Beranda', href: '/', active: (pathname) => pathname === '/' },
  { label: 'Ongoing', href: '/browse?tab=ongoing', active: (pathname, tab) => pathname === '/browse' && tab === 'ongoing' },
  { label: 'Completed', href: '/browse?tab=completed', active: (pathname, tab) => pathname === '/browse' && tab === 'completed' },
  { label: 'Genre', href: '/browse?tab=genre', active: (pathname, tab) => pathname === '/browse' && tab === 'genre' },
  { label: 'A-Z', href: '/browse?tab=az', active: (pathname, tab) => pathname === '/browse' && tab === 'az' },
  { label: 'Watchlist', href: '/watchlist', active: (pathname) => pathname === '/watchlist' },
]

function SearchField({ initialQuery, mobile, onSearch }) {
  const [query, setQuery] = useState(initialQuery)
  const variant = mobile ? 'mobile' : 'desktop'

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSearch(query)
      }}
      role="search"
        className={`flex ${mobile ? 'glass-input mt-2 rounded-full focus-within:border-[#f28b70]/50' : 'w-full'}`}
    >
      <label htmlFor={`anime-search-${variant}`} className="sr-only">Cari anime</label>
      <input
        id={`anime-search-${variant}`}
        type="search"
        value={query}
        maxLength={50}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Cari anime…"
        className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-white outline-none placeholder:text-stone-500 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#f28b70]/70"
      />
      <button type="submit" className="px-3 text-xs font-semibold uppercase tracking-wider text-[#ffad98] transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#f28b70]/70">Cari</button>
    </form>
  )
}

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const browseQuery = location.pathname === '/search' || location.pathname === '/browse'
    ? searchParams.get('q') || ''
    : ''
  const activeTab = location.pathname === '/search' || browseQuery ? '' : searchParams.get('tab') || 'ongoing'

  const search = useCallback((query) => {
    const term = query.trim()
    if (!term) {
      navigate('/')
      return
    }
    navigate(`/search?q=${encodeURIComponent(term)}`)
    setMenuOpen(false)
  }, [navigate])

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
      <nav
        aria-label="Navigasi utama"
        onMouseMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect()
          event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`)
          event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`)
        }}
        className="glass-strong specular relative mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-3 sm:rounded-full sm:px-6"
      >
        <Link to="/" onClick={() => setMenuOpen(false)} className="flex shrink-0 items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ff8a70]/35 bg-[#ff765f]/10 font-display text-lg text-[#ffad98]">夜</span>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-100 sm:text-sm">AnimeStream</span>
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const active = item.active(location.pathname, activeTab)
            return (
              <Link
                key={item.label}
                to={item.href}
                aria-current={active ? 'page' : undefined}
                className={`rounded-full px-4 py-2 text-sm transition duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9b80]/70 ${
                  active
                    ? 'bg-white/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                    : 'text-stone-400 hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            )
          })}
        </div>

        <div className="glass-input hidden w-60 items-center rounded-full transition-colors focus-within:border-[#f28b70]/50 lg:flex">
          <SearchField key={`desktop-${location.pathname}`} initialQuery={browseQuery} onSearch={search} />
        </div>
        <button
          type="button"
          aria-label={menuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
          className="glass-chip flex h-10 w-10 shrink-0 flex-col items-center justify-center gap-1.5 text-white transition hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9b80]/70 lg:hidden"
        >
          <span className={`h-px w-4 bg-current transition-transform duration-300 ${menuOpen ? 'translate-y-[4px] rotate-45' : ''}`} />
          <span className={`h-px w-4 bg-current transition-transform duration-300 ${menuOpen ? '-translate-y-[3px] -rotate-45' : ''}`} />
        </button>
      </nav>

      {menuOpen && (
        <div id="mobile-navigation" className="glass rise mx-auto mt-2 max-w-[1600px] p-2 lg:hidden">
          {navItems.map((item) => {
            const active = item.active(location.pathname, activeTab)
            return (
              <Link
                key={item.label}
                to={item.href}
                onClick={() => setMenuOpen(false)}
                aria-current={active ? 'page' : undefined}
                className={`my-0.5 block rounded-xl px-4 py-3 text-sm transition hover:bg-white/[0.05] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#ff9b80]/70 ${
                  active ? 'bg-white/[0.08] text-[#ffad98]' : 'text-stone-300'
                }`}
              >
                {item.label}
              </Link>
            )
          })}
          <SearchField key={`mobile-${location.pathname}`} initialQuery={browseQuery} mobile onSearch={search} />
        </div>
      )}
    </header>
  )
}
