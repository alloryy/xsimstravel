import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import '../src/config/env.js';
import { db, isFirebaseAdminConfigured } from '../src/config/firebaseAdmin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const COLLECTIONS = [
  'kpiCategories',
  'kpiIndicators',
  'kpiValues',
  'sdgs',
  'reports',
  'programs',
  'locations',
  'impacts',
  'auditLogs',
];

function formatTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(
    date.getHours()
  )}${pad(date.getMinutes())}`;
}

async function main() {
  if (!isFirebaseAdminConfigured || !db) {
    console.error('Error: Firebase Admin SDK belum dikonfigurasi di server/.env');
    process.exit(1);
  }

  const backupDir = path.resolve(__dirname, '../../backups');
  fs.mkdirSync(backupDir, { recursive: true });

  const data = {};
  const counts = {};

  for (const name of COLLECTIONS) {
    const snap = await db.collection(name).get();
    data[name] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    counts[name] = data[name].length;
  }

  const fileName = `firestore-backup-${formatTimestamp()}.json`;
  const outPath = path.join(backupDir, fileName);

  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        collections: data,
      },
      null,
      2
    ),
    'utf8'
  );

  console.log('[Backup] Ekspor Firestore berhasil:', outPath);
  console.log('[Backup] Jumlah dokumen per koleksi:', counts);
}

main().catch((err) => {
  console.error('[Backup] Gagal:', err);
  process.exit(1);
});
