# Panduan Deploy Gratis RuangKata (Vercel Full-Stack + TiDB Cloud, 0 Kartu Kredit)

Panduan ini menyiapkan arsitektur **100% gratis tanpa kartu kredit** dengan menempatkan **Frontend React + Backend Laravel 10 API** di **1 project Vercel** (`vercel-php@0.7.4`), dan database MySQL di **TiDB Cloud Serverless**.

```text
Browser User
   │
   ▼
[Vercel] 1 Domain (https://project-anda.vercel.app)
   ├── /*       ──► Frontend React SPA (dist/index.html)
   └── /api/*   ──► Backend Laravel 10 (api/index.php via vercel-php)
                       │
                       ▼  MySQL TLS (Port 4000)
[TiDB Cloud Serverless] Database MySQL (ruangkata / test)
```

---

## Langkah 1 — Buat Database MySQL Gratis di TiDB Cloud Serverless

1. Buka [tidbcloud.com](https://tidbcloud.com/) dan daftar / masuk dengan GitHub atau Google (**tanpa kartu kredit**).
2. Klik **Create Cluster** → pilih paket **Serverless (Free)** → region terdekat (**Singapore / ap-southeast-1**) → **Create**.
3. Setelah cluster siap, klik **Connect** → pilih tab **General** → klik **Generate Password** lalu catat:
   - `Host` (contoh: `gateway01.ap-southeast-1.prod.aws.tidbcloud.com`)
   - `Port` (`4000`)
   - `User` (contoh: `2abcXYZ.root`)
   - `Password`
4. *(Opsional)* Buat database `ruangkata` di **SQL Editor** TiDB Cloud (atau langsung pakai database `test` bawaan):
   ```sql
   CREATE DATABASE IF NOT EXISTS ruangkata;
   ```

---

## Langkah 2 — Isi Environment Variables di Vercel

Buka dashboard project Anda di **Vercel → Settings → Environment Variables**, lalu masukkan variabel berikut (**hanya backend & DB**, tanpa kartu kredit):

| Key | Nilai / Contoh | Keterangan |
| --- | --- | --- |
| `APP_NAME` | `RuangKata` | Nama aplikasi |
| `APP_KEY` | `base64:mayizWZO8XREBY/wnYBOiCldeMl5pGoTtU+D8s2PTcQ=` | Atau generate baru via `php artisan key:generate --show` |
| `APP_URL` | `https://nama-project-anda.vercel.app` | Ganti sesuai URL Vercel Anda |
| `FRONTEND_URL` | `https://nama-project-anda.vercel.app` | Sama dengan URL Vercel Anda |
| `DB_CONNECTION` | `mysql` | Driver MySQL |
| `DB_HOST` | `gateway01.ap-southeast-1.prod.aws.tidbcloud.com` | Host TiDB Cloud Anda |
| `DB_PORT` | `4000` | Port TiDB Cloud |
| `DB_DATABASE` | `ruangkata` *(atau `test`)* | Nama database di TiDB Cloud |
| `DB_USERNAME` | `xxxxxxxx.root` | Username TiDB Cloud |
| `DB_PASSWORD` | `password-tidb-anda` | Password TiDB Cloud |
| `MYSQL_ATTR_SSL_CA` | `auto` | Otomatis memakai CA sertifikat sistem untuk TLS TiDB Cloud |
| `GOOGLE_CLIENT_ID` | `xxxx.apps.googleusercontent.com` | Opsional — dari Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | `GOCSPX-xxxx` | Opsional — dari Google Cloud Console |
| `GOOGLE_REDIRECT_URI` | `https://nama-project-anda.vercel.app/api/auth/google/callback` | Opsional — samakan persis dengan Google Cloud Console |

> [!IMPORTANT]
> Pastikan **`VITE_API_URL` TIDAK DIISI** (hapus jika sebelumnya sempat ditambahkan), karena sekarang Frontend React dan Laravel API berjalan di **1 domain Vercel yang sama** (`/api/*`).

---

## Langkah 3 — Jalankan Migrasi & Seeder Database (Sekali Saja dari Laptop)

Agar tabel-tabel dan data awal masuk ke TiDB Cloud, jalankan 1 kali dari PowerShell di komputer Anda (tanpa mengubah file `.env` lokal):

```powershell
cd e:\project\bagas
$env:DB_HOST="gateway01.ap-southeast-1.prod.aws.tidbcloud.com"
$env:DB_PORT="4000"
$env:DB_DATABASE="ruangkata"
$env:DB_USERNAME="xxxxxxxx.root"
$env:DB_PASSWORD="password-tidb-anda"
$env:MYSQL_ATTR_SSL_CA="auto"

C:\xampp\php\php.exe artisan migrate --force
C:\xampp\php\php.exe artisan db:seed --force
```

---

## Langkah 4 — Redeploy Vercel & Uji Endpoint

1. Di dashboard **Vercel → Deployments**, klik titik tiga (`...`) → **Redeploy** (atau push commit terbaru).
2. Setelah status **Ready**, cek di browser:
   - `https://nama-project-anda.vercel.app/api/health` → tampil `{"status":"ok","app":"RuangKata"}`
   - `https://nama-project-anda.vercel.app/api/art-articles` → tampil daftar Artikel Seni JSON dari TiDB Cloud
   - `https://nama-project-anda.vercel.app/` → tampil beranda RuangKata lengkap.

---

## Langkah 5 — Update Google Cloud Console (Jika Pakai Login Google)

Pada OAuth Client `RuangKata` di Google Cloud Console:
- **Authorized JavaScript origins:** `https://nama-project-anda.vercel.app`
- **Authorized redirect URIs:** `https://nama-project-anda.vercel.app/api/auth/google/callback`

---

## Catatan Tambahan

- **Upload Gambar di Serverless Vercel:** Karena sistem file serverless Vercel bersifat *read-only* (selain `/tmp`), unggahan file gambar lokal ke `/storage/...` tidak dapat disimpan permanen di disk Vercel. Saat menambah Cerita atau Artikel Seni di web online, gunakan kolom **URL Gambar** (`https://...`) yang sudah tersedia pada form.
