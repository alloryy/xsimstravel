import multer from 'multer';
import path from 'node:path';

export const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export const uploadPdfMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PDF_BYTES,
    files: 1,
  },
});

export function validatePdfBuffer(file) {
  if (!file || !file.buffer) {
    return { valid: false, message: 'File PDF tidak ditemukan dalam request.' };
  }

  const ext = path.extname(file.originalname || '').toLowerCase();
  if (ext !== '.pdf') {
    return { valid: false, message: 'Ekstensi file wajib .pdf.' };
  }

  if (file.mimetype !== 'application/pdf') {
    return { valid: false, message: 'Tipe MIME file wajib application/pdf.' };
  }

  if (file.size > MAX_PDF_BYTES) {
    return { valid: false, message: 'Ukuran maksimal file PDF adalah 10 MB.' };
  }

  // Periksa magic bytes 5 byte pertama harus "%PDF-"
  const header = file.buffer.subarray(0, 5).toString('ascii');
  if (header !== '%PDF-') {
    return {
      valid: false,
      message: 'Konten file tidak valid: bukan dokumen PDF asli (%PDF- tidak ditemukan).',
    };
  }

  return { valid: true };
}

export function sanitizePdfFilename(originalname = 'laporan.pdf') {
  const base = path.basename(originalname, path.extname(originalname));
  const safe = base
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  return `${safe || 'laporan'}.pdf`;
}
