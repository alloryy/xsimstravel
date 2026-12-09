// DEV-ONLY PREVIEW STORE
// File ini hanya dimuat saat import.meta.env.DEV && VITE_DEMO_MODE === 'true'
// dan backend Express belum aktif. Pada production build, data 100% berasal dari API.

const CATEGORIES = [
  { id: 'cat-env', name: 'Lingkungan', slug: 'lingkungan', order: 1, description: 'Emisi, energi, air, limbah, dan konservasi lingkungan.', isArchived: false },
  { id: 'cat-soc', name: 'Sosial', slug: 'sosial', order: 2, description: 'Ketenagakerjaan, keselamatan, pelatihan, dan pemberdayaan komunitas.', isArchived: false },
  { id: 'cat-gov', name: 'Tata Kelola', slug: 'tata-kelola', order: 3, description: 'Etika bisnis, kepatuhan regulasi, keamanan data, dan kebijakan keberlanjutan.', isArchived: false },
  { id: 'cat-eco', name: 'Ekonomi', slug: 'ekonomi', order: 4, description: 'Nilai ekonomi berkelanjutan bagi mitra lokal dan destinasi.', isArchived: false },
];

const INDICATORS_SEED = [
  // Lingkungan (5)
  { id: 'ENV-01', categoryId: 'cat-env', categorySlug: 'lingkungan', code: 'ENV-01', name: 'Intensitas Emisi Karbon Operasional', unit: 'tCO2e', definition: 'Total emisi gas rumah kaca Scope 1 & 2 dari aktivitas operasional dan transportasi kantor.', source: 'Laporan Keberlanjutan 2023–2024', notes: 'Pengukuran tahun 2025 masih dalam tahap verifikasi akhir.', status: 'published', isActive: true, isArchived: false, order: 1 },
  { id: 'ENV-02', categoryId: 'cat-env', categorySlug: 'lingkungan', code: 'ENV-02', name: 'Pengurangan Sampah Plastik Sekali Pakai', unit: '%', definition: 'Persentase pengurangan penggunaan plastik sekali pakai pada paket tur terkelola.', source: 'Audit Operasional Tur', notes: 'Basis pengukuran 2023 diperluas pada 2024.', status: 'published', isActive: true, isArchived: false, order: 2 },
  { id: 'ENV-03', categoryId: 'cat-env', categorySlug: 'lingkungan', code: 'ENV-03', name: 'Konsumsi Energi Terbarukan Kantor', unit: 'kWh', definition: 'Total penggunaan listrik bersumber dari energi terbarukan di fasilitas operasional.', source: 'Catatan Utilitas Internal', notes: 'Data 2023 belum tercatat terpisah.', status: 'published', isActive: true, isArchived: false, order: 3 },
  { id: 'ENV-04', categoryId: 'cat-env', categorySlug: 'lingkungan', code: 'ENV-04', name: 'Efisiensi Penggunaan Air Destinasi Mitra', unit: 'm3', definition: 'Volume konsumsi air bersih pada homestay/mitra yang mengikuti standar eco-tourism.', source: 'Monitoring Mitra Desa Wisata', notes: 'Pengukuran dimulai 2024.', status: 'published', isActive: true, isArchived: false, order: 4 },
  { id: 'ENV-05', categoryId: 'cat-env', categorySlug: 'lingkungan', code: 'ENV-05', name: 'Jumlah Pohon Ditanam / Rehabilitasi Ekosistem', unit: 'Pohon', definition: 'Akumulasi bibit pohon atau mangrove yang ditanam bersama wisatawan dan komunitas.', source: 'Laporan Program Konservasi', notes: 'Diverifikasi oleh kelompok tani/pokdarwis.', status: 'published', isActive: true, isArchived: false, order: 5 },

  // Sosial (9)
  { id: 'SOC-01', categoryId: 'cat-soc', categorySlug: 'sosial', code: 'SOC-01', name: 'Jumlah Pelaku UMKM / Mitra Lokal Terlibat', unit: 'Mitra', definition: 'Jumlah UMKM kuliner, kerajinan, homestay, dan pemandu lokal dalam rantai pasok tur.', source: 'Database Mitra Travelxism', notes: '', status: 'published', isActive: true, isArchived: false, order: 6 },
  { id: 'SOC-02', categoryId: 'cat-soc', categorySlug: 'sosial', code: 'SOC-02', name: 'Jam Pelatihan SDM & Pemandu Berkelanjutan', unit: 'Jam', definition: 'Total jam pelatihan terkait hospitality inklusif, keselamatan, dan pariwisata hijau.', source: 'Catatan HR & Akademi Mitra', notes: '', status: 'published', isActive: true, isArchived: false, order: 7 },
  { id: 'SOC-03', categoryId: 'cat-soc', categorySlug: 'sosial', code: 'SOC-03', name: 'Keterwakilan Perempuan dalam Tim & Mitra Inti', unit: '%', definition: 'Persentase perempuan pada posisi manajerial internal maupun koordinator mitra lokal.', source: 'Laporan SDM Tahunan', notes: '', status: 'published', isActive: true, isArchived: false, order: 8 },
  { id: 'SOC-04', categoryId: 'cat-soc', categorySlug: 'sosial', code: 'SOC-04', name: 'Paket Wisata Ramah Aksesibilitas (Inklusif)', unit: 'Paket', definition: 'Jumlah paket perjalanan yang dirancang ramah lansia dan penyandang disabilitas.', source: 'Katalog Produk Inklusif', notes: '', status: 'published', isActive: true, isArchived: false, order: 9 },
  { id: 'SOC-05', categoryId: 'cat-soc', categorySlug: 'sosial', code: 'SOC-05', name: 'Tingkat Insiden Keselamatan Wisatawan', unit: 'Kasus', definition: 'Jumlah insiden keselamatan tercatat selama pelaksanaan tur operasional.', source: 'Log HSE Operasional', notes: 'Nilai 0 berarti nol insiden (valid, bukan data kosong).', status: 'published', isActive: true, isArchived: false, order: 10 },
  { id: 'SOC-06', categoryId: 'cat-soc', categorySlug: 'sosial', code: 'SOC-06', name: 'Peserta Edukasi Kesadaran Budaya & Lingkungan', unit: 'Orang', definition: 'Jumlah peserta workshop, tur edukasi, dan kampanye wisata bertanggung jawab.', source: 'Laporan Program Edukasi', notes: '', status: 'published', isActive: true, isArchived: false, order: 11 },
  { id: 'SOC-07', categoryId: 'cat-soc', categorySlug: 'sosial', code: 'SOC-07', name: 'Tingkat Kepuasan Komunitas Tuan Rumah', unit: 'Skor (1-5)', definition: 'Hasil survei tahunan persepsi manfaat sosial-budaya oleh komunitas destinasi.', source: 'Survei Komunitas 2024', notes: 'Survei belum dilaksanakan pada 2023.', status: 'published', isActive: true, isArchived: false, order: 12 },
  { id: 'SOC-08', categoryId: 'cat-soc', categorySlug: 'sosial', code: 'SOC-08', name: 'Tenaga Kerja Lokal di Destinasi Prioritas', unit: '%', definition: 'Persentase tenaga kerja yang berasal dari kabupaten/kota destinasi terkait.', source: 'Laporan Operasional Lapangan', notes: '', status: 'published', isActive: true, isArchived: false, order: 13 },
  { id: 'SOC-09', categoryId: 'cat-soc', categorySlug: 'sosial', code: 'SOC-09', name: 'Keterlibatan Relawan Pemuda Lokal', unit: 'Orang', definition: 'Jumlah relawan muda lokal yang terlibat dalam pendampingan desa wisata.', source: 'Catatan Komunitas', notes: '', status: 'published', isActive: true, isArchived: false, order: 14 },

  // Tata Kelola (4)
  { id: 'GOV-01', categoryId: 'cat-gov', categorySlug: 'tata-kelola', code: 'GOV-01', name: 'Kepatuhan Kode Etik Pariwisata Mitra', unit: '%', definition: 'Persentase mitra yang menandatangani dan mematuhi pakta integritas & anti-eksploitasi.', source: 'Dokumen Tata Kelola', notes: '', status: 'published', isActive: true, isArchived: false, order: 15 },
  { id: 'GOV-02', categoryId: 'cat-gov', categorySlug: 'tata-kelola', code: 'GOV-02', name: 'Pelanggaran Privasi Data Pelanggan', unit: 'Kasus', definition: 'Jumlah insiden kebocoran atau pelanggaran privasi data wisatawan yang terkonfirmasi.', source: 'Audit Keamanan Informasi', notes: 'Nilai 0 menunjukkan tidak ada pelanggaran.', status: 'published', isActive: true, isArchived: false, order: 16 },
  { id: 'GOV-03', categoryId: 'cat-gov', categorySlug: 'tata-kelola', code: 'GOV-03', name: 'Evaluasi Risiko Keberlanjutan Tahunan', unit: 'Dokumen', definition: 'Jumlah kajian risiko ESG dan mitigasi iklim yang disahkan manajemen.', source: 'Laporan Manajemen', notes: '', status: 'published', isActive: true, isArchived: false, order: 17 },
  { id: 'GOV-04', categoryId: 'cat-gov', categorySlug: 'tata-kelola', code: 'GOV-04', name: 'Mekanisme Pengaduan Terbuka Terselesaikan', unit: '%', definition: 'Persentase aduan pemangku kepentingan yang ditindaklanjuti sesuai SLA.', source: 'Log Kanal Pengaduan', notes: 'Kanal resmi baru aktif penuh 2024.', status: 'published', isActive: true, isArchived: false, order: 18 },

  // Ekonomi (1)
  { id: 'ECO-01', categoryId: 'cat-eco', categorySlug: 'ekonomi', code: 'ECO-01', name: 'Porsi Pendapatan Tur Mengalir ke Ekonomi Lokal', unit: '%', definition: 'Persentase nilai transaksi tur yang langsung diterima penyedia jasa & UMKM lokal.', source: 'Laporan Keuangan Berkelanjutan', notes: '', status: 'published', isActive: true, isArchived: false, order: 19 },
];

