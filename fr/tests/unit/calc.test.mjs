import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFrNumber, createFormatter } from '../../src/assets/js/lib/number.js';
import { calcTiles, calcPaint, calcConcrete, calcPavers, calcFloor, calcMasonry } from '../../src/assets/js/calc/materials.js';
import { heatPumpSizing, heatPumpEconomics, solar, insulation, glazing } from '../../src/assets/js/calc/energy.js';
import { incomeCategory, estimateMprGeste } from '../../src/assets/js/calc/aides.js';
import { getRegion, REGIONS } from '../../src/assets/js/regions/index.js';
import { classifyDeviation, measureOrientation, slope } from '../../src/assets/js/calc/level.js';

const FR = getRegion('fr-FR');
const mpr = (region, raw) => estimateMprGeste(region, raw, { today: '2026-11-18' }); // vaste datum: tests blijven tijdsonafhankelijk
const BE = REGIONS['fr-BE'];

test('isolatie: aanbevolen minimumdikte haalt de R-grens, ook na afronden op millimeters', () => {
  for (const [part, threshold] of Object.entries(FR.datasets.ceeThresholds.R)) {
    for (const lambda of [0.022, 0.031, 0.032, 0.035, 0.038, 0.04, 0.045]) {
      const result = insulation({ part, area: '40', lambda, thicknessCm: '12', waste: '5' }, FR.datasets.ceeThresholds);
      assert.equal(result.valid, true);
      const suggestedR = result.thicknessForThreshold / 100 / lambda;
      assert.ok(suggestedR >= threshold - 1e-9, `${part}, lambda=${lambda}: ${suggestedR} < ${threshold}`);
      assert.ok((result.thicknessForThreshold - .1) / 100 / lambda < threshold - 1e-9, 'geen onnodige extra millimeter');
    }
  }
});

/* ---------- invoer ---------- */
test('parseFrNumber: Franse notatie', () => {
  assert.equal(parseFrNumber('2,5'), 2.5);
  assert.equal(parseFrNumber('2.5'), 2.5);
  assert.equal(parseFrNumber('1 234,5'), 1234.5);
  assert.equal(parseFrNumber('1 234,5'), 1234.5);
  assert.equal(parseFrNumber('1 000'), 1000);
  assert.equal(parseFrNumber('1.234.567'), 1234567);
  assert.equal(parseFrNumber('1.234,5'), 1234.5);
  assert.equal(parseFrNumber('−3'), -3);
  assert.equal(parseFrNumber(''), null);
  assert.equal(parseFrNumber('   '), null);
  assert.ok(Number.isNaN(parseFrNumber('abc')));
  assert.ok(Number.isNaN(parseFrNumber('1,2,3')));
  assert.ok(Number.isNaN(parseFrNumber('12a')));
});

test('formatter: Intl fr-FR', () => {
  const f = createFormatter('fr-FR');
  assert.equal(f.dec(1234.5).replace(/\s/g, ' '), '1 234,5');
  assert.match(f.money(1500), /1\s500\s€/);
});

/* ---------- carrelage ---------- */
test('carrelage: normaal geval', () => {
  const r = calcTiles({ length: '4', width: '3', tileL: '30', tileW: '30', waste: '10', boxM2: '1,44', jointMm: '3', thicknessMm: '8' });
  assert.equal(r.valid, true);
  assert.equal(r.net, 12);
  assert.equal(r.tilesNet, 134);                 // 12 / 0,09 = 133,3 → 134
  assert.equal(r.tilesTotal, 147);               // 13,2 / 0,09 = 146,7 → 147
  assert.equal(r.boxes, 10);                     // 13,2 / 1,44 = 9,17 → 10
  assert.equal(r.groutPerM2, 0.256);             // (600/90000)·8·3·1,6
  assert.equal(r.groutBags, 1);
});
test('carrelage: stuks per doos heeft voorrang; aftrek te groot; ongeldige invoer', () => {
  const r = calcTiles({ length: 2, width: 2, tileL: 60, tileW: 60, waste: 10, tilesPerBox: 4, boxM2: 1.44 });
  assert.equal(r.tilesTotal, 13); assert.equal(r.boxes, 4); assert.equal(r.boxBasis, 'pieces');
  assert.equal(calcTiles({ length: 2, width: 2, deduction: 4, tileL: 30, tileW: 30, waste: 10 }).errors.deduction.code, 'deductionTooLarge');
  const bad = calcTiles({ length: '-1', width: 'x', tileL: 30, tileW: 30, waste: 10 });
  assert.equal(bad.valid, false); assert.equal(bad.errors.length.code, 'min'); assert.equal(bad.errors.width.code, 'nan');
  assert.equal(calcTiles({ length: 2, width: 2, tileL: 30, tileW: 30, waste: 50 }).errors.waste.code, 'max');
});
test('carrelage: exacte veelvouden worden niet extra naar boven afgerond', () => {
  const r = calcTiles({ length: 3, width: 3, tileL: 30, tileW: 30, waste: 0 });
  assert.equal(r.tilesTotal, 100);
});

