import { useEffect, useState } from 'react';
import { Edit2, Plus, Trash2, X } from 'lucide-react';
import { api, fetchApiWithDevFallback, getApiErrorMessage } from '../../lib/api';
import { SdgStatusBadge, PublishStatusBadge } from '../../components/common/StatusBadge';
import { LoadingState, ErrorState } from '../../components/common/StateFeedback';
import DevPreviewBanner from '../../components/common/DevPreviewBanner';

export default function AdminSdgsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isDevPreview, setIsDevPreview] = useState(false);

  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  async function loadSdgs() {
    setLoading(true);
    setError('');
    try {
      const result = await fetchApiWithDevFallback(
        () => api.get('/admin/sdgs'),
        import.meta.env.DEV
          ? async () => {
              const mod = await import('../../data/devPreviewData');
              return { success: true, items: [...mod.devStore.sdgs].sort((a, b) => a.number - b.number) };
            }
          : null
      );
      setItems(result.data.items || []);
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

  function openEdit(sdg) {
    setFormError('');
    setEditing({
      ...sdg,
      reportReferences: (sdg.reportReferences || []).map((r) => ({ ...r })),
    });
  }

  function addReference() {
    setEditing((prev) => ({
      ...prev,
      reportReferences: [...prev.reportReferences, { title: '', year: new Date().getFullYear() }],
    }));
  }

  function removeReference(idx) {
    setEditing((prev) => ({
      ...prev,
      reportReferences: prev.reportReferences.filter((_, i) => i !== idx),
    }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setFormError('');

    const cleanRefs = (editing.reportReferences || []).filter((r) => r.title.trim() !== '');
    if (editing.statusColor === 'green') {
      if (!editing.evidenceSummary?.trim() || cleanRefs.length < 2) {
        setFormError(
          'Aturan Brief: Status Hijau wajib memiliki ringkasan bukti kegiatan serta minimal 2 referensi laporan tahunan.'
        );
        return;
      }
    }

    setSaving(true);
    const payload = {
      statusColor: editing.statusColor,
      mappingPhase: editing.mappingPhase,
      evidenceSummary: editing.evidenceSummary,
      reportReferences: cleanRefs.map((r) => ({ title: r.title.trim(), year: Number(r.year) })),
      notes: editing.notes || '',
      publishStatus: editing.publishStatus,
    };

    try {
      if (import.meta.env.DEV && isDevPreview) {
        const mod = await import('../../data/devPreviewData');
        const idx = mod.devStore.sdgs.findIndex((s) => Number(s.number) === Number(editing.number));
        if (idx >= 0) {
          mod.devStore.sdgs[idx] = { ...mod.devStore.sdgs[idx], ...payload };
          mod.addDevAuditLog('sdg', String(editing.number), 'update', `Mengubah status SDG ${editing.number} ke ${payload.statusColor}`);
        }
      } else {
        await api.put(`/admin/sdgs/${editing.number}`, payload);
      }
      setEditing(null);
      await loadSdgs();
    } catch (err) {
      setFormError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <DevPreviewBanner visible={isDevPreview} />

      <div>
        <h1 className="text-xl font-extrabold text-slate-900">Kelola 17 SDGs Tracker</h1>
        <p className="text-xs text-slate-500">
          Perbarui status warna, pemetaan fase, ringkasan bukti kegiatan, dan referensi laporan tahunan.
        </p>
      </div>

      <div className="mt-5">
        {loading ? (
          <LoadingState message="Memuat daftar 17 SDGs..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadSdgs} />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">No</th>
                    <th className="px-4 py-3 font-semibold">Tujuan SDG</th>
                    <th className="px-4 py-3 font-semibold">Status Warna</th>
                    <th className="px-4 py-3 font-semibold">Publikasi</th>
                    <th className="px-4 py-3 font-semibold">Referensi</th>
                    <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((sdg) => (
                    <tr key={sdg.number} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-bold text-slate-900">{sdg.number}</td>
                      <td className="px-4 py-3 font-semibold text-slate-800">{sdg.name}</td>
                      <td className="px-4 py-3">
                        <SdgStatusBadge statusColor={sdg.statusColor} compact />
                      </td>
                      <td className="px-4 py-3">
                        <PublishStatusBadge status={sdg.publishStatus} isArchived={sdg.isArchived} />
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {(sdg.reportReferences || []).length} laporan
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openEdit(sdg)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                          Kelola
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">
                Edit SDG {editing.number}: {editing.name}
              </h3>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && <p className="mb-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">{formError}</p>}

            <form onSubmit={handleSave} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status Warna *</label>
                  <select
                    value={editing.statusColor}
                    onChange={(e) => setEditing((p) => ({ ...p, statusColor: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    <option value="red">Merah — Belum ada bukti</option>
                    <option value="yellow">Kuning — Fase 2 / Tidak eksplisit</option>
                    <option value="green">Hijau — Eksplisit &amp; min. 2 laporan</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status Publikasi</label>
                  <select
                    value={editing.publishStatus}
                    onChange={(e) => setEditing((p) => ({ ...p, publishStatus: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 p-3 text-[11px] text-slate-600">
                <strong>Pengingat Aturan:</strong> Status <strong>Hijau</strong> hanya sah apabila dipetakan eksplisit dan memiliki kegiatan di minimal <strong>2 laporan tahunan</strong>.
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pemetaan di Laporan</label>
                <input
                  value={editing.mappingPhase || ''}
                  onChange={(e) => setEditing((p) => ({ ...p, mappingPhase: e.target.value }))}
                  placeholder="Contoh: Terpetakan Eksplisit (Fase 1 & 2)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Ringkasan Bukti Kegiatan</label>
                <textarea
                  rows={3}
                  value={editing.evidenceSummary || ''}
                  onChange={(e) => setEditing((p) => ({ ...p, evidenceSummary: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-semibold text-slate-700">Referensi Laporan Tahunan</label>
                  <button
                    type="button"
                    onClick={addReference}
                    className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tambah Referensi
                  </button>
                </div>
                <div className="space-y-2">
                  {(editing.reportReferences || []).map((ref, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        value={ref.title}
                        onChange={(e) =>
                          setEditing((p) => {
                            const next = [...p.reportReferences];
                            next[idx] = { ...next[idx], title: e.target.value };
                            return { ...p, reportReferences: next };
                          })
                        }
                        placeholder="Judul Laporan"
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5"
                      />
                      <input
                        type="number"
                        value={ref.year}
                        onChange={(e) =>
                          setEditing((p) => {
                            const next = [...p.reportReferences];
                            next[idx] = { ...next[idx], year: e.target.value };
                            return { ...p, reportReferences: next };
                          })
                        }
                        placeholder="Tahun"
                        className="w-24 rounded-lg border border-slate-300 px-3 py-1.5"
                      />
                      <button
                        type="button"
                        onClick={() => removeReference(idx)}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        aria-label="Hapus referensi"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Catatan</label>
                <input
                  value={editing.notes || ''}
                  onChange={(e) => setEditing((p) => ({ ...p, notes: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-brand-700 px-4 py-2 font-semibold text-white hover:bg-brand-800 disabled:opacity-50"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Perubahan SDG'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