function makeValues() {
  const matrix = {
    'ENV-01': [[2023, 42.5, true], [2024, 36.8, true], [2025, null, false, 'Data 2025 sedang diverifikasi']],
    'ENV-02': [[2023, 45, true], [2024, 68, false, 'Cakupan audit diperluas pada 2024 sehingga tidak sebanding langsung'], [2025, 72, true]],
    'ENV-03': [[2023, null, false, 'Belum terukur pada 2023'], [2024, 4200, true], [2025, 4850, true]],
    'ENV-04': [[2023, null, false, 'Pengukuran dimulai 2024'], [2024, 1280, true], [2025, null, false, 'Periode berjalan']],
    'ENV-05': [[2023, 1250, true], [2024, 1890, true], [2025, 2100, true]],
    'SOC-01': [[2023, 48, true], [2024, 64, true], [2025, 71, true]],
    'SOC-02': [[2023, 320, true], [2024, 480, true], [2025, 510, true]],
    'SOC-03': [[2023, 44, true], [2024, 49, true], [2025, 50, true]],
    'SOC-04': [[2023, 4, true], [2024, 7, true], [2025, 9, true]],
    'SOC-05': [[2023, 0, true], [2024, 0, true], [2025, 0, true]],
    'SOC-06': [[2023, 980, true], [2024, 1450, true], [2025, 1620, true]],
    'SOC-07': [[2023, null, false, 'Survei tidak dijalankan di 2023'], [2024, 4.4, true], [2025, null, false, 'Survei dijadwalkan akhir tahun']],
    'SOC-08': [[2023, 76, true], [2024, 82, true], [2025, 84, true]],
    'SOC-09': [[2023, 35, true], [2024, 52, true], [2025, 58, true]],
    'GOV-01': [[2023, 85, true], [2024, 96, true], [2025, 98, true]],
    'GOV-02': [[2023, 0, true], [2024, 0, true], [2025, 0, true]],
    'GOV-03': [[2023, 1, true], [2024, 2, true], [2025, 2, true]],
    'GOV-04': [[2023, null, false, 'Kanal pengaduan belum tersedia 2023'], [2024, 92, true], [2025, 95, true]],
    'ECO-01': [[2023, 61, true], [2024, 67, true], [2025, 69, true]],
  };

  const rows = [];
  for (const [indicatorId, periods] of Object.entries(matrix)) {
    for (const [period, val, isComparable, comparisonNote = ''] of periods) {
      rows.push({
        id: `${indicatorId}_${period}`,
        indicatorId,
        period,
        value: val,
        valueStatus: val === null ? 'unavailable' : 'valid',
        isComparable,
        comparisonNote,
        notes: comparisonNote,
        source: 'Travelxism_Data_Dashboard.xlsx (Preview Dev)',
        status: 'published',
        isArchived: false,
      });
    }
  }
  return rows;
}

