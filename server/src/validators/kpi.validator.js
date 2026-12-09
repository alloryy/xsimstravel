import { z } from 'zod';

export const kpiIndicatorSchema = z.object({
  categoryId: z.string().trim().min(1, 'Kategori wajib dipilih'),
  categorySlug: z.enum(['lingkungan', 'sosial', 'tata-kelola', 'ekonomi']),
  code: z.string().trim().min(2, 'Kode indikator wajib diisi').max(30),
  name: z.string().trim().min(3, 'Nama indikator minimal 3 karakter').max(200),
  unit: z.string().trim().min(1, 'Satuan wajib diisi').max(50),
  definition: z.string().trim().max(2000).optional().default(''),
  source: z.string().trim().min(2, 'Sumber data wajib diisi').max(300),
  notes: z.string().trim().max(1000).optional().default(''),
  status: z.enum(['draft', 'published']).default('draft'),
  isActive: z.boolean().optional().default(true),
  order: z.coerce.number().int().min(1).optional(),
});

export const kpiValueSchema = z
  .object({
    indicatorId: z.string().trim().min(1, 'ID indikator wajib diisi'),
    period: z.coerce.number().int().min(2000).max(2100),
    value: z.number().nullable(),
    valueStatus: z.enum(['valid', 'unavailable']),
    isComparable: z.boolean().default(true),
    comparisonNote: z.string().trim().max(500).optional().default(''),
    source: z.string().trim().min(2, 'Sumber data wajib diisi').max(300),
    notes: z.string().trim().max(1000).optional().default(''),
    status: z.enum(['draft', 'published']).default('published'),
  })
  .superRefine((data, ctx) => {
    if (data.valueStatus === 'valid' && (typeof data.value !== 'number' || Number.isNaN(data.value))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['value'],
        message: 'Nilai angka wajib diisi jika status data tersedia (valid).',
      });
    }
  });
