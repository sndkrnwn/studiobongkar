# Studio Bongkar (`@studiobongkaryt`) — Official Real-Time Companion Web

Website pendamping resmi channel YouTube **Studio Bongkar** yang 100% **Real-Time tanpa data hardcode**, **SEO-Friendly**, **Mobile Responsive**, dan **Multilingual (Bahasa Indonesia & English)**.

## Fitur Utama
- **100% Real-Time YouTube Sync (Zero Hardcode)**:
  - Seluruh informasi channel (nama, avatar, statistik) dan daftar video/Shorts diambil langsung dari YouTube secara real-time melalui endpoint `/api/youtube` (otomatis aktif di Vite dev/preview maupun Vercel Serverless Function) — tanpa modal konfigurasi publik dan tanpa daftar episode hardcode.
  - Mendukung mode **tanpa API Key** (otomatis resolve handle `@studiobongkaryt` + YouTube Public Atom XML Feed lengkap dengan statistik views & likes) maupun **YouTube Data API v3** opsional via environment variable server.
  - Refresh otomatis di latar belakang setiap 3 menit dan saat tab kembali aktif.
- **SEO-Friendly**:
  - Meta tags lengkap (`description`, `keywords`, `robots`, `canonical`, `hreflang` untuk `id` & `en`), Open Graph, Twitter Card, `robots.txt`, `sitemap.xml`, dan `site.webmanifest`.
  - **Dynamic JSON-LD Structured Data** (`Organization`, `WebSite`, `ItemList`, dan `VideoObject`) yang otomatis menyesuaikan episode & bahasa aktif.
  - Deep-link URL per episode & bahasa (`/?v=<videoId>&lang=id|en`).
- **Multilingual (`ID` & `EN`)**:
  - Switcher bahasa Bahasa Indonesia & English di Navbar, tersimpan di `localStorage`, otomatis mendeteksi query `?lang=` atau bahasa browser, serta memformat angka dan tanggal sesuai lokal (`id-ID` / `en-US`).
- **Mobile-First Responsive & Aksesibel**:
  - Drawer navigasi responsif, horizontal slider adaptif untuk mobile, player 9:16 proporsional, slider sentuh ramah layar kecil, skip-to-content link, serta Dark/Light mode.
- **Laboratorium Simulasi Fisika 2D**:
  - Otomatis menyesuaikan profil simulasi berdasarkan topik episode yang sedang dipilih.

## Konfigurasi Environment (Opsional)
Salin `.env.example` menjadi `.env` jika ingin menyesuaikan channel atau menambahkan API Key / Webhook:
```bash
cp .env.example .env
```
- `VITE_YOUTUBE_HANDLE`: Target handle YouTube (default `@studiobongkaryt`).
- `VITE_YOUTUBE_CHANNEL_ID`: Opsional, Channel ID (`UC...`) untuk mempercepat pengambilan feed atau fallback static hosting.
- `YOUTUBE_API_KEY` (disarankan di server/Vercel) atau `VITE_YOUTUBE_API_KEY`: Opsional, untuk statistik lengkap YouTube Data API v3.
- `VITE_SITE_URL`: Opsional, domain produksi untuk canonical & JSON-LD URL.
- `VITE_REQUEST_WEBHOOK_URL`: Opsional, endpoint webhook untuk menerima kiriman form usulan topik secara langsung.

## Menjalankan di Lokal
```bash
npm install
npm run dev
```

## Build Produksi
```bash
npm run build
npm run preview
```
