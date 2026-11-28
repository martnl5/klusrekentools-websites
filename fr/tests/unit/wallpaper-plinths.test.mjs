import test from 'node:test';
import assert from 'node:assert/strict';
import { calcWallpaper, calcPlinths, calcFloor } from '../../src/assets/js/calc/materials.js';

const ROLL = { rollWidth: '0,53', rollLength: '10,05' };

/* ---------- papier peint ---------- */
test('papier peint: normaal geval, twee wanden, geen patroon', () => {
  const r = calcWallpaper({ ...ROLL, pattern: 'none', walls: [{ width: '4', height: '2,5' }, { width: '3', height: '2,5' }] });
  assert.equal(r.valid, true);
  assert.deepEqual(r.walls.map(w => w.strips), [8, 6]);          // 4/0,53 = 7,55 → 8 ; 3/0,53 = 5,66 → 6
  assert.equal(r.strips, 14);
  assert.equal(r.cutLength, 2.6);                                  // 2,50 + 10 cm
  assert.equal(r.stripsPerRoll, 3);                                // 3 × 2,60 = 7,80 ≤ 10,05 ; 4 × 2,60 > 10,05
  assert.equal(r.rolls, 5);                                        // ⌈14 / 3⌉
  assert.equal(r.purchaseArea, 26.63);                             // 5 × 0,53 × 10,05
  assert.equal(r.wallArea, 17.5);
  assert.equal(r.cost, null);
});

test('papier peint: exacte veelvouden geven geen extra baan of rol', () => {
  // 1,59 m = precies 3 banen van 0,53 m; 3,25 + 0,10 = 3,35 m → precies 3 banen per rol van 10,05 m
  const r = calcWallpaper({ ...ROLL, pattern: 'none', walls: [{ width: '1,59', height: '3,25' }, { width: '1,59', height: '3,25' }] });
  assert.equal(r.walls[0].strips, 3);
  assert.equal(r.stripsPerRoll, 3);
  assert.equal(r.rolls, 2);
});

test('papier peint: afronding naar hele rollen, reserve en prijs', () => {
  const r = calcWallpaper({ ...ROLL, pattern: 'none', walls: [{ width: '3,6', height: '2,5' }], reserve: '10', price: '24,90' });
  assert.equal(r.strips, 7);                    // 3,6 / 0,53 = 6,8 → 7
  assert.equal(r.rollsBase, 3);                 // ⌈7 / 3⌉
  assert.equal(r.rolls, 4);                     // ⌈3 × 1,10⌉ = ⌈3,3⌉
  assert.equal(r.reserveRolls, 1);
  assert.equal(r.cost, 99.6);
});

test('papier peint: recht patroon rondt baanverbruik af op het rapport', () => {
  const walls = [{ width: '4', height: '2,4' }];
  const none = calcWallpaper({ ...ROLL, pattern: 'none', walls });
  assert.equal(none.stripsPerRoll, 4);          // 4 × 2,50 = 10,00
  const straight = calcWallpaper({ ...ROLL, pattern: 'straight', repeatCm: '64', walls });
  assert.equal(straight.stepLength, 2.56);      // ⌈250 / 64⌉ × 64 = 256 cm
  assert.equal(straight.startLoss, 0.64);
  assert.equal(straight.stripsPerRoll, 3);      // ⌊(1005 − 64 − 250) / 256⌋ + 1
  assert.equal(straight.rolls, 3);              // 8 banen / 3
  assert.ok(straight.rolls >= none.rolls);
});

test('papier peint: verspringend patroon met standaard halve verspringing', () => {
  const walls = [{ width: '4', height: '2,4' }];
  const r = calcWallpaper({ ...ROLL, pattern: 'offset', repeatCm: '64', walls });
  assert.equal(r.offsetUsed, 32);
  assert.equal(r.stepLength, 2.88);             // 250 + ((32 − 250) mod 64) = 250 + 38
  assert.equal(Math.round(r.stepLength * 100) % 64, 32); // elke volgende baan precies 32 cm verschoven
  assert.equal(r.stripsPerRoll, 3);
  const custom = calcWallpaper({ ...ROLL, pattern: 'offset', repeatCm: '64', offsetCm: '16', walls });
  assert.equal(custom.stepLength, 2.72);        // 250 + ((16 − 250) mod 64) = 250 + 22
});

test('papier peint: geen bruikbare baan uit een rol', () => {
  const plain = calcWallpaper({ ...ROLL, pattern: 'none', walls: [{ width: 1, height: '2,9' }], rollLength: '3' });
  assert.equal(plain.valid, true); assert.equal(plain.stripsPerRoll, 1);       // 2,90 + 0,10 = 3,00 m past precies
  const tooHigh = calcWallpaper({ ...ROLL, pattern: 'none', walls: [{ width: 1, height: '3' }], rollLength: '3' });
  assert.equal(tooHigh.valid, false); assert.equal(tooHigh.errors.rollLength.code, 'stripTooLong');
  const patterned = calcWallpaper({ ...ROLL, pattern: 'straight', repeatCm: '64', walls: [{ width: 1, height: '5,9' }], rollLength: '6,5' });
  assert.equal(patterned.valid, false);         // 6,00 m knippen > 6,50 − 0,64 m bruikbaar
  assert.equal(patterned.errors.rollLength.code, 'stripTooLong');
});

