import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Info } from 'lucide-react';
import { api, fetchApiWithDevFallback, getApiErrorMessage } from '../../lib/api';
import { SdgStatusBadge } from '../../components/common/StatusBadge';
import { LoadingState, ErrorState, EmptyState } from '../../components/common/StateFeedback';
import DevPreviewBanner from '../../components/common/DevPreviewBanner';

export default function SdgsPage() {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ green: 0, yellow: 0, red: 0 });
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isDevPreview, setIsDevPreview] = useState(false);

  async function loadSdgs() {
    setLoading(true);
    setError('');
    try {
      const result = await fetchApiWithDevFallback(
        () => api.get('/public/sdgs'),
        import.meta.env.DEV
          ? async () => {
              const mod = await import('../../data/devPreviewData');
              return mod.getDevPublicSdgs();
            }
          : null
      );
      setItems(result.data.items || []);
      setSummary(result.data.summary || { green: 0, yellow: 0, red: 0 });
      setIsDevPreview(result.isDevPreview);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSdgs();
  }, []);

  const filteredItems = useMemo(() => {
    if (statusFilter === 'all') return items;
    return items.filter((item) => item.statusColor === statusFilter);
  }, [items, statusFilter]);

  return (
    <div>
      <DevPreviewBanner visible={isDevPreview} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            17 SDGs Tracker Travelxism
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pemetaan kontribusi program Travelxism terhadap 17 Tujuan Pembangunan Berkelanjutan beserta bukti dan referensi laporan.
          </p>
        </div>

        {/* Legenda & Aturan Status */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Info className="h-4 w-4 text-brand-700" />
            Aturan Penilaian Status SDGs
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-3 text-xs">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <p className="font-bold text-emerald-900">Hijau — Dipetakan Eksplisit ({summary.green})</p>
              <p className="mt-1 text-emerald-800">
                Dipetakan secara eksplisit dan memiliki bukti kegiatan di minimal dua laporan tahunan.
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
              <p className="font-bold text-amber-900">Kuning — Fase 2 / Tidak Eksplisit ({summary.yellow})</p>
              <p className="mt-1 text-amber-800">
                Ada kegiatan pendukung, tetapi baru terpetakan pada fase 2 atau belum eksplisit.
              </p>
            </div>
            <div className="rounded-xl border border-red-200 bg-red-50 p-3">
              <p className="font-bold text-red-900">Merah — Belum Ada Bukti ({summary.red})</p>
              <p className="mt-1 text-red-800">
                Belum ditemukan bukti kegiatan terdokumentasi pada laporan tahunan.
              </p>
            </div>
          </div>
        </div>

        {/* Filter Status */}
        <div className="mt-6 flex flex-wrap gap-2">
          {[
            { key: 'all', label: `Semua (${items.length})` },
            { key: 'green', label: `Hijau (${summary.green})` },
            { key: 'yellow', label: `Kuning (${summary.yellow})` },
            { key: 'red', label: `Merah (${summary.red})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                statusFilter === tab.key
                  ? 'bg-brand-700 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {loading ? (
            <LoadingState message="Memuat status 17 SDGs..." />
          ) : error ? (
            <ErrorState message={error} onRetry={loadSdgs} />
          ) : filteredItems.length === 0 ? (
            <EmptyState title="Tidak Ada SDG pada Filter Ini" />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredItems.map((sdg) => (
                <article
                  key={sdg.id || sdg.number}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-sm font-extrabold text-white">
                        {sdg.number}
                      </span>
                      <SdgStatusBadge statusColor={sdg.statusColor} />
                    </div>

                    <h2 className="mt-3 text-base font-bold text-slate-900">{sdg.name}</h2>

                    <div className="mt-3 space-y-2 text-xs text-slate-600">
                      <p>
                        <span className="font-semibold text-slate-800">Pemetaan: </span>
                        {sdg.mappingPhase || '-'}
                      </p>
                      <p className="leading-relaxed">
                        <span className="font-semibold text-slate-800">Bukti Kegiatan: </span>
                        {sdg.evidenceSummary || '-'}
                      </p>
                      {sdg.notes && (
                        <p className="text-slate-500 italic">Catatan: {sdg.notes}</p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                      <BookOpen className="h-3.5 w-3.5 text-brand-700" />
                      Referensi Laporan:
                    </p>
                    {sdg.reportReferences && sdg.reportReferences.length > 0 ? (
                      <ul className="mt-1 space-y-0.5 text-[11px] text-slate-600">
                        {sdg.reportReferences.map((ref, idx) => (
                          <li key={idx}>
                            • {ref.title} ({ref.year})
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-[11px] text-slate-400">Belum ada referensi laporan.</p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
