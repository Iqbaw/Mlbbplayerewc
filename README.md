# MLBB Player Album — EWC 2026

Album stiker digital bertema **Mobile Legends: Bang Bang** di **Esports World Cup 2026**.
Buka album, ketuk slot kosong untuk menempel stiker pemain, lengkapi 110 kartu.
Tanpa login, tanpa backend — semua progres tersimpan di `localStorage` browser kamu.

> **UNOFFICIAL FAN PROJECT.** Proyek penggemar. Tidak berafiliasi dengan, tidak
> didukung oleh, dan tidak disponsori oleh Moonton, Esports World Cup Foundation,
> ESL FACEIT Group, atau organisasi esports mana pun. **Tidak ada satu pun logo,
> foto, atau aset berhak cipta milik pihak lain di repo ini** — setiap ilustrasi
> (potret pemain, lambang tim, trofi, ikon lane, gambar OG) dibuat dari nol
> sebagai vektor prosedural. Lihat [Aset orisinal](#aset-orisinal).

---

## ⚠️ Baca dulu: koreksi data terhadap brief awal

Brief awal proyek ini menyebut beberapa hal yang **tidak sesuai fakta** setelah
diverifikasi ke sumber langsung pada **26 Juli 2026**. Data di aplikasi memakai
versi yang terverifikasi:

| Brief awal | Fakta terverifikasi | Sumber |
|---|---|---|
| EWC 2026 di **Riyadh, Arab Saudi** | **Paris, Prancis** — Paris Expo Porte de Versailles. EWC pindah dari Riyadh pada 20 Mei 2026 | akun resmi EWC (20 Mei 2026); structured data `esportsworldcup.com`; Liquipedia; Wikipedia |
| **Jul 08 – Aug 24** | EWC keseluruhan **6 Juli – 23 Agustus 2026**. Jul 08 adalah tanggal Opening Ceremony | artikel resmi EWC "All You Need to Know about EWC26 PARIS" |
| Turnamen bernama "EWC MLBB" | Tidak ada turnamen terpisah bernama itu. Event MLBB di EWC 2026 **adalah MLBB Mid Season Cup (MSC) 2026**, branding "**MSC at EWC 26**". Window event 1 Juli – 1 Agustus 2026 | Liquipedia `MSC/2026`; feed resmi EWC |
| **16 tim · 80 pemain** | **25 tim** (15 langsung + 10 Wildcard → 16 di Group Stage) | Liquipedia; feed resmi EWC |
| Contoh tim: Fnatic ONIC, RRQ Hoshi, Team Liquid ID, Blacklist International, Falcons AP Bren, Team SMG, Twisted Minds | **Tidak satupun tampil di MSC 2026.** MPL ID hanya mengirim 2 tim teratas (Bigetron & ONIC) | daftar peserta Liquipedia `MSC/2026`; Wikipedia MSC 2026 |

Dua catatan tambahan dari fase verifikasi:

- **Twisted Minds tetap tampil di MLBB EWC 2026 — tapi di turnamen yang berbeda.**
  MLBB adalah satu-satunya disiplin dengan **dua** turnamen di EWC 2026: MSC
  (putra) dan **MWI / MLBB Women's International** (14–18 Juli 2026, $500.000).
  Twisted Minds ada di MWI, terdaftar sebagai *Twisted Minds VN* (Vietnam).
  Album ini hanya memuat MSC, jadi mereka tidak masuk.
- **"Aurora Gaming" adalah jebakan nama.** Yang tampil di MSC 2026 adalah
  **Aurora Türkiye**, bukan Aurora Gaming PH. Wikipedia mencantumkan catatan
  eksplisit: Aurora Türkiye memakai nama "Aurora Gaming" karena merekalah
  satu-satunya tim berbendera Aurora yang lolos. Roster di album ini adalah
  roster Türkiye.

`https://liquipedia.net/mobilelegends/Esports_World_Cup/2026` **tidak ada** (HTTP 404).
Halaman yang benar adalah **`https://liquipedia.net/mobilelegends/MSC/2026`**.

Album ini memuat **10 dari 25 tim** peserta — dipilih untuk sebaran region dan
mengikuti sedekat mungkin daftar contoh di brief (ONIC, Team Falcons, Selangor
Red Giants, Team Liquid, dan skuad penerus Falcons AP Bren semuanya masuk).

---

## Kualitas data

Tidak ada satu pun nama pemain yang dikarang. Dari 110 kartu:
**69 `verified` · 24 `partial` · 17 `placeholder`**, dan 80 dari 110 entri punya
nama asli. Setiap entri diberi label:

| Label | Arti |
|---|---|
| `verified` | Nama + peran dikonfirmasi minimal satu sumber langsung per 26 Juli 2026 |
| `partial` | Orangnya nyata & terverifikasi, tapi sebagian field (nama asli, kebangsaan) belum ada di sumber |
| `placeholder` | Slot belum diumumkan. IGN-nya literal `TBD PLAYER 01` / `TBD STAFF 01` |

Yang **belum** terverifikasi dan sengaja tidak ditebak:

- **Nama asli ~27% entri.** Sebagian besar sisanya adalah Selangor Red Giants
  (lihat di bawah) dan slot staf. Field-nya diisi `"Belum dirilis"`, bukan nama
  karangan.
- **Selangor Red Giants adalah tim dengan data paling tipis** di album ini.
  Mereka peserta MSC 2026 yang terkonfirmasi, tapi tidak lolos Knockout, jadi
  tidak masuk payload registrasi resmi EWC yang jadi sumber terbaik untuk tim
  lain. Kalau kualitas data lebih penting daripada mengikuti daftar contoh di
  brief, ganti SRG dengan **PRO Esports** (Kamboja) — kualifikasi Knockout,
  roster lengkap terverifikasi.
- **Kartu LEGEND punya dasar yang eksplisit.** Tiga bergelar (EMANN — Finals MVP
  MSC 2022; Kiboy — MSC 2023; Sanford — MSC 2025), sisanya berdasar kapten tim
  atau *Star of the Day* dan ditandai `partial`. **Team Vamos sengaja kosong**
  (`TBD LEGEND`) karena tidak ada kapten yang diumumkan maupun penghargaan
  individu yang bisa jadi dasar — daripada mengarang.
- **Kebangsaan.** Liquipedia hanya menandai bendera bila berbeda dari default
  halaman, jadi tidak adanya bendera ≠ bukti. Yang belum dikonfirmasi memakai
  negara basis tim dan ditandai `partial`.
- **Hero signature.** Hanya Team Falcons PH yang punya sumber. Sisanya
  `signatureHeroes: []` — modal menampilkan catatan, bukan hero tebakan.
- **Warna tim — hanya 3 dari 10 bersumber:**

  | Tim | Status |
  |---|---|
  | Team Falcons PH & MENA | **SOURCED** — `#00BE6E` / `#219B68` / `#112126` dari bundle CSS/JS `falcons.sa`. Kedua skuad satu palet; di album ini dibedakan lewat susunan primary/accent, bukan warna baru |
  | Aurora Gaming | **SOURCED** — `#0FC6BB` teal, dari logo book `auroragg.com` |
  | Team Vitality | **SOURCED** — `#FAE100` kuning dari `vitality.gg`. Accent memakai merah Bigetron `#E4002B` supaya tidak tertukar dengan kuning ONIC |
  | ONIC, Team Liquid PH, Team Spirit, Selangor Red Giants | **INFERRED** dari identitas merek yang terdokumentasi (kuning-hitam, navy, merah-hitam, merah-kuning) |
  | Team Vamos, Yangon Galacticos | **BELUM BERSUMBER SAMA SEKALI** — placeholder yang saya pilih sendiri. **Ganti sebelum publish.** |

  Jangan pakai nilai `INFERRED` atau placeholder sebagai kode brand resmi.
- **Angka "dikoleksi N fans"** pada kartu adalah **angka sintetis**, bukan
  telemetri. Tidak ada backend. Dihasilkan deterministik dari slug + slot
  (`scripts/generate-counts.mjs`) supaya stabil antar reload.

Untuk memperbarui, cek ulang sumber di `event.sources` dalam `roster.json`.

---

## Menjalankan

```bash
npm install
```

```bash
npm run dev
```

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Dev server Vite |
| `npm run build` | Typecheck + build produksi ke `dist/` |
| `npm run preview` | Serve hasil build |
| `npm run gen:counts` | Regenerasi `src/data/seedCounts.json` dari roster |
| `npm run gen:og` | Regenerasi `public/og.png` + `public/og-complete.png` |

---

## Cara mengganti data tim / pemain

**Satu file saja: [`src/data/roster.json`](src/data/roster.json).** Tidak ada
data pemain yang di-hardcode di dalam komponen.

### 1. Bentuk file

```jsonc
{
  "schemaVersion": 1,
  "event": { "name": "...", "city": "...", "dateRangeLabel": "JUL 01 · AUG 01", ... },
  "teams": [
    {
      "slug": "onic",              // dipakai di URL /album/onic — juga kunci localStorage
      "name": "ONIC",              // judul di header album
      "shortName": "ONIC",         // inisial di crest (maks 4 karakter) + drawer
      "region": "Indonesia",
      "crest": "seed:onic",        // seed prosedural, atau path gambar
      "colors": { "primary": "#FFD302", "secondary": "#17130A", "accent": "#FF8A00" },
      "players": [ /* tepat 11 entri, urutan slot tetap */ ]
    }
  ]
}
```

### 2. Urutan 11 slot itu **tetap** dan bermakna

| # | Slot | Catatan |
|---|---|---|
| 0–4 | EXP · JUNGLE · MID · GOLD · ROAM | starting five |
| 5–6 | SUB 1 · SUB 2 | |
| 7 | STAFF | sub ketiga, asisten pelatih, atau analis kedua |
| 8 | HEAD COACH | |
| 9 | ANALYST | |
| 10 | LEGEND CARD | **wajib** `"isLegend": true` |

> **Jangan pernah mengubah urutan slot.** Progres di `localStorage` disimpan
> sebagai array indeks (`{"onic": [0, 3, 10]}`). Menukar slot akan membuat
> koleksi lama menunjuk ke pemain yang salah. Kalau roster berubah, ganti isi
> slotnya — bukan urutannya.

Kartu LEGEND adalah **alt-art holografik dari pemain bintang tim yang sudah ada**
(persis seperti parallel/foil card di album Panini), bukan orang baru. Salin entri
pemainnya, ganti `id`, tambahkan `isLegend: true`.

### 3. Satu entri pemain

```jsonc
{
  "id": "onic-kairi",          // unik di seluruh file
  "ign": "Kairi",
  "realName": "Kairi Rayosdelsol",
  "role": "JUNGLE",            // EXP|JUNGLE|MID|GOLD|ROAM|SUB|COACH|ANALYST
  "jerseyNumber": 2,
  "country": "Filipina",
  "countryCode": "PH",         // ISO-3166 alpha-2 → bendera
  "signatureHeroes": [],       // kosongkan kalau tidak ada sumber
  "image": "seed:onic-kairi",  // lihat di bawah
  "quality": "verified",       // verified | partial | placeholder
  "stats": { "kda": "4.62", "mvp": 7, "achievement": "..." }   // opsional
}
```

### 4. Menambah tim

Tambahkan objek tim baru ke `teams`, lalu:

```bash
npm run gen:counts && npm run gen:og
```

Rute, drawer, panah navigasi, total kartu, dan layar `/complete` semuanya
menghitung dari panjang array — tidak ada angka yang perlu diubah manual.

### 5. Memakai foto asli, bukan ilustrasi prosedural

Isi `image` (atau `crest`) dengan path atau URL:

```jsonc
"image": "/players/kairi.webp"
```

Apa pun yang diawali `/`, `http://`, atau `https://` dirender sebagai `<img>`
(dengan alt text bermakna otomatis). Selain itu diperlakukan sebagai **seed**
untuk generator vektor bawaan. Taruh file di `public/players/`.

> Kalau kamu memakai foto asli, kamu bertanggung jawab atas lisensinya. Default
> repo ini sengaja 100% aset buatan sendiri supaya aman dipublikasikan.

---

## Aset orisinal

Tidak ada file gambar pihak ketiga. Semuanya digambar sebagai vektor:

| Aset | Berkas | Cara kerja |
|---|---|---|
| Potret pemain (bust) | `src/components/art/Portrait.tsx` + `Head.tsx` | Ilustrasi flat parametrik. Warna kulit, gaya rambut, alis, headset, pola jersey diturunkan deterministik dari string seed (`src/components/art/traits.ts`) |
| Render badan penuh (landing) | `src/components/art/HeroRender.tsx` | Figur ~8 kepala, memakai `<Head>` yang sama supaya wajahnya konsisten dengan kartunya |
| Lambang tim | `src/components/art/TeamCrest.tsx` | Perisai/heksagon + motif chevron/bintang/petir/sayap + inisial, dipilih dari seed |
| Siluet hero | `src/components/art/HeroSilhouette.tsx` | Enam arketipe abstrak (mage, marksman, tank, assassin, beast, lancer) — sengaja **bukan** hero berlisensi tertentu |
| Trofi, ikon lane, logo album, favicon | `Trophy.tsx`, `LaneIcon.tsx`, `AlbumLogo.tsx`, `public/favicon.svg` | SVG tulis tangan |
| Gambar OG (PNG) | `scripts/generate-og.mjs` | Rasterizer + encoder PNG tanpa dependensi (`scripts/raster.mjs`, hanya pakai `node:zlib`) dan alfabet display buatan sendiri (`scripts/blockfont.mjs`) |

Ganti wajah seorang pemain cukup dengan mengubah string `image`-nya.

---

## Persistensi

Dua key, keduanya diberi versi **di nama key**-nya, supaya perubahan breaking
adalah rename — bukan rewrite berisiko di tempat.

```jsonc
// mlbb_ewc26_album_v1
{ "revealed": { "onic": [0, 3, 10] }, "startedAt": "...", "completedAt": "..." }

// mlbb_ewc26_counts_v1
{ "data": { "onic_0": 1 } }   // hanya +1 lokal; angka dasar ada di seedCounts.json
```

Semua penulisan di-debounce 320 ms dan di-flush pada `pagehide` /
`visibilitychange`, jadi menutup tab tidak menghilangkan stiker terakhir. Semua
pembacaan defensif: nilai rusak, asing, atau setengah tertulis akan dinormalisasi,
bukan bikin app crash. Kalau `localStorage` tidak tersedia (Safari private mode,
kuota habis), album tetap jalan penuh — hanya tidak tersimpan.

**Migrasi versi:** tambahkan key lama ke `LEGACY_ALBUM_KEYS` / `LEGACY_COUNTS_KEYS`
di [`src/lib/storage.ts`](src/lib/storage.ts). Key lama dibaca sekali, dinormalisasi
ke bentuk baru, ditulis ke key baru, lalu dihapus.

---

## Arsitektur

```
src/
├─ data/          roster.json (satu-satunya sumber data) · seedCounts.json · types.ts · teams.ts
├─ store/         useAlbumStore.ts — Zustand + selector per-tim/per-kartu
├─ lib/           storage · confetti (tanpa dependensi) · rng · motion · haptics
│                 share · useCountUp · useFocusTrap · useSwipe
├─ components/    StickerCard · AlbumStage · TeamDrawer · PlayerModal
│                 ConfirmDialog · RotatingStamp · Flag
│  └─ art/        Portrait · Head · HeroRender · TeamCrest · AlbumLogo
│                 HeroSilhouette · LaneIcon · Trophy · BrushBackdrop
└─ pages/         Landing · Album · Complete · NotFound
```

**Rute:** `/` · `/album` (redirect ke tim pertama) · `/album/:teamSlug` ·
`/complete` · `*` (404 bertema stiker hilang).

**Tema per tim:** warna tim di-inject sebagai CSS custom property berisi channel
RGB (`--team-primary: 255 211 2`) di shell album, jadi seluruh utility Tailwind —
termasuk modifier alpha seperti `bg-team-primary/40` — ikut berganti saat pindah tim.

**Layout panggung:** grid 35 kolom pada `md`+ — KPK dari dua bentuk baris
(belakang 5 × `span-7`, depan 7 × `span-5`). Gutter berasal dari padding sel,
bukan `gap`, karena 34 gap akan memakan habis lebar baris. Di bawah `md` jadi
grid 2 kolom biasa; kemiringan kartu tetap, offset vertikal dimatikan.

---

## Aksesibilitas

- Setiap kartu adalah `<button>` — Tab + Enter/Space jalan penuh, dengan focus
  ring `:focus-visible` seragam (cyan 3px) di seluruh app.
- `aria-label` kartu menjelaskan status: *"Slot kosong EXP LANE, tim ONIC. Tekan
  untuk menempel stiker."* → *"Kartu terkumpul: Lutpiii, EXP ONIC. Tekan untuk
  lihat detail pemain."*
- Semua ilustrasi pemain punya `role="img"` + `<title>` deskriptif; ornamen murni
  ditandai `aria-hidden`.
- Modal & drawer: `role="dialog"`/`alertdialog`, `aria-modal`, focus trap, Escape
  menutup, fokus dikembalikan ke pemicu, scroll latar dikunci.
- Target sentuh minimum 44 × 44 px.
- `prefers-reduced-motion` dihormati: flip kartu, confetti, parallax, stempel
  berputar, dan trofi 3D semuanya berhenti — perubahan state tetap terjadi
  seketika, tidak ada fungsi yang hilang.
- Status share diumumkan lewat region `aria-live="polite"`.

## Performa

- `framer-motion`, `react`, dan tiap halaman dipecah jadi chunk terpisah;
  landing page hanya memuat apa yang dipakainya.
- `html2canvas` (~200 KB) di-`import()` dinamis — hanya diunduh saat tombol
  *Share card* ditekan, tidak pernah masuk bundle awal.
- Webfont dimuat non-render-blocking (`media="print"` → `onload`) dengan fallback
  `<noscript>` dan font stack lokal.
- Confetti: canvas tunggal dibuat saat dibutuhkan, dibongkar saat partikel habis,
  DPR dibatasi 2, partikel dibatasi 420.
- Grain, potret, crest, dan latar semuanya SVG/CSS inline — **nol** request gambar.

---

## Deploy (Vercel)

Framework preset **Vite**, build `npm run build`, output `dist`.
[`vercel.json`](vercel.json) sudah berisi SPA rewrite + header cache.

**Ganti domain di meta tag.** URL absolut di [`index.html`](index.html)
(`og:url`, `og:image`, `twitter:image`, `canonical`) masih menunjuk
`https://mlbb-player-album.vercel.app` — ganti ke domain kamu, kalau tidak
preview kartu sosial akan menarik gambar dari domain yang salah.

**Catatan OG per-halaman.** Ini SPA tanpa SSR. `/complete` mengganti `og:image`
dan `<title>` saat runtime — cukup untuk preview di dalam aplikasi dan crawler
yang mengeksekusi JS, tapi **crawler statis (Twitter, Facebook, WhatsApp) tetap
melihat `og.png` yang default.** Kalau butuh preview khusus `/complete` yang
benar-benar terbaca crawler, prerender rutenya (`vite-plugin-ssg`, atau satu
file HTML statis di `public/complete.html` dengan meta tag sendiri).

---

## Lisensi & atribusi

Kode dan aset visual di repo ini dibuat untuk proyek penggemar ini.
*Mobile Legends: Bang Bang* adalah merek dagang Moonton. *Esports World Cup*
adalah merek dagang Esports World Cup Foundation. Nama pemain dan tim dipakai
secara deskriptif untuk keperluan informasi. Tidak ada merek, logo, atau karya
berhak cipta milik pihak-pihak tersebut yang direproduksi di sini.
