// Materiaalberekeningen. Pure functies: geen DOM, geen regionale regels.
// Alle invoer mag als Franse tekst ("2,5") of getal worden aangeleverd.
import { validate } from '../lib/validate.js';
import { ceilCount, round } from '../lib/number.js';

/* ---------------------------------------------------------------- Carrelage */
export const TILE_SPEC = {
  length: { min: 0.1, max: 100 },            // m
  width: { min: 0.1, max: 100 },             // m
  deduction: { min: 0, max: 5000, required: false, default: 0 }, // m²
  tileL: { min: 1, max: 300 },               // cm
  tileW: { min: 1, max: 300 },               // cm
  waste: { min: 0, max: 30 },                // %
  boxM2: { min: 0.01, max: 50, required: false },
  tilesPerBox: { min: 1, max: 500, integer: true, required: false },
  jointMm: { min: 0, max: 20, required: false, default: 3 },
  thicknessMm: { min: 2, max: 40, required: false, default: 8 },
  adhesiveRate: { min: 0, max: 15, required: false },  // kg/m², fiche fabricant
  adhesiveBag: { min: 1, max: 50, required: false, default: 25 },
  groutBag: { min: 0.5, max: 50, required: false, default: 5 },
};

/** Dichtheid voegmortel (kg/dm³) in de gangbare fabrikantformule. Aanname, zie docs. */
export const GROUT_DENSITY = 1.6;

export const DEFAULT_ADHESIVE_RATE = 4; // kg/m², ordre de grandeur pour un peigne de 8 mm ; à remplacer par la fiche produit
export function calcTiles(raw) {
  const r = validate(raw, TILE_SPEC);
  if (!r.valid) return r;
  const v = r.values;
  const area = v.length * v.width;
  const net = area - v.deduction;
  if (net <= 0) return { valid: false, errors: { deduction: { code: 'deductionTooLarge' } } };
  const tileArea = (v.tileL / 100) * (v.tileW / 100);
  const withWaste = net * (1 + v.waste / 100);
  const tilesNet = ceilCount(net / tileArea);
  const tilesTotal = ceilCount(withWaste / tileArea);
  let boxes = null;
  let boxBasis = null;
  if (v.tilesPerBox) { boxes = ceilCount(tilesTotal / v.tilesPerBox); boxBasis = 'pieces'; }
  else if (v.boxM2) { boxes = ceilCount(withWaste / v.boxM2); boxBasis = 'm2'; }
  // Voegmiddel: (A+B)/(A·B) × e × j × ρ, A/B/e/j in mm → kg/m²
  const A = v.tileL * 10, B = v.tileW * 10;
  const groutPerM2 = ((A + B) / (A * B)) * v.thicknessMm * v.jointMm * GROUT_DENSITY;
  const groutKg = groutPerM2 * net;
  const groutBags = groutKg > 0 ? ceilCount(groutKg / v.groutBag) : 0;
  // Zonder opgegeven verbruik: benoemde standaardaanname, zodat resultaat en materialenlijst gelijk zijn.
  const adhesiveEstimated = !v.adhesiveRate;
  const adhesiveRateUsed = v.adhesiveRate || DEFAULT_ADHESIVE_RATE;
  const adhesiveKg = adhesiveRateUsed * net;
  const adhesiveBags = v.adhesiveBag ? ceilCount(adhesiveKg / v.adhesiveBag) : null;
  return {
    valid: true,
    area: round(area, 3), net: round(net, 3), withWaste: round(withWaste, 3),
    tilesPerM2: round(1 / tileArea, 2), tilesNet, tilesTotal, extraTiles: tilesTotal - tilesNet,
    boxes, boxBasis,
    groutPerM2: round(groutPerM2, 3), groutKg: round(groutKg, 2), groutBags,
    adhesiveKg: round(adhesiveKg, 1), adhesiveBags, adhesiveEstimated, adhesiveRateUsed,
    inputs: v,
  };
}

/* ---------------------------------------------------------------- Peinture */
export const PAINT_SPEC = {
  mode: { min: 0, max: 1, integer: true, default: 0 }, // 0 = surface directe, 1 = pièce
  surface: { min: 0.5, max: 5000, required: false },
  roomL: { min: 0.5, max: 50, required: false },
  roomW: { min: 0.5, max: 50, required: false },
  roomH: { min: 1.5, max: 10, required: false },
  ceiling: { min: 0, max: 1, integer: true, default: 0 },
  openings: { min: 0, max: 1000, required: false, default: 0 },
  coats: { min: 1, max: 5, integer: true },
  coverage: { min: 1, max: 30 },             // m²/L par couche (fiche produit)
  reserve: { min: 0, max: 30, default: 10 }, // %
  potL: { min: 0.25, max: 20 },
};