const SDG_NAMES = [
  'Tanpa Kemiskinan',
  'Tanpa Kelaparan',
  'Kehidupan Sehat dan Sejahtera',
  'Pendidikan Berkualitas',
  'Kesetaraan Gender',
  'Air Bersih dan Sanitasi Layak',
  'Energi Bersih dan Terjangkau',
  'Pekerjaan Layak dan Pertumbuhan Ekonomi',
  'Industri, Inovasi dan Infrastruktur',
  'Berkurangnya Kesenjangan',
  'Kota dan Permukiman yang Berkelanjutan',
  'Konsumsi dan Produksi yang Bertanggung Jawab',
  'Penanganan Perubahan Iklim',
  'Ekosistem Lautan',
  'Ekosistem Daratan',
  'Perdamaian, Keadilan dan Kelembagaan yang Tangguh',
  'Kemitraan untuk Mencapai Tujuan',
];

// 4 Hijau, 7 Kuning, 6 Merah (sesuai catatan Brief Bagian 7)
const SDG_COLOR_MAP = {
  1: 'yellow',
  2: 'red',
  3: 'red',
  4: 'yellow',
  5: 'yellow',
  6: 'red',
  7: 'red',
  8: 'green',
  9: 'red',
  10: 'yellow',
  11: 'green',
  12: 'green',
  13: 'green',
  14: 'yellow',
  15: 'yellow',
  16: 'red',
  17: 'yellow',
};

