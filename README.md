# Travelxism Sustainability Monitoring & Reporting Platform

Platform web portofolio dan CMS untuk mempublikasikan kinerja keberlanjutan Travelxism (KPI, 17 SDGs Tracker, Arsip Laporan PDF, serta Cakupan Program & Dampak) sekaligus area pengelolaan admin tanpa mengubah kode aplikasi.

## Arsitektur (100% Gratis Tanpa Kartu Kredit)
- **Frontend:** React 18 (Vite) + Tailwind CSS + Recharts + React Router (`/client`) &rarr; **Firebase Hosting (Spark)**
- **Database & Auth:** Cloud Firestore + Firebase Authentication (`/firestore.rules`, `/firestore.indexes.json`) &rarr; **Firebase Spark**
- **Backend API:** Node.js + Express.js (`/server`) &rarr; **Render.com Free Tier**
- **Penyimpanan PDF:** **Supabase Storage Free Tier** (bucket `travelxism-reports`)

---

## Menjalankan Secara Lokal

### 1. Instalasi Dependensi
```bash
npm --prefix server install
npm --prefix client install
```
*(Di Windows PowerShell jika eksekusi `npm.ps1` dibatasi, gunakan `npm.cmd`).*

### 2. Konfigurasi Environment
- Salin `server/.env.example` menjadi `server/.env` dan isi kredensial Firebase Admin SDK + Supabase.
- Salin `client/.env.example` menjadi `client/.env` dan isi konfigurasi Firebase Web App + `VITE_API_BASE_URL=http://localhost:5000/api` (`VITE_DEMO_MODE=false`).

### 3. Inisialisasi Akun Admin & Data Awal
```bash
npm --prefix server run seed:admin
npm --prefix server run seed:data
```
Jika Anda memiliki workbook `Travelxism_Data_Dashboard.xlsx`, jalankan mode Excel:
```bash
node server/scripts/seedData.js --excel ./path/ke/Travelxism_Data_Dashboard.xlsx
```

### 4. Jalankan Server & Frontend Bersamaan
Buka 2 terminal terpisah:
- Terminal 1 (Backend Express, port `5000`):
  ```bash
  npm --prefix server run dev
  ```
- Terminal 2 (Frontend React, port `5173`):
  ```bash
  npm --prefix client run dev
  ```

Akses web publik di `http://localhost:5173` dan portal admin di `http://localhost:5173/admin/login`.

---

## Pengujian, Backup & Dokumentasi Lain
- **Smoke Test API:** `npm --prefix server run test:smoke`
- **Backup Firestore ke JSON (`/backups/`):** `npm --prefix server run backup:db`
- **Backup PDF Supabase:** Unduh berkala isi bucket `travelxism-reports` melalui menu Storage di Supabase Dashboard.
- **Skema Firestore:** [docs/FIRESTORE_SCHEMA.md](docs/FIRESTORE_SCHEMA.md)
- **Checklist QA/UAT:** [docs/QA_UAT_CHECKLIST.md](docs/QA_UAT_CHECKLIST.md)
- **Panduan Deploy Gratis:** [docs/DEPLOYMENT_FREE_TIER.md](docs/DEPLOYMENT_FREE_TIER.md)