export function calcPaint(raw) {
  const r = validate(raw, PAINT_SPEC);
  if (!r.valid) return r;
  const v = r.values;
  let gross;
  if (v.mode === 1) {
    const errors = {};
    for (const k of ['roomL', 'roomW', 'roomH']) if (v[k] === null) errors[k] = { code: 'required' };
    if (Object.keys(errors).length) return { valid: false, errors };
    gross = 2 * (v.roomL + v.roomW) * v.roomH + (v.ceiling ? v.roomL * v.roomW : 0);
  } else {
    if (v.surface === null) return { valid: false, errors: { surface: { code: 'required' } } };
    gross = v.surface;
  }
  const paintable = gross - v.openings;
  if (paintable <= 0) return { valid: false, errors: { openings: { code: 'deductionTooLarge' } } };
  const litresExact = (paintable * v.coats) / v.coverage;
  const litres = litresExact * (1 + v.reserve / 100);
  const pots = ceilCount(litres / v.potL);
  return {
    valid: true,
    gross: round(gross, 2), paintable: round(paintable, 2), paintedArea: round(paintable * v.coats, 2),
    litresExact: round(litresExact, 2), litres: round(litres, 2), pots,
    bought: round(pots * v.potL, 2), leftover: round(pots * v.potL - litres, 2),
    inputs: v,
  };
}

/* ---------------------------------------------------------------- Béton */
// Indicatief recept "béton courant dosé à 350 kg/m³" (per m³ vers beton):
// 350 kg cement, 680 kg zand 0/4, 1 175 kg grind 5/20, 175 L water. Aanname, zie docs.
export const CONCRETE_MIX_350 = Object.freeze({ cementKg: 350, sandKg: 680, gravelKg: 1175, waterL: 175 });

export const CONCRETE_SPEC = {
  length: { min: 0.05, max: 100 },
  width: { min: 0.05, max: 100 },
  thicknessCm: { min: 1, max: 200 },
  reserve: { min: 0, max: 25, default: 5 },
  cementBag: { min: 1, max: 50, default: 35 },
  readyBagYieldL: { min: 1, max: 100, required: false }, // rendement d'un sac de béton prêt à l'emploi (emballage)
};

export function calcConcrete(raw) {
  const r = validate(raw, CONCRETE_SPEC);
  if (!r.valid) return r;
  const v = r.values;
  const netVolume = v.length * v.width * (v.thicknessCm / 100);
  const volume = netVolume * (1 + v.reserve / 100);
  const m = CONCRETE_MIX_350;
  const cementKg = volume * m.cementKg;
  return {
    valid: true,
    netVolume: round(netVolume, 3), volume: round(volume, 3), litres: round(volume * 1000, 0),
    cementKg: round(cementKg, 0), cementBags: ceilCount(cementKg / v.cementBag),
    sandKg: round(volume * m.sandKg, 0), gravelKg: round(volume * m.gravelKg, 0), waterL: round(volume * m.waterL, 0),
    readyBags: v.readyBagYieldL ? ceilCount((volume * 1000) / v.readyBagYieldL) : null,
    inputs: v,
  };
}

/* ---------------------------------------------------------------- Pavés */
export const PAVER_SPEC = {
  area: { min: 0.1, max: 10000 },
  paverL: { min: 2, max: 120 },     // cm
  paverW: { min: 2, max: 120 },     // cm
  jointMm: { min: 0, max: 30, default: 3 },
  waste: { min: 0, max: 30, default: 5 },
  beddingCm: { min: 0, max: 10, required: false, default: 3 },
  perM2Fiche: { min: 1, max: 500, required: false },   // pavés/m² selon la fiche du fabricant (prioritaire)
};
/** Aangenomen stortgewicht van droog straatzand (t/m³), alleen voor een ordegrootte in tonnen. */
export const SAND_DENSITY_T_M3 = 1.5;

