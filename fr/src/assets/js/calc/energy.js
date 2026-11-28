// Energieberekeningen. Pure functies; regionale prijzen komen als invoer binnen (standaardwaarden uit de regio-dataset).
import { validate } from '../lib/validate.js';
import { round } from '../lib/number.js';

/* ================================================================ Pompe à chaleur — vermogen */
// Coëfficiënt G (W/m³·K): globale warmteverliescoëfficiënt per m³. Indicatieve ordegroottes, géén norm.
export const G_PRESETS = Object.freeze({
  recent: 0.65,     // très bien isolé (construction récente, BBC…)
  bonne: 0.9,       // isolation complète, rénovée
  moyenne: 1.2,     // isolation partielle / années 1980–2000
  faible: 1.6,      // peu isolé
  nulle: 2.0,       // non isolé (avant 1975 sans travaux)
});

export const HP_SIZE_SPEC = {
  surface: { min: 10, max: 1000 },
  height: { min: 2, max: 6, default: 2.5 },
  g: { min: 0.3, max: 3 },
  tBase: { min: -25, max: 5 },
  tIn: { min: 16, max: 22, default: 19 },
};

export function heatPumpSizing(raw) {
  const r = validate(raw, HP_SIZE_SPEC);
  if (!r.valid) return r;
  const v = r.values;
  const volume = v.surface * v.height;
  const dT = v.tIn - v.tBase;
  const kw = (v.g * volume * dT) / 1000;
  return {
    valid: true, volume: round(volume, 1), deltaT: dT,
    kw: round(kw, 1), low: round(kw * 0.85, 1), high: round(kw * 1.15, 1),
    inputs: v,
  };
}

/* ================================================================ Pompe à chaleur — exploitatie */
// Omrekening fioul: 1 L ≈ 10 kWh (PCI). Aanname; zie docs.
export const FIOUL_KWH_PER_L = 10;

export const HP_ECO_SPEC = {
  consumption: { min: 1, max: 200000 },         // kWh/an (gaz, élec) ou L/an (fioul)
  unitPrice: { min: 0.001, max: 5 },            // €/kWh ou €/L
  efficiency: { min: 0.3, max: 1.1 },           // rendement saisonnier actuel
  scop: { min: 1.5, max: 6 },
  elecPrice: { min: 0.01, max: 2 },
  maintOld: { min: 0, max: 5000, required: false, default: 0 },
  maintNew: { min: 0, max: 5000, required: false, default: 0 },
  investment: { min: 0, max: 200000, required: false },
  aid: { min: 0, max: 200000, required: false, default: 0 },
};

/**
 * @param raw.energy 'gaz' | 'fioul' | 'elec'
 */
export function heatPumpEconomics(raw) {
  const r = validate(raw, HP_ECO_SPEC);
  if (!r.valid) return r;
  const v = r.values;
  if (!['gaz', 'fioul', 'elec'].includes(raw.energy)) return { valid: false, errors: { energy: { code: 'required' } } };
  const finalKWh = raw.energy === 'fioul' ? v.consumption * FIOUL_KWH_PER_L : v.consumption;
  const usefulHeat = finalKWh * v.efficiency;
  const hpKWh = usefulHeat / v.scop;
  const costOld = v.consumption * v.unitPrice + v.maintOld;
  const costNew = hpKWh * v.elecPrice + v.maintNew;
  const saving = costOld - costNew;
  const aid = v.investment === null ? 0 : Math.min(v.aid, v.investment);
  const netInvestment = v.investment === null ? null : v.investment - aid;
  let payback = null;
  let paybackReason = null;
  if (netInvestment === null) paybackReason = 'noInvestment';
  else if (saving <= 0) paybackReason = 'noSaving';
  else payback = round(netInvestment / saving, 1);
  return {
    valid: true,
    finalKWh: round(finalKWh, 0), usefulHeat: round(usefulHeat, 0), hpKWh: round(hpKWh, 0),
    costOld: round(costOld, 0), costNew: round(costNew, 0), saving: round(saving, 0),
    netInvestment: netInvestment === null ? null : round(netInvestment, 0), aidApplied: round(aid, 0),
    payback, paybackReason,
    inputs: v,
  };
}

