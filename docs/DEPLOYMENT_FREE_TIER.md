# Panduan Deployment Gratis (Opsi A — Tanpa Kartu Kredit)

Arsitektur produksi menggunakan 3 layanan gratis:
1. **Supabase Storage (Free 1 GB):** Penyimpanan file PDF laporan.
2. **Render.com (Free Tier):** Hosting backend Express.js (`server/`).
3. **Firebase Hosting & Firestore (Spark Plan):** Hosting React frontend (`client/dist`), Firebase Auth, dan database Cloud Firestore.

---

## Langkah 1 — Verifikasi Supabase Storage
1. Pastikan bucket **`travelxism-reports`** di menu **Storage** Supabase berstatus **Public bucket = ON**.
2. Pantau pemakaian storage secara berkala agar tetap di bawah kuota Free Tier (1 GB).
3. **Backup PDF rutin:** Anda dapat mengunduh folder `reports/` dari Supabase Storage Dashboard secara berkala atau melakukan sinkronisasi manual sebelum menghapus permanen laporan.

---

## Langkah 2 — Deploy Backend Express.js ke Render.com (Free Tier)
1. Push seluruh kode proyek ke repositori GitHub (pastikan `.env` dan `serviceAccountKey.json` **tidak** ter-commit — sudah dilindungi [.gitignore](../.gitignore)).
2. Masuk ke [Render Dashboard](https://dashboard.render.com):
   - **Cara Cepat (Blueprint):** Klik **New + &rarr; Blueprint**, pilih repositori GitHub Anda (Render akan otomatis membaca file `render.yaml`), lalu isi variabel rahasia yang bertanda `sync: false` (`FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `ADMIN_EMAIL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
   - **Cara Manual (Web Service):** Klik **New + &rarr; Web Service**, hubungkan repositori GitHub Anda dengan pengaturan berikut:
   - **Root Directory:** `server`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
4. Tambahkan **Environment Variables** di Render:
   - `NODE_ENV` = `production`
   - `CLIENT_ORIGIN` = `https://<firebase-project-id>.web.app,https://<firebase-project-id>.firebaseapp.com` *(ganti dengan Project ID Firebase Anda, tanpa garis miring `/` di akhir)*
   - `FIREBASE_PROJECT_ID` = *(dari `server/.env`)*
   - `FIREBASE_CLIENT_EMAIL` = *(dari `server/.env`)*
   - `FIREBASE_PRIVATE_KEY` = *(tempel lengkap dengan `\n`)*
   - `ADMIN_EMAIL` = *(email admin Anda)*
   - `SUPABASE_URL` = *(Project URL Supabase)*
   - `SUPABASE_SERVICE_ROLE_KEY` = *(service_role key Supabase)*
   - `SUPABASE_BUCKET` = `travelxism-reports`
5. Setelah deploy selesai, salin URL service Render Anda (misal: `https://travelxism-api.onrender.com`) dan uji `https://travelxism-api.onrender.com/api/health`.

> **Catatan Cold Start Render Free Tier:** Instance gratis Render akan tidur setelah 15 menit tanpa traffic, sehingga akses pertama setelah idle membutuhkan waktu ±20–45 detik. Frontend sudah dilengkapi pesan loading informatif untuk kondisi ini.

---

## Langkah 3 — Deploy Frontend, Firestore Rules & Indexes ke Firebase (Spark Plan)
1. Salin `.firebaserc.example` menjadi `.firebaserc` di root proyek dan isi `"default": "<firebase-project-id>"`.
2. Buat file `client/.env.production` (mengacu pada `client/.env.production.example`) dengan:
   - `VITE_API_BASE_URL=https://<nama-service-render-anda>.onrender.com/api`
   - Variabel `VITE_FIREBASE_*` dari proyek Firebase Anda
   - `VITE_DEMO_MODE=false`
3. Build frontend produksi:
   ```bash
   npm --prefix client run build
   ```
4. Login dan deploy melalui Firebase CLI:
   ```bash
   firebase login
   firebase deploy --only hosting,firestore
   ```

---

## Langkah 4 — Verifikasi Production
1. Buka `https://<firebase-project-id>.web.app` di browser desktop & HP.
2. Pastikan Dashboard, KPI (19 indikator + `n/a`), 17 SDGs, Laporan PDF, dan Program & Dampak memuat data asli tanpa error CORS.
3. Buka `https://<firebase-project-id>.web.app/admin/login`, login dengan akun admin, dan uji tambah/edit data serta unggah file PDF.
