# Stream Project (BETA)

Overlay TikTok LIVE untuk OBS / TikTok LIVE Studio. Tanpa login.

## Jalankan di komputer sendiri
Butuh Node.js 22.13 atau lebih baru.

    npm install
    npm start

Buka http://localhost:3000

1. Dashboard langsung terbuka. Pengaturan terikat ke browser yang dipakai.
2. Isi username TikTok di bar atas, klik **Hubungkan** (akun harus sedang LIVE).
3. Pilih menu overlay di kiri, salin link overlay-nya.
4. Di OBS / LIVE Studio: tambah sumber **Browser/Link**, tempel linknya.
5. Tekan tombol **Tes** untuk memastikan overlay muncul.

Ukuran sumber yang disarankan: chat 420x600, alert 600x400, goals 600x160, top gifter 400x350, penonton 300x80.

## Pengaturan (environment variable)
| Nama | Fungsi |
|---|---|
| PORT | Port server (bawaan 3000) |
| SIGN_API_KEY | API key dari eulerstream.com (disarankan) |
| MAX_ROOMS | Maksimal username aktif bersamaan (bawaan 50) |
| DATA_DIR | Folder database dan unggahan (bawaan ./data) |
| TRUST_PROXY | Isi 1 jika di belakang reverse proxy |

Contoh: `SIGN_API_KEY=xxx npm start`

## Online di VPS
Jalankan dengan process manager (misalnya `pm2 start server.js`), lalu pasang HTTPS.
Paling mudah dengan Caddy (WebSocket otomatis didukung):

    domainkamu.com {
        reverse_proxy localhost:3000
    }

Jalankan server dengan `TRUST_PROXY=1 HOST=127.0.0.1`.
Backup folder `data/` secara berkala.

## Struktur folder

    server.js            pintu masuk server
    server/              API (routes), upload (files), WebSocket (live), kunci akses (auth)
    lib/                 koneksi TikTok, database, aturan pengaturan (config.js)
    public/
      index.html         halaman dashboard
      overlay.html       halaman overlay untuk OBS
      dashboard/         kode dashboard
        components/      potongan yang dipakai ulang (menu, akun, bahasa, suara, upload, preview)
        pages/           isi tiap menu (home, alerts, widgets, goals/, chat/)
      widgets/           kode overlay: chat, alert, goal, top, viewers
      shared/            dipakai dashboard dan overlay
      i18n/              teks Indonesia (id.js) dan Inggris (en.js)
      styles/            CSS: dashboard/, chat/ (per kelompok tema), overlay, themes
      assets/            ikon
    test/                tes otomatis

### Mau ubah apa, buka file mana
| Yang diubah | File |
|---|---|
| Teks / terjemahan | public/i18n/id.js, en.js |
| Daftar menu kiri | public/dashboard/constants.js |
| Halaman dashboard awal | public/dashboard/pages/home.js |
| Setting alert | public/dashboard/pages/alerts.js |
| Halaman Goals | public/dashboard/pages/goals/ |
| Tampilan bar goal, warna & tema bawaan | public/shared/goalview.js, goaldata.js, public/styles/goal.css |
| Halaman Live Chat | public/dashboard/pages/chat/ |
| Tema chat | public/styles/chat/ dan public/shared/chatview.js |
| Tampilan alert di OBS | public/widgets/alert.js dan public/styles/overlay.css |
| Nilai bawaan pengaturan | lib/config.js |

## Tes
    npm test

## Batasan BETA
- Koneksi TikTok tidak resmi dan bergantung pada EulerStream; bisa berubah sewaktu-waktu.
- Hitungan target dan top gifter disimpan di memori, jadi nol lagi jika server restart.
- Belum ada batas total penyimpanan atau penghapusan proyek lama. Tambahkan sebelum dibuka untuk umum.
- Beberapa sumber browser tidak mendukung TTS, karena itu TTS diputar di tab dashboard.
