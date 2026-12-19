# RuangKata — Portal Cerita & Artikel Seni Digital (Studi Kasus RRI Cirebon)

**RuangKata** adalah sistem informasi portal artikel dan cerita digital berbasis web yang dibangun menggunakan **React.js (Vite)** pada sisi *frontend*, **Laravel 10 REST API (Sanctum)** pada sisi *backend*, serta **MySQL / MariaDB (XAMPP)** sebagai basis data relasional.

Sistem ini dilengkapi **3 aktor hak akses (`Admin`, `Editor`, `Pengguna`)** serta rubrik khusus **Artikel Seni** dengan alur kurasi editorial sebelum dipublikasikan ke katalog publik.

---

## Teknologi yang Digunakan

### Frontend
- **React 18** (`react`, `react-dom`) + **React Router DOM v6**
- **Vite 5** (`@vitejs/plugin-react`) dengan proxy `/api` dan `/storage` ke server Laravel
- **Tailwind CSS v4** (`@tailwindcss/vite`) — mendukung *Light Mode* & *Dark Mode*
- **Lucide React** (`lucide-react`) untuk ikon antarmuka
- **QuillJS 1.3.6** (*rich-text editor*) dengan sanitasi HTML (`DOMParser`) pada `src/utils/sanitizeHtml.js`

### Backend & Database
- **PHP >= 8.1** (diuji pada PHP 8.5 via XAMPP)
- **Laravel Framework 10** dengan arsitektur RESTful API (`routes/api.php`)
- **Laravel Sanctum** untuk autentikasi berbasis *Bearer Token* & hashing password `bcrypt`
- **MySQL / MariaDB** (XAMPP) dengan 12 tabel relasional + symlink storage (`public/storage`) untuk upload gambar sampul dan foto profil

---

## Sistem 3 Aktor (RBAC) & Alur Kurasi Artikel Seni

Aplikasi menerapkan otorisasi di **frontend** (`ProtectedRoute` & `src/utils/permissions.js`) sekaligus di **backend Laravel** (`auth:sanctum` & `RoleMiddleware` dengan alias `'role'`).

### Tabel Hak Akses Aktor

| Hak Akses / Fitur | Pengguna (`pengguna`) | Editor (`editor`) | Admin (`admin`) |
|---|:---:|:---:|:---:|
| Baca Cerita & Artikel Seni terbit, Like, Komentar, Follow | Ya | Ya | Ya |
| Registrasi mandiri (`/login` tab Daftar Akun) | Ya | — | — |
| Kelola Profil & Upload Foto Profil (`/dashboard/profile`) | Ya | Ya | Ya |
| Tulis, Edit, Hapus **Cerita** milik sendiri | Ya | Ya | Ya |
| Tulis / Ajukan **Artikel Seni** | Ya *(masuk `pending_review`)* | Ya *(bisa langsung `published`)* | Ya *(bisa langsung `published`)* |
| **Panel Kurasi Editor (`/editor`)**: Review, Setujui/Terbitkan, Minta Revisi (dengan catatan), Edit semua Artikel Seni & Moderasi Cerita | Tidak | Ya | Ya |
| **Panel Admin (`/admin`)**: Manajemen Pengguna & Ubah Role (`admin` / `editor` / `pengguna`), Tambah/Ubah/Hapus Kategori Cerita & Kategori Artikel Seni | Tidak | Tidak | Ya |

### Alur Kurasi Artikel Seni

1. **Pengajuan oleh Pengguna (`pengguna`):**
   - Pengguna menulis Artikel Seni di `/dashboard/art-articles/create`, memilih kategori seni, medium/fokus (opsional), ringkasan, isi artikel (Quill), dan mengunggah gambar sampul (`multipart/form-data` atau URL).
   - Pengguna dapat menyimpan sebagai **Draf** (`draft`) atau klik **Ajukan ke Editor** (`pending_review`). Server Laravel memblokir percobaan `pengguna` menerbitkan langsung tanpa kurasi.
2. **Kurasi oleh Editor / Admin (`/editor`):**
   - Editor membuka **Panel Kurasi Editor** (`/editor`), memeriksa daftar artikel berstatus `Menunggu Review`, lalu memilih:
     - **Setujui & Terbitkan** → status berubah menjadi `published`, `reviewed_by` & `published_at` tercatat, dan artikel tampil di katalog publik `/art-articles` serta beranda `/`.
     - **Minta Revisi** → status berubah menjadi `rejected` disertai `review_note` (wajib diisi). Catatan revisi tampil di dashboard penulis (`/dashboard`) dan halaman edit artikel.
