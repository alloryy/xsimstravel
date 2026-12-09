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
import { reportMetadataSchema, reportStatusSchema } from '../validators/report.validator.js';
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

    let pdfBuffer = null;

    if (report.filePath && isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.storage
        .from(SUPABASE_BUCKET)
        .download(report.filePath);
      if (error) {
        return res.status(502).json({
          success: false,
          message: `Gagal mengunduh PDF dari storage: ${error.message}`,
        });
      }
      pdfBuffer = Buffer.from(await data.arrayBuffer());
    } else if (report.fileUrl) {
      const upstream = await fetch(report.fileUrl);
      if (!upstream.ok) {
        return res.status(502).json({
          success: false,
          message: 'Gagal mengambil file PDF dari URL sumber.',
        });
      }
      pdfBuffer = Buffer.from(await upstream.arrayBuffer());
    }

    const safeName = sanitizePdfFilename(report.fileName || `${report.title}.pdf`);
    const disposition = req.query.inline === '1' ? 'inline' : 'attachment';

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.send(pdfBuffer);
  } catch (err) {
    return next(err);
  }
});

// ==========================================
// ADMIN ENDPOINTS
// ==========================================

// GET /api/admin/reports?includeArchived=true
router.get('/admin/reports', verifyAdmin, async (req, res, next) => {
  try {
    if (!ensureServicesReady(res)) return;

    const includeArchived = req.query.includeArchived === 'true';
    const snap = await db.collection(COLLECTION).get();
    let items = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => String(b.publishedAt || b.createdAt || '').localeCompare(String(a.publishedAt || a.createdAt || '')));

    if (!includeArchived) {
      items = items.filter((r) => r.isArchived !== true);
    }

    return res.json({ success: true, items });
  } catch (err) {
    return next(err);
  }
});

// POST /api/admin/reports (multipart/form-data)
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

      const now = new Date().toISOString();
      const docRef = db.collection(COLLECTION).doc();
      const reportDoc = {
        id: docRef.id,
        ...parsed.data,
        fileUrl: pubData.publicUrl,
        filePath: uploadedPath,
        fileName: safeFileName,
        fileSizeBytes: req.file.size,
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
        summary: `Mengunggah laporan "${parsed.data.title}" (${parsed.data.status})`,
        admin: req.admin,
      });

      return res.status(201).json({ success: true, item: reportDoc });
    } catch (err) {
      // Rollback file di Supabase jika Firestore gagal menulis
      if (uploadedPath && supabase) {
        await supabase.storage.from(SUPABASE_BUCKET).remove([uploadedPath]).catch(() => {});
      }
      return next(err);
    }
  }
);

// PUT /api/admin/reports/:id (update metadata + optional replace PDF)
router.put(
  '/admin/reports/:id',
  verifyAdmin,
  uploadPdfMiddleware.single('file'),
  async (req, res, next) => {
    let newlyUploadedPath = '';
    try {
      if (!ensureServicesReady(res, Boolean(req.file))) return;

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

      if (parsed.data.status === 'published' && !req.file && !existing.fileUrl) {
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
      }

      const updatedDoc = {
        ...existing,
        ...parsed.data,
        ...fileFields,
        updatedAt: new Date().toISOString(),
        updatedBy: req.admin.email,
      };

      await docRef.set(updatedDoc, { merge: true });

      // Hapus file lama di Supabase setelah update Firestore sukses
      if (newlyUploadedPath && existing.filePath && existing.filePath !== newlyUploadedPath && supabase) {
        await supabase.storage.from(SUPABASE_BUCKET).remove([existing.filePath]).catch(() => {});
      }

      await writeAuditLog({
        entityType: 'report',
        entityId: docRef.id,
        action: newlyUploadedPath ? 'upload_pdf' : 'update',
        summary: `Memperbarui laporan "${parsed.data.title}" (${parsed.data.status})`,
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

// PATCH /api/admin/reports/:id/archive (soft delete / restore toggle)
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

// DELETE /api/admin/reports/:id (soft delete default; hard delete hanya jika ?permanent=true dan sudah diarsipkan)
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
