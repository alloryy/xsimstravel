import { z } from 'zod';

export const reportMetadataSchema = z.object({
  title: z.string().trim().min(3, 'Judul minimal 3 karakter').max(200, 'Judul maksimal 200 karakter'),
  period: z.string().trim().min(4, 'Periode wajib diisi (mis. 2024)').max(50),
  summary: z
    .string()
    .trim()
    .min(10, 'Summary manual minimal 10 karakter')
    .max(3000, 'Summary maksimal 3000 karakter'),
  publisher: z.string().trim().min(2, 'Penerbit minimal 2 karakter').max(150),
  publishedAt: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal publikasi harus YYYY-MM-DD'),
  status: z.enum(['draft', 'published']).default('draft'),
  // Opsional saat menggunakan direct signed upload Supabase
  filePath: z.string().trim().optional(),
  fileUrl: z.string().trim().optional(),
  fileName: z.string().trim().optional(),
  fileSizeBytes: z.coerce.number().int().min(0).optional(),
});

export const signedUploadRequestSchema = z.object({
  fileName: z
    .string()
    .trim()
    .min(5, 'Nama file wajib diisi')
    .refine((name) => name.toLowerCase().endsWith('.pdf'), 'Ekstensi file wajib .pdf'),
  fileSizeBytes: z.coerce
    .number()
    .int()
    .min(5, 'File PDF tidak valid atau kosong')
    .max(10 * 1024 * 1024, 'Ukuran maksimal file PDF adalah 10 MB'),
  contentType: z.literal('application/pdf', {
    errorMap: () => ({ message: 'Tipe MIME file wajib application/pdf' }),
  }),
});

export const reportStatusSchema = z.object({
  status: z.enum(['draft', 'published']),
});
