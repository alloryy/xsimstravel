/**
 * Menghitung perubahan persentase YoY secara ketat sesuai aturan kualitas data:
 * hanya dihitung apabila dua periode berurutan bernilai numerik valid,
 * nilai pembanding !== 0, dan isComparable === true.
 */
export function computeYoyForIndicatorValues(values = []) {
  const sorted = [...values]
    .filter((v) => v.isArchived !== true)
    .sort((a, b) => Number(a.period) - Number(b.period));

  return sorted.map((current, index) => {
    const normalizedValue =
      current.valueStatus === 'unavailable' || current.value === null
        ? null
        : Number(current.value);

    const base = {
      ...current,
      value: normalizedValue,
      valueStatus: normalizedValue === null ? 'unavailable' : 'valid',
    };

    if (index === 0) {
      return { ...base, yoyChangePercent: null, yoyNote: 'Periode awal pengukuran' };
    }

    const prev = sorted[index - 1];
    const prevValue =
      prev.valueStatus === 'unavailable' || prev.value === null ? null : Number(prev.value);

    if (base.valueStatus !== 'valid' || prevValue === null) {
      return {
        ...base,
        yoyChangePercent: null,
        yoyNote: 'Tidak dihitung karena salah satu periode bernilai n/a',
      };
    }

    if (base.isComparable === false) {
      return {
        ...base,
        yoyChangePercent: null,
        yoyNote: base.comparisonNote || 'Tidak sebanding (perbedaan definisi/basis pengukuran)',
      };
    }

    if (prevValue === 0) {
      return {
        ...base,
        yoyChangePercent: null,
        yoyNote: 'Persentase tidak dihitung karena nilai pembanding sebelumnya 0',
      };
    }

    const pct = Number((((base.value - prevValue) / Math.abs(prevValue)) * 100).toFixed(1));
    return { ...base, yoyChangePercent: pct, yoyNote: '' };
  });
}

export function buildKpiDataset(categoriesRaw, indicatorsRaw, valuesRaw, { publicOnly = true } = {}) {
  const categories = categoriesRaw
    .filter((c) => (publicOnly ? c.isArchived !== true : true))
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));

  const valuesByIndicator = new Map();
  for (const val of valuesRaw) {
    if (publicOnly && (val.status !== 'published' || val.isArchived === true)) continue;
    const list = valuesByIndicator.get(val.indicatorId) || [];
    list.push(val);
    valuesByIndicator.set(val.indicatorId, list);
  }

  const indicators = indicatorsRaw
    .filter((ind) => (publicOnly ? ind.status === 'published' && ind.isArchived !== true : true))
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0))
    .map((ind) => ({
      ...ind,
      values: computeYoyForIndicatorValues(valuesByIndicator.get(ind.id) || []),
    }));

  return { categories, indicators };
}
