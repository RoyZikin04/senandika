# Panduan Deploy Gratis RuangKata (Vercel + Render Docker + TiDB Cloud)

Panduan ini menyiapkan arsitektur **100% gratis tanpa kartu kredit** untuk menjalankan **Frontend React (Vercel)** + **Backend Laravel 10 REST API (Render Docker)** + **Database MySQL Cloud (TiDB Cloud Serverless)**.

```text
Browser User
   │
   ▼
[Vercel] Frontend React (https://nama-app.vercel.app)
   │  VITE_API_URL + Bearer Token Sanctum
   ▼
[Render Free Docker] Backend Laravel API (https://ruangkata-api.onrender.com)
   │  MySQL TLS (Port 4000)
   ▼
[TiDB Cloud Serverless] Database MySQL (ruangkata / test)
```

---

## Langkah 1 — Buat Database MySQL Gratis di TiDB Cloud Serverless

1. Buka [tidbcloud.com](https://tidbcloud.com/) dan daftar / masuk (bisa pakai akun GitHub/Google).
2. Klik **Create Cluster** → pilih paket **Serverless** (**Free**).
3. Pilih region terdekat (misal **Singapore / ap-southeast-1**) → klik **Create**.
4. Setelah cluster aktif, klik **Connect** → pilih metode koneksi **General** / **Laravel**:
   - **Generate Password** (simpan password-nya karena hanya tampil sekali).
   - Catat nilai **Host**, **Port** (`4000`), **User**, dan **Password**.
   - Jika memakai database baru `ruangkata`, buat database lewat tombol **SQL Editor** di TiDB Cloud:
     ```sql
     CREATE DATABASE IF NOT EXISTS ruangkata;
     ```
     *(Atau gunakan database default `test` yang sudah tersedia).*

---

## Langkah 2 — Deploy Backend Laravel ke Render (Gratis via `Dockerfile` & `render.yaml`)

1. Buka [dashboard.render.com](https://dashboard.render.com/) dan login menggunakan GitHub (`RoyZikin04`).
2. Klik **New +** → **Blueprint** (atau **Web Service** → pilih repo `RoyZikin04/senandika`).
   - Jika memilih **Blueprint**, Render akan otomatis membaca file `render.yaml` dan `Dockerfile` di root repo ini (`plan: free`, `healthCheckPath: /api/health`).
3. Isi **Environment Variables** berikut pada dashboard Render (nilai lain seperti `APP_ENV=production`, `DB_CONNECTION=mysql`, `DB_PORT=4000`, `MYSQL_ATTR_SSL_CA=/etc/ssl/certs/ca-certificates.crt`, `AUTO_MIGRATE=true`, `AUTO_SEED=true` sudah diset default di `render.yaml`):

| Key | Contoh Nilai | Keterangan |
| --- | --- | --- |
| `APP_KEY` | `base64:...` | Wajib diisi (generate lokal via `php artisan key:generate --show`) |
| `APP_URL` | `https://ruangkata-api.onrender.com` | Ganti sesuai URL service Render Anda |
| `DB_HOST` | `gateway01.ap-southeast-1.prod.aws.tidbcloud.com` | Host dari TiDB Cloud |
| `DB_PORT` | `4000` | Port standar TiDB Cloud Serverless (`3306` jika pakai MySQL lain) |
| `DB_DATABASE` | `ruangkata` | Atau `test` sesuai database yang dibuat di TiDB Cloud |
| `DB_USERNAME` | `xxxxxxxx.root` | Username dari TiDB Cloud |
| `DB_PASSWORD` | `password-tidb-anda` | Password yang digenerate di TiDB Cloud |
| `MYSQL_ATTR_SSL_CA` | `/etc/ssl/certs/ca-certificates.crt` | CA bundle bawaan container Debian/Ubuntu untuk TLS TiDB Cloud |
| `FRONTEND_URL` | `https://nama-project.vercel.app` | Isi sementara atau update setelah Langkah 3 (Vercel) selesai |
| `GOOGLE_CLIENT_ID` | `xxxx.apps.googleusercontent.com` | Opsional — dari Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | `GOCSPX-xxxx` | Opsional — dari Google Cloud Console |
| `GOOGLE_REDIRECT_URI` | `https://ruangkata-api.onrender.com/api/auth/google/callback` | Opsional — harus sama persis dengan Google Cloud Console |

> [!NOTE]
> Saat pertama kali container Render menyala (`docker/start.sh`), Laravel otomatis menjalankan `php artisan storage:link`, `php artisan migrate --force`, dan `php artisan db:seed --force` (jika tabel `users` masih kosong).

4. Tunggu deploy selesai lalu cek endpoint:
   `https://<nama-service-render>.onrender.com/api/health`
   Harus mengembalikan `{"status":"ok","app":"RuangKata"}` dan `.../api/art-articles` mengembalikan daftar artikel seni JSON.

---

## Langkah 3 — Deploy Frontend React ke Vercel (Gratis)

1. Buka [vercel.com](https://vercel.com/) → **Add New Project** → pilih repository GitHub `RoyZikin04/senandika`.
2. Pastikan konfigurasi build (sudah otomatis terbaca dari `vercel.json`):
   - **Framework Preset:** `Vite` (atau Other)
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Buka **Environment Variables** sebelum klik Deploy, lalu tambahkan **1 variabel saja**:

| Name | Value |
| --- | --- |
| `VITE_API_URL` | `https://ruangkata-api.onrender.com` *(URL Render backend Anda, **tanpa** `/` di akhir)* |

4. Klik **Deploy** dan tunggu hingga dapat domain Vercel, misalnya `https://senandika-xxx.vercel.app`.
5. Kembali ke dashboard **Render → Environment** untuk memperbarui:
   - `FRONTEND_URL` = `https://senandika-xxx.vercel.app`
   - `APP_URL` = `https://ruangkata-api.onrender.com`
   *(Render akan restart otomatis beberapa detik).*

---

## Langkah 4 — Aktifkan Google OAuth di Produksi (Opsional)

1. Buka [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services** → **Credentials** → pilih OAuth 2.0 Client ID Anda.
2. Pada bagian **Authorized JavaScript origins**, tambahkan:
   - `https://senandika-xxx.vercel.app`
3. Pada bagian **Authorized redirect URIs**, tambahkan:
   - `https://ruangkata-api.onrender.com/api/auth/google/callback`
4. Pastikan `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, dan `GOOGLE_REDIRECT_URI` di Render sudah terisi nilai tersebut.

---

## Catatan Penting Paket Gratis

- **Cold start Render (Free tier):** Server backend gratis akan *sleep* jika tidak menerima request selama 15 menit. Request pertama setelah sleep butuh ~30–50 detik untuk bangun. **Tips demo/sidang:** Buka `https://<render-url>/api/health` sekitar 1 menit sebelum presentasi agar server sudah hangat.
- **Upload file gambar (`cover_image` / `avatar`):** Disk container Render Free bersifat sementara (*ephemeral*). Saat container restart/redeploy, gambar yang baru di-upload dari file lokal ke `/storage/...` akan hilang; gunakan URL gambar eksternal atau simpan ulang jika hanya untuk sesi demo.
- **Variabel `MYSQL_ATTR_SSL_CA` untuk provider lain:** Jika Anda memakai Aiven for MySQL yang menyediakan file CA PEM khusus, Anda bisa menempelkan isi file PEM-nya ke env var `MYSQL_ATTR_SSL_CA_PEM` dan mengubah `MYSQL_ATTR_SSL_CA=/tmp/mysql-ca.pem` (`docker/start.sh` otomatis menuliskannya ke `/tmp/mysql-ca.pem`).
