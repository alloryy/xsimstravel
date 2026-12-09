import { useEffect, useState } from 'react';
import { Archive, Edit2, FileUp, Globe, Plus, X } from 'lucide-react';
import { api, fetchApiWithDevFallback, getApiErrorMessage } from '../../lib/api';
import { PublishStatusBadge } from '../../components/common/StatusBadge';
import ConfirmModal from '../../components/common/ConfirmModal';
import { LoadingState, ErrorState } from '../../components/common/StateFeedback';
import DevPreviewBanner from '../../components/common/DevPreviewBanner';

const EMPTY_REPORT = {
  id: '',
  title: '',
  period: String(new Date().getFullYear()),
  summary: '',
  publisher: 'Tim Keberlanjutan Travelxism',
  publishedAt: new Date().toISOString().slice(0, 10),
  status: 'draft',
  file: null,
};

export default function AdminReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isDevPreview, setIsDevPreview] = useState(false);

  const [modal, setModal] = useState({ open: false, isEdit: false, form: EMPTY_REPORT });
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  async function loadReports() {
    setLoading(true);
    setError('');
    try {
      const result = await fetchApiWithDevFallback(
        () => api.get('/admin/reports', { params: { includeArchived: true } }),
        import.meta.env.DEV
          ? async () => {
              const mod = await import('../../data/devPreviewData');
              return { success: true, items: [...mod.devStore.reports] };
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

  function openCreate() {
    setFormError('');
    setModal({ open: true, isEdit: false, form: { ...EMPTY_REPORT } });
  }

  function openEdit(rep) {
    setFormError('');
    setModal({
      open: true,
      isEdit: true,
      form: {
        id: rep.id,
        title: rep.title,
        period: rep.period,
        summary: rep.summary || '',
        publisher: rep.publisher || '',
        publishedAt: rep.publishedAt || '',
        status: rep.status || 'draft',
        file: null,
      },
    });
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setFormError('File wajib berformat PDF (.pdf).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFormError('Ukuran maksimal file PDF adalah 10 MB.');
      return;
    }
    try {
      const header = await file.slice(0, 5).text();
      if (header !== '%PDF-') {
        setFormError('Konten file tidak valid: bukan dokumen PDF asli.');
        return;
      }
    } catch {
      // Abaikan jika browser gagal membaca slice; backend tetap memvalidasi magic bytes
    }
    setFormError('');
    setModal((m) => ({ ...m, form: { ...m.form, file } }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setFormError('');
    const f = modal.form;

    if (!modal.isEdit && !f.file && !isDevPreview) {
      setFormError('File PDF wajib diunggah untuk laporan baru.');
      return;
    }

    setSaving(true);
    try {
      if (import.meta.env.DEV && isDevPreview) {
        const mod = await import('../../data/devPreviewData');
        if (modal.isEdit) {
          const idx = mod.devStore.reports.findIndex((r) => r.id === f.id);
          if (idx >= 0) {
            mod.devStore.reports[idx] = {
              ...mod.devStore.reports[idx],
              title: f.title,
              period: f.period,
              summary: f.summary,
              publisher: f.publisher,
              publishedAt: f.publishedAt,
              status: f.status,
              fileName: f.file ? f.file.name : mod.devStore.reports[idx].fileName,
              fileSizeBytes: f.file ? f.file.size : mod.devStore.reports[idx].fileSizeBytes,
            };
            mod.addDevAuditLog('report', f.id, 'update', `Mengubah laporan "${f.title}"`);
          }
        } else {
          const id = `rep-${Date.now()}`;
          mod.devStore.reports.unshift({
            id,
            title: f.title,
            period: f.period,
            summary: f.summary,
            publisher: f.publisher,
            publishedAt: f.publishedAt,
            status: f.status,
            fileName: f.file?.name || 'laporan-preview.pdf',
            fileSizeBytes: f.file?.size || 102400,
            fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
            isArchived: false,
          });
          mod.addDevAuditLog('report', id, 'create', `Menambahkan laporan "${f.title}"`);
        }
      } else {
        const payload = {
          title: f.title,
          period: f.period,
          summary: f.summary,
          publisher: f.publisher,
          publishedAt: f.publishedAt,
          status: f.status,
        };

        if (f.file) {
          // 1. Minta signed upload URL dari Express (bypass limit payload 4.5 MB Vercel)
          const signRes = await api.post('/admin/reports/signed-upload', {
            fileName: f.file.name,
            fileSizeBytes: f.file.size,
            contentType: 'application/pdf',
          });
          const { signedUrl, filePath, publicUrl, fileName } = signRes.data;

          // 2. Unggah langsung file PDF ke Supabase Storage
          const uploadRes = await fetch(signedUrl, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/pdf' },
            body: f.file,
          });
          if (!uploadRes.ok) {
            throw new Error('Gagal mengunggah file PDF ke Supabase Storage.');
          }

          payload.filePath = filePath;
          payload.fileUrl = publicUrl;
          payload.fileName = fileName;
          payload.fileSizeBytes = f.file.size;
        }

        if (modal.isEdit) {
          await api.put(`/admin/reports/${f.id}`, payload);
        } else {
          await api.post('/admin/reports', payload);
        }
      }

      setModal({ open: false, isEdit: false, form: EMPTY_REPORT });
      await loadReports();
    } catch (err) {
      setFormError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(rep) {
    const nextStatus = rep.status === 'published' ? 'draft' : 'published';
    try {
      if (import.meta.env.DEV && isDevPreview) {
        const mod = await import('../../data/devPreviewData');
        const idx = mod.devStore.reports.findIndex((r) => r.id === rep.id);
        if (idx >= 0) {
          mod.devStore.reports[idx].status = nextStatus;
          mod.addDevAuditLog('report', rep.id, nextStatus === 'published' ? 'publish' : 'unpublish', `Mengubah status "${rep.title}" ke ${nextStatus}`);
        }
      } else {
        await api.patch(`/admin/reports/${rep.id}/status`, { status: nextStatus });
      }
      await loadReports();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  }

  async function confirmArchive() {
    if (!archiveTarget) return;
    setSaving(true);
    try {
      if (import.meta.env.DEV && isDevPreview) {
        const mod = await import('../../data/devPreviewData');
        const idx = mod.devStore.reports.findIndex((r) => r.id === archiveTarget.id);
        if (idx >= 0) {
          mod.devStore.reports[idx].isArchived = !mod.devStore.reports[idx].isArchived;
          if (mod.devStore.reports[idx].isArchived) mod.devStore.reports[idx].status = 'draft';
          mod.addDevAuditLog('report', archiveTarget.id, 'archive', `Mengubah status arsip laporan "${archiveTarget.title}"`);
        }
      } else {
        await api.patch(`/admin/reports/${archiveTarget.id}/archive`);
      }
      setArchiveTarget(null);
      await loadReports();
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
          <h1 className="text-xl font-extrabold text-slate-900">Kelola Laporan &amp; File PDF</h1>
          <p className="text-xs text-slate-500">
            Summary wajib ditulis manual oleh admin. Hanya laporan berstatus <em>Published</em> yang muncul di halaman publik.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
        >
          <Plus className="h-4 w-4" />
          Unggah Laporan PDF
        </button>
      </div>

      <div className="mt-5">
        {loading ? (
          <LoadingState message="Memuat daftar laporan..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadReports} />
        ) : (
          <div className="space-y-3">
            {reports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:flex-row lg:items-center"
              >
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <PublishStatusBadge status={rep.status} isArchived={rep.isArchived} />
                    <span className="text-xs font-semibold text-slate-600">Periode {rep.period}</span>
                    <span className="text-xs text-slate-400">• {rep.publishedAt}</span>
                  </div>
                  <h2 className="mt-1.5 text-base font-bold text-slate-900">{rep.title}</h2>
                  <p className="mt-1 text-xs text-slate-600 line-clamp-2">{rep.summary}</p>
                  <p className="mt-1 text-[11px] text-slate-400">File: {rep.fileName}</p>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  {!rep.isArchived && (
                    <button
                      type="button"
                      onClick={() => togglePublish(rep)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 hover:bg-brand-100"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      {rep.status === 'published' ? 'Jadikan Draft' : 'Publikasikan'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(rep)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setArchiveTarget(rep)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    {rep.isArchived ? 'Pulihkan' : 'Arsipkan'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Laporan */}
      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {modal.isEdit ? 'Edit Metadata / Ganti PDF' : 'Unggah Laporan PDF Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModal({ open: false, isEdit: false, form: EMPTY_REPORT })}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && <p className="mb-3 rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{formError}</p>}

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Judul Laporan *</label>
                <input
                  required
                  value={modal.form.title}
                  onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, title: e.target.value } }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Periode *</label>
                  <input
                    required
                    value={modal.form.period}
                    onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, period: e.target.value } }))}
                    placeholder="2024"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tanggal Publikasi *</label>
                  <input
                    type="date"
                    required
                    value={modal.form.publishedAt}
                    onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, publishedAt: e.target.value } }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Penerbit *</label>
                  <input
                    required
                    value={modal.form.publisher}
                    onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, publisher: e.target.value } }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status Publikasi</label>
                  <select
                    value={modal.form.status}
                    onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, status: e.target.value } }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  >
                    <option value="draft">Draft (Tinjau Dulu)</option>
                    <option value="published">Published (Tayang Publik)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Summary Manual * <span className="font-normal text-slate-400">(ditulis manual oleh admin)</span>
                </label>
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  value={modal.form.summary}
                  onChange={(e) => setModal((m) => ({ ...m, form: { ...m.form, summary: e.target.value } }))}
                  placeholder="Tuliskan ringkasan isi laporan secara manual..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  File PDF {modal.isEdit ? '(Opsional jika ingin mengganti file)' : '*'}
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-slate-600 hover:border-brand-500">
                  <FileUp className="h-4 w-4 text-brand-700" />
                  <span>
                    {modal.form.file
                      ? `${modal.form.file.name} (${Math.round(modal.form.file.size / 1024)} KB)`
                      : 'Pilih file PDF (maks. 10 MB)'}
                  </span>
                  <input type="file" accept="application/pdf,.pdf" onChange={handleFileChange} className="hidden" />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModal({ open: false, isEdit: false, form: EMPTY_REPORT })}
                  className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-brand-700 px-4 py-2 font-semibold text-white hover:bg-brand-800 disabled:opacity-50"
                >
                  {saving ? 'Mengunggah & Menyimpan...' : 'Simpan Laporan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(archiveTarget)}
        title={archiveTarget?.isArchived ? 'Pulihkan Laporan?' : 'Arsipkan Laporan?'}
        description={`Laporan "${archiveTarget?.title}" akan ${
          archiveTarget?.isArchived ? 'dipulihkan ke status Draft' : 'diarsipkan dan disembunyikan dari publik'
        }.`}
        confirmLabel={archiveTarget?.isArchived ? 'Pulihkan' : 'Arsipkan'}
        loading={saving}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={confirmArchive}
      />
    </div>
  );
}
