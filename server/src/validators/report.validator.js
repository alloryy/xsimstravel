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
});

export const reportStatusSchema = z.object({
  status: z.enum(['draft', 'published']),
});
