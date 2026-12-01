j# AnimeStream

A cinematic anime discovery homepage built in React + Vite + Tailwind CSS. Trending, popular, currently airing, and searched anime metadata is fetched from the public AniList GraphQL API; the genre tiles and decorative fallback art remain local.

## Features
- Responsive dark premium streaming homepage
- Reusable JSX components for navigation, anime cards, episode cards, and genre tiles
- React Router anime detail pages at `/anime/:animeId`, populated from AniList
- Clickable episode guide on anime detail pages and a responsive `/watch/:animeId/:episode` player with bounded episode navigation
- AniList API service isolated from React components in `src/services/anilist.js`
- Loading, retryable error, and empty states for API-backed sections
- AniList poster cards with asynchronous Otakudesu title matching, manual correction, and cached availability
- Local original placeholder artwork in `src/assets`
- Official Muse Asia YouTube episode embeds for One-Punch Man (AniList ID 21087, episodes 1–12)
- Original local abstract preview video served from `public/demo-ambient.webm` for other anime

## Getting started

```bash
npm install
npm run dev -- --host 0.0.0.0
```

Then open the local Vite URL printed in the terminal, usually `http://localhost:5173/`.

## Production build

```bash
npm run build
```

## Project structure

- `src/App.jsx` — homepage layout and section composition
- `src/components` — reusable UI building blocks
- `src/services/anilist.js` — AniList GraphQL requests and anime metadata mapping
- `src/data/demoAnimeSource.js` — per-episode source IDs for the One-Punch Man demo
- `src/services/videoSource.js` — provider abstraction and source resolution for the watch page
- `src/pages/WatchPage.jsx` — episode selection, YouTube embeds, and the HTML5 preview player
- `src/data/mockData.js` — local genre tile definitions
- `src/assets` — local original SVG artwork
- `src/index.css` — Tailwind entry and global styling

The app calls AniList directly from the browser and requires an internet connection. No API key or authentication is used.

One-Punch Man episode videos are embedded from Muse Asia's official YouTube channel using normal YouTube embeds; playback availability may vary by region or change if the publisher removes a video. Other anime continue to use the locally bundled abstract preview, not anime episode footage. Source configuration and provider resolution are kept separate from the watch UI so additional authorized sources can be added later.


## Streaming via API (otakudesu)

Homepage AniList cards link to the first available Otakudesu episode when a title match is found. The bridge resolves the episode slug before opening the existing player route. Matches and manual corrections are cached in browser local storage.

API dijalankan lokal dari folder `server/` (salinan `wajik-anime-api` dengan perbaikan), bukan instance publik Vercel.

```bash
npm run setup          # install + build frontend dan API
npm run api            # terminal 1: API di http://localhost:3001
npm run dev            # terminal 2: frontend, /api diproxy ke :3001
```

Jika sumber pindah domain: `OTAKUDESU_BASE_URL=https://domain-baru npm run api`. Untuk deploy, hosting API sendiri lalu set `VITE_ANIME_API_BASE_URL`. Ambang kemiripan judul dapat diatur lewat `VITE_OTAKUDESU_MATCH_THRESHOLD` antara `0` dan `1` (default `0.76`).

## Katalog lengkap

Halaman `/browse` menampilkan seluruh katalog OtakuDesu: Ongoing dan Completed (dengan paginasi), per Genre, daftar A–Z semua judul (dengan filter), serta pencarian judul.

## Deploy ke internet

Website ini memiliki dua bagian yang perlu di-deploy:

1. **Frontend** React/Vite, dibuat menjadi file statis di folder `dist/`.
2. **API** Express/TypeScript di folder `server/`, yang mengambil data katalog Otakudesu.

AniList diakses langsung dari browser dan tidak membutuhkan API key. Bagian demo pemutar video lokal (`public/demo-ambient.webm`) ikut masuk ke build frontend. Untuk fitur katalog, pencarian, dan halaman anime dari Otakudesu, frontend harus dapat mengakses API yang sudah di-deploy.

Panduan berikut menggunakan Vercel untuk frontend dan Render untuk API. Keduanya dapat diganti dengan layanan lain selama frontend dapat menyajikan SPA Vite dan API dapat menjalankan Docker container.

### 1. Siapkan kode di Git

Pastikan perubahan sudah di-commit dan repository tersedia di GitHub atau GitLab. Jangan commit `node_modules/`, file `.env` yang berisi konfigurasi lokal, atau rahasia. File `.env.example` hanya contoh dan aman dijadikan acuan.

Pastikan versi Node.js lokal memenuhi kebutuhan proyek: Node.js 20 atau 22 ke atas. Sebelum deploy, jalankan dari folder utama:

```bash
npm ci
npm run build
```

Build frontend yang berhasil menghasilkan folder `dist/`. API bisa dibangun secara lokal dengan:

```bash
npm --prefix server ci
npm --prefix server run build
```

### 2. Deploy API ke Render

