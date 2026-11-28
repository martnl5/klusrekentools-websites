// Getalinvoer en -notatie voor Franse gebruikers.
// Invoer: "2,5", "2.5", "1 234,5" (spatie, harde spatie of smalle harde spatie als duizendtal).

const SPACES = /[\s  ']/g;

/**
 * Zet Franse invoer om naar een getal. Geeft NaN bij ongeldige invoer, null bij lege invoer.
 * @param {string|number|null|undefined} raw
 * @returns {number|null}
 */
export function parseFrNumber(raw) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : NaN;
  let s = String(raw).trim().replace(SPACES, '');
  if (s === '') return null;
  s = s.replace(/^−/, '-'); // typografisch minteken
  if (s.includes(',')) {
    if ((s.match(/,/g) || []).length > 1) return NaN;
    s = s.replace(/\./g, '').replace(',', '.');
  } else if ((s.match(/\./g) || []).length > 1) {
    s = s.replace(/\./g, '');
  }
  if (!/^-?\d+(\.\d+)?$|^-?\.\d+$/.test(s)) return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

const cache = new Map();
function nf(locale, opts) {
  const key = locale + JSON.stringify(opts);
  if (!cache.has(key)) cache.set(key, new Intl.NumberFormat(locale, opts));
  return cache.get(key);
}

export function createFormatter(locale = 'fr-FR', currency = 'EUR') {
  return {
    int: v => nf(locale, { maximumFractionDigits: 0 }).format(v),
    dec: (v, max = 2, min = 0) => nf(locale, { maximumFractionDigits: max, minimumFractionDigits: min }).format(v),
    money: (v, max = 0) => nf(locale, { style: 'currency', currency, maximumFractionDigits: max, minimumFractionDigits: max }).format(v),
    pct: (v, max = 0) => nf(locale, { style: 'percent', maximumFractionDigits: max }).format(v),
    unit: (v, unit, max = 2) => `${nf(locale, { maximumFractionDigits: max }).format(v)} ${unit}`,
  };
}

/** Afronden naar boven op een veelvoud (voor aankoopeenheden). */
export function ceilTo(value, step) {
  return Math.ceil(value / step - 1e-9) * step;
}

/** Afronden op n decimalen, zonder drijvende-komma-artefacten. */
export function round(value, decimals = 2) {
  const f = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * f) / f;
}

/** Hele stuks naar boven, met tolerantie voor afrondingsruis (bv. 10.0000000001 → 10). */
export function ceilCount(value) {
  return Math.ceil(value - 1e-9);
}
