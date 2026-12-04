# FP-NCC: Real-time Deno Chat App dengan Room, DM, Polling Inline, Auth, Media & Supabase

## Latar Belakang Masalah
Komunikasi tim kecil atau kelompok belajar membutuhkan:
- Percakapan real-time tanpa refresh halaman, lengkap dengan gerbang akses halaman dan autentikasi akun.
- Pemisahan diskusi per room grup maupun obrolan personal (DM) privat 1-lawan-1 beserta riwayat pesan, gambar, balasan pesan, dan polling interaktif langsung di dalam alur chat.
- Identitas pengguna yang dapat dipersonalisasi (foto profil dan nama kontak khusus privat per akun) serta penyimpanan persisten di cloud (Supabase) maupun lokal.

## Fitur Utama
- **Gerbang Kata Sandi Halaman (Page Password Gate)**: Halaman login hanya terbuka setelah pengguna memasukkan kata sandi halaman (`PAGE_PASSWORD`, default `fp-ncc-2026`).
- **Autentikasi Akun & Persistensi Sesi**: Pendaftaran dan login berbasis `username` dan `password` (PBKDF2 SHA-256 + salt unik, cookie `HttpOnly` dengan flag `Secure` otomatis pada HTTPS) serta sesi persisten agar tidak ter-logout saat server bangun dari mode tidur.
- **Obrolan Personal (Direct Message / DM) Privat**: Mulai chat personal 1-lawan-1 dari kartu pengguna online (`Chat`) atau modal `Obrolan & Room Baru` (2 tab: `Chat Personal` dan `Room Grup`). Room DM (`dm:<userA>__<userB>`) terisolasi ketat untuk 2 peserta terkait.
- **Multi-room Grup, Pencarian & Filter Sidebar**: Default room `#global`, pencarian obrolan, filter `Semua`, `Personal`, `Grup`, dan `Belum Dibaca`, lencana aktivitas belum dibaca, dan pencarian pesan di dalam room (*in-chat search*).
- **Polling Inline di Dalam Chat**: Modal `Buat Polling` dengan baris opsi dinamis (hingga 8 opsi, reorder urutan, opsi `Izinkan beberapa jawaban`). Polling tersimpan di dalam riwayat pesan seperti teks/gambar, mendukung banyak polling dalam satu room, voting multi-opsi, dan penutupan khusus pembuat polling.
- **Nama Khusus Pengguna Lain (Private Contact Alias)**: Setiap akun dapat memberi nama panggilan khusus untuk pengguna lain (hanya terlihat di akun sendiri), lengkap dengan pratinjau bubble dan daftar alias tersimpan.
- **Foto Profil & Avatar Inisial**: Unggah foto profil JPG/PNG/WebP (crop otomatis persegi `256x256`) atau pilih dari 5 warna avatar inisial dengan kontras WCAG 2.2 AA.
- **Kirim Gambar & Auto-Kompresi**: Pilih gambar lewat menu lampiran (otomatis dikompresi maksimal `1280px` dan `500 KB` WebP/JPEG di browser sebelum diunggah), tampil langsung di chat dan galeri panel `Info Room` (mendukung mode tampilan Kartu dan Daftar) lengkap dengan lightbox.
- **Balas Pesan (Reply Message)**: Balas pesan teks, gambar, maupun polling dengan kutipan interaktif yang dapat diklik untuk melompat ke pesan asal.
- **Antarmuka 3-Pane Modern & Responsif**: Sidebar kiri gelap (`#0F172A`), area chat utama, panel kanan `Info Room` yang dapat dilipat (kartu hero room, aksi cepat `Cari`/`Polling`/`Alias`, daftar pengguna online, dan galeri media), serta tampilan kartu seragam untuk Gate, Login/Register, dan seluruh modal.

## Struktur Monorepo
```text
FP-NCC/
├── server/
│   ├── main.ts                  # Entrypoint HTTP/WebSocket Oak & auto-loader .env
│   ├── ChatServer.ts            # Logika WebSocket real-time, room grup, DM, dan polling
│   ├── AuthService.ts           # Gerbang halaman, auth PBKDF2, profil, alias, dan sesi
│   ├── ChatStorage.ts           # Interface penyimpanan, MemoryStorage, dan JsonFileStorage
│   ├── SupabaseStorage.ts       # Adapter relasional PostgreSQL via PostgREST Supabase
│   ├── MediaStore.ts            # Validasi magic-bytes, Local MediaStore, & SupabaseMediaStore
│   ├── AuthService_test.ts      # Unit test auth, alias privat, dan validasi media
│   ├── ChatServer_test.ts       # Unit test room, DM privat, reply, gambar, & polling inline
│   └── SupabaseStorage_test.ts  # Unit test persistensi relasional & bucket privat Supabase
├── public/
│   ├── index.html               # Markup aplikasi (Gate, Login/Register, Workspace, & 6 Modal)
│   ├── logo.png                 # Logo brand & favicon aplikasi
│   ├── style.css                # Manifest @import CSS modular
│   ├── styles/                  # 7 modul CSS (tokens, auth, layout, chat, info-panel, modals, responsive)
│   └── js/                      # 12 ES Modules native (main, dom, state, utils, auth, socket, sidebar, messages, media, polls, profile, modals)
├── supabase/
│   └── schema.sql               # Skema 8 tabel relasional PostgreSQL + RLS default-deny + GRANT service_role
├── conf/nginx/http.conf         # Konfigurasi reverse proxy Nginx (opsional via Docker Compose)
├── deno.json                    # Konfigurasi task & import map Deno 2
├── Dockerfile                   # Container Deno untuk Render / Docker
├── docker-compose.yml           # Setup lokal/VPS dengan Nginx
├── render.yaml                  # Blueprint deploy gratis di Render (Docker Free Tier)
└── .env.example                 # Contoh konfigurasi environment variable
```

