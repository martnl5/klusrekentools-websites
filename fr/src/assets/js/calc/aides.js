// Indicatieve inschatting MaPrimeRénov' Parcours par geste. Nooit een toekenning.
// Werkt uitsluitend met de dataset van de actieve regio; ontbreekt die, dan geen bedrag.
import { validate } from '../lib/validate.js';
import { dataset } from '../regions/index.js';

export const CATEGORIES = ['tres_modeste', 'modeste', 'intermediaire', 'superieur'];

export function ceilingFor(table, persons) {
  const n = Math.max(1, Math.floor(persons));
  if (n <= 5) return table.base[n - 1];
  return table.base[4] + (n - 5) * table.extra;
}

/**
 * Bepaalt de inkomenscategorie. Vereist huishoudgrootte, locatie (IDF ja/nee) en RFR.
 * @returns {{valid:boolean, category?:string, ceilings?:object, errors?:object, unavailable?:boolean}}
 */
export function incomeCategory(region, raw) {
  const data = dataset(region, 'incomeCeilings');
  if (!data) return { valid: false, unavailable: true };
  const r = validate(raw, {
    persons: { min: 1, max: 20, integer: true },
    rfr: { min: 0, max: 10_000_000 },
    idf: { min: 0, max: 1, integer: true },
  });
  if (!r.valid) return r;
  const { persons, rfr, idf } = r.values;
  const zone = idf ? data.idf : data.horsIdf;
  const ceilings = {
    tres_modeste: ceilingFor(zone.tres_modeste, persons),
    modeste: ceilingFor(zone.modeste, persons),
    intermediaire: ceilingFor(zone.intermediaire, persons),
  };
  let category = 'superieur';
  if (rfr <= ceilings.tres_modeste) category = 'tres_modeste';
  else if (rfr <= ceilings.modeste) category = 'modeste';
  else if (rfr <= ceilings.intermediaire) category = 'intermediaire';
  return { valid: true, category, ceilings, zone: idf ? 'idf' : 'horsIdf' };
}

/**
 * Indicatieve forfait-inschatting voor één geste.
 * raw: persons, rfr, idf, gesture ('pac_air_eau'|'pac_geo'|'pac_air_air'|…), occupancy ('occupant'|'bailleur'|'locataire'|'secondaire'),
 *      dwellingAge (jaren), removeOilTank (0/1, optioneel), rge (0/1), investment (€ TTC, optioneel), previousMpr (€ op 5 jaar, optioneel)
 */
export function estimateMprGeste(region, raw, { today = new Date() } = {}) {
  const data = dataset(region, 'mprParGeste');
  if (!data) return { valid: true, available: false, reasons: ['region'] };
  // Na de geldigheidsdatum geen bedrag tonen zolang de dataset niet opnieuw is gecontroleerd.
  const iso = (today instanceof Date ? today : new Date(today)).toISOString().slice(0, 10);
  if (data.validity?.to && iso > data.validity.to) return { valid: true, available: false, reasons: ['expired'] };
  const cat = incomeCategory(region, raw);
  if (!cat.valid) return cat;
  const r = validate(raw, {
    dwellingAge: { min: 0, max: 1000 },
    removeOilTank: { min: 0, max: 1, integer: true, required: false, default: 0 },
    rge: { min: 0, max: 1, integer: true },
    investment: { min: 0, max: 1_000_000, required: false },
    previousMpr: { min: 0, max: 1_000_000, required: false, default: 0 },
  });
  if (!r.valid) return r;
  const v = r.values;
  const reasons = [];
  const gesture = data.gestures[raw.gesture];
  if (!gesture) reasons.push(data.notEligible[raw.gesture] ? `gesture:${raw.gesture}` : 'gesture:unknown');
  if (!['occupant', 'bailleur'].includes(raw.occupancy)) reasons.push('occupancy');
  if (gesture && v.dwellingAge < gesture.minDwellingAgeYears) {
    const qualifiesForException = v.removeOilTank === 1 && v.dwellingAge > data.oilTankAgeThreshold;
    if (!qualifiesForException) reasons.push('dwellingAge');
  }
  if (data.requiresRge && !v.rge) reasons.push('rge');
  if (cat.category === 'superieur' && !data.superieurEligible) reasons.push('income');
  const remainingCap = Math.max(0, data.cap5YearsEur - v.previousMpr);
  if (remainingCap === 0) reasons.push('cap5y');
  if (reasons.length) {
    return { valid: true, available: true, eligible: false, amount: 0, category: cat.category, ceilings: cat.ceilings, reasons };
  }
  let amount = gesture[cat.category];
  const limits = [];
  if (v.investment !== null && v.investment < amount) { amount = v.investment; limits.push('investment'); }
  if (amount > remainingCap) { amount = remainingCap; limits.push('cap5y'); }
  return {
    valid: true, available: true, eligible: true, amount,
    forfait: gesture[cat.category], expenseCap: gesture.expenseCap,
    category: cat.category, ceilings: cat.ceilings, limits, reasons: [],
  };
}