export function calcPavers(raw) {
  const r = validate(raw, PAVER_SPEC);
  if (!r.valid) return r;
  const v = r.values;
  const j = v.jointMm / 1000;
  const cell = (v.paverL / 100 + j) * (v.paverW / 100 + j);
  const perM2 = v.perM2Fiche ?? 1 / cell;
  const net = ceilCount(v.area * perM2);
  const total = ceilCount(v.area * perM2 * (1 + v.waste / 100));
  const beddingM3 = v.area * (v.beddingCm / 100);
  return {
    valid: true, perM2: round(perM2, 2), perM2Source: v.perM2Fiche ? 'fiche' : 'calcul', net, total, extra: total - net,
    beddingM3: round(beddingM3, 3), beddingT: round(beddingM3 * SAND_DENSITY_T_M3, 2),
    inputs: v,
  };
}

/* ---------------------------------------------------------------- Plinthes (gedeelde kern) */
/** Vaste snijmarge voor plinten binnen de parketcalculator (ongewijzigd t.o.v. v1). */
export const FLOOR_PLINTH_WASTE = 10;

/** Kern: netto lengte = bruto − uitgesloten (min. 0); stuks = ⌈netto × (1 + snijverlies) / handelslengte⌉. */
export function plinthCore({ gross, excluded = 0, waste, pieceLength }) {
  const net = Math.max(0, gross - excluded);
  const withWaste = net * (1 + waste / 100);
  const pieces = net > 0 ? ceilCount(withWaste / pieceLength) : 0;
  return { net, withWaste, pieces, bought: pieces * pieceLength };
}

/* ---------------------------------------------------------------- Parquet / stratifié */
export const FLOOR_SPEC = {
  length: { min: 0.3, max: 100 },
  width: { min: 0.3, max: 100 },
  waste: { min: 0, max: 30 },
  packM2: { min: 0.1, max: 10 },
  underlayRollM2: { min: 1, max: 200, required: false },
  perimeter: { min: 0, max: 500, required: false },
  doors: { min: 0, max: 50, required: false, default: 0 },
  plinthLength: { min: 0.5, max: 6, required: false, default: 2.4 },
};

export function calcFloor(raw) {
  const r = validate(raw, FLOOR_SPEC);
  if (!r.valid) return r;
  const v = r.values;
  const area = v.length * v.width;
  const withWaste = area * (1 + v.waste / 100);
  const packs = ceilCount(withWaste / v.packM2);
  const perimeter = v.perimeter ?? 2 * (v.length + v.width);
  const pl = plinthCore({ gross: perimeter, excluded: v.doors, waste: FLOOR_PLINTH_WASTE, pieceLength: v.plinthLength });
  const plinthRun = pl.net;
  const plinths = pl.pieces;
  return {
    valid: true,
    area: round(area, 2), withWaste: round(withWaste, 2), packs, boughtM2: round(packs * v.packM2, 2),
    underlayRolls: v.underlayRollM2 ? ceilCount(area / v.underlayRollM2) : null,
    perimeter: round(perimeter, 2), plinthRun: round(plinthRun, 2), plinths,
    inputs: v,
  };
}

/* ---------------------------------------------------------------- Parpaings / briques */
export const BLOCK_PRESETS = Object.freeze({
  parpaing20: { l: 50, h: 20, d: 20, joint: 1 },
  parpaing15: { l: 50, h: 20, d: 15, joint: 1 },
  parpaing10: { l: 50, h: 20, d: 10, joint: 1 },
  briquePleine: { l: 22, h: 5.5, d: 10.5, joint: 1 },
});

export const MASONRY_SPEC = {
  wallL: { min: 0.1, max: 200 },
  wallH: { min: 0.1, max: 20 },
  openings: { min: 0, max: 2000, required: false, default: 0 },
  blockL: { min: 5, max: 100 },
  blockH: { min: 2, max: 50 },
  blockD: { min: 5, max: 50 },
  jointCm: { min: 0, max: 3 },
  waste: { min: 0, max: 25, default: 5 },
  mortarBagYieldL: { min: 1, max: 60, required: false },
};

