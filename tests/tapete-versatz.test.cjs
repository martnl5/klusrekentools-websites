'use strict';
// Rekenmodel Duits behang (heimwerkrechner.de): rapport en versetzter Ansatz.
// Draaien: node --test tests/tapete-versatz.test.cjs  (geen browser nodig)
// Duitse praktijk: Bahnlänge = aufrunden((Raumhöhe + Zugabe + Versatz) / Rapport) × Rapport, Versatz = ½ Rapport.
// Bronnen: sanier.de/malerarbeiten/tapete/tapetenmuster, tapetenmax.de/magazin/tapezieren-rapport-bedeutung,
// rechnerportal.net/rechner/tapetenrechner/ratgeber/
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const T = require(path.join(__dirname, '../de/public_html/assets/js/tapeten-calculator.js'));

const base = { wandbreiteM: '14', raumhoeheM: '2,5', rollenbreiteM: '0,53', rollenlaengeM: '10,05', zugabeCm: '10', reserveRollen: '0' };
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);

test('versetzt 64 cm: 2,60 m + 0,32 m → 3,20 m, 3 Bahnen je Rolle, 9 Rollen (vorher 3,52 m und 14)', () => {
  const r = T.calculate({ ...base, ansatz: 'versetzt', rapportCm: '64' });
  assert.equal(r.valid, true);
  assert.equal(r.bahnen, 27);
  close(r.zuschnittM, 3.2);
  assert.equal(r.bahnenJeRolle, 3);
  assert.equal(r.rollenOhneReserve, 9);
});

test('gerade 64 cm bleibt unverändert: 3,20 m, 9 Rollen', () => {
  const r = T.calculate({ ...base, ansatz: 'gerade', rapportCm: '64' });
  close(r.zuschnittM, 3.2);
  assert.equal(r.rollenOhneReserve, 9);
});

test('ansatzfrei bleibt unverändert: 2,60 m, 3 je Rolle, 9 Rollen', () => {
  const r = T.calculate({ ...base, ansatz: 'ansatzfrei', rapportCm: '' });
  close(r.zuschnittM, 2.6);
  assert.equal(r.rollenOhneReserve, 9);
});

test('sanier.de-Beispiel: 230 + 20 + 26,5 cm bei 53 cm Rapport → 6 Rapporte = 3,18 m', () => {
  const r = T.calculate({ ...base, raumhoeheM: '2,30', zugabeCm: '20', ansatz: 'versetzt', rapportCm: '53' });
  close(r.zuschnittM, 3.18);
  assert.equal(r.bahnenJeRolle, 3);
});

test('Höhe genau auf Rapportvielfachem: Versatz kostet einen Rapport mehr', () => {
  // 2,46 + 0,10 = 2,56 = 4 × 64 cm; versetzt: (2,56 + 0,32) / 0,64 = 4,5 → 5 × 0,64 = 3,20 m
  const r = T.calculate({ ...base, raumhoeheM: '2,46', ansatz: 'versetzt', rapportCm: '64' });
  close(r.zuschnittM, 3.2);
  const g = T.calculate({ ...base, raumhoeheM: '2,46', ansatz: 'gerade', rapportCm: '64' });
  close(g.zuschnittM, 2.56);
});

test('Rolle kürzer als eine Bahn bleibt ein Fehler', () => {
  const r = T.calculate({ ...base, raumhoeheM: '12', ansatz: 'versetzt', rapportCm: '64' });
  assert.equal(r.valid, false);
  assert.match(r.errors.rollenlaengeM, /kürzer als eine Bahn/);
});

test('Modellversion ist aktualisiert', () => {
  assert.equal(T.MODEL_VERSION, 'TAPETE-DE-2026-11-28');
});
