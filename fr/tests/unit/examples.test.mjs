// De uitgewerkte voorbeelden op de pagina's: onafhankelijk nagerekend (handmatige rekensom) én opnieuw door de rekenkern.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../../src/assets/js/calc/materials.js';
import * as E from '../../src/assets/js/calc/energy.js';
import { slope } from '../../src/assets/js/calc/level.js';
import frFR from '../../src/assets/js/regions/fr-FR.js';

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≠ ${b}`);
const page = name => import(`../../src/pages/${name}.mjs`);
const FN = { ...M, ...E, slope };
const visible = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('elke pagina met een voorbeeld: rekenkern geeft opnieuw exact dezelfde uitkomst', async () => {
  const names = ['calcul-carrelage', 'calcul-peinture', 'calcul-papier-peint', 'calcul-parquet-stratifie', 'calcul-plinthes', 'calcul-beton',
    'calcul-paves', 'calcul-parpaings-briques', 'simulateur-pompe-a-chaleur', 'simulateur-panneaux-solaires', 'calcul-isolation', 'niveau-a-bulle'];
  for (const name of names) {
    const mod = await page(name);
    assert.ok(mod.examples?.length, name);
    assert.match(mod.body, /<h2 id="example-title">Exemple de calcul<\/h2>/, name);
    for (const ex of mod.examples) {
      const again = ex.thresholds ? FN[ex.fn](ex.input, frFR.datasets[ex.thresholds]) : FN[ex.fn](ex.input);
      assert.deepEqual(again, ex.output, name);
      if (typeof again === 'object' && 'valid' in again) assert.equal(again.valid, true, name);
    }
  }
});

test('carrelage: 4,20 × 3,10 − 0,90, 60×60, 10 %, cartons 1,44 m²', async () => {
  const { examples: [{ output: r }], body } = await page('calcul-carrelage');
  near(r.net, 4.2 * 3.1 - 0.9, 1e-3);                    // 12,12
  near(r.withWaste, 12.12 * 1.1, 1e-3);                  // 13,332
  assert.equal(r.tilesTotal, Math.ceil(13.332 / 0.36));  // 38
  assert.equal(r.boxes, Math.ceil(13.332 / 1.44));       // 10
  near(r.groutPerM2, (1200 / 360000) * 9 * 3 * 1.6, 1e-3); // 0,144
  assert.equal(r.groutBags, 1);
  assert.match(visible(body), /À acheter : 10 cartons \(40 carreaux, soit 2 de plus que le minimum de 38\)/);
});

test('peinture: 2 × (4 + 3,5) × 2,5 − 3,5, 2 couches, 10 m²/L, +10 %, pots 2,5 L', async () => {
  const { examples: [{ output: r }], body } = await page('calcul-peinture');
  assert.equal(r.gross, 37.5); assert.equal(r.paintable, 34);
  near(r.litresExact, 6.8); near(r.litres, 7.48, 1e-9);
  assert.equal(r.pots, Math.ceil(7.48 / 2.5));            // 3
  assert.match(visible(body), /3 pots de 2,5 L/);
});

test('papier peint: 30 lés; zonder motief 4 lés/rol → 8 rollen; raccord 53 cm → 3 lés/rol → 10 rollen', async () => {
  const { examples: [{ output: none }, { output: rac }], body } = await page('calcul-papier-peint');
  assert.equal(none.strips, 2 * Math.ceil(4 / 0.53) + 2 * Math.ceil(3.5 / 0.53)); // 30
  assert.equal(none.stripsPerRoll, Math.floor((10.05 - 2.5) / 2.5) + 1);          // 4
  assert.equal(none.rolls, Math.ceil(30 / 4));                                     // 8
  near(rac.stepLength, Math.ceil(250 / 53) * 0.53, 1e-9);                         // 2,65
  assert.equal(rac.stripsPerRoll, Math.floor((10.05 - 0.53 - 2.5) / 2.65) + 1);    // 3
  assert.equal(rac.rolls, 30 / 3);                                                 // 10
  assert.match(visible(body), /10 rouleaux avec le raccord, contre 8/);
});

test('parquet: 5 × 3,80, 7 %, paquets 2,22 m², sous-couche 15 m², plinthes 2,40 m', async () => {
  const { examples: [{ output: r }] } = await page('calcul-parquet-stratifie');
  assert.equal(r.area, 19); near(r.withWaste, 20.33, 1e-9);
  assert.equal(r.packs, Math.ceil(20.33 / 2.22));            // 10
  assert.equal(r.underlayRolls, Math.ceil(19 / 15));          // 2
  assert.equal(r.plinths, Math.ceil((17.6 - 0.9) * 1.1 / 2.4)); // 8
});

test('plinthes: 14,60 m − 1,70 m, +10 %, longueurs de 2,40 m', async () => {
  const { examples: [{ output: r }] } = await page('calcul-plinthes');
  near(r.gross, 14.6, 1e-9); near(r.net, 12.9, 1e-9); near(r.withWaste, 14.19, 1e-9);
  assert.equal(r.pieces, Math.ceil(14.19 / 2.4)); // 6
});

test('béton: 4 × 3 × 0,12 m, +5 %, 350 kg/m³, sacs de 35 kg', async () => {
  const { examples: [{ output: r }] } = await page('calcul-beton');
  near(r.netVolume, 1.44, 1e-9); near(r.volume, 1.512, 1e-9);
  assert.equal(r.cementKg, Math.round(1.512 * 350));       // 529
  assert.equal(r.cementBags, Math.ceil(1.512 * 350 / 35)); // 16
  assert.equal(r.sandKg, Math.round(1.512 * 680)); assert.equal(r.gravelKg, Math.round(1.512 * 1175));
});

test('pavés: 20 m², 20 × 10 cm, joint 3 mm, +5 %, lit 3 cm', async () => {
  const { examples: [{ output: r }] } = await page('calcul-paves');
  const perM2 = 1 / (0.203 * 0.103);
  near(r.perM2, Math.round(perM2 * 100) / 100, 1e-9);
  assert.equal(r.net, Math.ceil(20 * perM2));          // 957
  assert.equal(r.total, Math.ceil(20 * perM2 * 1.05)); // 1005
  near(r.beddingM3, 0.6, 1e-9);
  assert.equal(Math.ceil(20 * 50) - r.net, 43);        // sans joint : 1000
});

test('pavés: nombre par m² de la fiche fabricant prioritaire', () => {
  const r = M.calcPavers({ area: '10', paverL: '20', paverW: '10', jointMm: '3', waste: '0', perM2Fiche: '36' });
  assert.equal(r.perM2, 36); assert.equal(r.perM2Source, 'fiche'); assert.equal(r.total, 360);
  const r2 = M.calcPavers({ area: '10', paverL: '20', paverW: '10', jointMm: '3', waste: '0', perM2Fiche: '' });
  assert.equal(r2.perM2Source, 'calcul');
  assert.equal(M.calcPavers({ area: '10', paverL: '20', paverW: '10', perM2Fiche: '0' }).valid, false);
});

test('parpaings: 10 × 1,60 m, 50 × 20 cm, joint 1 cm, +5 %', async () => {
  const { examples: [{ output: r }] } = await page('calcul-parpaings-briques');
  const perM2 = 1 / (0.51 * 0.21);
  assert.equal(r.blocks, Math.ceil(16 * perM2 * 1.05)); // 157
  const mortarL = 16 * (1 - 0.1 / (0.51 * 0.21)) * 0.2 * 1000 * 1.05;
  assert.equal(r.mortarL, Math.round(mortarL));         // 223
});

test('PAC: 1,2 × 250 m³ × 26 K = 7,8 kW, fourchette ± 15 %', async () => {
  const { examples: [{ output: r }] } = await page('simulateur-pompe-a-chaleur');
  assert.equal(r.kw, 1.2 * 250 * 26 / 1000);
  assert.equal(r.low, Math.round(7.8 * 0.85 * 10) / 10); assert.equal(r.high, Math.round(7.8 * 1.15 * 10) / 10);
});

test('solaire: 3 kWc × 1 100, 40 % autoconsommé, 0,2001 et 0,011 €/kWh', async () => {
  const { examples: [{ output: r }] } = await page('simulateur-panneaux-solaires');
  assert.equal(r.production, 3300); assert.equal(r.selfConsumed, 1320); assert.equal(r.surplus, 1980);
  assert.equal(r.avoided, Math.round(1320 * 0.2001)); assert.equal(r.sales, Math.round(1980 * 0.011));
  assert.equal(r.net, Math.round(1320 * 0.2001 + 1980 * 0.011)); // 286
  assert.equal(r.payback, null);
});

test('isolation: R = 0,12 / 0,032 = 3,75 ; épaisseurs pour R = 3,7 et R = 7', async () => {
  const { examples: [{ output: r }, { output: r2 }] } = await page('calcul-isolation');
  assert.equal(r.rNew, 3.75); assert.equal(r.rBefore, 0.67); assert.equal(r.rAfter, 4.42);
  assert.equal(r.thicknessForThreshold, 11.9); // 11,8 cm zou R = 3,6875 geven, onder 3,7.
  assert.equal(r2.thicknessForThreshold, 31.5);
  assert.equal(r.meetsThreshold, true);
});

test('niveau à bulle: 1° ≈ 1,7 % ≈ 17 mm/m ; 0,5° ≈ 0,9 % ≈ 9 mm/m', async () => {
  const { examples: [{ output: a }, { output: b }] } = await page('niveau-a-bulle');
  assert.deepEqual(a, { percent: 1.7, mmPerM: 17 });
  assert.deepEqual(b, { percent: 0.9, mmPerM: 9 });
});

test('gids oppervlakte: voorbeelden', async () => {
  const { examples, body } = await page('calculer-surface-m2');
  const [rect, l, walls, gable, perim] = examples.map(e => e.output);
  near(rect, 14.4); assert.equal(l, 23); assert.equal(walls, 34); near(gable, 7.2); near(perim, 12.9, 1e-9);
  const t = visible(body);
  assert.match(t, /mesure 14,4 m²/); assert.match(t, /= 34 m²/); assert.match(t, /fait 7,2 m²/); assert.match(t, /= 12,90 m de plinthes/); assert.match(t, /23 m² au sol/);
});
