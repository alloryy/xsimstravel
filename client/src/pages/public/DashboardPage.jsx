import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  FileText,
  MapPin,
  Target,
  Download,
  Leaf,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api, fetchApiWithDevFallback, getApiErrorMessage } from '../../lib/api';
import { LoadingState, ErrorState } from '../../components/common/StateFeedback';
import DevPreviewBanner from '../../components/common/DevPreviewBanner';

const SDG_TILE_STYLES = {
  green: 'bg-emerald-600 text-white border-emerald-700',
  yellow: 'bg-amber-400 text-slate-900 border-amber-500',
  red: 'bg-red-600 text-white border-red-700',
};

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [selectedIndicatorId, setSelectedIndicatorId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isDevPreview, setIsDevPreview] = useState(false);

  async function loadDashboard() {
    setLoading(true);
    setError('');
    try {
      const result = await fetchApiWithDevFallback(
        () => api.get('/public/dashboard'),
        import.meta.env.DEV
          ? async () => {
              const mod = await import('../../data/devPreviewData');
              return mod.getDevPublicDashboard();
            }
          : null
      );
      setData(result.data);
      setIsDevPreview(result.isDevPreview);
      if (result.data?.featuredTrendIndicators?.length > 0) {
        setSelectedIndicatorId(result.data.featuredTrendIndicators[0].id);
      }
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <LoadingState
          message="Memuat ringkasan kinerja keberlanjutan..."
          hint="Pada akses pertama server gratis, proses inisialisasi dapat memerlukan 20–40 detik."
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <ErrorState message={error} onRetry={loadDashboard} />
      </div>
    );
  }

  const featuredIndicators = data?.featuredTrendIndicators || [];
  const activeTrend =
    featuredIndicators.find((i) => i.id === selectedIndicatorId) || featuredIndicators[0];
  const trendChartData = (activeTrend?.values || []).map((v) => ({
    period: String(v.period),
    value: v.valueStatus === 'valid' && typeof v.value === 'number' ? v.value : null,
  }));

  return (
    <div>
      <DevPreviewBanner visible={isDevPreview} />

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-brand-900 via-brand-800 to-slate-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-3 py-1 text-xs font-semibold text-emerald-200">
              <Leaf className="h-3.5 w-3.5" />
              Transparansi Kinerja Keberlanjutan
            </span>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-4xl">
              Travelxism Sustainability Monitoring &amp; Reporting Platform
            </h1>
            <p className="mt-3 text-sm text-emerald-100/90 sm:text-base leading-relaxed">
              Pantau capaian indikator ESG, progres 17 tujuan pembangunan berkelanjutan (SDGs),
              arsip laporan tahunan resmi, serta cakupan program dampak di seluruh destinasi mitra.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
        {/* 1. Ringkasan KPI per Kategori */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-brand-700" />
              <h2 className="text-lg font-bold text-slate-900">Ringkasan KPI per Kategori</h2>
            </div>
            <Link
              to="/kpi"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
            >
              Lihat Semua 19 KPI
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(data?.categorySummaries || []).map((cat) => (
              <div
                key={cat.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-slate-900">{cat.name}</h3>
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-800">
                      {cat.indicatorCount} Indikator
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{cat.description}</p>

                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                    {(cat.highlights || []).map((h) => (
                      <div key={h.id} className="text-xs">
                        <p className="truncate text-slate-600" title={h.name}>
                          {h.name}
                        </p>
                        <p className="font-bold text-slate-900">
                          {h.valueStatus === 'valid' && typeof h.value === 'number'
                            ? `${h.value.toLocaleString('id-ID')} ${h.unit}`
                            : 'n/a'}{' '}
                          <span className="font-normal text-slate-400">({h.period})</span>
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <Link
                  to={`/kpi?category=${cat.slug}`}
                  className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                >
                  Detail {cat.name}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Trend Chart & 17 SDGs Summary */}
        <section className="grid gap-6 lg:grid-cols-12">
          {/* Grafik Tren Utama */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">Grafik Tren Indikator Utama</h2>
                <p className="text-xs text-slate-500">
                  Nilai kosong ditampilkan sebagai celah (<code>n/a</code>), bukan 0.
                </p>
              </div>
              {featuredIndicators.length > 0 && (
                <select
                  value={activeTrend?.id || ''}
                  onChange={(e) => setSelectedIndicatorId(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-brand-600 focus:outline-none"
                  aria-label="Pilih indikator tren"
                >
                  {featuredIndicators.map((ind) => (
                    <option key={ind.id} value={ind.id}>
                      {ind.code} — {ind.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {activeTrend ? (
              <div className="mt-5 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendChartData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip
                      formatter={(val) =>
                        typeof val === 'number'
                          ? [`${val.toLocaleString('id-ID')} ${activeTrend.unit}`, activeTrend.name]
                          : ['n/a', activeTrend.name]
                      }
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#059669"
                      strokeWidth={3}
                      dot={{ r: 5, fill: '#059669' }}
                      connectNulls={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="mt-8 text-center text-sm text-slate-500">Belum ada data tren tersedia.</p>
            )}
          </div>

          {/* Ringkasan 17 SDGs */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-brand-700" />
                  <h2 className="text-base font-bold text-slate-900">17 SDGs Tracker</h2>
                </div>
                <Link
                  to="/sdgs"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                >
                  Lihat Tracker
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5">
                  <p className="text-lg font-extrabold text-emerald-700">{data?.sdgSummary?.green ?? 0}</p>
                  <p className="text-[11px] font-semibold text-emerald-800">Hijau (Eksplisit)</p>
                </div>
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5">
                  <p className="text-lg font-extrabold text-amber-700">{data?.sdgSummary?.yellow ?? 0}</p>
                  <p className="text-[11px] font-semibold text-amber-800">Kuning (Fase 2)</p>
                </div>
                <div className="rounded-xl bg-red-50 border border-red-200 p-2.5">
                  <p className="text-lg font-extrabold text-red-700">{data?.sdgSummary?.red ?? 0}</p>
                  <p className="text-[11px] font-semibold text-red-800">Merah (Belum Ada)</p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-6 gap-2">
                {(data?.sdgsMini || []).map((sdg) => (
                  <Link
                    key={sdg.number}
                    to="/sdgs"
                    title={`SDG ${sdg.number}: ${sdg.name}`}
                    className={`flex h-10 items-center justify-center rounded-lg border text-xs font-bold transition hover:scale-105 ${
                      SDG_TILE_STYLES[sdg.statusColor] || SDG_TILE_STYLES.red
                    }`}
                  >
                    {sdg.number}
                  </Link>
                ))}
              </div>
            </div>

            <p className="mt-4 text-[11px] text-slate-500">
              Hijau: dipetakan eksplisit &amp; min. 2 laporan tahunan. Kuning: fase 2/tidak eksplisit. Merah: belum ada bukti di laporan.
            </p>
          </div>
        </section>

        {/* 3. Laporan Terbaru (Maksimal 4 Published) */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-brand-700" />
              <h2 className="text-lg font-bold text-slate-900">Laporan Keberlanjutan Terbaru</h2>
            </div>
            <Link
              to="/laporan"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
            >
              Semua Arsip Laporan
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(data?.latestReports || []).slice(0, 4).map((rep) => (
              <div
                key={rep.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    Periode {rep.period}
                  </span>
                  <h3 className="mt-2 text-sm font-bold text-slate-900 line-clamp-2">{rep.title}</h3>
                  <p className="mt-2 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {rep.summary}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-[11px] text-slate-400">{rep.publishedAt}</span>
                  <Link
                    to="/laporan"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Buka PDF
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Cakupan Program & Dampak */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-brand-700" />
              <h2 className="text-lg font-bold text-slate-900">Cakupan Wilayah &amp; Metrik Dampak</h2>
            </div>
            <Link
              to="/program-dampak"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
            >
              Telusuri Wilayah &amp; Program
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-xl bg-brand-50 border border-brand-100 p-4">
              <p className="text-xs font-medium text-brand-800">Program Aktif</p>
              <p className="mt-1 text-2xl font-extrabold text-brand-900">
                {data?.programSummary?.totalPrograms ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-brand-50 border border-brand-100 p-4">
              <p className="text-xs font-medium text-brand-800">Lokasi Terdaftar</p>
              <p className="mt-1 text-2xl font-extrabold text-brand-900">
                {data?.programSummary?.totalLocations ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-brand-50 border border-brand-100 p-4">
              <p className="text-xs font-medium text-brand-800">Provinsi Tercakup</p>
              <p className="mt-1 text-2xl font-extrabold text-brand-900">
                {data?.programSummary?.totalProvinces ?? 0}
              </p>
            </div>
            {(data?.programSummary?.impacts || []).slice(0, 2).map((imp) => (
              <div key={imp.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-600 line-clamp-1" title={imp.metricName}>
                  {imp.metricName}
                </p>
                <p className="mt-1 text-xl font-extrabold text-slate-900">
                  {typeof imp.value === 'number' ? imp.value.toLocaleString('id-ID') : 'n/a'}{' '}
                  <span className="text-xs font-semibold text-slate-500">{imp.unit}</span>
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
