import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api, fetchApiWithDevFallback, getApiErrorMessage } from '../../lib/api';
import KpiIndicatorCard from '../../components/kpi/KpiIndicatorCard';
import { LoadingState, ErrorState, EmptyState } from '../../components/common/StateFeedback';
import DevPreviewBanner from '../../components/common/DevPreviewBanner';

export default function KpiPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get('category') || 'all';

  const [categories, setCategories] = useState([]);
  const [indicators, setIndicators] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isDevPreview, setIsDevPreview] = useState(false);

  async function loadKpi() {
    setLoading(true);
    setError('');
    try {
      const result = await fetchApiWithDevFallback(
        () => api.get('/public/kpi'),
        import.meta.env.DEV
          ? async () => {
              const mod = await import('../../data/devPreviewData');
              return mod.getDevPublicKpi();
            }
          : null
      );
      setCategories(result.data.categories || []);
      setIndicators(result.data.indicators || []);
      setIsDevPreview(result.isDevPreview);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadKpi();
  }, []);

  const filteredIndicators = useMemo(() => {
    return indicators.filter((ind) => {
      const matchesCategory = activeCategory === 'all' || ind.categorySlug === activeCategory;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        ind.name.toLowerCase().includes(q) ||
        ind.code.toLowerCase().includes(q) ||
        (ind.definition || '').toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [indicators, activeCategory, search]);

  function handleSelectCategory(slug) {
    if (slug === 'all') {
      searchParams.delete('category');
      setSearchParams(searchParams);
    } else {
      setSearchParams({ category: slug });
    }
  }

  return (
    <div>
      <DevPreviewBanner visible={isDevPreview} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Key Performance Indicators (KPI) Keberlanjutan
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Menampilkan {indicators.length} indikator lintas 4 pilar. Nilai kosong ditampilkan sebagai{' '}
              <code>n/a</code> (tidak diubah menjadi 0).
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau kode KPI..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleSelectCategory('all')}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              activeCategory === 'all'
                ? 'bg-brand-700 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            Semua ({indicators.length})
          </button>
          {categories.map((cat) => {
            const count = indicators.filter((i) => i.categorySlug === cat.slug).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCategory(cat.slug)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  activeCategory === cat.slug
                    ? 'bg-brand-700 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {cat.name} ({count})
              </button>
            );
          })}
        </div>

        <div className="mt-6">
          {loading ? (
            <LoadingState message="Memuat daftar indikator KPI..." />
          ) : error ? (
            <ErrorState message={error} onRetry={loadKpi} />
          ) : filteredIndicators.length === 0 ? (
            <EmptyState
              title="Indikator Tidak Ditemukan"
              description="Coba ubah kata kunci pencarian atau pilih kategori lain."
            />
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {filteredIndicators.map((ind) => (
                <KpiIndicatorCard key={ind.id} indicator={ind} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
