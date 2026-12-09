import { Router } from 'express';
import { db, isFirebaseAdminConfigured } from '../config/firebaseAdmin.js';
import { verifyAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { sdgUpdateSchema } from '../validators/sdg.validator.js';
import { writeAuditLog } from '../utils/auditLog.js';

const router = Router();
const COLLECTION = 'sdgs';

function requireFirestore(res) {
  if (!isFirebaseAdminConfigured || !db) {
    res.status(503).json({ success: false, message: 'Firestore belum dikonfigurasi.' });
    return false;
  }
  return true;
}

// GET /api/public/sdgs
router.get('/public/sdgs', async (_req, res, next) => {
  try {
    if (!requireFirestore(res)) return;

    const snap = await db.collection(COLLECTION).get();
    const items = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((s) => s.publishStatus === 'published' && s.isArchived !== true)
      .sort((a, b) => Number(a.number) - Number(b.number));

    const summary = {
      green: items.filter((s) => s.statusColor === 'green').length,
      yellow: items.filter((s) => s.statusColor === 'yellow').length,
      red: items.filter((s) => s.statusColor === 'red').length,
    };

    return res.json({ success: true, items, summary });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/sdgs
router.get('/admin/sdgs', verifyAdmin, async (_req, res, next) => {
  try {
    if (!requireFirestore(res)) return;

    const snap = await db.collection(COLLECTION).get();
    const items = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => Number(a.number) - Number(b.number));

    return res.json({ success: true, items });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/admin/sdgs/:number
router.put(
  '/admin/sdgs/:number',
  verifyAdmin,
  validateBody(sdgUpdateSchema),
  async (req, res, next) => {
    try {
      if (!requireFirestore(res)) return;

      const sdgNum = Number(req.params.number);
      if (!Number.isInteger(sdgNum) || sdgNum < 1 || sdgNum > 17) {
        return res.status(400).json({ success: false, message: 'Nomor SDG harus antara 1 sampai 17.' });
      }

      const docRef = db.collection(COLLECTION).doc(String(sdgNum));
      const snap = await docRef.get();
      if (!snap.exists) {
        return res.status(404).json({ success: false, message: `Data SDG ${sdgNum} belum diinisialisasi.` });
      }

      const updated = {
        ...snap.data(),
        ...req.body,
        updatedAt: new Date().toISOString(),
        updatedBy: req.admin.email,
      };

      await docRef.set(updated, { merge: true });
      await writeAuditLog({
        entityType: 'sdg',
        entityId: String(sdgNum),
        action: 'update',
        summary: `Memperbarui SDG ${sdgNum} (${updated.name}) menjadi status ${req.body.statusColor}`,
        admin: req.admin,
      });

      return res.json({ success: true, item: updated });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