const SDGS_SEED = SDG_NAMES.map((name, idx) => {
  const number = idx + 1;
  const statusColor = SDG_COLOR_MAP[number];
  const isGreen = statusColor === 'green';
  const isYellow = statusColor === 'yellow';
  return {
    id: String(number),
    number,
    name,
    statusColor,
    mappingPhase: isGreen ? 'Terpetakan Eksplisit (Fase 1 & 2)' : isYellow ? 'Fase 2 / Tidak Eksplisit' : 'Belum Terpetakan',
    evidenceSummary: isGreen
      ? `Tercantum eksplisit dengan bukti program berkelanjutan di laporan tahunan 2023 dan 2024.`
      : isYellow
        ? `Terdapat aktivitas pendukung di lapangan, namun pemetaan indikator masih bersifat fase 2 / implisit.`
        : 'Belum ditemukan bukti kegiatan terstruktur di dokumen laporan tahunan.',
    reportReferences: isGreen
      ? [
          { title: 'Laporan Keberlanjutan Travelxism 2023', year: 2023 },
          { title: 'Laporan Keberlanjutan Travelxism 2024', year: 2024 },
        ]
      : isYellow
        ? [{ title: 'Laporan Keberlanjutan Travelxism 2024', year: 2024 }]
        : [],
    notes: isGreen ? 'Memenuhi syarat minimal 2 laporan tahunan.' : '',
    publishStatus: 'published',
    isArchived: false,
  };
});

