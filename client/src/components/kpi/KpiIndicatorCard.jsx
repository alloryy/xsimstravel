import { useState } from 'react';
import { ChevronDown, ChevronUp, Info, TrendingDown, TrendingUp } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

function formatNumericValue(val) {
  if (typeof val !== 'number') return 'n/a';
  return Number.isInteger(val) ? val.toLocaleString('id-ID') : val.toLocaleString('id-ID', { maximumFractionDigits: 2 });
}

function CustomTooltip({ active, payload, label, unit }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  const display =
    item?.valueStatus === 'valid' && typeof item?.value === 'number'
      ? `${formatNumericValue(item.value)} ${unit}`
      : 'n/a (data belum tersedia)';

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-slate-800">Tahun {label}</p>
      <p className="mt-0.5 text-brand-700 font-medium">{display}</p>
    </div>
  );
}

export default function KpiIndicatorCard({ indicator }) {
  const [expanded, setExpanded] = useState(false);

  const values = indicator.values || [];
  const latestWithComparison = [...values].reverse().find((v) => v.yoyChangePercent !== null);
  const latestEntry = values[values.length - 1];

  const chartData = values.map((v) => ({
    period: String(v.period),
    value: v.valueStatus === 'valid' && typeof v.value === 'number' ? v.value : null,
    valueStatus: v.valueStatus,
  }));

  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-brand-200">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-800">
              {indicator.code}
            </span>
            <span className="text-xs font-medium text-slate-500 capitalize">
              {indicator.categorySlug?.replace('-', ' ')}
            </span>
          </div>
          <h3 className="mt-1.5 text-base font-bold text-slate-900 leading-snug">
            {indicator.name}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">Satuan: {indicator.unit}</p>
        </div>

        {latestWithComparison ? (
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
              latestWithComparison.yoyChangePercent >= 0
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-800'
            }`}
            title={`Perubahan YoY periode ${latestWithComparison.period}`}
          >
            {latestWithComparison.yoyChangePercent >= 0 ? (
              <TrendingUp className="h-3.5 w-3.5" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5" />
            )}
            {latestWithComparison.yoyChangePercent > 0 ? '+' : ''}
            {latestWithComparison.yoyChangePercent}% ({latestWithComparison.period})
          </span>
        ) : latestEntry?.yoyNote ? (
          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600"
            title={latestEntry.yoyNote}
          >
            <Info className="h-3 w-3" />
            YoY n/a
          </span>
        ) : null}
      </div>

      {/* Yearly values strip */}
      <div className="mt-4 grid grid-cols-3 gap-2">
        {values.map((v) => {
          const isAvailable = v.valueStatus === 'valid' && typeof v.value === 'number';
          return (
            <div
              key={v.id || v.period}
              className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"
            >
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                <span>{v.period}</span>
                {v.yoyChangePercent !== null && (
                  <span className="text-[10px] font-semibold text-slate-600">
                    {v.yoyChangePercent > 0 ? '+' : ''}
                    {v.yoyChangePercent}%
                  </span>
                )}
              </div>
              <p
                className={`mt-0.5 text-sm font-bold ${
                  isAvailable ? 'text-slate-900' : 'text-slate-400 italic'
                }`}
              >
                {isAvailable ? formatNumericValue(v.value) : 'n/a'}
              </p>
            </div>
          );
        })}
      </div>

      {/* Mini Trend Chart */}
      {chartData.length > 0 && (
        <div className="mt-4 h-36 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip content={<CustomTooltip unit={indicator.unit} />} />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#059669"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#059669' }}
                activeDot={{ r: 6 }}
                connectNulls={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {latestEntry?.yoyNote && (
        <p className="mt-2 flex items-start gap-1.5 text-[11px] text-slate-500">
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
          <span>{latestEntry.yoyNote}</span>
        </p>
      )}

      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-brand-700 hover:text-brand-800"
      >
        <span>{expanded ? 'Sembunyikan Definisi & Sumber' : 'Lihat Definisi, Catatan & Sumber'}</span>
        {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>

      {expanded && (
        <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700">
          <div>
            <span className="font-semibold text-slate-900">Definisi: </span>
            <span>{indicator.definition || '-'}</span>
          </div>
          <div>
            <span className="font-semibold text-slate-900">Sumber Data: </span>
            <span>{indicator.source || '-'}</span>
          </div>
          {indicator.notes && (
            <div>
              <span className="font-semibold text-slate-900">Catatan: </span>
              <span>{indicator.notes}</span>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
