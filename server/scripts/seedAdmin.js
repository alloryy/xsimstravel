import '../src/config/env.js';
import { auth, isFirebaseAdminConfigured } from '../src/config/firebaseAdmin.js';

function getArg(name) {
  const prefix = `--${name}=`;
  const match = process.argv.find((arg) => arg.startsWith(prefix));
  return match ? match.slice(prefix.length) : '';
}

async function main() {
  if (!isFirebaseAdminConfigured || !auth) {
    console.error('Error: Firebase Admin SDK belum dikonfigurasi di server/.env');
    process.exit(1);
  }

  const email = (getArg('email') || process.env.ADMIN_EMAIL || '').trim();
  const password = getArg('password') || process.env.ADMIN_INITIAL_PASSWORD || '';

  if (!email) {
    console.error('Error: ADMIN_EMAIL belum diisi di server/.env atau --email=...');
    process.exit(1);
  }

  let userRecord = null;
  try {
    userRecord = await auth.getUserByEmail(email);
    console.log(`[SeedAdmin] User sudah ada: ${userRecord.email} (UID: ${userRecord.uid})`);
  } catch (err) {
    if (err.code !== 'auth/user-not-found') throw err;
    if (!password || password.length < 6) {
      console.error('Error: ADMIN_INITIAL_PASSWORD minimal 6 karakter wajib diisi untuk membuat admin baru.');
      process.exit(1);
    }
    userRecord = await auth.createUser({
      email,
      password,
      displayName: 'Travelxism Admin',
      emailVerified: true,
    });
    console.log(`[SeedAdmin] User baru dibuat: ${userRecord.email} (UID: ${userRecord.uid})`);
  }

  await auth.setCustomUserClaims(userRecord.uid, { admin: true });
  console.log(`[SeedAdmin] Custom claim { admin: true } berhasil disetel untuk UID: ${userRecord.uid}`);
  console.log('[SeedAdmin] Akun siap digunakan untuk login di /admin/login.');
}

main().catch((err) => {
  console.error('[SeedAdmin] Gagal:', err);
  process.exit(1);
});