3. **Perbaikan & Pengajuan Ulang:**
   - Penulis mengedit artikel dari dashboard lalu mengirim ulang ke `pending_review` untuk ditinjau kembali oleh Editor.

---

## Fitur Utama

- **Autentikasi Nyata & Google OAuth:** Registrasi akun baru (`POST /api/register`), Login email/password (`POST /api/login`), Login dengan Google OAuth 2.0 via Laravel Socialite (`GET /api/auth/google/redirect` & `/api/auth/google/callback`), Logout (`POST /api/logout`), serta pembaruan profil dan upload avatar (`POST /api/profile`).
- **Beranda (`/`):** Menampilkan feed dari penulis yang diikuti, seksi **Artikel Seni Terkurasi**, **Cerita Terbaru**, **Cerita Populer**, dan **Penulis Terpopuler**.
- **Rubrik Cerita (`/poems`, `/poems/:slug`):** Filter kategori, pencarian judul/penulis, Mode Fokus baca, upload gambar sampul, Like (+ modal daftar penyuka), Komentar, dan Share.
- **Rubrik Artikel Seni (`/art-articles`, `/art-articles/:slug`):** Katalog terpisah khusus esai/kritik/ulasan seni, filter 7 kategori seni, pencarian judul/medium/penulis, badge kurator, Mode Fokus, Like, Komentar, dan Share.
- **Halaman Penulis (`/writers`):** Daftar penulis beserta jumlah cerita, artikel seni, pengikut, serta tombol Ikuti / Berhenti Mengikuti.
- **Beranda Penulis (`/dashboard`):** Statistik karya pribadi dan tab **Cerita Saya** serta **Artikel Seni Saya** lengkap dengan status review & catatan Editor.
- **Panel Editor (`/editor`):** Kurasi Artikel Seni (filter status, setujui, minta revisi, edit, hapus) dan tab **Moderasi Cerita** (ubah status Terbit/Draf, edit, hapus).
- **Panel Admin (`/admin`):** Manajemen akun pengguna & role, serta Tambah, Ubah, dan Hapus kategori untuk Cerita maupun Artikel Seni.

---

## Struktur Proyek & Skema Database

### Struktur Direktori Penting

```text
e:\project\bagas
├── app/
│   ├── Http/
│   │   ├── Controllers/Api/
│   │   │   ├── AdminUserController.php      # Manajemen user & role (Admin)
│   │   │   ├── ArtArticleController.php     # CRUD, upload sampul, kurasi, like, komentar Artikel Seni
│   │   │   ├── ArtCategoryController.php    # CRUD kategori Artikel Seni
│   │   │   ├── AuthController.php           # Register, Login, Google OAuth, Logout, Me, Update Profil
│   │   │   ├── CategoryController.php       # CRUD kategori Cerita
│   │   │   ├── PoemController.php           # CRUD, upload sampul, moderasi, like, komentar Cerita
│   │   │   └── WriterController.php         # Daftar penulis & toggle follow
│   │   ├── Middleware/RoleMiddleware.php    # Middleware RBAC ('role:admin', 'role:editor,admin')
│   │   └── Kernel.php
│   └── Models/                              # User, Poem, Category, Comment, Like, Tag, ArtArticle, ArtCategory, ArtLike, ArtComment
├── database/
│   ├── migrations/                          # 17 file migrasi (tabel inti + update role + tabel Artikel Seni)
│   └── seeders/                             # UserSeeder, CategorySeeder, ArtCategorySeeder, TagSeeder, PoemSeeder, ArtArticleSeeder
├── docs/uml/                                # Diagram UML (Use Case, Activity, Sequence, ERD, Class Diagram)
├── routes/api.php                           # Seluruh endpoint REST API (/api/*)
├── src/
│   ├── services/api.js                      # Client REST API (Bearer token Sanctum & FormData)
│   ├── utils/
│   │   ├── permissions.js                   # Konstanta role, status artikel, & helper RBAC
│   │   └── sanitizeHtml.js                  # Sanitasi HTML konten Quill
│   ├── components/                          # Navbar.jsx, Footer.jsx
│   ├── pages/                               # Welcome, Login, Dashboard, Poem*, ArtArticle*, Writers, ProfileEdit, EditorPanel, AdminPanel
│   ├── App.jsx                              # Routing & ProtectedRoute berbasis allowedRoles
│   └── main.jsx
├── .env                                     # Konfigurasi koneksi MySQL (ruangkata) & APP_URL
├── vite.config.js                           # Proxy /api & /storage ke http://127.0.0.1:8001
├── package.json
└── composer.json
```

