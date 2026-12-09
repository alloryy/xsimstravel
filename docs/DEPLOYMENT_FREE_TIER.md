# Panduan Deployment Gratis (Opsi A — Tanpa Kartu Kredit)

Arsitektur produksi menggunakan 3 layanan gratis **100% tanpa kartu kredit**:
1. **Supabase Storage (Free 1 GB):** Penyimpanan file PDF laporan.
2. **Vercel Hobby (Free Tier, tanpa kartu kredit):** Hosting backend Express.js (`server/`).
3. **Firebase Hosting & Firestore (Spark Plan, tanpa kartu kredit):** Hosting React frontend (`client/dist`), Firebase Auth, dan database Cloud Firestore.

---

## Langkah 1 — Verifikasi Supabase Storage
1. Pastikan bucket **`travelxism-reports`** di menu **Storage** Supabase berstatus **Public bucket = ON**.
2. Pantau pemakaian storage secara berkala agar tetap di bawah kuota Free Tier (1 GB).
3. **Backup PDF rutin:** Anda dapat mengunduh folder `reports/` dari Supabase Storage Dashboard secara berkala atau melakukan sinkronisasi manual sebelum menghapus permanen laporan.

---

## Langkah 2 — Deploy Backend Express.js ke Vercel (Gratis Tanpa Kartu Kredit)
1. Push seluruh kode proyek ke repositori GitHub (`alloryy/xsimstravel`) — pastikan `.env` dan `serviceAccountKey.json` **tidak** ter-commit (sudah dilindungi [.gitignore](../.gitignore)).
2. Buka [Vercel Dashboard](https://vercel.com) &rarr; login menggunakan akun GitHub `alloryy`.
3. Klik **Add New... &rarr; Project** &rarr; **Import** repositori `alloryy/xsimstravel`.
4. Pada konfigurasi proyek Vercel, atur:
   - **Root Directory:** klik **Edit** dan pilih **`server`** *(wajib!)*
   - **Framework Preset:** `Other`
   - **Build Command:** biarkan kosong / default
   - **Output Directory:** biarkan kosong / default
   *(Vercel otomatis membaca `server/vercel.json` dan `server/api/index.js`).*
5. Buka bagian **Environment Variables** dan isi dari [server/.env](../server/.env):
   - `NODE_ENV` = `production`
   - `CLIENT_ORIGIN` = `https://travelxism-sustainability.web.app,https://travelxism-sustainability.firebaseapp.com`
   - `FIREBASE_PROJECT_ID` = `travelxism-sustainability`
   - `FIREBASE_CLIENT_EMAIL` = *(dari `server/.env`)*
   - `FIREBASE_PRIVATE_KEY` = *(tempel isi key lengkap dari `server/.env`)*
   - `ADMIN_EMAIL` = *(dari `server/.env`)*
   - `SUPABASE_URL` = *(dari `server/.env`)*
   - `SUPABASE_SERVICE_ROLE_KEY` = *(dari `server/.env`)*
   - `SUPABASE_BUCKET` = `travelxism-reports`
6. Klik **Deploy**. Setelah selesai, buka `https://<nama-project-vercel>.vercel.app/api/health` dan pastikan mengembalikan `{"success":true,"status":"ok",...}`.

> **Catatan Upload PDF > 4,5 MB di Vercel Hobby:** Aplikasi menggunakan *Direct Signed Upload URL* ke Supabase Storage dan redirect unduhan langsung, sehingga PDF hingga **10 MB** tetap berjalan lancar tanpa terbentur batas payload 4,5 MB Vercel.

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
