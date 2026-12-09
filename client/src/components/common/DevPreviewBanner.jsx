import { FlaskConical } from 'lucide-react';

export default function DevPreviewBanner({ visible }) {
  if (!import.meta.env.DEV || !visible) return null;

  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 text-center">
        <FlaskConical className="h-4 w-4 shrink-0 text-amber-700" />
        <span>
          <strong>Mode Pratinjau UI Lokal (DEV):</strong> Menampilkan data contoh lokal karena backend Express belum aktif. Pada produksi, seluruh data 100% bersumber dari Firestore/API.
        </span>
      </div>
    </div>
  );
}
