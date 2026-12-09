import { Router } from 'express';
import { db, isFirebaseAdminConfigured } from '../config/firebaseAdmin.js';
import { buildKpiDataset } from '../utils/kpiHelpers.js';

const router = Router();

// GET /api/public/dashboard
router.get('/public/dashboard', async (_req, res, next) => {
  try {
    if (!isFirebaseAdminConfigured || !db) {
      return res.status(503).json({ success: false, message: 'Firestore belum dikonfigurasi.' });
    }

    const [catSnap, indSnap, valSnap, sdgSnap, repSnap, progSnap, locSnap, impSnap] =
      await Promise.all([
        db.collection('kpiCategories').get(),
        db.collection('kpiIndicators').get(),
        db.collection('kpiValues').get(),
        db.collection('sdgs').get(),
        db.collection('reports').get(),
        db.collection('programs').get(),
        db.collection('locations').get(),
        db.collection('impacts').get(),
      ]);

    const kpi = buildKpiDataset(
      catSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      indSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      valSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      { publicOnly: true }
    );

    const categorySummaries = kpi.categories.map((cat) => {
      const catInds = kpi.indicators.filter((i) => i.categorySlug === cat.slug);
      const highlights = catInds.slice(0, 2).map((ind) => {
        const latest = ind.values[ind.values.length - 1];
        return {
          id: ind.id,
          name: ind.name,
          unit: ind.unit,
          period: latest?.period ?? '-',
          value: latest?.valueStatus === 'valid' ? latest.value : null,
          valueStatus: latest?.valueStatus ?? 'unavailable',
        };
      });
      return {
        ...cat,
        indicatorCount: catInds.length,
        highlights,
      };
    });

    const featuredTrendIndicators = kpi.indicators.slice(0, 5);

    const sdgs = sdgSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((s) => s.publishStatus === 'published' && s.isArchived !== true)
      .sort((a, b) => Number(a.number) - Number(b.number));

    const sdgSummary = {
      green: sdgs.filter((s) => s.statusColor === 'green').length,
      yellow: sdgs.filter((s) => s.statusColor === 'yellow').length,
      red: sdgs.filter((s) => s.statusColor === 'red').length,
    };

    const sdgsMini = sdgs.map((s) => ({
      number: s.number,
      name: s.name,
      statusColor: s.statusColor,
    }));

    const latestReports = repSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((r) => r.status === 'published' && r.isArchived !== true)
      .sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')))
      .slice(0, 4);

    const programs = progSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((p) => p.status === 'published' && p.isArchived !== true);

    const locations = locSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((l) => l.status === 'published' && l.isArchived !== true);

    const impacts = impSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((m) => m.status === 'published' && m.isArchived !== true && m.value !== null);

    const provinces = new Set(locations.map((l) => l.province).filter(Boolean));

    return res.json({
      success: true,
      categorySummaries,
      sdgSummary,
      sdgsMini,
      featuredTrendIndicators,
      latestReports,
      programSummary: {
        totalPrograms: programs.length,
        totalLocations: locations.length,
        totalProvinces: provinces.size,
        impacts,
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
