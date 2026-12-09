import dotenv from 'dotenv';

dotenv.config();

const rawOrigins = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientOrigins: rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID || '',
  firebaseClientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
  firebasePrivateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  supabaseBucket: process.env.SUPABASE_BUCKET || 'travelxism-reports',
};

export const isFirebaseAdminConfigured = Boolean(
  env.firebaseProjectId && env.firebaseClientEmail && env.firebasePrivateKey
);

export const isSupabaseConfigured = Boolean(
  env.supabaseUrl && env.supabaseServiceRoleKey && env.supabaseBucket
);
