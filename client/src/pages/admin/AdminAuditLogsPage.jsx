import { useEffect, useState } from 'react';
import { api, fetchApiWithDevFallback, getApiErrorMessage } from '../../lib/api';
import { LoadingState, ErrorState, EmptyState } from '../../components/common/StateFeedback';
import DevPreviewBanner from '../../components/common/DevPreviewBanner';

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isDevPreview, setIsDevPreview] = useState(false);

  async function loadLogs() {
    setLoading(true);
    setError('');
    try {
      const result = await fetchApiWithDevFallback(
        () => api.get('/admin/audit-logs', { params: { limit: 50 } }),
        import.meta.env.DEV
          ? async () => {
              const mod = await import('../../data/devPreviewData');
              return { success: true, items: [...mod.devStore.auditLogs] };
            }
          : null
      );
      setLogs(result.data.items || []);
      setIsDevPreview(result.isDevPreview);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLogs();
  }, []);

  return (
    <div>
      <DevPreviewBanner visible={isDevPreview} />

      <div>
        <h1 className="text-xl font-extrabold text-slate-900">Riwayat Perubahan Data (Audit Log)</h1>
        <p className="text-xs text-slate-500">
          Catatan waktu, pelaku admin, dan ringkasan setiap perubahan penting di sistem.
        </p>
      </div>

      <div className="mt-5">
        {loading ? (
          <LoadingState message="Memuat catatan audit..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadLogs} />
        ) : logs.length === 0 ? (
          <EmptyState title="Belum Ada Aktivitas" />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Waktu</th>
                    <th className="px-4 py-3 font-semibold">Pelaku</th>
                    <th className="px-4 py-3 font-semibold">Aksi</th>
                    <th className="px-4 py-3 font-semibold">Entitas</th>
                    <th className="px-4 py-3 font-semibold">Ringkasan Perubahan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                        {new Date(log.timestamp).toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">{log.actorEmail}</td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold uppercase text-slate-700">
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {log.entityType} ({log.entityId})
                      </td>
                      <td className="px-4 py-3 text-slate-700">{log.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
