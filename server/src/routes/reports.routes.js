import { Router } from 'express';
import crypto from 'node:crypto';
import { db, isFirebaseAdminConfigured } from '../config/firebaseAdmin.js';
import { supabase, SUPABASE_BUCKET, isSupabaseConfigured } from '../config/supabase.js';
import { verifyAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  uploadPdfMiddleware,
  validatePdfBuffer,
  sanitizePdfFilename,
} from '../middleware/uploadPdf.js';
import {
  reportMetadataSchema,
  reportStatusSchema,
  signedUploadRequestSchema,
} from '../validators/report.validator.js';
import { writeAuditLog } from '../utils/auditLog.js';

const router = Router();
const COLLECTION = 'reports';

function ensureServicesReady(res, requireSupabase = false) {
  if (!isFirebaseAdminConfigured || !db) {
    res.status(503).json({ success: false, message: 'Firestore belum dikonfigurasi.' });
    return false;
  }
  if (requireSupabase && (!isSupabaseConfigured || !supabase)) {
    res.status(503).json({ success: false, message: 'Supabase Storage belum dikonfigurasi.' });
    return false;
  }
  return true;
}

/**
 * Memverifikasi 5 byte pertama file yang diunggah langsung ke Supabase harus "%PDF-".
 */
async function verifyRemotePdfMagicBytes(filePath) {
  const { data: pubData } = supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(filePath);
  const res = await fetch(pubData.publicUrl, {
    headers: { Range: 'bytes=0-4' },
  });
  if (!res.ok && res.status !== 206) {
    return { valid: false, publicUrl: pubData.publicUrl };
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const header = buf.subarray(0, 5).toString('ascii');
  return { valid: header === '%PDF-', publicUrl: pubData.publicUrl };
}

// ==========================================
// PUBLIC ENDPOINTS
// ==========================================

// GET /api/public/reports?limit=4&period=2024
router.get('/public/reports', async (req, res, next) => {
  try {
    if (!ensureServicesReady(res)) return;

    const snap = await db.collection(COLLECTION).get();
    let items = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((r) => r.status === 'published' && r.isArchived !== true)
      .sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')));

    if (req.query.period) {
      items = items.filter((r) => String(r.period) === String(req.query.period));
    }

    if (req.query.limit) {
      const limitNum = Math.min(Math.max(Number(req.query.limit) || 4, 1), 50);
      items = items.slice(0, limitNum);
    }

    return res.json({ success: true, items });
  } catch (err) {
    return next(err);
  }
});

// GET /api/public/reports/:id/download?inline=1
// Redirect langsung ke Supabase Storage agar mendukung file hingga 10 MB tanpa batas body 4.5 MB Vercel
router.get('/public/reports/:id/download', async (req, res, next) => {
  try {
    if (!ensureServicesReady(res)) return;

    const docSnap = await db.collection(COLLECTION).doc(req.params.id).get();
    if (!docSnap.exists) {
      return res.status(404).json({ success: false, message: 'Laporan tidak ditemukan.' });
    }

    const report = docSnap.data();
    if (report.status !== 'published' || report.isArchived === true) {
      return res.status(404).json({ success: false, message: 'Laporan belum dipublikasikan.' });
    }

    if (!report.fileUrl && !report.filePath) {
      return res.status(404).json({ success: false, message: 'File PDF laporan belum tersedia.' });
    }

    const safeName = sanitizePdfFilename(report.fileName || `${report.title}.pdf`);
    const isInline = req.query.inline === '1';

    if (report.filePath && isSupabaseConfigured && supabase) {
      const { data } = supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(
        report.filePath,
        isInline ? undefined : { download: safeName }
      );
      return res.redirect(302, data.publicUrl);
    }

    return res.redirect(302, report.fileUrl);
  } catch (err) {
    return next(err);
  }
});

// ==========================================
// ADMIN ENDPOINTS
// ==========================================

// POST /api/admin/reports/signed-upload
// Menghasilkan signed upload URL agar browser mengunggah PDF hingga 10 MB langsung ke Supabase
router.post(
  '/admin/reports/signed-upload',
  verifyAdmin,
  validateBody(signedUploadRequestSchema),
  async (req, res, next) => {
    try {
      if (!ensureServicesReady(res, true)) return;

      const safeFileName = sanitizePdfFilename(req.body.fileName);
      const uniqueName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safeFileName}`;
      const filePath = `reports/${uniqueName}`;

      const { data, error } = await supabase.storage
        .from(SUPABASE_BUCKET)
        .createSignedUploadUrl(filePath);

      if (error || !data?.signedUrl) {
        return res.status(502).json({
          success: false,
          message: `Gagal membuat URL unggah Supabase: ${error?.message || 'unknown error'}`,
        });
      }

      const { data: pubData } = supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(filePath);

      return res.json({
        success: true,
        signedUrl: data.signedUrl,
        token: data.token,
        filePath,
        publicUrl: pubData.publicUrl,
        fileName: safeFileName,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/admin/reports?includeArchived=true
router.get('/admin/reports', verifyAdmin, async (req, res, next) => {
  try {
    if (!ensureServicesReady(res)) return;

    const includeArchived = req.query.includeArchived === 'true';
    const snap = await db.collection(COLLECTION).get();
    let items = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) =>
        String(b.publishedAt || b.createdAt || '').localeCompare(
          String(a.publishedAt || a.createdAt || '')
        )
      );

    if (!includeArchived) {
      items = items.filter((r) => r.isArchived !== true);
    }

    return res.json({ success: true, items });
  } catch (err) {
    return next(err);
  }
});

// POST /api/admin/reports (mendukung JSON signed-upload maupun multipart/form-data)
router.post(
  '/admin/reports',
  verifyAdmin,
  uploadPdfMiddleware.single('file'),
  async (req, res, next) => {
    let uploadedPath = '';
    try {
      if (!ensureServicesReady(res, true)) return;

      const parsed = reportMetadataSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: 'Validasi metadata laporan gagal.',
          errors: parsed.error.issues.map((i) => ({
            field: i.path.join('.'),
            message: i.message,
          })),
        });
      }

      const { filePath: signedPath, fileName: signedName, fileSizeBytes: signedSize, ...meta } =
        parsed.data;

      let fileFields = null;

      if (req.file) {
        const pdfCheck = validatePdfBuffer(req.file);
        if (!pdfCheck.valid) {
          return res.status(400).json({ success: false, message: pdfCheck.message });
        }

        const safeFileName = sanitizePdfFilename(req.file.originalname);
        const uniqueName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safeFileName}`;
        uploadedPath = `reports/${uniqueName}`;

        const { error: uploadErr } = await supabase.storage
          .from(SUPABASE_BUCKET)
          .upload(uploadedPath, req.file.buffer, {
            contentType: 'application/pdf',
            upsert: false,
          });

        if (uploadErr) {
          return res.status(502).json({
            success: false,
            message: `Gagal mengunggah PDF ke Supabase: ${uploadErr.message}`,
          });
        }

        const { data: pubData } = supabase.storage
          .from(SUPABASE_BUCKET)
          .getPublicUrl(uploadedPath);

        fileFields = {
          fileUrl: pubData.publicUrl,
          filePath: uploadedPath,
          fileName: safeFileName,
          fileSizeBytes: req.file.size,
        };
      } else if (signedPath && signedPath.startsWith('reports/')) {
        uploadedPath = signedPath;
        const magic = await verifyRemotePdfMagicBytes(signedPath);
        if (!magic.valid) {
          await supabase.storage.from(SUPABASE_BUCKET).remove([signedPath]).catch(() => {});
          return res.status(400).json({
            success: false,
            message: 'File yang diunggah bukan dokumen PDF valid (%PDF- tidak ditemukan).',
          });
        }

        fileFields = {
          fileUrl: magic.publicUrl,
          filePath: signedPath,
          fileName: sanitizePdfFilename(signedName || 'laporan.pdf'),
          fileSizeBytes: signedSize || 0,
        };
      } else {
        return res.status(400).json({
          success: false,
          message: 'File PDF wajib diunggah untuk laporan baru.',
        });
      }

      const now = new Date().toISOString();
      const docRef = db.collection(COLLECTION).doc();
      const reportDoc = {
        id: docRef.id,
        ...meta,
        ...fileFields,
        isArchived: false,
        createdAt: now,
        updatedAt: now,
        updatedBy: req.admin.email,
      };

      await docRef.set(reportDoc);
      await writeAuditLog({
        entityType: 'report',
        entityId: docRef.id,
        action: 'upload_pdf',
        summary: `Mengunggah laporan "${meta.title}" (${meta.status})`,
        admin: req.admin,
      });

      return res.status(201).json({ success: true, item: reportDoc });
    } catch (err) {
      if (uploadedPath && supabase) {
        await supabase.storage.from(SUPABASE_BUCKET).remove([uploadedPath]).catch(() => {});
      }
      return next(err);
    }
  }
);

