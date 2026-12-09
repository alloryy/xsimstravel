import { useEffect, useState } from 'react';
import { Archive, Edit2, Plus, SlidersHorizontal, X } from 'lucide-react';
import { api, fetchApiWithDevFallback, getApiErrorMessage } from '../../lib/api';
import { PublishStatusBadge } from '../../components/common/StatusBadge';
import ConfirmModal from '../../components/common/ConfirmModal';
import { LoadingState, ErrorState } from '../../components/common/StateFeedback';
import DevPreviewBanner from '../../components/common/DevPreviewBanner';

const EMPTY_IND = {
  id: '',
  categoryId: 'cat-env',
  categorySlug: 'lingkungan',
  code: '',
  name: '',
  unit: '',
  definition: '',
  source: '',
  notes: '',
  status: 'draft',
};

const EMPTY_VAL = {
  indicatorId: '',
  period: new Date().getFullYear(),
  value: '',
  isUnavailable: false,
  isComparable: true,
  comparisonNote: '',
  source: '',
  notes: '',
  status: 'published',
};

export default function AdminKpiPage() {
  const [categories, setCategories] = useState([]);
  const [indicators, setIndicators] = useState([]);
  const [activeCat, setActiveCat] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isDevPreview, setIsDevPreview] = useState(false);

  const [indModal, setIndModal] = useState({ open: false, isEdit: false, form: EMPTY_IND });
  const [valModal, setValModal] = useState({ open: false, indicator: null, form: EMPTY_VAL });
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      const result = await fetchApiWithDevFallback(
        () => api.get('/admin/kpi/overview'),
        import.meta.env.DEV
          ? async () => {
              const mod = await import('../../data/devPreviewData');
              return mod.getDevAdminKpiOverview();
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
    loadData();
  }, []);

  function openCreateIndicator() {
    setFormError('');
    setIndModal({ open: true, isEdit: false, form: { ...EMPTY_IND } });
  }

  function openEditIndicator(ind) {
    setFormError('');
    setIndModal({
      open: true,
      isEdit: true,
      form: {
        id: ind.id,
        categoryId: ind.categoryId,
        categorySlug: ind.categorySlug,
        code: ind.code,
        name: ind.name,
        unit: ind.unit,
        definition: ind.definition || '',
        source: ind.source || '',
        notes: ind.notes || '',
        status: ind.status || 'draft',
      },
    });
  }

  async function handleSaveIndicator(e) {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    const cat = categories.find((c) => c.id === indModal.form.categoryId);
    const payload = {
      ...indModal.form,
      categorySlug: cat?.slug || indModal.form.categorySlug,
    };

    try {
      if (import.meta.env.DEV && isDevPreview) {
        const mod = await import('../../data/devPreviewData');
        if (indModal.isEdit) {
          const idx = mod.devStore.indicators.findIndex((i) => i.id === payload.id);
          if (idx >= 0) mod.devStore.indicators[idx] = { ...mod.devStore.indicators[idx], ...payload };
          mod.addDevAuditLog('kpiIndicator', payload.id, 'update', `Mengubah indikator ${payload.code}`);
        } else {
          const newId = payload.code || `KPI-${Date.now()}`;
          mod.devStore.indicators.push({
            ...payload,
            id: newId,
            isActive: true,
            isArchived: false,
            order: mod.devStore.indicators.length + 1,
          });
          mod.addDevAuditLog('kpiIndicator', newId, 'create', `Menambah indikator ${payload.code}`);
        }
      } else if (indModal.isEdit) {
        await api.put(`/admin/kpi/indicators/${payload.id}`, payload);
      } else {
        await api.post('/admin/kpi/indicators', payload);
      }

      setIndModal({ open: false, isEdit: false, form: EMPTY_IND });
      await loadData();
    } catch (err) {
      setFormError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  function openValuesModal(ind, existingVal = null) {
    setFormError('');
    setValModal({
      open: true,
      indicator: ind,
      form: existingVal
        ? {
            indicatorId: ind.id,
            period: existingVal.period,
            value: existingVal.valueStatus === 'valid' && existingVal.value !== null ? String(existingVal.value) : '',
            isUnavailable: existingVal.valueStatus === 'unavailable' || existingVal.value === null,
            isComparable: existingVal.isComparable !== false,
            comparisonNote: existingVal.comparisonNote || '',
            source: existingVal.source || ind.source || '',
            notes: existingVal.notes || '',
            status: existingVal.status || 'published',
          }
        : {
            ...EMPTY_VAL,
            indicatorId: ind.id,
            source: ind.source || '',
          },
    });
  }

  async function handleSaveValue(e) {
    e.preventDefault();
    setSaving(true);
    setFormError('');

    const form = valModal.form;
    if (!form.isUnavailable && form.value === '') {
      setFormError('Masukkan angka nilai atau centang "Data tidak tersedia (n/a)".');
      setSaving(false);
      return;
    }

    const payload = {
      indicatorId: form.indicatorId,
      period: Number(form.period),
      value: form.isUnavailable ? null : Number(form.value),
      valueStatus: form.isUnavailable ? 'unavailable' : 'valid',
      isComparable: Boolean(form.isComparable),
      comparisonNote: form.comparisonNote,
      source: form.source,
      notes: form.notes,
      status: form.status,
    };

    try {
      if (import.meta.env.DEV && isDevPreview) {
        const mod = await import('../../data/devPreviewData');
        const valId = `${payload.indicatorId}_${payload.period}`;
        const idx = mod.devStore.values.findIndex((v) => v.id === valId);
        const doc = { ...payload, id: valId, isArchived: false };
        if (idx >= 0) mod.devStore.values[idx] = doc;
        else mod.devStore.values.push(doc);
        mod.addDevAuditLog(
          'kpiValue',
          valId,
          'update',
          `Menyimpan nilai ${payload.indicatorId} periode ${payload.period}: ${payload.valueStatus === 'unavailable' ? 'n/a' : payload.value}`
        );
      } else {
        await api.put('/admin/kpi/values', payload);
      }
      setValModal({ open: false, indicator: null, form: EMPTY_VAL });
      await loadData();
    } catch (err) {
      setFormError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmArchive() {
    if (!archiveTarget) return;
    setSaving(true);
    try {
      if (import.meta.env.DEV && isDevPreview) {
        const mod = await import('../../data/devPreviewData');
        const idx = mod.devStore.indicators.findIndex((i) => i.id === archiveTarget.id);
        if (idx >= 0) {
          mod.devStore.indicators[idx].isArchived = !mod.devStore.indicators[idx].isArchived;
          mod.addDevAuditLog(
            'kpiIndicator',
            archiveTarget.id,
            mod.devStore.indicators[idx].isArchived ? 'archive' : 'restore',
            `Mengubah status arsip indikator ${archiveTarget.code}`
          );
        }
      } else {
        await api.patch(`/admin/kpi/indicators/${archiveTarget.id}/archive`);
      }
      setArchiveTarget(null);
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const filtered = indicators.filter(
    (i) => activeCat === 'all' || i.categorySlug === activeCat
  );

  return (
    <div>
      <DevPreviewBanner visible={isDevPreview} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Kelola Indikator &amp; Nilai KPI</h1>
          <p className="text-xs text-slate-500">
            Data kosong wajib ditandai <code>n/a</code> (bukan 0) untuk menjaga integritas laporan.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateIndicator}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
        >
          <Plus className="h-4 w-4" />
          Tambah Indikator KPI
        </button>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveCat('all')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
            activeCat === 'all' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          Semua ({indicators.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCat(cat.slug)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              activeCat === cat.slug ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {loading ? (
          <LoadingState message="Memuat data KPI admin..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : (
          <div className="space-y-3">
            {filtered.map((ind) => (
              <div
                key={ind.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-800">
                        {ind.code}
                      </span>
                      <PublishStatusBadge status={ind.status} isArchived={ind.isArchived} />
                      <span className="text-xs text-slate-500">Satuan: {ind.unit}</span>
                    </div>
                    <h2 className="mt-1.5 text-base font-bold text-slate-900">{ind.name}</h2>
                    <p className="mt-1 text-xs text-slate-500">{ind.definition}</p>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openValuesModal(ind)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 hover:bg-brand-100"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      Input / Ubah Nilai
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditIndicator(ind)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setArchiveTarget(ind)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <Archive className="h-3.5 w-3.5" />
                      {ind.isArchived ? 'Pulihkan' : 'Arsipkan'}
                    </button>
                  </div>
                </div>

                {/* Yearly chips */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {(ind.values || []).map((v) => (
                    <button
                      key={v.id || v.period}
                      type="button"
                      onClick={() => openValuesModal(ind, v)}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs hover:border-brand-400"
                    >
                      <span className="font-semibold text-slate-600">{v.period}: </span>
                      <span className="font-bold text-slate-900">
                        {v.valueStatus === 'valid' && v.value !== null ? v.value : 'n/a'}
                      </span>
                      {!v.isComparable && (
                        <span className="ml-1.5 text-[10px] text-amber-700">(Non-comparable)</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Indikator */}
      {indModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {indModal.isEdit ? 'Edit Indikator KPI' : 'Tambah Indikator KPI'}
              </h3>
              <button
                type="button"
                onClick={() => setIndModal({ open: false, isEdit: false, form: EMPTY_IND })}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && <p className="mb-3 rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{formError}</p>}

            <form onSubmit={handleSaveIndicator} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kategori</label>
                  <select
                    value={indModal.form.categoryId}
                    onChange={(e) => setIndModal((m) => ({ ...m, form: { ...m.form, categoryId: e.target.value } }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kode KPI *</label>
                  <input
                    required
                    value={indModal.form.code}
                    onChange={(e) => setIndModal((m) => ({ ...m, form: { ...m.form, code: e.target.value } }))}
                    placeholder="ENV-06"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Indikator *</label>
                <input
                  required
                  value={indModal.form.name}
                  onChange={(e) => setIndModal((m) => ({ ...m, form: { ...m.form, name: e.target.value } }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Satuan *</label>
                  <input
                    required
                    value={indModal.form.unit}
                    onChange={(e) => setIndModal((m) => ({ ...m, form: { ...m.form, unit: e.target.value } }))}
                    placeholder="%, tCO2e, Orang"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status Publikasi</label>
                  <select
                    value={indModal.form.status}
                    onChange={(e) => setIndModal((m) => ({ ...m, form: { ...m.form, status: e.target.value } }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    <option value="draft">Draft (Tinjau Dulu)</option>
                    <option value="published">Published (Tampil Publik)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Definisi</label>
                <textarea
                  rows={2}
                  value={indModal.form.definition}
                  onChange={(e) => setIndModal((m) => ({ ...m, form: { ...m.form, definition: e.target.value } }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Sumber Data / Laporan *</label>
                <input
                  required
                  value={indModal.form.source}
                  onChange={(e) => setIndModal((m) => ({ ...m, form: { ...m.form, source: e.target.value } }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Catatan</label>
                <input
                  value={indModal.form.notes}
                  onChange={(e) => setIndModal((m) => ({ ...m, form: { ...m.form, notes: e.target.value } }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIndModal({ open: false, isEdit: false, form: EMPTY_IND })}
                  className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-brand-700 px-4 py-2 font-semibold text-white hover:bg-brand-800 disabled:opacity-50"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Indikator'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Nilai KPI per Periode */}
      {valModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Kelola Nilai KPI</h3>
                <p className="text-xs text-slate-500">
                  {valModal.indicator?.code} — {valModal.indicator?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setValModal({ open: false, indicator: null, form: EMPTY_VAL })}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && <p className="mb-3 rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{formError}</p>}

            <form onSubmit={handleSaveValue} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tahun / Periode *</label>
                  <input
                    type="number"
                    required
                    value={valModal.form.period}
                    onChange={(e) => setValModal((m) => ({ ...m, form: { ...m.form, period: e.target.value } }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status Publikasi</label>
                  <select
                    value={valModal.form.status}
                    onChange={(e) => setValModal((m) => ({ ...m, form: { ...m.form, status: e.target.value } }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={valModal.form.isUnavailable}
                  onChange={(e) =>
                    setValModal((m) => ({
                      ...m,
                      form: { ...m.form, isUnavailable: e.target.checked, value: e.target.checked ? '' : m.form.value },
                    }))
                  }
                />
                <span className="font-semibold text-amber-900">
                  Data tidak tersedia (simpan sebagai <code>n/a</code>, bukan 0)
                </span>
              </label>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nilai ({valModal.indicator?.unit})
                </label>
                <input
                  type="number"
                  step="any"
                  disabled={valModal.form.isUnavailable}
                  value={valModal.form.value}
                  onChange={(e) => setValModal((m) => ({ ...m, form: { ...m.form, value: e.target.value } }))}
                  placeholder={valModal.form.isUnavailable ? 'n/a' : 'Masukkan angka'}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 disabled:bg-slate-100"
                />
              </div>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={valModal.form.isComparable}
                  onChange={(e) =>
                    setValModal((m) => ({ ...m, form: { ...m.form, isComparable: e.target.checked } }))
                  }
                />
                <span className="font-medium text-slate-700">
                  Definisi &amp; basis pengukuran sebanding dengan tahun sebelumnya
                </span>
              </label>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Catatan Perbandingan / Anomali</label>
                <input
                  value={valModal.form.comparisonNote}
                  onChange={(e) =>
                    setValModal((m) => ({ ...m, form: { ...m.form, comparisonNote: e.target.value } }))
                  }
                  placeholder="Contoh: Perubahan metode perhitungan pada tahun ini"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Sumber Data *</label>
                <input
                  required
                  value={valModal.form.source}
                  onChange={(e) => setValModal((m) => ({ ...m, form: { ...m.form, source: e.target.value } }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setValModal({ open: false, indicator: null, form: EMPTY_VAL })}
                  className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-brand-700 px-4 py-2 font-semibold text-white hover:bg-brand-800 disabled:opacity-50"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Nilai'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(archiveTarget)}
        title={archiveTarget?.isArchived ? 'Pulihkan Indikator?' : 'Arsipkan Indikator?'}
        description={`Indikator "${archiveTarget?.name}" akan ${
          archiveTarget?.isArchived ? 'diaktifkan kembali' : 'disembunyikan dari halaman publik (soft delete)'
        }.`}
        confirmLabel={archiveTarget?.isArchived ? 'Pulihkan' : 'Arsipkan'}
        loading={saving}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
      />
    </div>
  );
}
