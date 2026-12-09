import admin from 'firebase-admin';
import { env, isFirebaseAdminConfigured } from './env.js';

let db = null;
let auth = null;

if (isFirebaseAdminConfigured) {
  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: env.firebaseProjectId,
        clientEmail: env.firebaseClientEmail,
        privateKey: env.firebasePrivateKey,
      }),
    });
  }
  db = admin.firestore();
  auth = admin.auth();
} else {
  console.warn(
    '[FirebaseAdmin] Kredensial Firebase Admin belum diisi di server/.env. Route yang mengakses Firestore/Auth akan mengembalikan 503 sampai dikonfigurasi.'
  );
}

export { admin, db, auth, isFirebaseAdminConfigured };
