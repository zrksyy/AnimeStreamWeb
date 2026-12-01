import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { AnimeDetailPage } from './pages/AnimeDetailPage.jsx'
import { WatchPage } from './pages/WatchPage.jsx'
import { BrowsePage } from './pages/BrowsePage.jsx'
import { StartPlayerPage } from './pages/StartPlayerPage.jsx'
import { WatchlistPage } from './pages/WatchlistPage.jsx'
import { SiteLayout } from './components/SiteLayout.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route path="/" element={<App />} />
          <Route path="/browse" element={<BrowsePage />} />
          <Route path="/watchlist" element={<WatchlistPage />} />
          <Route path="/search" element={<BrowsePage />} />
          <Route path="/anime/:animeId" element={<AnimeDetailPage />} />
          <Route path="/provider/:provider/anime/:providerAnimeId" element={<AnimeDetailPage />} />
          <Route path="/start/otakudesu/:providerAnimeId" element={<StartPlayerPage />} />
          <Route path="/watch/:animeId/:episode" element={<WatchPage />} />
          <Route path="/provider/:provider/anime/:providerAnimeId/episode/:episode" element={<WatchPage />} />
          <Route path="*" element={<App />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
