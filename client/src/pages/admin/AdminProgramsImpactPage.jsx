import { useEffect, useState } from 'react';
import { Archive, Edit2, Plus, X } from 'lucide-react';
import { api, fetchApiWithDevFallback, getApiErrorMessage } from '../../lib/api';
import { PublishStatusBadge } from '../../components/common/StatusBadge';
import ConfirmModal from '../../components/common/ConfirmModal';
import { LoadingState, ErrorState } from '../../components/common/StateFeedback';
import DevPreviewBanner from '../../components/common/DevPreviewBanner';

export default function AdminProgramsImpactPage() {
  const [activeTab, setActiveTab] = useState('programs');
  const [programs, setPrograms] = useState([]);
  const [locations, setLocations] = useState([]);
  const [impacts, setImpacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isDevPreview, setIsDevPreview] = useState(false);

  const [modal, setModal] = useState({ open: false, type: 'programs', isEdit: false, form: {} });
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  async function loadAll() {
    setLoading(true);
    setError('');
    try {
      const result = await fetchApiWithDevFallback(
        () => api.get('/admin/programs-impact/overview'),
        import.meta.env.DEV
          ? async () => {
              const mod = await import('../../data/devPreviewData');
              return {
                success: true,
                programs: [...mod.devStore.programs],
                locations: [...mod.devStore.locations],
                impacts: [...mod.devStore.impacts],
              };
            }
          : null
      );
      setPrograms(result.data.programs || []);
      setLocations(result.data.locations || []);
      setImpacts(result.data.impacts || []);
      setIsDevPreview(result.isDevPreview);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function openCreate(type) {
    setFormError('');
    const defaults =
      type === 'programs'
        ? { name: '', description: '', period: '2024–2025', category: '', source: '', status: 'draft' }
        : type === 'locations'
          ? {
              regionName: '',
              regencyCity: '',
              province: '',
              mapGroup: '',
              programId: programs[0]?.id || '',
              year: new Date().getFullYear(),
              source: '',
              latitude: '',
              longitude: '',
              status: 'draft',
            }
          : {
              metricName: '',
              value: '',
              unit: '',
              period: '2024',
              programId: programs[0]?.id || '',
              locationId: '',
              source: '',
              notes: '',
              status: 'draft',
            };
    setModal({ open: true, type, isEdit: false, form: defaults });
  }

  function openEdit(type, item) {
    setFormError('');
    setModal({
      open: true,
      type,
      isEdit: true,
      form: {
        ...item,
        latitude: item.latitude ?? '',
        longitude: item.longitude ?? '',
        value: item.value ?? '',
        locationId: item.locationId ?? '',
      },
    });
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    const { type, isEdit, form } = modal;

    let payload = { ...form };
    if (type === 'locations') {
      const prog = programs.find((p) => p.id === form.programId);
      payload = {
        ...form,
        programName: prog?.name || form.programName || '',
        year: Number(form.year),
        latitude: form.latitude === '' ? null : Number(form.latitude),
        longitude: form.longitude === '' ? null : Number(form.longitude),
      };
    } else if (type === 'impacts') {
      payload = {
        ...form,
        value: form.value === '' ? null : Number(form.value),
        locationId: form.locationId || null,
      };
    }

    try {
      if (import.meta.env.DEV && isDevPreview) {
        const mod = await import('../../data/devPreviewData');
        const list = mod.devStore[type];
        if (isEdit) {
          const idx = list.findIndex((x) => x.id === payload.id);
          if (idx >= 0) list[idx] = { ...list[idx], ...payload };
          mod.addDevAuditLog(type, payload.id, 'update', `Mengubah data ${type} (${payload.name || payload.regionName || payload.metricName})`);
        } else {
          const id = `${type.slice(0, 3)}-${Date.now()}`;
          list.unshift({ ...payload, id, isArchived: false });
          mod.addDevAuditLog(type, id, 'create', `Menambah data ${type}`);
        }
      } else if (isEdit) {
        await api.put(`/admin/${type}/${payload.id}`, payload);
      } else {
        await api.post(`/admin/${type}`, payload);
      }

      setModal({ open: false, type: 'programs', isEdit: false, form: {} });
      await loadAll();
    } catch (err) {
      setFormError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmArchive() {
    if (!archiveTarget) return;
    setSaving(true);
    const { type, item } = archiveTarget;
    try {
      if (import.meta.env.DEV && isDevPreview) {
        const mod = await import('../../data/devPreviewData');
        const idx = mod.devStore[type].findIndex((x) => x.id === item.id);
        if (idx >= 0) {
          mod.devStore[type][idx].isArchived = !mod.devStore[type][idx].isArchived;
          mod.addDevAuditLog(type, item.id, 'archive', `Mengubah arsip ${type}`);
        }
      } else {
        await api.patch(`/admin/${type}/${item.id}/archive`);
      }
      setArchiveTarget(null);
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <DevPreviewBanner visible={isDevPreview} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Kelola Program, Lokasi &amp; Dampak</h1>
          <p className="text-xs text-slate-500">
            Kelola daftar program, cakupan wilayah administratif, serta metrik dampak berbasis sumber laporan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreate(activeTab)}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
        >
          <Plus className="h-4 w-4" />
          Tambah {activeTab === 'programs' ? 'Program' : activeTab === 'locations' ? 'Lokasi' : 'Metrik Dampak'}
        </button>
      </div>

      {/* Tabs */}
      <div className="mt-5 flex gap-2 border-b border-slate-200 pb-2">
        {[
          { key: 'programs', label: `Program (${programs.length})` },
          { key: 'locations', label: `Lokasi / Wilayah (${locations.length})` },
          { key: 'impacts', label: `Metrik Dampak (${impacts.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === tab.key
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-700 hover:bg-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {loading ? (
          <LoadingState message="Memuat data program & dampak..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadAll} />
        ) : (
          <div className="space-y-3">
            {activeTab === 'programs' &&
              programs.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <PublishStatusBadge status={p.status} isArchived={p.isArchived} />
                      <span className="text-xs font-medium text-brand-700">{p.category}</span>
                      <span className="text-xs text-slate-400">• {p.period}</span>
                    </div>
                    <h2 className="mt-1 text-base font-bold text-slate-900">{p.name}</h2>
                    <p className="mt-1 text-xs text-slate-600">{p.description}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit('programs', p)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      <Edit2 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setArchiveTarget({ type: 'programs', item: p })}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700"
                    >
                      <Archive className="h-3.5 w-3.5" /> {p.isArchived ? 'Pulihkan' : 'Arsipkan'}
                    </button>
                  </div>
                </div>
              ))}

            {activeTab === 'locations' &&
              locations.map((l) => (
                <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <PublishStatusBadge status={l.status} isArchived={l.isArchived} />
                      <span className="text-xs font-semibold text-slate-600">{l.year}</span>
                      <span className="text-xs text-slate-400">• {l.mapGroup}</span>
                    </div>
                    <h2 className="mt-1 text-base font-bold text-slate-900">
                      {l.regionName} — {l.regencyCity}, {l.province}
                    </h2>
                    <p className="mt-1 text-xs text-brand-700">Program: {l.programName}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit('locations', l)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      <Edit2 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setArchiveTarget({ type: 'locations', item: l })}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700"
                    >
                      <Archive className="h-3.5 w-3.5" /> {l.isArchived ? 'Pulihkan' : 'Arsipkan'}
                    </button>
                  </div>
                </div>
              ))}

            {activeTab === 'impacts' &&
              impacts.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <PublishStatusBadge status={m.status} isArchived={m.isArchived} />
                      <span className="text-xs text-slate-500">Periode {m.period}</span>
                    </div>
                    <h2 className="mt-1 text-base font-bold text-slate-900">
                      {m.metricName}: {m.value ?? 'n/a'} {m.unit}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">Sumber: {m.source}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit('impacts', m)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      <Edit2 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setArchiveTarget({ type: 'impacts', item: m })}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700"
                    >
                      <Archive className="h-3.5 w-3.5" /> {m.isArchived ? 'Pulihkan' : 'Arsipkan'}
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Modal Form Dinamis */}
      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {modal.isEdit ? 'Edit Data' : 'Tambah Data Baru'} ({modal.type})
              </h3>
              <button
                type="button"
                onClick={() => setModal({ open: false, type: 'programs', isEdit: false, form: {} })}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && <p className="mb-3 rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{formError}</p>}

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              {modal.type === 'programs' && (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nama Program *</label>
                    <input
                      required
                      value={modal.form.name || ''}
                      onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, name: e.target.value } }))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Kategori *</label>
                      <input
                        required
                        value={modal.form.category || ''}
                        onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, category: e.target.value } }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Periode *</label>
                      <input
                        required
                        value={modal.form.period || ''}
                        onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, period: e.target.value } }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Deskripsi *</label>
                    <textarea
                      required
                      rows={3}
                      value={modal.form.description || ''}
                      onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, description: e.target.value } }))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </div>
                </>
              )}

              {modal.type === 'locations' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Wilayah Administratif *</label>
                      <input
                        required
                        value={modal.form.regionName || ''}
                        onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, regionName: e.target.value } }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Kabupaten / Kota *</label>
                      <input
                        required
                        value={modal.form.regencyCity || ''}
                        onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, regencyCity: e.target.value } }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Provinsi *</label>
                      <input
                        required
                        value={modal.form.province || ''}
                        onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, province: e.target.value } }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Kelompok Peta *</label>
                      <input
                        required
                        value={modal.form.mapGroup || ''}
                        onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, mapGroup: e.target.value } }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Program Terkait *</label>
                      <select
                        value={modal.form.programId || ''}
                        onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, programId: e.target.value } }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      >
                        {programs.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Tahun *</label>
                      <input
                        type="number"
                        required
                        value={modal.form.year || ''}
                        onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, year: e.target.value } }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Latitude (Opsional)</label>
                      <input
                        type="number"
                        step="any"
                        value={modal.form.latitude ?? ''}
                        onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, latitude: e.target.value } }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Longitude (Opsional)</label>
                      <input
                        type="number"
                        step="any"
                        value={modal.form.longitude ?? ''}
                        onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, longitude: e.target.value } }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    </div>
                  </div>
                </>
              )}

              {modal.type === 'impacts' && (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nama Metrik Dampak *</label>
                    <input
                      required
                      value={modal.form.metricName || ''}
                      onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, metricName: e.target.value } }))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Nilai *</label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={modal.form.value ?? ''}
                        onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, value: e.target.value } }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Satuan *</label>
                      <input
                        required
                        value={modal.form.unit || ''}
                        onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, unit: e.target.value } }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Periode *</label>
                      <input
                        required
                        value={modal.form.period || ''}
                        onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, period: e.target.value } }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Program Terkait *</label>
                    <select
                      value={modal.form.programId || ''}
                      onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, programId: e.target.value } }))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    >
                      {programs.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sumber Data *</label>
                  <input
                    required
                    value={modal.form.source || ''}
                    onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, source: e.target.value } }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status Publikasi</label>
                  <select
                    value={modal.form.status || 'draft'}
                    onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, status: e.target.value } }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModal({ open: false, type: 'programs', isEdit: false, form: {} })}
                  className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-brand-700 px-4 py-2 font-semibold text-white hover:bg-brand-800 disabled:opacity-50"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(archiveTarget)}
        title="Ubah Status Arsip?"
        description="Data yang diarsipkan akan disembunyikan dari halaman publik tanpa menghapus histori database."
        loading={saving}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
      />
    </div>
  );
}