/* ================================================================ Panneaux solaires */
export const SOLAR_SPEC = {
  kwc: { min: 0.3, max: 36 },
  yield: { min: 500, max: 1800 },               // kWh/kWc/an
  selfShare: { min: 0, max: 100 },              // % de la production consommée sur place
  consumption: { min: 100, max: 100000 },       // kWh/an du foyer
  elecPrice: { min: 0.01, max: 2 },
  feedIn: { min: 0, max: 1 },                   // €/kWh
  capPerKWc: { min: 0, max: 5000, required: false, default: 1600 },
  maintenance: { min: 0, max: 5000, required: false, default: 0 },
  investment: { min: 0, max: 200000, required: false },
};

export function solar(raw) {
  const r = validate(raw, SOLAR_SPEC);
  if (!r.valid) return r;
  const v = r.values;
  const production = v.kwc * v.yield;
  const selfConsumed = Math.min(production * (v.selfShare / 100), v.consumption);
  const surplus = production - selfConsumed;
  const paidSurplus = Math.min(surplus, v.capPerKWc * v.kwc);
  const avoided = selfConsumed * v.elecPrice;
  const sales = paidSurplus * v.feedIn;
  const net = avoided + sales - v.maintenance;
  let payback = null;
  let paybackReason = null;
  if (v.investment === null) paybackReason = 'noInvestment';
  else if (net <= 0) paybackReason = 'noSaving';
  else payback = round(v.investment / net, 1);
  return {
    valid: true,
    production: round(production, 0), selfConsumed: round(selfConsumed, 0), surplus: round(surplus, 0),
    paidSurplus: round(paidSurplus, 0), unpaidSurplus: round(surplus - paidSurplus, 0),
    coverage: round(selfConsumed / v.consumption, 3), selfRate: round(production > 0 ? selfConsumed / production : 0, 3),
    avoided: round(avoided, 0), sales: round(sales, 0), net: round(net, 0),
    payback, paybackReason, inputs: v,
  };
}

/* ================================================================ Isolation */
// Superficiële warmteovergangsweerstanden (m²·K/W), conventionele waarden (NF EN ISO 6946), vereenvoudigd.
export const SURFACE_R = Object.freeze({
  murs: { rsi: 0.13, rse: 0.04 },
  rampants: { rsi: 0.10, rse: 0.04 },
  comblesPerdus: { rsi: 0.10, rse: 0.10 },
  plancherBas: { rsi: 0.17, rse: 0.17 },
});

export const INSULATION_SPEC = {
  area: { min: 0.5, max: 5000 },
  lambda: { min: 0.015, max: 0.1 },             // W/m·K (fiche produit)
  thicknessCm: { min: 1, max: 60 },
  rExisting: { min: 0, max: 10, required: false, default: 0 },
  waste: { min: 0, max: 20, default: 5 },
  packM2: { min: 0.1, max: 100, required: false },
  dju: { min: 0, max: 5000, required: false },
  efficiency: { min: 0.3, max: 6, required: false },  // rendement chauffage (PAC : SCOP)
  energyPrice: { min: 0.001, max: 5, required: false },
};

