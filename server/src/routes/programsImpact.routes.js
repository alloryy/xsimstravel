import { Router } from 'express';
import { db, isFirebaseAdminConfigured } from '../config/firebaseAdmin.js';
import { verifyAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { programSchema, locationSchema, impactSchema } from '../validators/program.validator.js';
import { writeAuditLog } from '../utils/auditLog.js';

const router = Router();

function requireFirestore(res) {
  if (!isFirebaseAdminConfigured || !db) {
    res.status(503).json({ success: false, message: 'Firestore belum dikonfigurasi.' });
    return false;
  }
  return true;
}

// GET /api/public/programs-impact?region=&province=&year=&category=
router.get('/public/programs-impact', async (req, res, next) => {
  try {
    if (!requireFirestore(res)) return;

    const [progSnap, locSnap, impSnap] = await Promise.all([
      db.collection('programs').get(),
      db.collection('locations').get(),
      db.collection('impacts').get(),
    ]);

    const programs = progSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((p) => p.status === 'published' && p.isArchived !== true);

    const allLocations = locSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((l) => l.status === 'published' && l.isArchived !== true)
      .sort((a, b) => Number(b.year || 0) - Number(a.year || 0));

    let locations = [...allLocations];
    if (req.query.region) {
      locations = locations.filter((l) => l.regionName === req.query.region);
    }
    if (req.query.province) {
      locations = locations.filter((l) => l.province === req.query.province);
    }
    if (req.query.year) {
      locations = locations.filter((l) => String(l.year) === String(req.query.year));
    }
    if (req.query.category) {
      const matchingProgramIds = new Set(
        programs.filter((p) => p.category === req.query.category).map((p) => p.id)
      );
      locations = locations.filter((l) => matchingProgramIds.has(l.programId));
    }

    // Hanya tampilkan metrik dampak yang memiliki nilai pendukung
    const impacts = impSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter(
        (m) => m.status === 'published' && m.isArchived !== true && m.value !== null
      );

    const filterOptions = {
      regions: [...new Set(allLocations.map((l) => l.regionName).filter(Boolean))].sort(),
      provinces: [...new Set(allLocations.map((l) => l.province).filter(Boolean))].sort(),
      years: [...new Set(allLocations.map((l) => l.year).filter(Boolean))].sort((a, b) => b - a),
      categories: [...new Set(programs.map((p) => p.category).filter(Boolean))].sort(),
    };

    return res.json({ success: true, programs, locations, impacts, filterOptions });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/programs-impact/overview
router.get('/admin/programs-impact/overview', verifyAdmin, async (_req, res, next) => {
  try {
    if (!requireFirestore(res)) return;

    const [progSnap, locSnap, impSnap] = await Promise.all([
      db.collection('programs').get(),
      db.collection('locations').get(),
      db.collection('impacts').get(),
    ]);

    return res.json({
      success: true,
      programs: progSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      locations: locSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      impacts: impSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    });
  } catch (err) {
    return next(err);
  }
});

// Helper generik untuk CRUD Program, Lokasi, Dampak agar konsisten dan bebas duplikasi
function registerAdminEntityRoutes({ pathName, collectionName, entityType, schema, labelFn }) {
  router.post(`/admin/${pathName}`, verifyAdmin, validateBody(schema), async (req, res, next) => {
    try {
      if (!requireFirestore(res)) return;

      let extraFields = {};
      if (collectionName === 'locations' || collectionName === 'impacts') {
        const progSnap = await db.collection('programs').doc(req.body.programId).get();
        if (!progSnap.exists) {
          return res.status(400).json({ success: false, message: 'Program terkait tidak ditemukan.' });
        }
        if (collectionName === 'locations') {
          extraFields = { programName: progSnap.data().name };
        }
      }

      const now = new Date().toISOString();
      const docRef = db.collection(collectionName).doc();
      const docData = {
        id: docRef.id,
        ...req.body,
        ...extraFields,
        isArchived: false,
        createdAt: now,
        updatedAt: now,
        updatedBy: req.admin.email,
      };

      await docRef.set(docData);
      await writeAuditLog({
        entityType,
        entityId: docRef.id,
        action: 'create',
        summary: `Menambah ${entityType}: ${labelFn(docData)}`,
        admin: req.admin,
      });

      return res.status(201).json({ success: true, item: docData });
    } catch (err) {
      return next(err);
    }
  });

  router.put(`/admin/${pathName}/:id`, verifyAdmin, validateBody(schema), async (req, res, next) => {
    try {
      if (!requireFirestore(res)) return;

      const docRef = db.collection(collectionName).doc(req.params.id);
      const snap = await docRef.get();
      if (!snap.exists) {
        return res.status(404).json({ success: false, message: `Data ${entityType} tidak ditemukan.` });
      }

      let extraFields = {};
      if (collectionName === 'locations' || collectionName === 'impacts') {
        const progSnap = await db.collection('programs').doc(req.body.programId).get();
        if (!progSnap.exists) {
          return res.status(400).json({ success: false, message: 'Program terkait tidak ditemukan.' });
        }
        if (collectionName === 'locations') {
          extraFields = { programName: progSnap.data().name };
        }
      }

      const updated = {
        ...snap.data(),
        ...req.body,
        ...extraFields,
        updatedAt: new Date().toISOString(),
        updatedBy: req.admin.email,
      };

      await docRef.set(updated, { merge: true });
      await writeAuditLog({
        entityType,
        entityId: docRef.id,
        action: 'update',
        summary: `Memperbarui ${entityType}: ${labelFn(updated)}`,
        admin: req.admin,
      });

      return res.json({ success: true, item: updated });
    } catch (err) {
      return next(err);
    }
  });

  router.patch(`/admin/${pathName}/:id/archive`, verifyAdmin, async (req, res, next) => {
    try {
      if (!requireFirestore(res)) return;

      const docRef = db.collection(collectionName).doc(req.params.id);
      const snap = await docRef.get();
      if (!snap.exists) {
        return res.status(404).json({ success: false, message: `Data ${entityType} tidak ditemukan.` });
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
        entityType,
        entityId: docRef.id,
        action: nextArchived ? 'archive' : 'restore',
        summary: `${nextArchived ? 'Mengarsipkan' : 'Memulihkan'} ${entityType}: ${labelFn(existing)}`,
        admin: req.admin,
      });

      return res.json({ success: true, isArchived: nextArchived });
    } catch (err) {
      return next(err);
    }
  });
}

registerAdminEntityRoutes({
  pathName: 'programs',
  collectionName: 'programs',
  entityType: 'program',
  schema: programSchema,
  labelFn: (d) => d.name,
});

registerAdminEntityRoutes({
  pathName: 'locations',
  collectionName: 'locations',
  entityType: 'location',
  schema: locationSchema,
  labelFn: (d) => `${d.regionName} (${d.province})`,
});

registerAdminEntityRoutes({
  pathName: 'impacts',
  collectionName: 'impacts',
  entityType: 'impact',
  schema: impactSchema,
  labelFn: (d) => d.metricName,
});

export default router;
