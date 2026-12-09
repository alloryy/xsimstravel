import { db, isFirebaseAdminConfigured } from '../config/firebaseAdmin.js';

export async function writeAuditLog({ entityType, entityId, action, summary, admin }) {
  if (!isFirebaseAdminConfigured || !db) return;

  try {
    const docRef = db.collection('auditLogs').doc();
    await docRef.set({
      id: docRef.id,
      entityType,
      entityId: String(entityId),
      action,
      summary,
      actorUid: admin?.uid || 'system',
      actorEmail: admin?.email || 'system',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[AuditLog] Gagal menulis audit log:', err.message);
  }
}
