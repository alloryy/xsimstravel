import { auth, isFirebaseAdminConfigured } from '../config/firebaseAdmin.js';
import { env } from '../config/env.js';

export async function verifyAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Token autentikasi diperlukan.',
    });
  }

  if (!isFirebaseAdminConfigured || !auth) {
    return res.status(503).json({
      success: false,
      message: 'Firebase Admin SDK belum dikonfigurasi di server/.env.',
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Token autentikasi tidak valid.',
    });
  }

  try {
    const decodedToken = await auth.verifyIdToken(token);
    const email = (decodedToken.email || '').toLowerCase();
    const hasAdminClaim = decodedToken.admin === true;
    const matchesEnvAdmin = Boolean(env.adminEmail && email === env.adminEmail);

    if (!hasAdminClaim && !matchesEnvAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Akses ditolak: akun tidak memiliki hak akses admin.',
      });
    }

    req.admin = {
      uid: decodedToken.uid,
      email: decodedToken.email || '',
    };
    return next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Sesi admin tidak valid atau sudah kedaluwarsa.',
    });
  }
}