const REPORTS_SEED = [
  {
    id: 'rep-2024-sr',
    title: 'Laporan Keberlanjutan Travelxism Tahun 2024',
    period: '2024',
    summary: 'Laporan tahunan yang merangkum capaian efisiensi emisi, keterlibatan 64 UMKM lokal, pelatihan pemandu wisata inklusif, serta pemetaan program terhadap 17 tujuan SDGs.',
    publisher: 'Tim Keberlanjutan Travelxism',
    publishedAt: '2025-02-15',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    fileName: 'Travelxism_Sustainability_Report_2024.pdf',
    fileSizeBytes: 2450000,
    status: 'published',
    isArchived: false,
  },
  {
    id: 'rep-2024-impact',
    title: 'Laporan Dampak Program Desa Wisata & Konservasi 2024',
    period: '2024',
    summary: 'Evaluasi dampak sosial-ekonomi dan rehabilitasi ekosistem di destinasi mitra wilayah DIY, Jawa Tengah, dan Bali selama tahun berjalan 2024.',
    publisher: 'Divisi Program & Komunitas Travelxism',
    publishedAt: '2024-11-20',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    fileName: 'Travelxism_Impact_Desa_Wisata_2024.pdf',
    fileSizeBytes: 1820000,
    status: 'published',
    isArchived: false,
  },
  {
    id: 'rep-2023-sr',
    title: 'Laporan Keberlanjutan Travelxism Tahun 2023',
    period: '2023',
    summary: 'Baseline laporan keberlanjutan perdana yang mendokumentasikan jejak karbon awal, kemitraan UMKM lokal, serta inisiatif pariwisata ramah aksesibilitas.',
    publisher: 'Tim Keberlanjutan Travelxism',
    publishedAt: '2024-03-10',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    fileName: 'Travelxism_Sustainability_Report_2023.pdf',
    fileSizeBytes: 2110000,
    status: 'published',
    isArchived: false,
  },
  {
    id: 'rep-2023-gov',
    title: 'Ringkasan Tata Kelola & Pakta Integritas Mitra 2023',
    period: '2023',
    summary: 'Dokumen ringkas kepatuhan etika pariwisata bertanggung jawab, perlindungan data pelanggan, dan standar keselamatan perjalanan.',
    publisher: 'Unit Tata Kelola Travelxism',
    publishedAt: '2023-12-05',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    fileName: 'Travelxism_Governance_Brief_2023.pdf',
    fileSizeBytes: 940000,
    status: 'published',
    isArchived: false,
  },
  {
    id: 'rep-2022-draft',
    title: 'Arsip Awal Kinerja Program 2022 (Menunggu File PDF)',
    period: '2022',
    summary: 'Draft arsip awal sebelum standarisasi workbook 2023–2025; menunggu unggahan PDF resmi dari tim arsip.',
    publisher: 'Tim Keberlanjutan Travelxism',
    publishedAt: '2023-01-15',
    fileUrl: '',
    fileName: 'belum-tersedia.pdf',
    fileSizeBytes: 0,
    status: 'draft',
    isArchived: false,
  },
];

const PROGRAMS_SEED = [
  { id: 'prog-1', name: 'Desa Wisata Berkelanjutan', description: 'Pendampingan homestay ramah lingkungan, tata kelola sampah, dan paket wisata budaya berbasis komunitas.', period: '2023–2025', category: 'Pemberdayaan Komunitas', source: 'Laporan Program 2024', status: 'published', isArchived: false },
  { id: 'prog-2', name: 'Rehabilitasi Mangrove & Jejak Karbon', description: 'Penanaman mangrove pesisir dan edukasi kalkulasi jejak karbon wisatawan.', period: '2023–2025', category: 'Lingkungan & Iklim', source: 'Laporan Konservasi 2024', status: 'published', isArchived: false },
  { id: 'prog-3', name: 'Wisata Inklusif & Ramah Akses', description: 'Pelatihan pemandu dan penyusunan rute wisata aksesibel bagi lansia dan penyandang disabilitas.', period: '2024–2025', category: 'Sosial & Inklusi', source: 'Katalog Inklusif 2024', status: 'published', isArchived: false },
];

