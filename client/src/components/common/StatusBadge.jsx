import { AlertCircle, CheckCircle2, AlertTriangle, FileEdit, Globe, Archive } from 'lucide-react';

const SDG_STYLES = {
  red: {
    label: 'Merah • Belum Ada Bukti',
    shortLabel: 'Merah',
    classes: 'bg-red-50 text-red-800 border-red-200',
    dot: 'bg-red-600',
    Icon: AlertCircle,
  },
  yellow: {
    label: 'Kuning • Fase 2 / Tidak Eksplisit',
    shortLabel: 'Kuning',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
    Icon: AlertTriangle,
  },
  green: {
    label: 'Hijau • Eksplisit & ≥2 Laporan',
    shortLabel: 'Hijau',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-600',
    Icon: CheckCircle2,
  },
};

const PUBLISH_STYLES = {
  published: {
    label: 'Published',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Icon: Globe,
  },
  draft: {
    label: 'Draft',
    classes: 'bg-slate-100 text-slate-700 border-slate-300',
    Icon: FileEdit,
  },
  archived: {
    label: 'Diarsipkan',
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
    Icon: Archive,
  },
};

export function SdgStatusBadge({ statusColor = 'red', compact = false }) {
  const cfg = SDG_STYLES[statusColor] || SDG_STYLES.red;
  const Icon = cfg.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${cfg.classes}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{compact ? cfg.shortLabel : cfg.label}</span>
    </span>
  );
}

export function PublishStatusBadge({ status = 'draft', isArchived = false }) {
  const key = isArchived ? 'archived' : status;
  const cfg = PUBLISH_STYLES[key] || PUBLISH_STYLES.draft;
  const Icon = cfg.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.classes}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}