export function calcMasonry(raw) {
  const r = validate(raw, MASONRY_SPEC);
  if (!r.valid) return r;
  const v = r.values;
  const gross = v.wallL * v.wallH;
  const net = gross - v.openings;
  if (net <= 0) return { valid: false, errors: { openings: { code: 'deductionTooLarge' } } };
  const j = v.jointCm / 100;
  const cell = (v.blockL / 100 + j) * (v.blockH / 100 + j);
  const perM2 = 1 / cell;
  const blocksNet = ceilCount(net * perM2);
  const blocks = ceilCount(net * perM2 * (1 + v.waste / 100));
  const faceShare = ((v.blockL / 100) * (v.blockH / 100)) / cell; // aandeel steen in het geveloppervlak
  const mortarL = net * (1 - faceShare) * (v.blockD / 100) * 1000 * (1 + v.waste / 100);
  return {
    valid: true,
    gross: round(gross, 2), net: round(net, 2), perM2: round(perM2, 2), blocksNet, blocks,
    mortarL: round(mortarL, 0),
    mortarBags: v.mortarBagYieldL ? ceilCount(mortarL / v.mortarBagYieldL) : null,
    inputs: v,
  };
}

/* ---------------------------------------------------------------- Plinthes (zelfstandig) */
export const PLINTH_SPEC = {
  perimeter: { min: 0.1, max: 2000, required: false },  // m, modus omtrek
  excluded: { min: 0, max: 2000, required: false, default: 0 },
  waste: { min: 0, max: 30, default: 10 },
  pieceLength: { min: 0.1, max: 6 },
  price: { min: 0, max: 10000, required: false },
};
const MAX_ROWS = 20;

/** Leest herhaalde rijen (wallL_0, wallL_1, … of een array) uit ruwe invoer. */
export function readRows(raw, prefix) {
  if (Array.isArray(raw[prefix])) return raw[prefix];
  const rows = [];
  for (let i = 0; i < MAX_ROWS; i++) if (`${prefix}_${i}` in raw) rows.push({ i, value: raw[`${prefix}_${i}`] });
  return rows;
}

/**
 * Plinten zonder parketbestelling. raw.mode: 'perimeter' (één omtrek) of 'walls' (wallL_0…wallL_n).
 */
export function calcPlinths(raw) {
  const r = validate(raw, PLINTH_SPEC);
  const errors = { ...(r.errors || {}) };
  let gross = null;
  let wallCount = 0;
  if (raw.mode === 'walls') {
    let sum = 0;
    for (const row of readRows(raw, 'wallL')) {
      const key = row.i !== undefined ? `wallL_${row.i}` : `wallL_${wallCount}`;
      const val = row.value !== undefined ? row.value : row;
      const one = validate({ v: val }, { v: { min: 0.05, max: 200 } });
      if (!one.valid) errors[key] = one.errors.v; else { sum += one.values.v; wallCount++; }
    }
    if (!wallCount && !Object.keys(errors).some(k => k.startsWith('wallL_'))) errors.wallL_0 = { code: 'required' };
    gross = sum;
  } else {
    if (r.values?.perimeter == null && !errors.perimeter) errors.perimeter = { code: 'required' };
    gross = r.values?.perimeter ?? null;
  }
  if (Object.keys(errors).length) return { valid: false, errors };
  const v = r.values;
  if (v.excluded >= gross) return { valid: false, errors: { excluded: { code: 'deductionTooLarge' } } };
  const core = plinthCore({ gross, excluded: v.excluded, waste: v.waste, pieceLength: v.pieceLength });
  return {
    valid: true, gross: round(gross, 2), wallCount, net: round(core.net, 2), withWaste: round(core.withWaste, 2),
    pieces: core.pieces, bought: round(core.bought, 2), leftover: round(core.bought - core.withWaste, 2),
    cost: v.price === null ? null : round(core.pieces * v.price, 2), inputs: v,
  };
}

/* ---------------------------------------------------------------- Papier peint */
export const WALLPAPER_SPEC = {
  rollWidth: { min: 0.3, max: 1.6 },            // m
  rollLength: { min: 1, max: 50 },               // m
  trimCm: { min: 0, max: 30, default: 10 },      // marge de coupe totale par lé (haut + bas)
  repeatCm: { min: 1, max: 150, required: false },
  offsetCm: { min: 0.5, max: 150, required: false },
  reserve: { min: 0, max: 50, default: 0 },      // % sur le nombre de rouleaux
  price: { min: 0, max: 10000, required: false },
  openings: { min: 0, max: 5000, required: false, default: 0 }, // m², information uniquement
};
export const PATTERNS = ['none', 'straight', 'offset'];
const mm = v => Math.round(v * 1000);
const mod = (a, n) => ((a % n) + n) % n;