/* ---------- peinture ---------- */
test('peinture: oppervlak en pièce', () => {
  const r = calcPaint({ mode: 0, surface: '40', openings: '4', coats: 2, coverage: 10, reserve: 10, potL: 2.5 });
  assert.equal(r.paintable, 36); assert.equal(r.litresExact, 7.2); assert.equal(r.litres, 7.92); assert.equal(r.pots, 4);
  const p = calcPaint({ mode: 1, roomL: 4, roomW: 3, roomH: 2.5, ceiling: 1, coats: 2, coverage: 10, reserve: 0, potL: 10 });
  assert.equal(p.gross, 47); assert.equal(p.pots, 1);
  assert.equal(calcPaint({ mode: 1, roomL: 4, coats: 2, coverage: 10, potL: 1 }).valid, false);
  assert.equal(calcPaint({ mode: 0, surface: 10, openings: 12, coats: 2, coverage: 10, potL: 1 }).errors.openings.code, 'deductionTooLarge');
  assert.equal(calcPaint({ mode: 0, surface: 10, coats: '1,5', coverage: 10, potL: 1 }).errors.coats.code, 'integer');
});

/* ---------- béton ---------- */
test('béton: volume, cement, zakken', () => {
  const r = calcConcrete({ length: 4, width: 3, thicknessCm: 10, reserve: 5, cementBag: 35 });
  assert.equal(r.netVolume, 1.2); assert.equal(r.volume, 1.26);
  assert.equal(r.cementKg, 441); assert.equal(r.cementBags, 13);
  assert.equal(r.sandKg, 857); assert.equal(r.gravelKg, 1481); assert.equal(r.waterL, 221);
  assert.equal(r.readyBags, null);
  assert.equal(calcConcrete({ length: 1, width: 1, thicknessCm: 10, reserve: 0, readyBagYieldL: 17 }).readyBags, 6);
});

/* ---------- pavés ---------- */
test('pavés: stuks per m² met voeg', () => {
  const r = calcPavers({ area: 20, paverL: 20, paverW: 10, jointMm: 3, waste: 5, beddingCm: 3 });
  assert.equal(r.perM2, 47.83); assert.equal(r.net, 957); assert.equal(r.total, 1005);
  assert.equal(r.beddingM3, 0.6); assert.equal(r.beddingT, 0.9);
  const zero = calcPavers({ area: 1, paverL: 10, paverW: 10, jointMm: 0, waste: 0 });
  assert.equal(zero.total, 100);
});

/* ---------- parquet ---------- */
test('parquet: pakken, ondervloer, plinten', () => {
  const r = calcFloor({ length: 5, width: 4, waste: 10, packM2: 2.22, underlayRollM2: 15, doors: 0.9, plinthLength: 2.4 });
  assert.equal(r.area, 20); assert.equal(r.packs, 10); assert.equal(r.underlayRolls, 2);
  assert.equal(r.perimeter, 18); assert.equal(r.plinths, 8);  // (18 − 0,9) × 1,1 / 2,4 = 7,84 → 8
});