const LOCATIONS_SEED = [
  { id: 'loc-1', regionName: 'Nglanggeran', regencyCity: 'Kab. Gunungkidul', province: 'DI Yogyakarta', mapGroup: 'Jawa Tengah & DIY', programId: 'prog-1', programName: 'Desa Wisata Berkelanjutan', year: 2024, source: 'Sheet Wilayah 2024', latitude: -7.842, longitude: 110.541, status: 'published', isArchived: false },
  { id: 'loc-2', regionName: 'Kulon Progo Pesisir', regencyCity: 'Kab. Kulon Progo', province: 'DI Yogyakarta', mapGroup: 'Jawa Tengah & DIY', programId: 'prog-2', programName: 'Rehabilitasi Mangrove & Jejak Karbon', year: 2024, source: 'Sheet Wilayah 2024', latitude: -7.898, longitude: 110.072, status: 'published', isArchived: false },
  { id: 'loc-3', regionName: 'Borobudur & Sekitarnya', regencyCity: 'Kab. Magelang', province: 'Jawa Tengah', mapGroup: 'Jawa Tengah & DIY', programId: 'prog-3', programName: 'Wisata Inklusif & Ramah Akses', year: 2024, source: 'Sheet Wilayah 2024', latitude: -7.607, longitude: 110.203, status: 'published', isArchived: false },
  { id: 'loc-4', regionName: 'Pentingsari', regencyCity: 'Kab. Sleman', province: 'DI Yogyakarta', mapGroup: 'Jawa Tengah & DIY', programId: 'prog-1', programName: 'Desa Wisata Berkelanjutan', year: 2023, source: 'Sheet Wilayah 2023', latitude: -7.643, longitude: 110.427, status: 'published', isArchived: false },
  { id: 'loc-5', regionName: 'Pemuteran', regencyCity: 'Kab. Buleleng', province: 'Bali', mapGroup: 'Bali & Nusa Tenggara', programId: 'prog-2', programName: 'Rehabilitasi Mangrove & Jejak Karbon', year: 2024, source: 'Sheet Wilayah 2024', latitude: -8.143, longitude: 114.651, status: 'published', isArchived: false },
  { id: 'loc-6', regionName: 'Ubud & Gianyar', regencyCity: 'Kab. Gianyar', province: 'Bali', mapGroup: 'Bali & Nusa Tenggara', programId: 'prog-3', programName: 'Wisata Inklusif & Ramah Akses', year: 2025, source: 'Sheet Wilayah 2025', latitude: -8.506, longitude: 115.262, status: 'published', isArchived: false },
];

const IMPACTS_SEED = [
  { id: 'imp-1', metricName: 'Total Bibit Mangrove & Pohon Ditanam', value: 5240, unit: 'Pohon', period: '2023–2025', programId: 'prog-2', locationId: 'loc-2', source: 'Laporan Konservasi 2024', notes: 'Akumulasi lintas program pesisir & daratan.', status: 'published', isArchived: false },
  { id: 'imp-2', metricName: 'UMKM Lokal Terdampingi', value: 71, unit: 'Unit Usaha', period: '2025', programId: 'prog-1', locationId: 'loc-1', source: 'Database Mitra Travelxism', notes: '', status: 'published', isArchived: false },
  { id: 'imp-3', metricName: 'Peserta Wisata Edukasi & Inklusif', value: 4050, unit: 'Orang', period: '2023–2025', programId: 'prog-3', locationId: 'loc-3', source: 'Laporan Program Edukasi', notes: '', status: 'published', isArchived: false },
];