### Tabel Database MySQL (`ruangkata`)

1. **Tabel Inti & Cerita (8 tabel ERD):**
   - `users` (`id`, `name`, `username`, `email`, `password`, `google_id`, `avatar`, `bio`, `social_links`, `role` default `'pengguna'`, `email_verified_at`, `remember_token`, `timestamps`)
   - `categories` (`id`, `name`, `slug`, `timestamps`)
   - `poems` (`id`, `user_id`, `category_id`, `title`, `slug`, `content`, `excerpt`, `cover_image`, `status`, `views`, `published_at`, `timestamps`)
   - `likes` (`id`, `user_id`, `poem_id`, `timestamps`)
   - `comments` (`id`, `user_id`, `poem_id`, `body`, `is_approved`, `timestamps`)
   - `tags` (`id`, `name`, `slug`, `timestamps`)
   - `poem_tag` (`id`, `poem_id`, `tag_id`, `timestamps`)
   - `follows` (`id`, `follower_id`, `following_id`, `timestamps`)
2. **Tabel Artikel Seni (4 tabel):**
   - `art_categories` (`id`, `name`, `slug`, `timestamps`)
   - `art_articles` (`id`, `user_id`, `category_id`, `reviewed_by`, `title`, `slug`, `art_medium`, `cover_image`, `excerpt`, `content`, `status`, `review_note`, `views`, `reviewed_at`, `published_at`, `timestamps`)
   - `art_likes` (`id`, `user_id`, `art_article_id`, `timestamps`)
   - `art_comments` (`id`, `user_id`, `art_article_id`, `body`, `is_approved`, `timestamps`)
3. **Tabel Sistem Laravel:** `migrations`, `password_reset_tokens`, `failed_jobs`, `personal_access_tokens`.

---

## Ringkasan Endpoint REST API (`/api`)

| Akses | Method & Endpoint | Fungsi |
|---|---|---|
| Publik | `POST /api/register`, `POST /api/login` | Registrasi (`pengguna`) & login token Sanctum |
| Publik | `GET /api/auth/google/redirect`, `GET /api/auth/google/callback` | Autentikasi Google OAuth 2.0 via Laravel Socialite |
| Publik | `GET /api/categories`, `GET /api/art-categories` | Daftar kategori Cerita & Artikel Seni |
| Publik | `GET /api/poems`, `GET /api/poems/{slug}` | Daftar & detail Cerita terbit *(pemilik/editor dapat melihat draf)* |
| Publik | `GET /api/art-articles`, `GET /api/art-articles/{slug}` | Daftar & detail Artikel Seni terbit *(pemilik/editor dapat melihat non-terbit)* |
| Publik | `GET /api/writers` | Daftar penulis dan statistik karya |
| `auth:sanctum` | `POST /api/logout`, `GET /api/me`, `POST\|PUT /api/profile` | Sesi pengguna & update profil/avatar |
| `auth:sanctum` | `POST /api/writers/{user}/follow` | Ikuti / berhenti mengikuti penulis |
| `auth:sanctum` | `GET /api/my-poems`, `POST /api/poems`, `PUT\|POST /api/poems/{poem}`, `DELETE /api/poems/{poem}` | CRUD Cerita milik sendiri |
| `auth:sanctum` | `POST /api/poems/{poem}/like`, `POST /api/poems/{poem}/comments`, `DELETE /api/comments/{comment}` | Like & komentar Cerita |
| `auth:sanctum` | `GET /api/my-art-articles`, `POST /api/art-articles`, `PUT\|POST /api/art-articles/{artArticle}`, `DELETE /api/art-articles/{artArticle}` | CRUD & pengajuan Artikel Seni |
| `auth:sanctum` | `POST /api/art-articles/{artArticle}/like`, `POST /api/art-articles/{artArticle}/comments`, `DELETE /api/art-comments/{artComment}` | Like & komentar Artikel Seni |
| `role:editor,admin` | `GET /api/editor/art-articles`, `POST /api/art-articles/{artArticle}/review` | Daftar seluruh Artikel Seni & kurasi (`published` / `rejected`) |
| `role:editor,admin` | `GET /api/editor/poems`, `PATCH /api/poems/{poem}/status` | Daftar seluruh Cerita & ubah status (`published` / `draft`) |
| `role:admin` | `GET /api/admin/users`, `PATCH /api/admin/users/{user}/role`, `DELETE /api/admin/users/{user}` | Kelola pengguna & ubah role aktor |
| `role:admin` | `POST\|PUT\|DELETE /api/admin/categories/*`, `POST\|PUT\|DELETE /api/admin/art-categories/*` | Tambah, Ubah, & Hapus kategori Cerita dan Artikel Seni |