export function insulation(raw, thresholds = null) {
  const r = validate(raw, INSULATION_SPEC);
  if (!r.valid) return r;
  const v = r.values;
  const surf = SURFACE_R[raw.part];
  if (!surf) return { valid: false, errors: { part: { code: 'required' } } };
  const rNew = (v.thicknessCm / 100) / v.lambda;
  const rBefore = surf.rsi + v.rExisting + surf.rse;
  const rAfter = rBefore + rNew;
  const uBefore = 1 / rBefore;
  const uAfter = 1 / rAfter;
  const deltaU = uBefore - uAfter;
  const lossBeforeW = uBefore * v.area;     // W/K
  const lossAfterW = uAfter * v.area;
  const threshold = thresholds?.R?.[raw.part] ?? null;
  const out = {
    valid: true,
    rNew: round(rNew, 2), rBefore: round(rBefore, 2), rAfter: round(rAfter, 2),
    uBefore: round(uBefore, 3), uAfter: round(uAfter, 3), deltaU: round(deltaU, 3),
    lossBefore: round(lossBeforeW, 1), lossAfter: round(lossAfterW, 1),
    threshold, meetsThreshold: threshold === null ? null : rNew >= threshold - 1e-9,
    // Minimumdikte: omhoog naar hele millimeters, zodat de getoonde dikte de R-grens haalt.
    thicknessForThreshold: threshold === null ? null : Math.ceil(threshold * v.lambda * 1000 - 1e-9) / 10,
    packs: v.packM2 ? Math.ceil((v.area * (1 + v.waste / 100)) / v.packM2 - 1e-9) : null,
    savingKWh: null, savingEur: null, savingReason: null, inputs: v,
  };
  if (v.dju === null) out.savingReason = 'noDju';
  else {
    const usefulKWh = (deltaU * v.area * v.dju * 24) / 1000;
    out.usefulKWh = round(usefulKWh, 0);
    if (v.efficiency === null || v.energyPrice === null) out.savingReason = 'noPrice';
    else {
      out.savingKWh = round(usefulKWh / v.efficiency, 0);
      out.savingEur = round((usefulKWh / v.efficiency) * v.energyPrice, 0);
    }
  }
  return out;
}

/* ================================================================ Vitrage (fenêtres) */
// Typische Uw-waarden (W/m²·K) per type raam — vervang door de Uw uit het bestek of de fabrikantgegevens.
export const UW_PRESETS = Object.freeze({
  simple: 5.0,
  doubleAncien: 2.9,
  doubleRecent: 1.4,
  triple: 0.9,
});

export const GLAZING_SPEC = {
  area: { min: 0.1, max: 1000 },
  uwBefore: { min: 0.5, max: 7 },
  uwAfter: { min: 0.5, max: 7 },
  sw: { min: 0, max: 1, required: false },
  dju: { min: 0, max: 5000, required: false },
  efficiency: { min: 0.3, max: 6, required: false },
  energyPrice: { min: 0.001, max: 5, required: false },
};

export function glazing(raw, thresholds = null) {
  const r = validate(raw, GLAZING_SPEC);
  if (!r.valid) return r;
  const v = r.values;
  const deltaU = v.uwBefore - v.uwAfter;
  let meets = null;
  if (thresholds?.windows && v.sw !== null) {
    meets = thresholds.windows.some(t => v.uwAfter <= t.uwMax + 1e-9 && v.sw >= t.swMin - 1e-9);
  }
  const out = {
    valid: true, deltaU: round(deltaU, 2),
    lossBefore: round(v.uwBefore * v.area, 1), lossAfter: round(v.uwAfter * v.area, 1),
    meetsThreshold: meets, savingKWh: null, savingEur: null, savingReason: null, inputs: v,
  };
  if (deltaU <= 0) { out.savingReason = 'noImprovement'; return out; }
  if (v.dju === null) { out.savingReason = 'noDju'; return out; }
  const usefulKWh = (deltaU * v.area * v.dju * 24) / 1000;
  out.usefulKWh = round(usefulKWh, 0);
  if (v.efficiency === null || v.energyPrice === null) { out.savingReason = 'noPrice'; return out; }
  out.savingKWh = round(usefulKWh / v.efficiency, 0);
  out.savingEur = round((usefulKWh / v.efficiency) * v.energyPrice, 0);
  return out;
}