1. Buat akun di [Render](https://render.com/) dan pilih **New → Web Service**.
2. Hubungkan provider Git, lalu pilih repository proyek ini.
3. Pilih runtime **Docker**.
4. Isi **Root Directory** dengan `server` dan **Dockerfile Path** dengan `Dockerfile` (path ini relatif ke Root Directory). Biarkan Docker Command kosong agar Render menggunakan `CMD` dari Dockerfile.
5. Pilih region dan plan, lalu buat Web Service dan tunggu hingga deploy berstatus **Live**.
6. Salin URL publik service, misalnya `https://nama-api.onrender.com`. URL dasar API ini tidak perlu diakhiri `/api` atau garis miring.

Dockerfile API menggunakan Node.js 20, membangun TypeScript, lalu menjalankan server pada port yang diberikan oleh Render. Endpoint `/` mengembalikan informasi route; endpoint katalog berada di bawah `/otakudesu`.

Uji API dengan membuka URL berikut, ganti host dengan URL service milikmu:

```text
https://nama-api.onrender.com/
https://nama-api.onrender.com/otakudesu/ongoing?page=1
```

Respons kedua seharusnya berupa JSON dengan status berhasil dan data anime. Jika gagal, periksa log deploy/runtime Render dan pastikan service berstatus **Live**. Domain sumber API dapat berubah; jika perlu, set environment variable `OTAKUDESU_BASE_URL` pada service API ke domain sumber yang aktif, lalu deploy ulang.

### 3. Deploy frontend ke Vercel

1. Buat akun di [Vercel](https://vercel.com/) dan pilih **Add New → Project**.
2. Hubungkan Git provider dan impor repository yang sama.
3. Atur **Root Directory** ke folder utama repository (kosongkan/default).
4. Pilih framework **Vite**. Gunakan **Build Command** `npm run build` dan **Output Directory** `dist` jika Vercel tidak mengisinya otomatis.
5. Tambahkan environment variable berikut pada pengaturan proyek:

   | Name | Value |
   | --- | --- |
   | `VITE_ANIME_API_BASE_URL` | URL API Render, misalnya `https://nama-api.onrender.com` |
   | `VITE_OTAKUDESU_MATCH_THRESHOLD` | `0.76` (opsional; nilai antara `0` dan `1`) |

   Gunakan URL API yang sama persis dengan hasil uji di langkah sebelumnya, tanpa `/api` di akhir. Environment variable `VITE_*` dibaca saat build, jadi perubahan nilainya perlu diikuti redeploy frontend.

6. Klik **Deploy** dan tunggu hingga Vercel memberikan URL website.

#### Pengaturan route SPA

Aplikasi menggunakan React Router dengan route seperti `/browse`, `/anime/:animeId`, dan `/watch/:animeId/:episode`. Hosting harus mengarahkan request halaman tersebut kembali ke `index.html`, supaya membuka atau me-refresh URL langsung tidak menghasilkan 404. Untuk Vercel, buat file `vercel.json` di folder utama repository dengan isi berikut sebelum deploy:

```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

Commit dan push file tersebut; Vercel akan menjalankan deploy baru. Jika menggunakan hosting lain, atur fallback SPA yang setara ke `index.html`.

### 4. Periksa hasil deploy

1. Buka URL frontend dan pastikan halaman utama tampil.
2. Buka `/browse`, cari judul anime, lalu buka detailnya. Data katalog memerlukan API Render yang aktif.
3. Buka URL detail anime atau watch secara langsung, kemudian refresh. Halaman harus tetap terbuka, bukan 404.
4. Jika katalog gagal tetapi halaman utama tampil, periksa nilai `VITE_ANIME_API_BASE_URL`, status API, dan console/network browser. Pastikan URL API tidak berisi `/api` tambahan.
5. Jika data AniList gagal dimuat, periksa koneksi internet browser; AniList diakses langsung dari frontend.

### 5. Deploy pembaruan

Setelah repository terhubung, push commit ke branch yang dipantau masing-masing layanan untuk memicu deploy otomatis. Perubahan pada folder `server/` perlu deploy API; perubahan frontend atau nilai `VITE_*` perlu deploy frontend. Setelah mengganti environment variable frontend, jalankan redeploy agar nilai baru masuk ke bundle.

### Deploy di komputer sendiri

Untuk mencoba alur produksi lokal, dari folder utama jalankan:

```bash
npm run setup
npm run build
npm run preview
```

Secara default, Vite preview mem-proxy `/api` ke `http://localhost:3001`. Jalankan API pada terminal lain dengan `npm run api`. Jika API berjalan di host lain, salin `.env.example` menjadi `.env`, isi `VITE_ANIME_API_BASE_URL` dengan URL API tersebut, lalu jalankan ulang build. File `.env` tidak boleh di-commit.

Referensi pengaturan layanan: [Vite di Vercel](https://vercel.com/docs/frameworks/frontend/vite), [konfigurasi Vercel](https://vercel.com/docs/project-configuration), dan [Docker di Render](https://render.com/docs/docker).