---

## Panduan Instalasi & Menjalankan Lokal (Windows / XAMPP)

### Prasyarat
- **XAMPP** (PHP >= 8.1 dan MySQL/MariaDB)
- **Composer**
- **Node.js** (v18+ / v20+) & **npm**

### 1. Menyalakan MySQL & Membuat Database
1. Buka **XAMPP Control Panel**, lalu klik **Start** pada **MySQL** (dan **Apache** jika ingin membuka `http://localhost/phpmyadmin`).
2. Buat database bernama `ruangkata` lewat phpMyAdmin atau perintah CLI:
   ```powershell
   C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS ruangkata CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
   ```

### 2. Setup Backend Laravel
Pastikan PHP dan Composer terbaca di PowerShell (atau buka dari terminal yang sudah memiliki PATH XAMPP & Composer):

```powershell
# 1. Install dependensi PHP
composer install

# 2. Salin konfigurasi environment jika belum ada .env
Copy-Item .env.example .env

# 3. Sesuaikan konfigurasi DB di .env:
#    APP_URL=http://127.0.0.1:8001
#    DB_DATABASE=ruangkata
#    DB_USERNAME=root
#    DB_PASSWORD=

# 4. Generate application key & symlink storage untuk upload gambar
C:\xampp\php\php.exe artisan key:generate
C:\xampp\php\php.exe artisan storage:link

# 5. Jalankan migrasi tabel & isi data awal (seeder)
C:\xampp\php\php.exe artisan migrate:fresh --seed

# 6. Jalankan server API Laravel di port 8001
C:\xampp\php\php.exe artisan serve --host=127.0.0.1 --port=8001
```

### 3. Setup Frontend React + Vite
Buka terminal baru di folder proyek (`e:\project\bagas`). Pada PowerShell Windows, gunakan `npm.cmd`:

```powershell
# 1. Install dependensi JavaScript
npm.cmd install

# 2. Jalankan development server (terhubung ke Laravel via proxy vite.config.js)
npm.cmd run dev
```

Buka browser dan akses **http://localhost:5173/**.

Untuk membuat build produksi frontend:
```powershell
npm.cmd run build
```

---

### 4. Konfigurasi Login dengan Google (Google OAuth 2.0)
1. Buka **Google Cloud Console** → **APIs & Services** → **Credentials** → buat **OAuth 2.0 Client ID** (Web application).
2. Tambahkan **Authorized redirect URI**:
   ```text
   http://127.0.0.1:8001/api/auth/google/callback
   ```
3. Isi variabel berikut di file `.env` pada root proyek:
   ```env
   FRONTEND_URL=http://localhost:5173
   GOOGLE_CLIENT_ID=isi_client_id_anda.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=isi_client_secret_anda
   GOOGLE_REDIRECT_URI=http://127.0.0.1:8001/api/auth/google/callback
   ```

---

## Dokumentasi Diagram UML, Flowchart & Database (`docs/uml/`)

Seluruh **20 diagram** perancangan sistem untuk **BAB IV SKRIPSI** (format `.svg` vektor & `.png` resolusi 2x) tersedia di folder `docs/uml/`:

### Flowchart & Use Case
- `07_flowchart_sistem.png` — Flowchart Sistem Website RuangKata (3 Aktor & Pengunjung)
- `01_use_case_diagram.png` — Use Case Diagram 3 Aktor (`Pengguna`, `Editor`, `Admin`)

