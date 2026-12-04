# FP-NCC: Real-time Deno Chat App dengan Room, Polling, Auth, Media & Reply

## Latar Belakang Masalah
Komunikasi tim kecil atau kelompok belajar membutuhkan:
- Percakapan real-time tanpa refresh halaman, lengkap dengan kontrol akses halaman dan akun.
- Pemisahan topik diskusi per room beserta riwayat pesan, gambar, balasan pesan, dan polling.
- Identitas pengguna yang dapat dipersonalisasi (foto profil dan nama kontak kustom per akun).

## Fitur Utama
- **Gerbang Kata Sandi Halaman (Page Password Gate)**: Halaman login hanya terbuka setelah pengguna memasukkan kata sandi halaman (`PAGE_PASSWORD`, default `fp-ncc-2026`).
- **Autentikasi Akun (Login & Daftar)**: Pendaftaran dan login berbasis `username` dan `password` dengan hashing PBKDF2 SHA-256 + salt unik serta cookie sesi `HttpOnly`.
- **Nama Kustom Pengguna Lain (Private Contact Alias)**: Setiap akun dapat mengatur nama panggilan kustom untuk pengguna lain (`Atur` di sidebar atau `Kelola Nama kustom`) yang hanya terlihat di akun miliknya sendiri, tetap disertai handle asli (`@username`).
- **Foto Profil & Avatar Inisial Fallback**: Unggah foto profil JPG/PNG/WebP (otomatis dipotong persegi `256x256` WebP) atau pilih dari 5 warna avatar inisial dengan kontras WCAG 2.2 AA.
- **Kirim Gambar & Auto-Kompresi**: Pilih dari dropdown lampiran (`Kirim Gambar`), otomatis dikompresi ke maksimal `1280px` dan `500 KB` (WebP/JPEG) sebelum diunggah, lalu tampil langsung di room chat lengkap dengan pratinjau penuh (lightbox).
- **Balas Pesan (Reply Message)**: Balas pesan teks maupun pesan gambar dengan kotak kutipan interaktif yang dapat diklik untuk melompat ke pesan asal.
- **Komposer Ringkas**: Dropdown lampiran (ikon klip kertas untuk `Kirim Gambar` dan `Buat Polling`) serta tombol kirim berikon pesawat kertas.
- **Multi-room Chat & Polling Interaktif**: Default room `#global`, normalisasi slug room baru, lencana aktivitas (`+N`) & `[Poll]`, indikator mengetik, pengelompokan pesan, *change vote*, `Tutup Polling`, serta persistensi atomik ke `data/chat-state.json`.

## Arsitektur Singkat
- **Backend**: Deno 2 + Oak (`main.ts`, `ChatServer.ts`, `ChatStorage.ts`, `AuthService.ts`, `MediaStore.ts`).
- **Frontend**: HTML semantik, CSS responsif 3 state (`< 640px`, `640px-1023px`, `>= 1024px`), JavaScript vanilla dengan kompresi Canvas client-side (`public/`).
- **Realtime channel**: WebSocket terautentikasi pada `/start_web_socket` dengan heartbeat `ping`/`pong`.
- **HTTP API**: `/api/gate/unlock`, `/api/gate/lock`, `/api/auth/status`, `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/profile`, `/api/profile/avatar`, `/api/aliases/:targetUsername`, `/api/uploads/image`, `/uploads/:category/:filename`, dan `/health`.
- **Reverse proxy**: Nginx dengan upgrade WebSocket dan timeout `3600s` (`conf/nginx/http.conf`).

## Konfigurasi Environment Variable
| Variabel | Default | Keterangan |
|---|---|---|
| `PORT` | `8080` | Port server HTTP/WebSocket Oak. |
| `PAGE_PASSWORD` | `fp-ncc-2026` | Kata sandi gerbang akses halaman sebelum login akun. |
| `DATA_PATH` | `./data/chat-state.json` | Lokasi penyimpanan state room, pesan, polling, dan akun pengguna. |
| `UPLOADS_DIR` | `./data/uploads` | Direktori penyimpanan foto profil dan gambar chat terkompresi. |

## Cara Menjalankan Aplikasi

### Opsi A: Secara Lokal (tanpa Docker)
Prasyarat: Deno 2 terpasang.

1. (Opsional) Atur kata sandi halaman kustom:
```powershell
$env:PAGE_PASSWORD = "kata-sandi-rahasia"
```
2. Jalankan mode pengembangan atau produksi:
```bash
deno task dev
# atau
deno task start
```
3. Buka browser ke `http://localhost:8080`.

### Opsi B: Menggunakan Docker Compose
Prasyarat: Docker dan Docker Compose terpasang.

1. Build dan jalankan service:
```bash
PAGE_PASSWORD=kata-sandi-rahasia docker compose up --build
```
2. Akses aplikasi melalui Nginx di `http://localhost` (endpoint health: `http://localhost/health`).
3. Hentikan service:
```bash
docker compose down
```

## Pengujian & Pemeriksaan Kualitas
```bash
deno task test
deno task check
deno task lint
```