/* ---------- maçonnerie ---------- */
test('parpaings: ~9,34 par m² et mortier', () => {
  const r = calcMasonry({ wallL: 10, wallH: 2, blockL: 50, blockH: 20, blockD: 20, jointCm: 1, waste: 5 });
  assert.equal(r.perM2, 9.34); assert.equal(r.blocksNet, 187); assert.equal(r.blocks, 197);
  assert.ok(r.mortarL > 250 && r.mortarL < 300, String(r.mortarL));
  assert.equal(r.mortarBags, null);
  assert.equal(calcMasonry({ wallL: 2, wallH: 2, openings: 5, blockL: 50, blockH: 20, blockD: 20, jointCm: 1 }).errors.openings.code, 'deductionTooLarge');
});

/* ---------- PAC ---------- */
test('PAC dimensionering: grove indicatie', () => {
  const r = heatPumpSizing({ surface: 100, height: 2.5, g: 1.2, tBase: -7, tIn: 19 });
  assert.equal(r.kw, 7.8); assert.equal(r.low, 6.6); assert.equal(r.high, 9);
  assert.equal(heatPumpSizing({ surface: 5, height: 2.5, g: 1, tBase: -7 }).errors.surface.code, 'min');
});
test('PAC exploitatie: besparing en terugverdientijd', () => {
  const r = heatPumpEconomics({ energy: 'gaz', consumption: 15000, unitPrice: 0.12, efficiency: 0.85, scop: 3, elecPrice: 0.2, maintOld: 150, maintNew: 200, investment: 14000, aid: 4000 });
  assert.equal(r.usefulHeat, 12750); assert.equal(r.hpKWh, 4250);
  assert.equal(r.costOld, 1950); assert.equal(r.costNew, 1050); assert.equal(r.saving, 900);
  assert.equal(r.netInvestment, 10000); assert.equal(r.payback, 11.1);
});
test('PAC exploitatie: geen terugverdientijd bij nul/negatieve besparing of zonder investering', () => {
  const neg = heatPumpEconomics({ energy: 'elec', consumption: 3000, unitPrice: 0.1, efficiency: 1, scop: 1.5, elecPrice: 0.3, investment: 10000 });
  assert.ok(neg.saving <= 0); assert.equal(neg.payback, null); assert.equal(neg.paybackReason, 'noSaving');
  const noInv = heatPumpEconomics({ energy: 'fioul', consumption: 2000, unitPrice: 1.2, efficiency: 0.8, scop: 3, elecPrice: 0.2 });
  assert.equal(noInv.finalKWh, 20000); assert.equal(noInv.payback, null); assert.equal(noInv.paybackReason, 'noInvestment');
  assert.equal(heatPumpEconomics({ energy: 'bois', consumption: 1, unitPrice: 1, efficiency: 1, scop: 3, elecPrice: 0.2 }).valid, false);
  // steun groter dan investering wordt begrensd
  assert.equal(heatPumpEconomics({ energy: 'gaz', consumption: 15000, unitPrice: 0.12, efficiency: 0.85, scop: 3, elecPrice: 0.2, investment: 3000, aid: 5000 }).netInvestment, 0);
});