/**
 * Behang op basis van banen (lés) en rollen.
 * - banen per wand = ⌈wandbreedte / rolbreedte⌉ (openingen verminderen het aantal banen niet);
 * - knippenlengte c = hoogte + snijmarge;
 * - verbruik per baan op de rol: geen patroon → c; recht → ⌈c / R⌉ × R; verspringend met verspringing D →
 *   c + ((D − c) mod R), zodat elke volgende baan precies D verschoven begint;
 * - per rol gaat bij een patroon eerst maximaal één rapport verloren om het motief te vinden (voorzichtige aanname);
 * - banen worden in hangvolgorde uit de rollen geknipt; de laatste baan van een rol verbruikt alleen c.
 */
export function calcWallpaper(raw) {
  const r = validate(raw, WALLPAPER_SPEC);
  const errors = { ...(r.errors || {}) };
  const pattern = PATTERNS.includes(raw.pattern) ? raw.pattern : 'none';
  const walls = [];
  const rows = Array.isArray(raw.walls) ? raw.walls.map((w, i) => ({ i, w: w.width, h: w.height }))
    : readRows(raw, 'wallW').map(row => ({ i: row.i, w: row.value, h: raw[`wallH_${row.i}`] }));
  for (const row of rows) {
    const one = validate({ w: row.w, h: row.h }, { w: { min: 0.1, max: 30 }, h: { min: 0.3, max: 6 } });
    if (!one.valid) {
      if (one.errors.w) errors[`wallW_${row.i}`] = one.errors.w;
      if (one.errors.h) errors[`wallH_${row.i}`] = one.errors.h;
    } else walls.push({ i: row.i, width: one.values.w, height: one.values.h });
  }
  if (!rows.length) errors.wallW_0 = { code: 'required' };
  const v = r.values || {};
  if (pattern !== 'none' && v.repeatCm == null && !errors.repeatCm) errors.repeatCm = { code: 'required' };
  if (pattern === 'offset' && v.repeatCm != null && v.offsetCm != null && v.offsetCm >= v.repeatCm) errors.offsetCm = { code: 'offsetTooLarge' };
  if (Object.keys(errors).length) return { valid: false, errors };

  const grossWallArea = walls.reduce((a, w) => a + w.width * w.height, 0);
  if (v.openings > 0 && v.openings >= grossWallArea) return { valid: false, errors: { openings: { code: 'deductionTooLarge' } } };

  const W = mm(v.rollWidth), L = mm(v.rollLength), T = Math.round(v.trimCm * 10);
  const R = pattern === 'none' ? 0 : Math.round(v.repeatCm * 10);
  const D = pattern === 'offset' ? Math.round((v.offsetCm ?? v.repeatCm / 2) * 10) : 0;
  const startLoss = R;                     // max. één rapport per rol om het motief te vinden
  const usable = L - startLoss;
  const step = c => (R ? c + mod(D - c, R) : c);

  const strips = [];
  const perWall = walls.map(w => {
    const n = Math.ceil(mm(w.width) / W - 1e-9);
    const c = mm(w.height) + T;
    for (let k = 0; k < n; k++) strips.push(c);
    return { ...w, strips: n, cutLength: c / 1000, step: step(c) / 1000 };
  });
  const cMax = Math.max(...strips);
  if (cMax > usable) {
    return { valid: false, errors: { rollLength: { code: 'stripTooLong' } }, cutLength: cMax / 1000, usableRoll: usable / 1000 };
  }
  // In hangvolgorde knippen
  let rollsBase = 0, remaining = -1;
  for (const c of strips) {
    if (remaining < c) { rollsBase++; remaining = usable; }
    remaining -= step(c);
  }
  const rolls = Math.ceil(rollsBase * (1 + v.reserve / 100) - 1e-9);
  const stripsPerRoll = Math.floor((usable - cMax) / step(cMax)) + 1;
  const wallArea = walls.reduce((a, w) => a + w.width * w.height, 0);
  const purchaseArea = rolls * v.rollWidth * v.rollLength;
  return {
    valid: true, pattern, walls: perWall,
    strips: strips.length, cutLength: cMax / 1000, stepLength: step(cMax) / 1000, stripsPerRoll,
    startLoss: startLoss / 1000, rollsBase, rolls, reserveRolls: rolls - rollsBase,
    wallArea: round(wallArea, 2), netArea: round(Math.max(0, wallArea - v.openings), 2),
    purchaseArea: round(purchaseArea, 2), cost: v.price == null ? null : round(rolls * v.price, 2),
    offsetUsed: pattern === 'offset' ? D / 10 : null, inputs: v,
  };
}