// PUT /api/admin/reports/:id (update metadata + optional ganti PDF via signed upload atau multipart)
router.put(
  '/admin/reports/:id',
  verifyAdmin,
  uploadPdfMiddleware.single('file'),
  async (req, res, next) => {
    let newlyUploadedPath = '';
    try {
      const hasNewFile = Boolean(req.file || req.body?.filePath);
      if (!ensureServicesReady(res, hasNewFile)) return;

      const docRef = db.collection(COLLECTION).doc(req.params.id);
      const existingSnap = await docRef.get();
      if (!existingSnap.exists) {
        return res.status(404).json({ success: false, message: 'Laporan tidak ditemukan.' });
      }
      const existing = existingSnap.data();

      const parsed = reportMetadataSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: 'Validasi metadata laporan gagal.',
          errors: parsed.error.issues.map((i) => ({
            field: i.path.join('.'),
            message: i.message,
          })),
        });
      }

      const { filePath: signedPath, fileName: signedName, fileSizeBytes: signedSize, ...meta } =
        parsed.data;

      if (meta.status === 'published' && !hasNewFile && !existing.fileUrl) {
        return res.status(400).json({
          success: false,
          message: 'Laporan tidak dapat dipublikasikan sebelum file PDF diunggah.',
        });
      }

      let fileFields = {};
      if (req.file) {
        const pdfCheck = validatePdfBuffer(req.file);
        if (!pdfCheck.valid) {
          return res.status(400).json({ success: false, message: pdfCheck.message });
        }

        const safeFileName = sanitizePdfFilename(req.file.originalname);
        const uniqueName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safeFileName}`;
        newlyUploadedPath = `reports/${uniqueName}`;

        const { error: uploadErr } = await supabase.storage
          .from(SUPABASE_BUCKET)
          .upload(newlyUploadedPath, req.file.buffer, {
            contentType: 'application/pdf',
            upsert: false,
          });

        if (uploadErr) {
          return res.status(502).json({
            success: false,
            message: `Gagal mengganti file PDF: ${uploadErr.message}`,
          });
        }

        const { data: pubData } = supabase.storage
          .from(SUPABASE_BUCKET)
          .getPublicUrl(newlyUploadedPath);

        fileFields = {
          fileUrl: pubData.publicUrl,
          filePath: newlyUploadedPath,
          fileName: safeFileName,
          fileSizeBytes: req.file.size,
        };
      } else if (signedPath && signedPath.startsWith('reports/') && signedPath !== existing.filePath) {
        newlyUploadedPath = signedPath;
        const magic = await verifyRemotePdfMagicBytes(signedPath);
        if (!magic.valid) {
          await supabase.storage.from(SUPABASE_BUCKET).remove([signedPath]).catch(() => {});
          return res.status(400).json({
            success: false,
            message: 'File yang diunggah bukan dokumen PDF valid (%PDF- tidak ditemukan).',
          });
        }

        fileFields = {
          fileUrl: magic.publicUrl,
          filePath: signedPath,
          fileName: sanitizePdfFilename(signedName || 'laporan.pdf'),
          fileSizeBytes: signedSize || 0,
        };
      }

      const updatedDoc = {
        ...existing,
        ...meta,
        ...fileFields,
        updatedAt: new Date().toISOString(),
        updatedBy: req.admin.email,
      };

      await docRef.set(updatedDoc, { merge: true });

      if (newlyUploadedPath && existing.filePath && existing.filePath !== newlyUploadedPath && supabase) {
        await supabase.storage.from(SUPABASE_BUCKET).remove([existing.filePath]).catch(() => {});
      }

      await writeAuditLog({
        entityType: 'report',
        entityId: docRef.id,
        action: newlyUploadedPath ? 'upload_pdf' : 'update',
        summary: `Memperbarui laporan "${meta.title}" (${meta.status})`,
        admin: req.admin,
      });

      return res.json({ success: true, item: updatedDoc });
    } catch (err) {
      if (newlyUploadedPath && supabase) {
        await supabase.storage.from(SUPABASE_BUCKET).remove([newlyUploadedPath]).catch(() => {});
      }
      return next(err);
    }
  }
);

// PATCH /api/admin/reports/:id/status
router.patch(
  '/admin/reports/:id/status',
  verifyAdmin,
  validateBody(reportStatusSchema),
  async (req, res, next) => {
    try {
      if (!ensureServicesReady(res)) return;

      const docRef = db.collection(COLLECTION).doc(req.params.id);
      const snap = await docRef.get();
      if (!snap.exists) {
        return res.status(404).json({ success: false, message: 'Laporan tidak ditemukan.' });
      }
      const existing = snap.data();

      if (req.body.status === 'published') {
        if (!existing.summary || existing.summary.trim().length < 10) {
          return res.status(400).json({
            success: false,
            message: 'Summary manual wajib diisi sebelum laporan dipublikasikan.',
          });
        }
        if (!existing.fileUrl) {
          return res.status(400).json({
            success: false,
            message: 'File PDF wajib tersedia sebelum laporan dipublikasikan.',
          });
        }
      }

      await docRef.update({
        status: req.body.status,
        updatedAt: new Date().toISOString(),
        updatedBy: req.admin.email,
      });

      await writeAuditLog({
        entityType: 'report',
        entityId: docRef.id,
        action: req.body.status === 'published' ? 'publish' : 'unpublish',
        summary: `Mengubah status laporan "${existing.title}" menjadi ${req.body.status}`,
        admin: req.admin,
      });

      return res.json({ success: true, status: req.body.status });
    } catch (err) {
      return next(err);
    }
  }
);

// PATCH /api/admin/reports/:id/archive
router.patch('/admin/reports/:id/archive', verifyAdmin, async (req, res, next) => {
  try {
    if (!ensureServicesReady(res)) return;

    const docRef = db.collection(COLLECTION).doc(req.params.id);
    const snap = await docRef.get();
    if (!snap.exists) {
      return res.status(404).json({ success: false, message: 'Laporan tidak ditemukan.' });
    }
    const existing = snap.data();
    const nextArchived = !Boolean(existing.isArchived);

    await docRef.update({
      isArchived: nextArchived,
      ...(nextArchived ? { status: 'draft' } : {}),
      updatedAt: new Date().toISOString(),
      updatedBy: req.admin.email,
    });

    await writeAuditLog({
      entityType: 'report',
      entityId: docRef.id,
      action: nextArchived ? 'archive' : 'restore',
      summary: `${nextArchived ? 'Mengarsipkan' : 'Memulihkan'} laporan "${existing.title}"`,
      admin: req.admin,
    });

    return res.json({ success: true, isArchived: nextArchived });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/admin/reports/:id
router.delete('/admin/reports/:id', verifyAdmin, async (req, res, next) => {
  try {
    if (!ensureServicesReady(res)) return;

    const docRef = db.collection(COLLECTION).doc(req.params.id);
    const snap = await docRef.get();
    if (!snap.exists) {
      return res.status(404).json({ success: false, message: 'Laporan tidak ditemukan.' });
    }
    const existing = snap.data();

    if (req.query.permanent === 'true') {
      if (!existing.isArchived) {
        return res.status(400).json({
          success: false,
          message: 'Arsipkan laporan terlebih dahulu sebelum menghapus permanen.',
        });
      }
      if (existing.filePath && isSupabaseConfigured && supabase) {
        await supabase.storage.from(SUPABASE_BUCKET).remove([existing.filePath]).catch(() => {});
      }
      await docRef.delete();
      await writeAuditLog({
        entityType: 'report',
        entityId: docRef.id,
        action: 'archive',
        summary: `Menghapus permanen laporan "${existing.title}"`,
        admin: req.admin,
      });
      return res.json({ success: true, deleted: true });
    }

    await docRef.update({
      isArchived: true,
      status: 'draft',
      updatedAt: new Date().toISOString(),
      updatedBy: req.admin.email,
    });
    await writeAuditLog({
      entityType: 'report',
      entityId: docRef.id,
      action: 'archive',
      summary: `Mengarsipkan laporan "${existing.title}"`,
      admin: req.admin,
    });
    return res.json({ success: true, isArchived: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