/* ---------- MaPrimeRénov' ---------- */
test('inkomenscategorie: grenzen en extra personen', () => {
  assert.equal(incomeCategory(FR, { persons: 1, rfr: 17363, idf: 0 }).category, 'tres_modeste');
  assert.equal(incomeCategory(FR, { persons: 1, rfr: 17364, idf: 0 }).category, 'modeste');
  assert.equal(incomeCategory(FR, { persons: 4, rfr: 64550, idf: 0 }).category, 'intermediaire');
  assert.equal(incomeCategory(FR, { persons: 4, rfr: 64551, idf: 0 }).category, 'superieur');
  assert.equal(incomeCategory(FR, { persons: 2, rfr: 35270, idf: 1 }).category, 'tres_modeste');
  const seven = incomeCategory(FR, { persons: 7, rfr: 0, idf: 1 });
  assert.equal(seven.ceilings.tres_modeste, 56580 + 2 * 7116);
  assert.equal(incomeCategory(FR, { persons: '2,5', rfr: 1, idf: 0 }).valid, false);
});
test('MPR par geste: PAC air/eau', () => {
  const base = { persons: 2, rfr: 30000, idf: 0, gesture: 'pac_air_eau', occupancy: 'occupant', dwellingAge: 30, rge: 1 };
  const r = mpr(FR, base);
  assert.equal(r.category, 'modeste'); assert.equal(r.eligible, true); assert.equal(r.amount, 4000);
  assert.equal(mpr(FR, { ...base, gesture: 'pac_geo', rfr: 20000 }).amount, 11000);
  assert.equal(mpr(FR, { ...base, investment: 2500 }).amount, 2500);
  assert.equal(mpr(FR, { ...base, previousMpr: 17000 }).amount, 3000);
});
test('MPR par geste: uitsluitingen', () => {
  const base = { persons: 2, rfr: 30000, idf: 0, gesture: 'pac_air_eau', occupancy: 'occupant', dwellingAge: 30, rge: 1 };
  assert.deepEqual(mpr(FR, { ...base, gesture: 'pac_air_air' }).reasons, ['gesture:pac_air_air']);
  assert.ok(mpr(FR, { ...base, occupancy: 'locataire' }).reasons.includes('occupancy'));
  assert.ok(mpr(FR, { ...base, dwellingAge: 1 }).reasons.includes('dwellingAge'));
  assert.ok(mpr(FR, { ...base, rge: 0 }).reasons.includes('rge'));
  assert.ok(mpr(FR, { ...base, rfr: 200000 }).reasons.includes('income'));
  assert.ok(mpr(FR, { ...base, previousMpr: 20000 }).reasons.includes('cap5y'));
});
test('MPR par geste: dépose de cuve à fioul et seuils d’âge du logement', () => {
  const base = { persons: 2, rfr: 30000, idf: 0, gesture: 'pac_air_eau', occupancy: 'occupant', rge: 1 };
  assert.deepEqual(mpr(FR, { ...base, dwellingAge: 14 }).reasons, ['dwellingAge']);
  assert.deepEqual(mpr(FR, { ...base, dwellingAge: 2, removeOilTank: 1 }).reasons, ['dwellingAge']);
  assert.equal(mpr(FR, { ...base, dwellingAge: 2.1, removeOilTank: 1 }).amount, 4000);
  assert.equal(mpr(FR, { ...base, dwellingAge: 15 }).amount, 4000);
});
test('fr-BE: geen Franse regelingen', () => {
  assert.equal(BE.active, false);
  assert.equal(getRegion('fr-BE').id, 'fr-FR');                     // inactief → standaardregio
  assert.equal(mpr(BE, { persons: 2, rfr: 1, idf: 0 }).available, false);
  assert.equal(incomeCategory(BE, { persons: 2, rfr: 1, idf: 0 }).unavailable, true);
});

/* ---------- solaire ---------- */
test('solaire: productie, eigen verbruik, teruglevering', () => {
  const r = solar({ kwc: 3, yield: 1100, selfShare: 40, consumption: 5000, elecPrice: 0.2, feedIn: 0.011, investment: 7000 });
  assert.equal(r.production, 3300); assert.equal(r.selfConsumed, 1320); assert.equal(r.surplus, 1980);
  assert.equal(r.avoided, 264); assert.equal(r.sales, 22); assert.equal(r.net, 286); assert.equal(r.payback, 24.5);
});
test('solaire: eigen verbruik begrensd door verbruik; teruglevering begrensd door plafond', () => {
  const r = solar({ kwc: 6, yield: 1350, selfShare: 90, consumption: 2000, elecPrice: 0.2, feedIn: 0.011, capPerKWc: 1000 });
  assert.equal(r.selfConsumed, 2000); assert.equal(r.surplus, 6100); assert.equal(r.paidSurplus, 6000); assert.equal(r.unpaidSurplus, 100);
  assert.equal(r.payback, null); assert.equal(r.paybackReason, 'noInvestment');
  const neg = solar({ kwc: 1, yield: 900, selfShare: 0, consumption: 1000, elecPrice: 0.2, feedIn: 0, maintenance: 50, investment: 2000 });
  assert.equal(neg.paybackReason, 'noSaving');
});

