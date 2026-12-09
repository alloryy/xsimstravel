import { useEffect, useState } from 'react';
import { auth, isFirebaseConfigured } from '../lib/firebase';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { api } from '../lib/api';

import { createContext, useContext } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const isDevDemo = import.meta.env.DEV && import.meta.env.VITE_DEMO_MODE === 'true';

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      if (isDevDemo && sessionStorage.getItem('tx_dev_admin') === 'true') {
        setUser({ uid: 'dev-admin', email: 'admin@travelxism.local' });
        setIsAdmin(true);
      }
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      try {
        const res = await api.get('/admin/me');
        setUser(firebaseUser);
        setIsAdmin(Boolean(res.data?.success));
      } catch {
        setUser(null);
        setIsAdmin(false);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [isDevDemo]);

  async function login(email, password) {
    if (!isFirebaseConfigured || !auth) {
      if (isDevDemo) {
        if (!email || !password) {
          throw new Error('Email dan kata sandi wajib diisi.');
        }
        sessionStorage.setItem('tx_dev_admin', 'true');
        const devUser = { uid: 'dev-admin', email };
        setUser(devUser);
        setIsAdmin(true);
        return devUser;
      }
      throw new Error('Konfigurasi Firebase belum diisi di client/.env.');
    }

    const cred = await signInWithEmailAndPassword(auth, email, password);
    const res = await api.get('/admin/me');
    if (!res.data?.success) {
      await signOut(auth);
      throw new Error('Akun ini tidak memiliki hak akses admin.');
    }
    setUser(cred.user);
    setIsAdmin(true);
    return cred.user;
  }

  async function logout() {
    sessionStorage.removeItem('tx_dev_admin');
    if (auth) {
      await signOut(auth);
    }
    setUser(null);
    setIsAdmin(false);
  }

  return (
    <AuthContext.Provider value={{ user, isAdmin, loading, login, logout, isFirebaseConfigured, isDevDemo }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
