# Skema Kanonik Cloud Firestore — Travelxism Platform

Seluruh mutasi data (create, update, publish, archive) wajib melewati backend **Express.js** menggunakan Firebase Admin SDK agar validasi bisnis dan pencatatan `auditLogs` terjaga.

## Daftar 9 Koleksi

### 1. `kpiCategories`
- `id`: string (`cat-env`, `cat-soc`, `cat-gov`, `cat-eco`)
- `name`: string (`Lingkungan`, `Sosial`, `Tata Kelola`, `Ekonomi`)
- `slug`: `"lingkungan" | "sosial" | "tata-kelola" | "ekonomi"`
- `order`: number (`1..4`)
- `description`: string
- `isArchived`: boolean
- `createdAt`, `updatedAt`, `updatedBy`

### 2. `kpiIndicators`
- `id`: string (mis. `ENV-01`)
- `categoryId`: string
- `categorySlug`: string
- `code`: string (`ENV-01` .. `ECO-01`)
- `name`: string
- `unit`: string (`tCO2e`, `%`, `kWh`, `m3`, `Pohon`, dll.)
- `definition`: string
- `source`: string
- `notes`: string
- `status`: `"draft" | "published"`
- `isActive`: boolean
- `isArchived`: boolean
- `order`: number
- `createdAt`, `updatedAt`, `updatedBy`

### 3. `kpiValues`
- `id`: string (`${indicatorId}_${period}`)
- `indicatorId`: string
- `period`: number (mis. `2023`, `2024`, `2025`)
- `value`: number | `null` (**Dilarang mengubah nilai kosong menjadi `0`**)
- `valueStatus`: `"valid" | "unavailable"`
- `isComparable`: boolean (`true` hanya jika definisi/basis sama dengan tahun sebelumnya)
- `comparisonNote`: string
- `notes`: string
- `source`: string
- `status`: `"draft" | "published"`
- `isArchived`: boolean
- `createdAt`, `updatedAt`, `updatedBy`

### 4. `sdgs`
- `id`: string (`"1"` .. `"17"`)
- `number`: number (`1..17`)
- `name`: string
- `statusColor`: `"red" | "yellow" | "green"`
  - `red`: Belum ada bukti kegiatan di laporan
  - `yellow`: Ada kegiatan, baru fase 2 / tidak eksplisit
  - `green`: Dipetakan eksplisit & ada kegiatan di minimal 2 laporan tahunan
- `mappingPhase`: string
- `evidenceSummary`: string
- `reportReferences`: array of `{ title: string, year: number }`
- `notes`: string
- `publishStatus`: `"draft" | "published"`
- `isArchived`: boolean
- `updatedAt`, `updatedBy`

### 5. `reports`
- `id`: string
- `title`: string
- `period`: string (mis. `"2024"`)
- `summary`: string (ditulis manual oleh admin)
- `publisher`: string
- `publishedAt`: string (`YYYY-MM-DD`)
- `fileUrl`: string (URL Supabase Storage)
- `filePath`: string (path objek di bucket Supabase)
- `fileName`: string
- `fileSizeBytes`: number
- `status`: `"draft" | "published"`
- `isArchived`: boolean
- `createdAt`, `updatedAt`, `updatedBy`

### 6. `programs`
- `id`: string
- `name`: string
- `description`: string
- `period`: string
- `category`: string
- `source`: string
- `status`: `"draft" | "published"`
- `isArchived`: boolean
- `createdAt`, `updatedAt`, `updatedBy`

### 7. `locations`
- `id`: string
- `regionName`: string (wilayah administratif)
- `regencyCity`: string (kabupaten/kota)
- `province`: string (provinsi)
- `mapGroup`: string (kelompok peta)
- `programId`: string
- `programName`: string
- `year`: number
- `source`: string
- `latitude`: number | `null`
- `longitude`: number | `null`
- `status`: `"draft" | "published"`
- `isArchived`: boolean
- `createdAt`, `updatedAt`, `updatedBy`

### 8. `impacts`
- `id`: string
- `metricName`: string
- `value`: number | `null`
- `unit`: string
- `period`: string
- `programId`: string
- `locationId`: string | `null`
- `source`: string
- `notes`: string
- `status`: `"draft" | "published"`
- `isArchived`: boolean
- `createdAt`, `updatedAt`, `updatedBy`

### 9. `auditLogs`
- `id`: string
- `entityType`: string
- `entityId`: string
- `action`: `"create" | "update" | "publish" | "unpublish" | "archive" | "restore" | "upload_pdf"`
- `summary`: string
- `actorUid`: string
- `actorEmail`: string
- `timestamp`: string (ISO-8601)