const AUDIT_LOGS_SEED = [
  { id: 'log-1', entityType: 'report', entityId: 'rep-2024-sr', action: 'publish', summary: 'Mempublikasikan Laporan Keberlanjutan Travelxism Tahun 2024', actorUid: 'dev-admin', actorEmail: 'admin@travelxism.local', timestamp: '2025-02-15T09:30:00.000Z' },
  { id: 'log-2', entityType: 'kpiValue', entityId: 'ENV-01_2025', action: 'update', summary: 'Menandai ENV-01 periode 2025 sebagai n/a (menunggu verifikasi)', actorUid: 'dev-admin', actorEmail: 'admin@travelxism.local', timestamp: '2025-02-14T16:10:00.000Z' },
  { id: 'log-3', entityType: 'sdg', entityId: '13', action: 'update', summary: 'Memperbarui status SDG 13 (Penanganan Perubahan Iklim) menjadi Hijau', actorUid: 'dev-admin', actorEmail: 'admin@travelxism.local', timestamp: '2025-02-12T11:45:00.000Z' },
];

// Mutable in-memory store for DEV preview CRUD
export const devStore = {
  categories: structuredClone(CATEGORIES),
  indicators: structuredClone(INDICATORS_SEED),
  values: makeValues(),
  sdgs: structuredClone(SDGS_SEED),
  reports: structuredClone(REPORTS_SEED),
  programs: structuredClone(PROGRAMS_SEED),
  locations: structuredClone(LOCATIONS_SEED),
  impacts: structuredClone(IMPACTS_SEED),
  auditLogs: structuredClone(AUDIT_LOGS_SEED),
};

function computeYoy(sortedValues) {
  const validRows = sortedValues.filter((v) => !v.isArchived);
  return validRows.map((current, index) => {
    if (index === 0) {
      return { ...current, yoyChangePercent: null, yoyNote: 'Periode awal pengukuran' };
    }
    const prev = validRows[index - 1];
    if (
      current.valueStatus !== 'valid' ||
      prev.valueStatus !== 'valid' ||
      typeof current.value !== 'number' ||
      typeof prev.value !== 'number'
    ) {
      return {
        ...current,
        yoyChangePercent: null,
        yoyNote: 'Tidak dihitung karena salah satu periode bernilai n/a',
      };
    }
    if (!current.isComparable) {
      return {
        ...current,
        yoyChangePercent: null,
        yoyNote: current.comparisonNote || 'Tidak sebanding (perbedaan definisi/basis pengukuran)',
      };
    }
    if (prev.value === 0) {
      return {
        ...current,
        yoyChangePercent: null,
        yoyNote: 'Persentase tidak dihitung karena nilai pembanding sebelumnya 0',
      };
    }
    const pct = Number((((current.value - prev.value) / Math.abs(prev.value)) * 100).toFixed(1));
    return { ...current, yoyChangePercent: pct, yoyNote: '' };
  });
}

export function getDevPublicKpi() {
  const categories = devStore.categories.filter((c) => !c.isArchived).sort((a, b) => a.order - b.order);
  const indicators = devStore.indicators
    .filter((i) => i.status === 'published' && !i.isArchived)
    .sort((a, b) => a.order - b.order)
    .map((ind) => {
      const vals = devStore.values
        .filter((v) => v.indicatorId === ind.id && v.status === 'published' && !v.isArchived)
        .sort((a, b) => a.period - b.period);
      return { ...ind, values: computeYoy(vals) };
    });

  return { success: true, categories, indicators };
}

export function getDevAdminKpiOverview() {
  const categories = devStore.categories.sort((a, b) => a.order - b.order);
  const indicators = devStore.indicators
    .sort((a, b) => a.order - b.order)
    .map((ind) => {
      const vals = devStore.values
        .filter((v) => v.indicatorId === ind.id)
        .sort((a, b) => a.period - b.period);
      return { ...ind, values: computeYoy(vals) };
    });
  return { success: true, categories, indicators };
}

