import fs from 'node:fs';
import path from 'node:path';
import xlsx from 'xlsx';
import '../src/config/env.js';
import { db, isFirebaseAdminConfigured } from '../src/config/firebaseAdmin.js';
import { supabase, SUPABASE_BUCKET, isSupabaseConfigured } from '../src/config/supabase.js';

function getArg(name) {
  const idx = process.argv.indexOf(`--${name}`);
  if (idx !== -1 && process.argv[idx + 1]) return process.argv[idx + 1];
  const prefix = `--${name}=`;
  const eq = process.argv.find((a) => a.startsWith(prefix));
  return eq ? eq.slice(prefix.length) : '';
}

function parseKpiCell(raw) {
  if (raw === undefined || raw === null) return { value: null, valueStatus: 'unavailable' };
  const s = String(raw).trim();
  if (!s || ['n/a', 'na', '-', 'null', 'undefined'].includes(s.toLowerCase())) {
    return { value: null, valueStatus: 'unavailable' };
  }
  const num = Number(s.replace(/,/g, ''));
  if (Number.isNaN(num)) return { value: null, valueStatus: 'unavailable' };
  return { value: num, valueStatus: 'valid' };
}

function createMinimalValidPdfBuffer(titleText = 'Travelxism Sustainability Report') {
  const safeText = titleText.replace(/[()\\]/g, '');
  const stream = `BT /F1 16 Tf 50 750 Td (${safeText}) Tj 0 -28 Td /F1 11 Tf (Dokumen sampel portofolio Travelxism Sustainability Platform.) Tj ET`;
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefPos = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

const CATEGORIES = [
  { id: 'cat-env', name: 'Lingkungan', slug: 'lingkungan', order: 1, description: 'Emisi, energi, air, limbah, dan konservasi lingkungan.', isArchived: false },
  { id: 'cat-soc', name: 'Sosial', slug: 'sosial', order: 2, description: 'Ketenagakerjaan, keselamatan, pelatihan, dan pemberdayaan komunitas.', isArchived: false },
  { id: 'cat-gov', name: 'Tata Kelola', slug: 'tata-kelola', order: 3, description: 'Etika bisnis, kepatuhan regulasi, keamanan data, dan kebijakan keberlanjutan.', isArchived: false },
  { id: 'cat-eco', name: 'Ekonomi', slug: 'ekonomi', order: 4, description: 'Nilai ekonomi berkelanjutan bagi mitra lokal dan destinasi.', isArchived: false },
];

const FALLBACK_INDICATORS = [
  { id: 'ENV-01', categoryId: 'cat-env', categorySlug: 'lingkungan', code: 'ENV-01', name: 'Intensitas Emisi Karbon Operasional', unit: 'tCO2e', definition: 'Total emisi gas rumah kaca Scope 1 & 2 dari aktivitas operasional dan transportasi kantor.', source: 'Laporan Keberlanjutan 2023–2024', notes: 'Pengukuran tahun 2025 masih dalam tahap verifikasi akhir.', status: 'published', isActive: true, isArchived: false, order: 1 },
  { id: 'ENV-02', categoryId: 'cat-env', categorySlug: 'lingkungan', code: 'ENV-02', name: 'Pengurangan Sampah Plastik Sekali Pakai', unit: '%', definition: 'Persentase pengurangan penggunaan plastik sekali pakai pada paket tur terkelola.', source: 'Audit Operasional Tur', notes: 'Basis pengukuran 2023 diperluas pada 2024.', status: 'published', isActive: true, isArchived: false, order: 2 },
  { id: 'ENV-03', categoryId: 'cat-env', categorySlug: 'lingkungan', code: 'ENV-03', name: 'Konsumsi Energi Terbarukan Kantor', unit: 'kWh', definition: 'Total penggunaan listrik bersumber dari energi terbarukan di fasilitas operasional.', source: 'Catatan Utilitas Internal', notes: 'Data 2023 belum tercatat terpisah.', status: 'published', isActive: true, isArchived: false, order: 3 },
  { id: 'ENV-04', categoryId: 'cat-env', categorySlug: 'lingkungan', code: 'ENV-04', name: 'Efisiensi Penggunaan Air Destinasi Mitra', unit: 'm3', definition: 'Volume konsumsi air bersih pada homestay/mitra yang mengikuti standar eco-tourism.', source: 'Monitoring Mitra Desa Wisata', notes: 'Pengukuran dimulai 2024.', status: 'published', isActive: true, isArchived: false, order: 4 },
  { id: 'ENV-05', categoryId: 'cat-env', categorySlug: 'lingkungan', code: 'ENV-05', name: 'Jumlah Pohon Ditanam / Rehabilitasi Ekosistem', unit: 'Pohon', definition: 'Akumulasi bibit pohon atau mangrove yang ditanam bersama wisatawan dan komunitas.', source: 'Laporan Program Konservasi', notes: 'Diverifikasi oleh kelompok tani/pokdarwis.', status: 'published', isActive: true, isArchived: false, order: 5 },
  { id: 'SOC-01', categoryId: 'cat-soc', categorySlug: 'sosial', code: 'SOC-01', name: 'Jumlah Pelaku UMKM / Mitra Lokal Terlibat', unit: 'Mitra', definition: 'Jumlah UMKM kuliner, kerajinan, homestay, dan pemandu lokal dalam rantai pasok tur.', source: 'Database Mitra Travelxism', notes: '', status: 'published', isActive: true, isArchived: false, order: 6 },
  { id: 'SOC-02', categoryId: 'cat-soc', categorySlug: 'sosial', code: 'SOC-02', name: 'Jam Pelatihan SDM & Pemandu Berkelanjutan', unit: 'Jam', definition: 'Total jam pelatihan terkait hospitality inklusif, keselamatan, dan pariwisata hijau.', source: 'Catatan HR & Akademi Mitra', notes: '', status: 'published', isActive: true, isArchived: false, order: 7 },
  { id: 'SOC-03', categoryId: 'cat-soc', categorySlug: 'sosial', code: 'SOC-03', name: 'Keterwakilan Perempuan dalam Tim & Mitra Inti', unit: '%', definition: 'Persentase perempuan pada posisi manajerial internal maupun koordinator mitra lokal.', source: 'Laporan SDM Tahunan', notes: '', status: 'published', isActive: true, isArchived: false, order: 8 },
  { id: 'SOC-04', categoryId: 'cat-soc', categorySlug: 'sosial', code: 'SOC-04', name: 'Paket Wisata Ramah Aksesibilitas (Inklusif)', unit: 'Paket', definition: 'Jumlah paket perjalanan yang dirancang ramah lansia dan penyandang disabilitas.', source: 'Katalog Produk Inklusif', notes: '', status: 'published', isActive: true, isArchived: false, order: 9 },
  { id: 'SOC-05', categoryId: 'cat-soc', categorySlug: 'sosial', code: 'SOC-05', name: 'Tingkat Insiden Keselamatan Wisatawan', unit: 'Kasus', definition: 'Jumlah insiden keselamatan tercatat selama pelaksanaan tur operasional.', source: 'Log HSE Operasional', notes: 'Nilai 0 berarti nol insiden (valid, bukan data kosong).', status: 'published', isActive: true, isArchived: false, order: 10 },
  { id: 'SOC-06', categoryId: 'cat-soc', categorySlug: 'sosial', code: 'SOC-06', name: 'Peserta Edukasi Kesadaran Budaya & Lingkungan', unit: 'Orang', definition: 'Jumlah peserta workshop, tur edukasi, dan kampanye wisata bertanggung jawab.', source: 'Laporan Program Edukasi', notes: '', status: 'published', isActive: true, isArchived: false, order: 11 },
  { id: 'SOC-07', categoryId: 'cat-soc', categorySlug: 'sosial', code: 'SOC-07', name: 'Tingkat Kepuasan Komunitas Tuan Rumah', unit: 'Skor (1-5)', definition: 'Hasil survei tahunan persepsi manfaat sosial-budaya oleh komunitas destinasi.', source: 'Survei Komunitas 2024', notes: 'Survei belum dilaksanakan pada 2023.', status: 'published', isActive: true, isArchived: false, order: 12 },
  { id: 'SOC-08', categoryId: 'cat-soc', categorySlug: 'sosial', code: 'SOC-08', name: 'Tenaga Kerja Lokal di Destinasi Prioritas', unit: '%', definition: 'Persentase tenaga kerja yang berasal dari kabupaten/kota destinasi terkait.', source: 'Laporan Operasional Lapangan', notes: '', status: 'published', isActive: true, isArchived: false, order: 13 },
  { id: 'SOC-09', categoryId: 'cat-soc', categorySlug: 'sosial', code: 'SOC-09', name: 'Keterlibatan Relawan Pemuda Lokal', unit: 'Orang', definition: 'Jumlah relawan muda lokal yang terlibat dalam pendampingan desa wisata.', source: 'Catatan Komunitas', notes: '', status: 'published', isActive: true, isArchived: false, order: 14 },
  { id: 'GOV-01', categoryId: 'cat-gov', categorySlug: 'tata-kelola', code: 'GOV-01', name: 'Kepatuhan Kode Etik Pariwisata Mitra', unit: '%', definition: 'Persentase mitra yang menandatangani dan mematuhi pakta integritas & anti-eksploitasi.', source: 'Dokumen Tata Kelola', notes: '', status: 'published', isActive: true, isArchived: false, order: 15 },
  { id: 'GOV-02', categoryId: 'cat-gov', categorySlug: 'tata-kelola', code: 'GOV-02', name: 'Pelanggaran Privasi Data Pelanggan', unit: 'Kasus', definition: 'Jumlah insiden kebocoran atau pelanggaran privasi data wisatawan yang terkonfirmasi.', source: 'Audit Keamanan Informasi', notes: 'Nilai 0 menunjukkan tidak ada pelanggaran.', status: 'published', isActive: true, isArchived: false, order: 16 },
  { id: 'GOV-03', categoryId: 'cat-gov', categorySlug: 'tata-kelola', code: 'GOV-03', name: 'Evaluasi Risiko Keberlanjutan Tahunan', unit: 'Dokumen', definition: 'Jumlah kajian risiko ESG dan mitigasi iklim yang disahkan manajemen.', source: 'Laporan Manajemen', notes: '', status: 'published', isActive: true, isArchived: false, order: 17 },
  { id: 'GOV-04', categoryId: 'cat-gov', categorySlug: 'tata-kelola', code: 'GOV-04', name: 'Mekanisme Pengaduan Terbuka Terselesaikan', unit: '%', definition: 'Persentase aduan pemangku kepentingan yang ditindaklanjuti sesuai SLA.', source: 'Log Kanal Pengaduan', notes: 'Kanal resmi baru aktif penuh 2024.', status: 'published', isActive: true, isArchived: false, order: 18 },
  { id: 'ECO-01', categoryId: 'cat-eco', categorySlug: 'ekonomi', code: 'ECO-01', name: 'Porsi Pendapatan Tur Mengalir ke Ekonomi Lokal', unit: '%', definition: 'Persentase nilai transaksi tur yang langsung diterima penyedia jasa & UMKM lokal.', source: 'Laporan Keuangan Berkelanjutan', notes: '', status: 'published', isActive: true, isArchived: false, order: 19 },
];

const FALLBACK_MATRIX = {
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

const SDG_COLOR_MAP = {
  1: 'yellow', 2: 'red', 3: 'red', 4: 'yellow', 5: 'yellow',
  6: 'red', 7: 'red', 8: 'green', 9: 'red', 10: 'yellow',
  11: 'green', 12: 'green', 13: 'green', 14: 'yellow', 15: 'yellow',
  16: 'red', 17: 'yellow',
};

async function upsertCollection(collectionName, docs, now) {
  const batch = db.batch();
  for (const doc of docs) {
    const ref = db.collection(collectionName).doc(String(doc.id));
    batch.set(
      ref,
      {
        ...doc,
        createdAt: doc.createdAt || now,
        updatedAt: now,
        updatedBy: 'seedData.js',
      },
      { merge: true }
    );
  }
  await batch.commit();
  console.log(`[SeedData] ${collectionName}: ${docs.length} dokumen berhasil di-seed.`);
}

async function seedFromExcel(excelPath, now) {
  const absPath = path.resolve(excelPath);
  if (!fs.existsSync(absPath)) {
    throw new Error(`File Excel tidak ditemukan: ${absPath}`);
  }
  const wb = xlsx.readFile(absPath);
  console.log(`[SeedData] Membaca workbook Excel: ${absPath}`);
  console.log(`[SeedData] Sheet terdeteksi: ${wb.SheetNames.join(', ')}`);

  // Abaikan Konteks_Pasar, Mitra_Klien, Testimoni, Grafik dari menu publik sesuai Brief
  await upsertCollection('kpiCategories', CATEGORIES, now);

  const catatanRows = wb.Sheets.Catatan ? xlsx.utils.sheet_to_json(wb.Sheets.Catatan) : [];
  const catatanNoteMap = new Map();
  for (const row of catatanRows) {
    const key = String(row.Kode || row.Indikator || row.code || '').trim();
    const note = String(row.Catatan || row.Note || row.Keterangan || '').trim();
    if (key && note) catatanNoteMap.set(key, note);
  }

  const kpiRows = wb.Sheets.KPI ? xlsx.utils.sheet_to_json(wb.Sheets.KPI) : [];
  if (kpiRows.length > 0) {
    const indicators = [];
    const values = [];
    kpiRows.forEach((row, idx) => {
      const code = String(row.Kode || row.Code || `KPI-${idx + 1}`).trim();
      const catRaw = String(row.Kategori || row.Category || 'Lingkungan').toLowerCase();
      const cat =
        CATEGORIES.find((c) => catRaw.includes(c.slug.replace('-', ' ')) || catRaw.includes(c.name.toLowerCase())) ||
        CATEGORIES[0];

      indicators.push({
        id: code,
        categoryId: cat.id,
        categorySlug: cat.slug,
        code,
        name: String(row.Indikator || row.Nama || code).trim(),
        unit: String(row.Satuan || row.Unit || '-').trim(),
        definition: String(row.Definisi || '').trim(),
        source: String(row.Sumber || 'Travelxism_Data_Dashboard.xlsx').trim(),
        notes: catatanNoteMap.get(code) || String(row.Catatan || '').trim(),
        status: 'published',
        isActive: true,
        isArchived: false,
        order: idx + 1,
      });

      for (const year of [2023, 2024, 2025]) {
        if (Object.prototype.hasOwnProperty.call(row, String(year)) || Object.prototype.hasOwnProperty.call(row, year)) {
          const parsed = parseKpiCell(row[year] ?? row[String(year)]);
          values.push({
            id: `${code}_${year}`,
            indicatorId: code,
            period: year,
            value: parsed.value,
            valueStatus: parsed.valueStatus,
            isComparable: !catatanNoteMap.has(code),
            comparisonNote: catatanNoteMap.get(code) || '',
            notes: '',
            source: String(row.Sumber || 'Travelxism_Data_Dashboard.xlsx').trim(),
            status: 'published',
            isArchived: false,
          });
        }
      }
    });
    await upsertCollection('kpiIndicators', indicators, now);
    await upsertCollection('kpiValues', values, now);
  }

  const sdgRows = wb.Sheets.SDGs ? xlsx.utils.sheet_to_json(wb.Sheets.SDGs) : [];
  if (sdgRows.length > 0) {
    const sdgDocs = sdgRows.slice(0, 17).map((row, idx) => {
      const num = Number(row.Nomor || row.No || idx + 1);
      const rawColor = String(row.Status || row.Warna || 'Merah').toLowerCase();
      const statusColor = rawColor.includes('hijau') || rawColor === 'green'
        ? 'green'
        : rawColor.includes('kuning') || rawColor === 'yellow'
          ? 'yellow'
          : 'red';
      return {
        id: String(num),
        number: num,
        name: String(row.Nama || SDG_NAMES[num - 1] || `SDG ${num}`).trim(),
        statusColor,
        mappingPhase: String(row.Pemetaan || '').trim(),
        evidenceSummary: String(row.Bukti || '').trim(),
        reportReferences: [],
        notes: String(row.Catatan || '').trim(),
        publishStatus: 'published',
        isArchived: false,
      };
    });
    await upsertCollection('sdgs', sdgDocs, now);
  }
}

async function seedFallbackPortfolio(now) {
  console.log('[SeedData] Menjalankan mode Fallback Portofolio (tanpa file Excel)...');

  await upsertCollection('kpiCategories', CATEGORIES, now);
  await upsertCollection('kpiIndicators', FALLBACK_INDICATORS, now);

  const values = [];
  for (const [indicatorId, periods] of Object.entries(FALLBACK_MATRIX)) {
    for (const [period, val, isComparable, comparisonNote = ''] of periods) {
      values.push({
        id: `${indicatorId}_${period}`,
        indicatorId,
        period,
        value: val,
        valueStatus: val === null ? 'unavailable' : 'valid',
        isComparable,
        comparisonNote,
        notes: comparisonNote,
        source: 'Travelxism Sustainability Baseline (2023–2025)',
        status: 'published',
        isArchived: false,
      });
    }
  }
  await upsertCollection('kpiValues', values, now);

  const sdgDocs = SDG_NAMES.map((name, idx) => {
    const number = idx + 1;
    const statusColor = SDG_COLOR_MAP[number];
    const isGreen = statusColor === 'green';
    const isYellow = statusColor === 'yellow';
    return {
      id: String(number),
      number,
      name,
      statusColor,
      mappingPhase: isGreen
        ? 'Terpetakan Eksplisit (Fase 1 & 2)'
        : isYellow
          ? 'Fase 2 / Tidak Eksplisit'
          : 'Belum Terpetakan',
      evidenceSummary: isGreen
        ? 'Tercantum eksplisit dengan bukti program berkelanjutan di laporan tahunan 2023 dan 2024.'
        : isYellow
          ? 'Terdapat aktivitas pendukung di lapangan, namun pemetaan indikator masih bersifat fase 2 / implisit.'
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
  await upsertCollection('sdgs', sdgDocs, now);

  const programs = [
    { id: 'prog-1', name: 'Desa Wisata Berkelanjutan', description: 'Pendampingan homestay ramah lingkungan, tata kelola sampah, dan paket wisata budaya berbasis komunitas.', period: '2023–2025', category: 'Pemberdayaan Komunitas', source: 'Laporan Program 2024', status: 'published', isArchived: false },
    { id: 'prog-2', name: 'Rehabilitasi Mangrove & Jejak Karbon', description: 'Penanaman mangrove pesisir dan edukasi kalkulasi jejak karbon wisatawan.', period: '2023–2025', category: 'Lingkungan & Iklim', source: 'Laporan Konservasi 2024', status: 'published', isArchived: false },
    { id: 'prog-3', name: 'Wisata Inklusif & Ramah Akses', description: 'Pelatihan pemandu dan penyusunan rute wisata aksesibel bagi lansia dan penyandang disabilitas.', period: '2024–2025', category: 'Sosial & Inklusi', source: 'Katalog Inklusif 2024', status: 'published', isArchived: false },
  ];
  await upsertCollection('programs', programs, now);

  const locations = [
    { id: 'loc-1', regionName: 'Nglanggeran', regencyCity: 'Kab. Gunungkidul', province: 'DI Yogyakarta', mapGroup: 'Jawa Tengah & DIY', programId: 'prog-1', programName: 'Desa Wisata Berkelanjutan', year: 2024, source: 'Sheet Wilayah 2024', latitude: -7.842, longitude: 110.541, status: 'published', isArchived: false },
    { id: 'loc-2', regionName: 'Kulon Progo Pesisir', regencyCity: 'Kab. Kulon Progo', province: 'DI Yogyakarta', mapGroup: 'Jawa Tengah & DIY', programId: 'prog-2', programName: 'Rehabilitasi Mangrove & Jejak Karbon', year: 2024, source: 'Sheet Wilayah 2024', latitude: -7.898, longitude: 110.072, status: 'published', isArchived: false },
    { id: 'loc-3', regionName: 'Borobudur & Sekitarnya', regencyCity: 'Kab. Magelang', province: 'Jawa Tengah', mapGroup: 'Jawa Tengah & DIY', programId: 'prog-3', programName: 'Wisata Inklusif & Ramah Akses', year: 2024, source: 'Sheet Wilayah 2024', latitude: -7.607, longitude: 110.203, status: 'published', isArchived: false },
    { id: 'loc-4', regionName: 'Pentingsari', regencyCity: 'Kab. Sleman', province: 'DI Yogyakarta', mapGroup: 'Jawa Tengah & DIY', programId: 'prog-1', programName: 'Desa Wisata Berkelanjutan', year: 2023, source: 'Sheet Wilayah 2023', latitude: -7.643, longitude: 110.427, status: 'published', isArchived: false },
    { id: 'loc-5', regionName: 'Pemuteran', regencyCity: 'Kab. Buleleng', province: 'Bali', mapGroup: 'Bali & Nusa Tenggara', programId: 'prog-2', programName: 'Rehabilitasi Mangrove & Jejak Karbon', year: 2024, source: 'Sheet Wilayah 2024', latitude: -8.143, longitude: 114.651, status: 'published', isArchived: false },
    { id: 'loc-6', regionName: 'Ubud & Gianyar', regencyCity: 'Kab. Gianyar', province: 'Bali', mapGroup: 'Bali & Nusa Tenggara', programId: 'prog-3', programName: 'Wisata Inklusif & Ramah Akses', year: 2025, source: 'Sheet Wilayah 2025', latitude: -8.506, longitude: 115.262, status: 'published', isArchived: false },
  ];
  await upsertCollection('locations', locations, now);

  const impacts = [
    { id: 'imp-1', metricName: 'Total Bibit Mangrove & Pohon Ditanam', value: 5240, unit: 'Pohon', period: '2023–2025', programId: 'prog-2', locationId: 'loc-2', source: 'Laporan Konservasi 2024', notes: 'Akumulasi lintas program pesisir & daratan.', status: 'published', isArchived: false },
    { id: 'imp-2', metricName: 'UMKM Lokal Terdampingi', value: 71, unit: 'Unit Usaha', period: '2025', programId: 'prog-1', locationId: 'loc-1', source: 'Database Mitra Travelxism', notes: '', status: 'published', isArchived: false },
    { id: 'imp-3', metricName: 'Peserta Wisata Edukasi & Inklusif', value: 4050, unit: 'Orang', period: '2023–2025', programId: 'prog-3', locationId: 'loc-3', source: 'Laporan Program Edukasi', notes: '', status: 'published', isArchived: false },
  ];
  await upsertCollection('impacts', impacts, now);

  // Seed laporan (unggah sampel PDF nyata ke Supabase Storage agar preview & unduh langsung berfungsi)
  const sampleReports = [
    {
      id: 'rep-2024-sr',
      title: 'Laporan Keberlanjutan Travelxism Tahun 2024',
      period: '2024',
      summary: 'Laporan tahunan yang merangkum capaian efisiensi emisi, keterlibatan 64 UMKM lokal, pelatihan pemandu wisata inklusif, serta pemetaan program terhadap 17 tujuan SDGs.',
      publisher: 'Tim Keberlanjutan Travelxism',
      publishedAt: '2025-02-15',
      fileName: 'Travelxism_Sustainability_Report_2024.pdf',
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
      fileName: 'Travelxism_Sustainability_Report_2023.pdf',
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
      fileName: '',
      fileUrl: '',
      filePath: '',
      fileSizeBytes: 0,
      status: 'draft',
      isArchived: false,
    },
  ];

  for (const rep of sampleReports) {
    if (rep.status === 'published' && isSupabaseConfigured && supabase) {
      const storagePath = `reports/seed-${rep.id}.pdf`;
      const pdfBuf = createMinimalValidPdfBuffer(rep.title);
      const { error: upErr } = await supabase.storage
        .from(SUPABASE_BUCKET)
        .upload(storagePath, pdfBuf, { contentType: 'application/pdf', upsert: true });

      if (!upErr) {
        const { data: pubData } = supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(storagePath);
        rep.filePath = storagePath;
        rep.fileUrl = pubData.publicUrl;
        rep.fileSizeBytes = pdfBuf.length;
      } else {
        console.warn(`[SeedData] Gagal upload PDF sampel ${rep.id}:`, upErr.message);
      }
    }
  }

  await upsertCollection('reports', sampleReports, now);
}

async function main() {
  if (!isFirebaseAdminConfigured || !db) {
    console.error('Error: Firebase Admin SDK belum dikonfigurasi di server/.env');
    process.exit(1);
  }

  const excelArg = getArg('excel');
  const now = new Date().toISOString();

  if (excelArg) {
    await seedFromExcel(excelArg, now);
  } else {
    await seedFallbackPortfolio(now);
  }

  console.log('[SeedData] Selesai mengisi data awal ke Firestore.');
}

main().catch((err) => {
  console.error('[SeedData] Gagal:', err);
  process.exit(1);
});
