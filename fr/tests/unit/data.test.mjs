import test from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS } from '../../src/assets/js/regions/index.js';

test('elke fr-FR-dataset heeft status, controledatum, toepassingsgebied en bron-URL', () => {
  for (const [key, d] of Object.entries(REGIONS['fr-FR'].datasets)) {
    assert.ok(['official', 'secondary', 'assumption'].includes(d.status), key);
    assert.match(d.checked, /^\d{4}-\d{2}-\d{2}$/, key);
    assert.ok(d.scope && d.scope.length > 20, key);
    assert.ok(d.sources?.length, key);
    for (const s of d.sources) { assert.match(s.url, /^https:\/\//, key); assert.ok(s.title, key); }
    if (d.status !== 'assumption') assert.ok(d.validity, key + ' geldigheid');
  }
});

test('inkomensgrenzen zijn oplopend per categorie en per huishoudgrootte', () => {
  const c = REGIONS['fr-FR'].datasets.incomeCeilings;
  for (const zone of [c.idf, c.horsIdf]) {
    for (let i = 0; i < 5; i++) {
      assert.ok(zone.tres_modeste.base[i] < zone.modeste.base[i] && zone.modeste.base[i] < zone.intermediaire.base[i]);
      if (i) for (const k of ['tres_modeste', 'modeste', 'intermediaire']) assert.ok(zone[k].base[i] > zone[k].base[i - 1]);
    }
  }
});

test('fr-BE is inactief en bevat geen Franse regelingen', () => {
  const be = REGIONS['fr-BE'];
  assert.equal(be.active, false);
  assert.deepEqual(Object.keys(be.datasets), []);
  assert.ok(!JSON.stringify(be).includes('MaPrimeR'));
});
