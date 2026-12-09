import { useEffect, useState } from 'react';
import { Award, MapPin, RotateCcw } from 'lucide-react';
import { api, fetchApiWithDevFallback, getApiErrorMessage } from '../../lib/api';
import { LoadingState, ErrorState, EmptyState } from '../../components/common/StateFeedback';
import DevPreviewBanner from '../../components/common/DevPreviewBanner';

export default function ProgramsImpactPage() {
  const [filters, setFilters] = useState({
    region: '',
    province: '',
    year: '',
    category: '',
  });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isDevPreview, setIsDevPreview] = useState(false);

  async function loadData(activeFilters = filters) {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (activeFilters.region) params.region = activeFilters.region;
      if (activeFilters.province) params.province = activeFilters.province;
      if (activeFilters.year) params.year = activeFilters.year;
      if (activeFilters.category) params.category = activeFilters.category;

      const result = await fetchApiWithDevFallback(
        () => api.get('/public/programs-impact', { params }),
        import.meta.env.DEV
          ? async () => {
              const mod = await import('../../data/devPreviewData');
              return mod.getDevPublicProgramsImpact(params);
            }
          : null
      );
      setData(result.data);
      setIsDevPreview(result.isDevPreview);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  function resetFilters() {
    setFilters({ region: '', province: '', year: '', category: '' });
  }

  const filterOpts = data?.filterOptions || { regions: [], provinces: [], years: [], categories: [] };
  const locations = data?.locations || [];
  const programs = data?.programs || [];
  const impacts = data?.impacts || [];

  return (
    <div>
      <DevPreviewBanner visible={isDevPreview} />

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Program, Cakupan Wilayah &amp; Dampak</h1>
          <p className="mt-1 text-sm text-slate-600">
            Penelusuran lokasi pelaksanaan program keberlanjutan, sebaran wilayah administratif, serta metrik dampak terverifikasi.
          </p>
        </div>

        {loading && !data ? (
          <LoadingState message="Memuat data program dan wilayah..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => loadData(filters)} />
        ) : (
          <>
            {/* Metrik Dampak & Ringkasan */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-brand-100 bg-brand-50 p-5">
                <p className="text-xs font-semibold text-brand-800">Jumlah Lokasi Ditampilkan</p>
                <p className="mt-1 text-3xl font-extrabold text-brand-900">{locations.length}</p>
                <p className="mt-1 text-[11px] text-brand-700">
                  Mencakup {filterOpts.provinces.length} provinsi terdaftar
                </p>
              </div>

              {impacts.map((imp) => (
                <div
                  key={imp.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-brand-700">
                    <Award className="h-4 w-4" />
                    <span>Metrik Dampak ({imp.period})</span>
                  </div>
                  <p className="mt-2 text-2xl font-extrabold text-slate-900">
                    {typeof imp.value === 'number' ? imp.value.toLocaleString('id-ID') : 'n/a'}{' '}
                    <span className="text-sm font-semibold text-slate-500">{imp.unit}</span>
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-700">{imp.metricName}</p>
                  <p className="mt-1 text-[11px] text-slate-400">Sumber: {imp.source}</p>
                </div>
              ))}
            </section>

            {/* Daftar Program */}
            <section>
              <h2 className="text-lg font-bold text-slate-900 mb-3">Daftar Program Keberlanjutan</h2>
              <div className="grid gap-4 md:grid-cols-3">
                {programs.map((prog) => (
                  <div
                    key={prog.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-800">
                        {prog.category}
                      </span>
                      <span className="text-xs text-slate-500">{prog.period}</span>
                    </div>
                    <h3 className="mt-2.5 text-base font-bold text-slate-900">{prog.name}</h3>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{prog.description}</p>
                    <p className="mt-3 text-[11px] text-slate-400">Sumber: {prog.source}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Filter & Daftar Lokasi */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-brand-700" />
                  <h2 className="text-lg font-bold text-slate-900">Daftar Wilayah &amp; Lokasi Program</h2>
                </div>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Filter
                </button>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <select
                  value={filters.region}
                  onChange={(e) => setFilters((f) => ({ ...f, region: e.target.value }))}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                  aria-label="Filter wilayah"
                >
                  <option value="">Semua Wilayah</option>
                  {filterOpts.regions.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>

                <select
                  value={filters.province}
                  onChange={(e) => setFilters((f) => ({ ...f, province: e.target.value }))}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                  aria-label="Filter provinsi"
                >
                  <option value="">Semua Provinsi</option>
                  {filterOpts.provinces.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>

                <select
                  value={filters.year}
                  onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value }))}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                  aria-label="Filter tahun"
                >
                  <option value="">Semua Tahun</option>
                  {filterOpts.years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>

                <select
                  value={filters.category}
                  onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                  aria-label="Filter kategori program"
                >
                  <option value="">Semua Kategori Program</option>
                  {filterOpts.categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {locations.length === 0 ? (
                <div className="mt-6">
                  <EmptyState
                    title="Lokasi Tidak Ditemukan"
                    description="Tidak ada lokasi yang cocok dengan kombinasi filter Anda."
                  />
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="mt-5 hidden overflow-x-auto md:block">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                          <th className="px-4 py-3 font-semibold">Wilayah Administratif</th>
                          <th className="px-4 py-3 font-semibold">Kabupaten / Kota</th>
                          <th className="px-4 py-3 font-semibold">Provinsi</th>
                          <th className="px-4 py-3 font-semibold">Kelompok Peta</th>
                          <th className="px-4 py-3 font-semibold">Program</th>
                          <th className="px-4 py-3 font-semibold">Tahun</th>
                          <th className="px-4 py-3 font-semibold">Sumber</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {locations.map((loc) => (
                          <tr key={loc.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-semibold text-slate-900">{loc.regionName}</td>
                            <td className="px-4 py-3 text-slate-700">{loc.regencyCity}</td>
                            <td className="px-4 py-3 text-slate-700">{loc.province}</td>
                            <td className="px-4 py-3 text-slate-600">{loc.mapGroup}</td>
                            <td className="px-4 py-3 font-medium text-brand-800">{loc.programName}</td>
                            <td className="px-4 py-3 text-slate-700">{loc.year}</td>
                            <td className="px-4 py-3 text-slate-500">{loc.source}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Card List */}
                  <div className="mt-5 space-y-3 md:hidden">
                    {locations.map((loc) => (
                      <div key={loc.id} className="rounded-xl border border-slate-200 p-4 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <p className="font-bold text-slate-900">{loc.regionName}</p>
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                            {loc.year}
                          </span>
                        </div>
                        <p className="text-slate-600">
                          {loc.regencyCity}, {loc.province} ({loc.mapGroup})
                        </p>
                        <p className="font-semibold text-brand-800">{loc.programName}</p>
                        <p className="text-slate-400">Sumber: {loc.source}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
