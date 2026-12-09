import { z } from 'zod';

export const programSchema = z.object({
  name: z.string().trim().min(3, 'Nama program minimal 3 karakter').max(200),
  description: z.string().trim().min(5, 'Deskripsi program minimal 5 karakter').max(2000),
  period: z.string().trim().min(4, 'Periode wajib diisi').max(50),
  category: z.string().trim().min(2, 'Kategori program wajib diisi').max(120),
  source: z.string().trim().min(2, 'Sumber wajib diisi').max(300),
  status: z.enum(['draft', 'published']).default('draft'),
});

export const locationSchema = z.object({
  regionName: z.string().trim().min(2, 'Wilayah administratif wajib diisi').max(150),
  regencyCity: z.string().trim().min(2, 'Kabupaten/Kota wajib diisi').max(150),
  province: z.string().trim().min(2, 'Provinsi wajib diisi').max(150),
  mapGroup: z.string().trim().min(2, 'Kelompok peta wajib diisi').max(150),
  programId: z.string().trim().min(1, 'Program terkait wajib dipilih'),
  programName: z.string().trim().optional().default(''),
  year: z.coerce.number().int().min(2000).max(2100),
  source: z.string().trim().min(2, 'Sumber wajib diisi').max(300),
  latitude: z.number().nullable().optional().default(null),
  longitude: z.number().nullable().optional().default(null),
  status: z.enum(['draft', 'published']).default('draft'),
});

export const impactSchema = z.object({
  metricName: z.string().trim().min(3, 'Nama metrik wajib diisi').max(200),
  value: z.number().nullable(),
  unit: z.string().trim().min(1, 'Satuan wajib diisi').max(50),
  period: z.string().trim().min(4, 'Periode wajib diisi').max(50),
  programId: z.string().trim().min(1, 'Program terkait wajib dipilih'),
  locationId: z.string().trim().nullable().optional().default(null),
  source: z.string().trim().min(2, 'Sumber wajib diisi').max(300),
  notes: z.string().trim().max(1000).optional().default(''),
  status: z.enum(['draft', 'published']).default('draft'),
});