test('papier peint: ongeldige invoer', () => {
  const r = calcWallpaper({ ...ROLL, pattern: 'straight', walls: [{ width: '-1', height: 'abc' }] });
  assert.equal(r.valid, false);
  assert.equal(r.errors.wallW_0.code, 'min'); assert.equal(r.errors.wallH_0.code, 'nan'); assert.equal(r.errors.repeatCm.code, 'required');
  assert.equal(calcWallpaper({ ...ROLL, pattern: 'offset', repeatCm: 50, offsetCm: 50, walls: [{ width: 2, height: 2.5 }] }).errors.offsetCm.code, 'offsetTooLarge');
  assert.equal(calcWallpaper({ rollWidth: '0,53', pattern: 'none', walls: [{ width: 2, height: 2.5 }] }).errors.rollLength.code, 'required');
  assert.equal(calcWallpaper({ ...ROLL, pattern: 'none', walls: [] }).errors.wallW_0.code, 'required');
});

test('papier peint: formulierinvoer met genummerde wanden en wanden van verschillende hoogte', () => {
  const r = calcWallpaper({ ...ROLL, pattern: 'none', wallW_0: '2,12', wallH_0: '2,5', wallW_2: '2,12', wallH_2: '3', openings: '3' });
  assert.equal(r.valid, true);
  assert.deepEqual(r.walls.map(w => w.strips), [4, 4]);
  assert.equal(r.cutLength, 3.1);               // hoogste wand bepaalt banen per rol
  assert.equal(r.stripsPerRoll, 3);
  assert.equal(r.rolls, 3);                     // 4 × 2,60 + 4 × 3,10 in hangvolgorde: 3 + 3 + 2
  assert.equal(r.netArea, r.wallArea - 3);      // openingen verlagen alleen het netto-oppervlak, niet het materiaal
});

/* ---------- plinthes ---------- */
test('plinten: omtrek, uitsluitingen, snijverlies, prijs', () => {
  const r = calcPlinths({ mode: 'perimeter', perimeter: '18', excluded: '0,9', waste: '10', pieceLength: '2,4', price: '6,5' });
  assert.equal(r.net, 17.1); assert.equal(r.withWaste, 18.81); assert.equal(r.pieces, 8); assert.equal(r.bought, 19.2); assert.equal(r.cost, 52);
});
test('plinten: exacte veelvouden en wandlengtes', () => {
  assert.equal(calcPlinths({ mode: 'perimeter', perimeter: '24', waste: '0', pieceLength: '2,4' }).pieces, 10);
  const w = calcPlinths({ mode: 'walls', wallL_0: '4,2', wallL_1: '3,5', wallL_2: '4,2', wallL_3: '3,5', excluded: '1,6', waste: '0', pieceLength: '2,5' });
  assert.equal(w.gross, 15.4); assert.equal(w.wallCount, 4); assert.equal(w.net, 13.8); assert.equal(w.pieces, 6); // 13,8 / 2,5 = 5,52 → 6
});
test('plinten: ongeldige invoer', () => {
  assert.equal(calcPlinths({ mode: 'perimeter', waste: 10, pieceLength: 2.4 }).errors.perimeter.code, 'required');
  assert.equal(calcPlinths({ mode: 'perimeter', perimeter: 5, excluded: 5, waste: 10, pieceLength: 2.4 }).errors.excluded.code, 'deductionTooLarge');
  assert.equal(calcPlinths({ mode: 'walls', wallL_0: 'x', waste: 10, pieceLength: 2.4 }).errors.wallL_0.code, 'nan');
  assert.equal(calcPlinths({ mode: 'walls', waste: 10, pieceLength: 2.4 }).errors.wallL_0.code, 'required');
  assert.equal(calcPlinths({ mode: 'perimeter', perimeter: 5, waste: 10, pieceLength: 0 }).errors.pieceLength.code, 'min');
});
test('parquet: plinten via gedeelde kern ongewijzigd', () => {
  assert.equal(calcFloor({ length: 5, width: 4, waste: 10, packM2: 2.22, doors: 0.9, plinthLength: 2.4 }).plinths, 8);
});

// Herstel 28-11-2026: openingen groter dan het muuroppervlak geven geen geldig behangresultaat.
test('papier peint : ouvertures supérieures à la surface des murs → invalide', async () => {
  const { calcWallpaper } = await import('../../src/assets/js/calc/materials.js');
  const base = { wallW_0: '4', wallH_0: '2,5', rollWidth: '0,53', rollLength: '10,05', pattern: 'none', trimCm: '10' };
  const tooLarge = calcWallpaper({ ...base, openings: '100' });
  assert.equal(tooLarge.valid, false);
  assert.equal(tooLarge.errors.openings.code, 'deductionTooLarge');
  const fine = calcWallpaper({ ...base, openings: '2' });
  assert.equal(fine.valid, true);
  assert.equal(fine.netArea, 8);
});

// Herstel 28-11-2026: tegellijm heeft één bron; zonder verbruik geldt de benoemde aanname van 4 kg/m².
test('carrelage : colle estimée à 4 kg/m² sans consommation, sinon valeur saisie', async () => {
  const { calcTiles, DEFAULT_ADHESIVE_RATE } = await import('../../src/assets/js/calc/materials.js');
  const input = { length: '4', width: '3', tileL: '60', tileW: '60', waste: '10', boxM2: '1,44', jointMm: '3', thicknessMm: '9', groutBag: '5', adhesiveBag: '25' };
  const estimated = calcTiles(input);
  assert.equal(DEFAULT_ADHESIVE_RATE, 4);
  assert.equal(estimated.adhesiveEstimated, true);
  assert.equal(estimated.adhesiveKg, 48);
  assert.equal(estimated.adhesiveBags, 2);
  const given = calcTiles({ ...input, adhesiveRate: '5' });
  assert.equal(given.adhesiveEstimated, false);
  assert.equal(given.adhesiveKg, 60);
  assert.equal(given.adhesiveBags, 3);
});