export function getDevPublicSdgs() {
  const items = devStore.sdgs
    .filter((s) => s.publishStatus === 'published' && !s.isArchived)
    .sort((a, b) => a.number - b.number);
  const summary = {
    green: items.filter((s) => s.statusColor === 'green').length,
    yellow: items.filter((s) => s.statusColor === 'yellow').length,
    red: items.filter((s) => s.statusColor === 'red').length,
  };
  return { success: true, items, summary };
}

export function getDevPublicReports({ limit, period } = {}) {
  let items = devStore.reports
    .filter((r) => r.status === 'published' && !r.isArchived)
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  if (period) items = items.filter((r) => String(r.period) === String(period));
  if (limit) items = items.slice(0, Number(limit));
  return { success: true, items };
}

export function getDevPublicProgramsImpact(filters = {}) {
  const programs = devStore.programs.filter((p) => p.status === 'published' && !p.isArchived);
  let locations = devStore.locations.filter((l) => l.status === 'published' && !l.isArchived);
  const allLocations = [...locations];

  if (filters.region) locations = locations.filter((l) => l.regionName === filters.region);
  if (filters.province) locations = locations.filter((l) => l.province === filters.province);
  if (filters.year) locations = locations.filter((l) => String(l.year) === String(filters.year));
  if (filters.category) {
    const matchingProgIds = new Set(programs.filter((p) => p.category === filters.category).map((p) => p.id));
    locations = locations.filter((l) => matchingProgIds.has(l.programId));
  }

  const impacts = devStore.impacts.filter(
    (m) => m.status === 'published' && !m.isArchived && m.value !== null
  );

  const filterOptions = {
    regions: [...new Set(allLocations.map((l) => l.regionName))].sort(),
    provinces: [...new Set(allLocations.map((l) => l.province))].sort(),
    years: [...new Set(allLocations.map((l) => l.year))].sort((a, b) => b - a),
    categories: [...new Set(programs.map((p) => p.category))].sort(),
  };

  return { success: true, programs, locations, impacts, filterOptions };
}

export function getDevPublicDashboard() {
  const kpi = getDevPublicKpi();
  const sdgs = getDevPublicSdgs();
  const reports = getDevPublicReports({ limit: 4 });
  const prog = getDevPublicProgramsImpact();

  const categorySummaries = kpi.categories.map((cat) => {
    const catInds = kpi.indicators.filter((i) => i.categorySlug === cat.slug);
    const highlights = catInds.slice(0, 2).map((ind) => {
      const latest = ind.values[ind.values.length - 1];
      return {
        id: ind.id,
        name: ind.name,
        unit: ind.unit,
        period: latest?.period ?? '-',
        value: latest?.valueStatus === 'valid' ? latest.value : null,
        valueStatus: latest?.valueStatus ?? 'unavailable',
      };
    });
    return {
      ...cat,
      indicatorCount: catInds.length,
      highlights,
    };
  });

  const featuredTrendIndicators = ['ENV-05', 'SOC-01', 'ECO-01', 'ENV-01']
    .map((id) => kpi.indicators.find((i) => i.id === id))
    .filter(Boolean);

  return {
    success: true,
    categorySummaries,
    sdgSummary: sdgs.summary,
    sdgsMini: sdgs.items.map((s) => ({ number: s.number, name: s.name, statusColor: s.statusColor })),
    featuredTrendIndicators,
    latestReports: reports.items,
    programSummary: {
      totalPrograms: prog.programs.length,
      totalLocations: prog.locations.length,
      totalProvinces: prog.filterOptions.provinces.length,
      impacts: prog.impacts,
    },
  };
}

export function addDevAuditLog(entityType, entityId, action, summary) {
  devStore.auditLogs.unshift({
    id: `log-${Date.now()}`,
    entityType,
    entityId,
    action,
    summary,
    actorUid: 'dev-admin',
    actorEmail: 'admin@travelxism.local',
    timestamp: new Date().toISOString(),
  });
}
