// Waterpaslogica, overgenomen uit de bewezen Klusrekentools-implementatie (digital-level.js, .nl),
// uitgebreid met helling in % en mm/m.
export const TOLERANCE = 0.5;        // graden: "de niveau"
const NEAR_FACTOR = 4;               // tot 2° = "presque"
const HYSTERESIS_FACTOR = 0.1;
export const SMOOTHING_FACTOR = 0.2;

const round1 = v => Math.round(v * 10) / 10;
// Let op: Number(null) === 0. Browsers zonder sensor sturen beta/gamma = null; dat is "geen meting", niet 0°.
// (Verbetering t.o.v. de .nl-versie, die null als 0° kon tonen.)
const num = v => (v === null || v === undefined || v === '' ? NaN : Number(v));

export function classifyDeviation(deviation, previous = 'unknown', tolerance = TOLERANCE) {
  if (!Number.isFinite(deviation) || !Number.isFinite(tolerance) || tolerance <= 0) return 'unknown';
  const a = Math.abs(deviation);
  const near = tolerance * NEAR_FACTOR;
  const h = tolerance * HYSTERESIS_FACTOR;
  if (previous === 'unknown') return a <= tolerance ? 'within' : a <= near ? 'near' : 'off';
  if (previous === 'within') return a <= tolerance + h ? 'within' : a > near + h ? 'off' : 'near';
  if (previous === 'near') return a <= tolerance - h ? 'within' : a > near + h ? 'off' : 'near';
  return a > near - h ? 'off' : a <= tolerance - h ? 'within' : 'near';
}

export function measureOrientation(o, calibration = { x: 0, y: 0 }, previous = 'unknown', tolerance = TOLERANCE) {
  const beta = num(o?.beta);
  const gamma = num(o?.gamma);
  if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return null;
  const x = round1(gamma - calibration.x);
  const y = round1(beta - calibration.y);
  const deviation = round1(Math.max(Math.abs(x), Math.abs(y)));
  return { x, y, deviation, status: classifyDeviation(deviation, previous, tolerance) };
}

export function smoothOrientation(o, previous = null, factor = SMOOTHING_FACTOR) {
  const beta = num(o?.beta);
  const gamma = num(o?.gamma);
  if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return null;
  if (!Number.isFinite(previous?.beta) || !Number.isFinite(previous?.gamma)) return { beta, gamma };
  return { beta: previous.beta + factor * (beta - previous.beta), gamma: previous.gamma + factor * (gamma - previous.gamma) };
}

export function bubbleTranslation(reading) {
  return {
    x: Math.max(-96, Math.min(96, -reading.x * 12)),
    y: Math.max(-14, Math.min(14, reading.y * 2)),
  };
}

/** Helling bij een hoek in graden: procent en millimeter per meter. */
export function slope(deg) {
  if (!Number.isFinite(deg) || Math.abs(deg) >= 90) return null;
  const t = Math.tan((deg * Math.PI) / 180);
  return { percent: Math.round(t * 1000) / 10, mmPerM: Math.round(t * 1000) };
}
