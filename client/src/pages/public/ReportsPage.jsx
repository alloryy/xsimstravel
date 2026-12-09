import { useEffect, useMemo, useState } from 'react';
import { Calendar, Download, ExternalLink, Eye, FileText, Search, X } from 'lucide-react';
import { api, fetchApiWithDevFallback, getApiErrorMessage } from '../../lib/api';
import { LoadingState, ErrorState, EmptyState } from '../../components/common/StateFeedback';
import DevPreviewBanner from '../../components/common/DevPreviewBanner';

function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return 'Ukuran tidak diketahui';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ReportsPage() {
  const [reports, setReports] = useState([]);
  const [periodFilter, setPeriodFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [previewReport, setPreviewReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isDevPreview, setIsDevPreview] = useState(false);

  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

  async function loadReports() {
    setLoading(true);
    setError('');
    try {
      const result = await fetchApiWithDevFallback(
        () => api.get('/public/reports'),
        import.meta.env.DEV
          ? async () => {
              const mod = await import('../../data/devPreviewData');
              return mod.getDevPublicReports();
            }
          : null
      );
      setReports(result.data.items || []);
      setIsDevPreview(result.isDevPreview);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  const periods = useMemo(() => {
    return [...new Set(reports.map((r) => String(r.period)))].sort((a, b) => b.localeCompare(a));
  }, [reports]);

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const matchesPeriod = periodFilter === 'all' || String(r.period) === periodFilter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        r.title.toLowerCase().includes(q) ||
        (r.summary || '').toLowerCase().includes(q) ||
        (r.publisher || '').toLowerCase().includes(q);
      return matchesPeriod && matchesSearch;
    });
  }, [reports, periodFilter, search]);

  function getPdfPreviewUrl(report) {
    if (isDevPreview && report.fileUrl) return report.fileUrl;
    return `${apiBaseUrl}/public/reports/${report.id}/download?inline=1`;
  }

  function getPdfDownloadUrl(report) {
    if (isDevPreview && report.fileUrl) return report.fileUrl;
    return `${apiBaseUrl}/public/reports/${report.id}/download`;
  }

  return (
    <div>
      <DevPreviewBanner visible={isDevPreview} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Arsip Laporan Keberlanjutan</h1>
            <p className="mt-1 text-sm text-slate-600">
              Dokumen laporan resmi berstatus <em>Published</em> lengkap dengan ringkasan manual, pratinjau, dan unduhan PDF.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari judul laporan..."
                className="w-full sm:w-60 rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-600 focus:outline-none"
              />
            </div>

            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-brand-600 focus:outline-none"
              aria-label="Filter periode laporan"
            >
              <option value="all">Semua Periode</option>
              {periods.map((p) => (
                <option key={p} value={p}>
                  Periode {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-6">
          {loading ? (
            <LoadingState message="Memuat daftar laporan..." />
          ) : error ? (
            <ErrorState message={error} onRetry={loadReports} />
          ) : filteredReports.length === 0 ? (
            <EmptyState
              title="Belum Ada Laporan Tersedia"
              description="Laporan berstatus Published akan muncul di halaman ini."
            />
          ) : (
            <div className="space-y-4">
              {filteredReports.map((report) => (
                <article
                  key={report.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:flex-row lg:items-center"
                >
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-md bg-brand-50 px-2.5 py-0.5 font-bold text-brand-800">
                        Periode {report.period}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Calendar className="h-3.5 w-3.5" />
                        Dipublikasikan: {report.publishedAt}
                      </span>
                      <span className="text-slate-400">•</span>
                      <span className="text-slate-600">{report.publisher}</span>
                    </div>

                    <h2 className="mt-2 text-lg font-bold text-slate-900">{report.title}</h2>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{report.summary}</p>
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                      <FileText className="h-3.5 w-3.5" />
                      {report.fileName} ({formatFileSize(report.fileSizeBytes)})
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPreviewReport(report)}
                      disabled={!report.fileUrl}
                      className="inline-flex items-center gap-2 rounded-xl border border-brand-600 bg-white px-4 py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-50"
                    >
                      <Eye className="h-4 w-4" />
                      Pratinjau PDF
                    </button>
                    <a
                      href={getPdfDownloadUrl(report)}
                      download={report.fileName || 'laporan.pdf'}
                      target={isDevPreview ? '_blank' : undefined}
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
                    >
                      <Download className="h-4 w-4" />
                      Unduh PDF
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* PDF Preview Modal */}
      {previewReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div className="min-w-0 pr-4">
                <h3 className="truncate text-sm font-bold text-slate-900">{previewReport.title}</h3>
                <p className="text-xs text-slate-500">{previewReport.fileName}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={getPdfPreviewUrl(previewReport)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Buka di Tab Baru
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewReport(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                  aria-label="Tutup pratinjau"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-100">
              <iframe
                src={getPdfPreviewUrl(previewReport)}
                title={previewReport.title}
                className="h-full w-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
