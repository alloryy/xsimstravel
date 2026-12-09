# Checklist QA & UAT — Travelxism Sustainability Platform

Gunakan daftar uji ini untuk memverifikasi seluruh kebutuhan fungsional, aturan kualitas data, dan keamanan akses sebelum rilis.

## 1. Pengujian Kualitas Data & KPI
- [ ] Halaman `/kpi` menampilkan 19 indikator terbagi dalam 4 kategori: Lingkungan (5), Sosial (9), Tata Kelola (4), Ekonomi (1).
- [ ] Nilai kosong/belum tersedia tampil sebagai **`n/a`** (bukan `0`), dan nilai `0` yang memang valid (mis. insiden keselamatan = `0`) tetap tampil sebagai `0`.
- [ ] Grafik tren (`Recharts`) tidak menarik garis ke angka `0` saat ada periode `n/a` (`connectNulls={false}`).
- [ ] Persentase perubahan tahunan (YoY) **tidak ditampilkan** apabila salah satu tahun pembanding bernilai `n/a` atau ditandai `isComparable = false`.
- [ ] Di Admin (`/admin/kpi`), mencentang **"Data tidak tersedia (n/a)"** menonaktifkan input angka dan menyimpan `value: null`.

## 2. Pengujian 17 SDGs Tracker
- [ ] Halaman `/sdgs` menampilkan seluruh 17 tujuan SDGs beserta legenda warna (Merah, Kuning, Hijau) dan teks label aksesibel.
- [ ] Di Admin (`/admin/sdgs`), memilih status **Hijau** dengan `< 2` referensi laporan tahunan atau ringkasan bukti kosong ditolak dengan pesan validasi yang jelas (HTTP 400).

## 3. Pengujian Modul Laporan & PDF
- [ ] Laporan berstatus **Draft** tidak tampil di halaman publik `/laporan` maupun Dashboard `/` dan ditolak saat diakses di `/api/public/reports/:id/download` (HTTP 404).
- [ ] Dashboard menampilkan maksimal **4 laporan Published terbaru** diurutkan berdasarkan `publishedAt`.
- [ ] Upload file bukan PDF (misal `.txt` yang di-rename menjadi `.pdf`) ditolak oleh backend (`%PDF-` magic bytes check).
- [ ] Upload file PDF asli (< 10 MB) berhasil disimpan ke Supabase Storage bucket `travelxism-reports`, dan tombol **Pratinjau PDF** serta **Unduh PDF** berfungsi baik.

## 4. Pengujian Program & Dampak
- [ ] Halaman `/program-dampak` menampilkan metrik dampak valid, daftar program, dan tabel/kartu lokasi.
- [ ] Filter kombinasi Wilayah, Provinsi, Tahun, dan Kategori Program menyaring daftar lokasi dengan akurat; tombol **Reset Filter** mengembalikan semua lokasi.

## 5. Keamanan Akses, Audit Log & Responsivitas
- [ ] Navbar dan footer publik tidak memiliki tombol/link **Login**, **Register**, atau **Admin**.
- [ ] Mengakses `/admin/*` tanpa login otomatis diarahkan ke `/admin/login`.
- [ ] Seluruh endpoint `/api/admin/*` menolak request tanpa Firebase ID Token admin (HTTP 401/403).
- [ ] Setiap tambah, ubah, publish/unpublish, dan arsip tercatat di `/admin/audit-logs`.
- [ ] Tampilan bersih dan terbaca pada lebar layar **Mobile (375px)**, **Tablet (768px)**, dan **Desktop (1280px)**.