### Activity Diagram (12 Subbab Lengkap)
- `08_activity_registrasi.png` — Activity Diagram Registrasi Akun
- `02_activity_login_oauth.png` — Activity Diagram Login Email & Google OAuth 2.0
- `09_activity_kelola_konten.png` — Activity Diagram Kelola Konten (Cerita & Artikel Seni)
- `10_activity_kelola_kategori.png` — Activity Diagram Kelola Kategori (Admin)
- `11_activity_kelola_profil.png` — Activity Diagram Kelola Profil & Avatar
- `03_activity_kurasi_artikel_seni.png` — Activity Diagram Pemeriksaan/Kurasi Artikel Seni (Editor)
- `12_activity_lihat_beranda.png` — Activity Diagram Lihat Halaman Beranda (`/`)
- `13_activity_lihat_konten.png` — Activity Diagram Lihat Daftar Konten
- `14_activity_lihat_detail_konten.png` — Activity Diagram Lihat Detail Konten & Mode Fokus
- `15_activity_cari_konten.png` — Activity Diagram Cari Konten (Judul / Penulis)
- `16_activity_cari_konten_kategori.png` — Activity Diagram Cari Konten Berdasarkan Kategori
- `17_activity_interaksi_pengguna.png` — Activity Diagram Interaksi Pengguna (Like, Komentar & Follow)

### Sequence Diagram
- `04_sequence_kurasi_artikel_seni.png` — Sequence Diagram Pengajuan & Kurasi Artikel Seni
- `18_sequence_login_oauth.png` — Sequence Diagram Autentikasi Email & Google OAuth 2.0
- `19_sequence_kelola_interaksi.png` — Sequence Diagram Kelola Konten & Interaksi Pengguna

### Perancangan Basis Data & Class Diagram
- `05_erd_database.png` — Entity Relationship Diagram / ERD (12 Tabel MySQL `ruangkata`)
- `20_relasi_antar_tabel.png` — Diagram Relasi Antar Tabel (Skema Fisik MySQL, PK/FK/UQ & ON DELETE)
- `06_class_diagram.png` — Class Diagram Sistem RuangKata

---

## Deploy Cloud Gratis (0 Kartu Kredit: Vercel Full-Stack + TiDB Cloud)

Untuk publikasi online gratis tanpa kartu kredit (**Frontend React + Backend Laravel API via `vercel-php` dalam 1 domain Vercel**, dan MySQL gratis di **TiDB Cloud Serverless**), proyek ini sudah dilengkapi `api/index.php`, `vercel.json`, `.vercelignore`, dan panduan langkah demi langkah di [docs/DEPLOY_GRATIS.md](docs/DEPLOY_GRATIS.md). *(Konfigurasi opsional `Dockerfile` & `render.yaml` juga tetap tersedia jika suatu saat memakai Render/Docker.)*

---

## Skenario Singkat Pengujian Alur (Black Box)

1. **Pengguna:** Daftar akun baru di `/login` (tab **Daftar Akun**) atau masuk via **Masuk dengan Google** → ajukan Artikel Seni baru di `/dashboard/art-articles/create` (termasuk upload gambar sampul) → pastikan statusnya `Menunggu Review` dan belum muncul di `/art-articles`.
2. **Editor:** Masuk dengan akun role `editor` → buka `/editor` → uji **Minta Revisi** dengan catatan (cek catatan muncul di dashboard Pengguna) → uji **Setujui & Terbitkan** → pastikan artikel tampil di `/art-articles` dan beranda `/`.
3. **Admin:** Masuk dengan akun role `admin` → buka `/admin` → ubah role pengguna (`pengguna` ↔ `editor`) → uji Tambah, Ubah, dan Hapus kategori pada tab **Kategori Artikel Seni** dan **Kategori Cerita**.

---

## Troubleshooting Umum

- **`npm.ps1 cannot be loaded` di PowerShell:** Gunakan `npm.cmd` (misal `npm.cmd install`, `npm.cmd run dev`, `npm.cmd run build`).
- **Port `8000` bentrok (404 saat memanggil API):** Jika port `8000` dipakai layanan lain (seperti Docker Desktop / WSL), proyek ini sudah dikonfigurasi di `vite.config.js` dan `.env` untuk memakai port **`8001`** (`--port=8001`).
- **Error koneksi database (`Connection refused`):** Pastikan service **MySQL** di XAMPP Control Panel sudah berstatus **Running** pada port `3306` dan database `ruangkata` sudah dibuat.
- **Gambar sampul/avatar upload tidak muncul:** Jalankan ulang `C:\xampp\php\php.exe artisan storage:link` agar folder `public/storage` terhubung ke `storage/app/public`.
