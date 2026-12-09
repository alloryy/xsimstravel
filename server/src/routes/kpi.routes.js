import { Router } from 'express';
import { db, isFirebaseAdminConfigured } from '../config/firebaseAdmin.js';
import { verifyAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { kpiIndicatorSchema, kpiValueSchema } from '../validators/kpi.validator.js';
import { buildKpiDataset } from '../utils/kpiHelpers.js';
import { writeAuditLog } from '../utils/auditLog.js';

const router = Router();

function requireFirestore(res) {
  if (!isFirebaseAdminConfigured || !db) {
    res.status(503).json({ success: false, message: 'Firestore belum dikonfigurasi.' });
    return false;
  }
  return true;
}

// GET /api/public/kpi
router.get('/public/kpi', async (_req, res, next) => {
  try {
    if (!requireFirestore(res)) return;

    const [catSnap, indSnap, valSnap] = await Promise.all([
      db.collection('kpiCategories').get(),
      db.collection('kpiIndicators').get(),
      db.collection('kpiValues').get(),
    ]);

    const dataset = buildKpiDataset(
      catSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      indSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      valSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      { publicOnly: true }
    );

    return res.json({ success: true, ...dataset });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/kpi/overview
router.get('/admin/kpi/overview', verifyAdmin, async (_req, res, next) => {
  try {
    if (!requireFirestore(res)) return;

    const [catSnap, indSnap, valSnap] = await Promise.all([
      db.collection('kpiCategories').get(),
      db.collection('kpiIndicators').get(),
      db.collection('kpiValues').get(),
    ]);

    const dataset = buildKpiDataset(
      catSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      indSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      valSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      { publicOnly: false }
    );

    return res.json({ success: true, ...dataset });
  } catch (err) {
    return next(err);
  }
});

// POST /api/admin/kpi/indicators
router.post(
  '/admin/kpi/indicators',
  verifyAdmin,
  validateBody(kpiIndicatorSchema),
  async (req, res, next) => {
    try {
      if (!requireFirestore(res)) return;

      const catDoc = await db.collection('kpiCategories').doc(req.body.categoryId).get();
      if (!catDoc.exists) {
        return res.status(400).json({ success: false, message: 'Kategori KPI tidak ditemukan.' });
      }

      const id = req.body.code.toUpperCase();
      const docRef = db.collection('kpiIndicators').doc(id);
      const existing = await docRef.get();
      if (existing.exists) {
        return res.status(409).json({ success: false, message: `Kode indikator ${id} sudah ada.` });
      }

      const allInds = await db.collection('kpiIndicators').get();
      const now = new Date().toISOString();
      const docData = {
        id,
        ...req.body,
        code: id,
        categorySlug: catDoc.data().slug || req.body.categorySlug,
        order: req.body.order || allInds.size + 1,
        isArchived: false,
        createdAt: now,
        updatedAt: now,
        updatedBy: req.admin.email,
      };

      await docRef.set(docData);
      await writeAuditLog({
        entityType: 'kpiIndicator',
        entityId: id,
        action: 'create',
        summary: `Menambah indikator KPI ${id} (${req.body.name})`,
        admin: req.admin,
      });

      return res.status(201).json({ success: true, item: docData });
    } catch (err) {
      return next(err);
    }
  }
);

// PUT /api/admin/kpi/indicators/:id
router.put(
  '/admin/kpi/indicators/:id',
  verifyAdmin,
  validateBody(kpiIndicatorSchema),
  async (req, res, next) => {
    try {
      if (!requireFirestore(res)) return;

      const docRef = db.collection('kpiIndicators').doc(req.params.id);
      const existing = await docRef.get();
      if (!existing.exists) {
        return res.status(404).json({ success: false, message: 'Indikator KPI tidak ditemukan.' });
      }

      const catDoc = await db.collection('kpiCategories').doc(req.body.categoryId).get();
      if (!catDoc.exists) {
        return res.status(400).json({ success: false, message: 'Kategori KPI tidak ditemukan.' });
      }

      const updated = {
        ...existing.data(),
        ...req.body,
        categorySlug: catDoc.data().slug || req.body.categorySlug,
        updatedAt: new Date().toISOString(),
        updatedBy: req.admin.email,
      };

      await docRef.set(updated, { merge: true });
      await writeAuditLog({
        entityType: 'kpiIndicator',
        entityId: req.params.id,
        action: 'update',
        summary: `Memperbarui indikator KPI ${req.params.id} (${req.body.name})`,
        admin: req.admin,
      });

      return res.json({ success: true, item: updated });
    } catch (err) {
      return next(err);
    }
  }
);

// PATCH /api/admin/kpi/indicators/:id/archive
router.patch('/admin/kpi/indicators/:id/archive', verifyAdmin, async (req, res, next) => {
  try {
    if (!requireFirestore(res)) return;

    const docRef = db.collection('kpiIndicators').doc(req.params.id);
    const snap = await docRef.get();
    if (!snap.exists) {
      return res.status(404).json({ success: false, message: 'Indikator KPI tidak ditemukan.' });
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
      entityType: 'kpiIndicator',
      entityId: req.params.id,
      action: nextArchived ? 'archive' : 'restore',
      summary: `${nextArchived ? 'Mengarsipkan' : 'Memulihkan'} indikator KPI ${existing.code}`,
      admin: req.admin,
    });

    return res.json({ success: true, isArchived: nextArchived });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/admin/kpi/values (upsert ${indicatorId}_${period})
router.put(
  '/admin/kpi/values',
  verifyAdmin,
  validateBody(kpiValueSchema),
  async (req, res, next) => {
    try {
      if (!requireFirestore(res)) return;

      const indSnap = await db.collection('kpiIndicators').doc(req.body.indicatorId).get();
      if (!indSnap.exists) {
        return res.status(404).json({ success: false, message: 'Indikator KPI tidak ditemukan.' });
      }

      const id = `${req.body.indicatorId}_${req.body.period}`;
      const docRef = db.collection('kpiValues').doc(id);
      const existing = await docRef.get();
      const now = new Date().toISOString();

      // Nilai unavailable wajib tersimpan null (tidak pernah menjadi 0)
      const normalizedValue =
        req.body.valueStatus === 'unavailable' ? null : Number(req.body.value);

      const docData = {
        id,
        indicatorId: req.body.indicatorId,
        period: req.body.period,
        value: normalizedValue,
        valueStatus: normalizedValue === null ? 'unavailable' : 'valid',
        isComparable: req.body.isComparable,
        comparisonNote: req.body.comparisonNote || '',
        source: req.body.source,
        notes: req.body.notes || '',
        status: req.body.status,
        isArchived: false,
        createdAt: existing.exists ? existing.data().createdAt : now,
        updatedAt: now,
        updatedBy: req.admin.email,
      };

      await docRef.set(docData, { merge: true });
      await writeAuditLog({
        entityType: 'kpiValue',
        entityId: id,
        action: existing.exists ? 'update' : 'create',
        summary: `Menyimpan nilai ${req.body.indicatorId} (${req.body.period}): ${
          docData.valueStatus === 'unavailable' ? 'n/a' : docData.value
        }`,
        admin: req.admin,
      });

      return res.json({ success: true, item: docData });
    } catch (err) {
      return next(err);
    }
  }
);

// PATCH /api/admin/kpi/values/:id/archive
router.patch('/admin/kpi/values/:id/archive', verifyAdmin, async (req, res, next) => {
  try {
    if (!requireFirestore(res)) return;

    const docRef = db.collection('kpiValues').doc(req.params.id);
    const snap = await docRef.get();
    if (!snap.exists) {
      return res.status(404).json({ success: false, message: 'Nilai KPI tidak ditemukan.' });
    }
    const existing = snap.data();
    const nextArchived = !Boolean(existing.isArchived);

    await docRef.update({
      isArchived: nextArchived,
      updatedAt: new Date().toISOString(),
      updatedBy: req.admin.email,
    });

    await writeAuditLog({
      entityType: 'kpiValue',
      entityId: req.params.id,
      action: nextArchived ? 'archive' : 'restore',
      summary: `${nextArchived ? 'Mengarsipkan' : 'Memulihkan'} nilai KPI ${req.params.id}`,
      admin: req.admin,
    });

    return res.json({ success: true, isArchived: nextArchived });
  } catch (err) {
    return next(err);
  }
});

export default router;
