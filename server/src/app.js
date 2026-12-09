import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { db, isFirebaseAdminConfigured } from './config/firebaseAdmin.js';
import { isSupabaseConfigured } from './config/supabase.js';
import { verifyAdmin } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import reportsRoutes from './routes/reports.routes.js';
import kpiRoutes from './routes/kpi.routes.js';
import sdgsRoutes from './routes/sdgs.routes.js';
import programsImpactRoutes from './routes/programsImpact.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';

const app = express();

// Trust first proxy (penting untuk Render.com Free Tier & rate-limit)
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin(origin, callback) {
      // Izinkan request tanpa Origin (curl / health check / server-to-server)
      if (!origin) return callback(null, true);
      if (env.clientOrigins.includes(origin)) return callback(null, true);
      return callback(new Error(`Origin ${origin} tidak diizinkan oleh kebijakan CORS.`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Terlalu banyak permintaan. Silakan coba lagi dalam 1 menit.',
  },
});

app.use('/api', apiLimiter);

// Root info endpoint (berguna saat membuka URL backend Vercel langsung)
app.get('/', (_req, res) => {
  res.json({
    success: true,
    service: 'Travelxism Sustainability API',
    health: '/api/health',
  });
});

// Health check untuk monitoring
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
    services: {
      firebaseAdmin: isFirebaseAdminConfigured,
      supabaseStorage: isSupabaseConfigured,
    },
  });
});

// Verifikasi identitas Admin
app.get('/api/admin/me', verifyAdmin, (req, res) => {
  res.json({
    success: true,
    admin: req.admin,
  });
});

// Riwayat audit perubahan data
app.get('/api/admin/audit-logs', verifyAdmin, async (req, res, next) => {
  try {
    if (!isFirebaseAdminConfigured || !db) {
      return res.status(503).json({
        success: false,
        message: 'Firestore belum dikonfigurasi.',
      });
    }

    const rawLimit = Number(req.query.limit || 30);
    const limit = Math.min(Math.max(Number.isFinite(rawLimit) ? rawLimit : 30, 1), 100);

    const snapshot = await db
      .collection('auditLogs')
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .get();

    const items = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    return res.json({ success: true, items });
  } catch (err) {
    return next(err);
  }
});

app.use('/api', dashboardRoutes);
app.use('/api', kpiRoutes);
app.use('/api', sdgsRoutes);
app.use('/api', reportsRoutes);
app.use('/api', programsImpactRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