## Arsitektur Singkat
- **Backend**: Deno 2 + Oak (`server/`).
- **Frontend**: Native ES Modules (`public/js/`, 12 modul) + Modular CSS (`public/styles/`, 7 modul) tanpa *build step* tambahan.
- **Penyimpanan (Mode Ganda Otomatis)**:
  - **Supabase (Produksi / Cloud)**: Aktif otomatis jika `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` diisi. Data disimpan secara relasional pada 8 tabel (`chat_users`, `chat_user_aliases`, `chat_rooms`, `chat_room_participants`, `chat_polls`, `chat_poll_votes`, `chat_messages`, `chat_sessions`) dengan RLS aktif (*default-deny* bagi `anon`/`authenticated`), dan gambar disimpan di bucket privat Supabase Storage (`chat-media`) yang disajikan ulang secara aman melalui `/uploads/:category/:filename`.
  - **Lokal (Fallback Dev)**: Jika variabel Supabase kosong, otomatis menyimpan state ke `data/chat-state.json` dan gambar ke `data/uploads/`.
- **Realtime Channel**: WebSocket terautentikasi pada `/start_web_socket` dengan heartbeat `ping`/`pong` dan *auto-reconnect*.
- **HTTP API**: `/api/gate/unlock`, `/api/gate/lock`, `/api/auth/status`, `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/profile`, `/api/profile/avatar`, `/api/aliases/:targetUsername`, `/api/uploads/image`, `/uploads/:category/:filename`, dan `/health`.

## Konfigurasi Environment Variable
Salin `.env.example` menjadi `.env` di folder `FP-NCC` untuk pengembangan lokal (`server/main.ts` otomatis memuat `.env` jika ada, dan mengabaikannya dengan aman di container produksi Render).

| Variabel | Default | Keterangan |
|---|---|---|
| `PORT` | `8080` | Port server HTTP/WebSocket Oak (diisi otomatis oleh Render). |
| `PAGE_PASSWORD` | `fp-ncc-2026` | Kata sandi gerbang akses halaman sebelum login akun. |
| `SUPABASE_URL` | *(kosong)* | Project URL Supabase (`https://<ref>.supabase.co`). Wajib berpasangan dengan `SUPABASE_SERVICE_ROLE_KEY`. |
| `SUPABASE_SERVICE_ROLE_KEY` | *(kosong)* | Secret / `service_role` key Supabase (hanya dipakai di server Deno, jangan pernah ditaruh di browser). |
| `SUPABASE_STORAGE_BUCKET` | `chat-media` | Nama bucket privat di Supabase Storage untuk foto profil & gambar chat. |
| `DATA_PATH` | `./data/chat-state.json` | Lokasi file JSON lokal (hanya dipakai jika variabel Supabase kosong). |
| `UPLOADS_DIR` | `./data/uploads` | Direktori media lokal (hanya dipakai jika variabel Supabase kosong). |

## Cara Menjalankan & Deploy

### Opsi A: Secara Lokal (Deno 2)
1. (Opsional untuk mode Supabase) Salin `.env.example` ke `.env`, isi `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, dan `PAGE_PASSWORD`, lalu jalankan [supabase/schema.sql](supabase/schema.sql) di SQL Editor Supabase serta buat bucket privat `chat-media`.
2. Jalankan server dari folder `FP-NCC`:
```bash
deno task dev
# atau
deno task start
```
3. Buka browser ke `http://localhost:8080` (cek `http://localhost:8080/health` untuk melihat mode `"storage": "supabase"` atau `"local"`).

### Opsi B: Deploy Gratis ke Render + Supabase
1. Siapkan project Supabase: jalankan `supabase/schema.sql` di SQL Editor, buat bucket **Private** bernama `chat-media`, lalu ambil `Project URL` dan `service_role` / secret key.
2. Push folder `FP-NCC` ke repository GitHub (pastikan `.env` tidak ter-commit).
3. Di Render, pilih **New + -> Blueprint** (membaca `render.yaml`) atau **Web Service (Docker)** dengan Health Check Path `/health`.
4. Isi Environment Variables di Render (`PAGE_PASSWORD`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET=chat-media`), lalu deploy.

### Opsi C: Menggunakan Docker Compose (VPS / Lokal + Nginx)
```bash
PAGE_PASSWORD=kata-sandi-rahasia docker compose up --build
```
Akses aplikasi melalui Nginx di `http://localhost` (healthcheck: `http://localhost/health`). Hentikan dengan `docker compose down`.

## Pengujian & Pemeriksaan Kualitas
```bash
deno task check
deno task lint
deno task test
```
Suite pengujian mencakup 16 test (`server/AuthService_test.ts`, `server/ChatServer_test.ts`, dan `server/SupabaseStorage_test.ts`).
