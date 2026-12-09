import axios from 'axios';
import { auth } from './firebase';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 45000,
});

api.interceptors.request.use(async (config) => {
  if (auth?.currentUser) {
    const token = await auth.currentUser.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  } else if (
    import.meta.env.DEV &&
    import.meta.env.VITE_DEMO_MODE === 'true' &&
    sessionStorage.getItem('tx_dev_admin') === 'true'
  ) {
    config.headers.Authorization = 'Bearer dev-preview-token';
  }
  return config;
});

/**
 * Helper to fetch live API data in all environments, with an optional
 * tree-shaken DEV-only preview fallback when the Express backend is not yet running.
 */
export async function fetchApiWithDevFallback(requestFn, devFallbackFn) {
  try {
    const response = await requestFn();
    return { data: response.data, isDevPreview: false };
  } catch (error) {
    const isNetworkOrMissingServer = !error.response;
    if (
      import.meta.env.DEV &&
      import.meta.env.VITE_DEMO_MODE === 'true' &&
      isNetworkOrMissingServer &&
      typeof devFallbackFn === 'function'
    ) {
      const fallbackData = await devFallbackFn();
      return { data: fallbackData, isDevPreview: true };
    }
    throw error;
  }
}

export function getApiErrorMessage(error, fallback = 'Terjadi kesalahan saat memproses permintaan.') {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.isAxiosError && !error?.response) {
    return 'Tidak dapat terhubung ke server backend. Pastikan Express API sedang berjalan.';
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
}
