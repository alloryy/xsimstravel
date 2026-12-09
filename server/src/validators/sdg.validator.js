import { z } from 'zod';

export const sdgUpdateSchema = z
  .object({
    statusColor: z.enum(['red', 'yellow', 'green']),
    mappingPhase: z.string().trim().max(200).optional().default(''),
    evidenceSummary: z.string().trim().max(2000).optional().default(''),
    reportReferences: z
      .array(
        z.object({
          title: z.string().trim().min(1, 'Judul referensi wajib diisi').max(250),
          year: z.coerce.number().int().min(2000).max(2100),
        })
      )
      .optional()
      .default([]),
    notes: z.string().trim().max(1000).optional().default(''),
    publishStatus: z.enum(['draft', 'published']).default('published'),
  })
  .superRefine((data, ctx) => {
    if (data.statusColor === 'green') {
      if (!data.evidenceSummary) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['evidenceSummary'],
          message: 'Status Hijau wajib menyertakan ringkasan bukti kegiatan.',
        });
      }
      if (!data.reportReferences || data.reportReferences.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['reportReferences'],
          message: 'Status Hijau wajib dipetakan eksplisit dengan minimal 2 referensi laporan tahunan.',
        });
      }
    }

    if (data.statusColor === 'yellow') {
      if (!data.evidenceSummary) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['evidenceSummary'],
          message: 'Status Kuning wajib menyertakan ringkasan bukti kegiatan.',
        });
      }
      if (!data.mappingPhase) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['mappingPhase'],
          message: 'Status Kuning wajib menyertakan keterangan pemetaan (mis. Fase 2 / Tidak Eksplisit).',
        });
      }
    }
  });