/* ---------- isolation ---------- */
test('isolation: R, U en drempel', () => {
  const r = insulation({ part: 'comblesPerdus', area: 60, lambda: 0.04, thicknessCm: 30, rExisting: 0.2 }, FR.datasets.ceeThresholds);
  assert.equal(r.rNew, 7.5); assert.equal(r.meetsThreshold, true); assert.equal(r.thicknessForThreshold, 28);
  assert.equal(r.uBefore, 2.5); assert.equal(r.rAfter, 7.9);
  assert.equal(r.savingReason, 'noDju');
  const w = insulation({ part: 'murs', area: 50, lambda: 0.035, thicknessCm: 10, rExisting: 0.3, dju: 2000, efficiency: 0.85, energyPrice: 0.12 }, FR.datasets.ceeThresholds);
  assert.equal(w.rNew, 2.86); assert.equal(w.meetsThreshold, false);
  assert.ok(w.savingKWh > 0 && w.savingEur > 0);
  assert.equal(insulation({ part: 'murs', area: 50, lambda: 0.035, thicknessCm: 10, dju: 2000 }).savingReason, 'noPrice');
  assert.equal(insulation({ part: 'toit', area: 1, lambda: 0.04, thicknessCm: 1 }).valid, false);
});
test('vitrage: Uw-drempel en geen besparing zonder verbetering', () => {
  const t = FR.datasets.ceeThresholds;
  assert.equal(glazing({ area: 10, uwBefore: 5, uwAfter: 1.3, sw: 0.4 }, t).meetsThreshold, true);
  assert.equal(glazing({ area: 10, uwBefore: 5, uwAfter: 1.6, sw: 0.32 }, t).meetsThreshold, false);
  assert.equal(glazing({ area: 10, uwBefore: 5, uwAfter: 1.6, sw: 0.4 }, t).meetsThreshold, true);
  assert.equal(glazing({ area: 10, uwBefore: 1.3, uwAfter: 1.4 }, t).savingReason, 'noImprovement');
  const s = glazing({ area: 10, uwBefore: 5, uwAfter: 1.3, dju: 2000, efficiency: 1, energyPrice: 0.2 }, t);
  assert.equal(s.usefulKWh, 1776); assert.equal(s.savingEur, 355);
});

/* ---------- waterpas ---------- */
test('waterpas: classificatie en helling', () => {
  assert.equal(classifyDeviation(0.3), 'within');
  assert.equal(classifyDeviation(1.5), 'near');
  assert.equal(classifyDeviation(3), 'off');
  assert.equal(classifyDeviation(0.54, 'within'), 'within');   // hysterese
  assert.deepEqual(measureOrientation({ beta: 1.04, gamma: -0.26 }), { x: -0.3, y: 1, deviation: 1, status: 'near' });
  assert.equal(measureOrientation({ beta: null, gamma: 2 }), null);
  assert.deepEqual(slope(1), { percent: 1.7, mmPerM: 17 });
  assert.equal(slope(90), null);
});

test('MPR par geste: na de geldigheidsdatum geen bedrag', () => {
  const base = { persons: 2, rfr: 30000, idf: 0, gesture: 'pac_air_eau', occupancy: 'occupant', dwellingAge: 30, rge: 1 };
  assert.equal(estimateMprGeste(FR, base, { today: '2026-12-31' }).amount, 4000);
  const after = estimateMprGeste(FR, base, { today: '2027-01-01' });
  assert.equal(after.available, false); assert.deepEqual(after.reasons, ['expired']);
});

test('waterpas: instelbare tolerantie', () => {
  assert.equal(measureOrientation({ beta: 0.3, gamma: 0 }, { x: 0, y: 0 }, 'unknown', 0.2).status, 'near');
  assert.equal(measureOrientation({ beta: 0.3, gamma: 0 }, { x: 0, y: 0 }, 'unknown', 0.5).status, 'within');
  assert.equal(measureOrientation({ beta: 3, gamma: 0 }, { x: 0, y: 0 }, 'unknown', 1).status, 'near');
});
