// Offerteknop naar de partner: alleen op de gekozen pagina's, juiste categorie, rel="sponsored", geen persoonsgegevens.
import test from 'node:test';
import assert from 'node:assert/strict';

const WITH = { 'simulateur-panneaux-solaires': '37', 'simulateur-pompe-a-chaleur': '158', 'calcul-isolation': '153', 'calcul-peinture': '28',
  'calcul-parquet-stratifie': '26', 'calcul-parpaings-briques': '7', 'calcul-beton': '7' };
const WITHOUT = ['calcul-carrelage', 'calcul-paves', 'calcul-papier-peint', 'calcul-plinthes', 'niveau-a-bulle', 'index', 'sols-et-murs',
  'maconnerie-exterieur', 'renovation-energetique', 'calculer-surface-m2', 'aides-renovation', 'a-propos', 'mentions-legales', 'confidentialite', '404'];

test('offerteknop met partnerlink op de 7 gekozen calculators', async () => {
  for (const [name, cat] of Object.entries(WITH)) {
    const { body } = await import(`../../src/pages/${name}.mjs`);
    const links = body.match(/<a class="btn btn-quote"[^>]*>/g) || [];
    assert.equal(links.length, 1, name);
    const a = links[0];
    assert.ok(a.includes(`href="https://www.viteundevis.com/in/?pid=2738&amp;c=${cat}"`), `${name}: ${a}`);
    assert.ok(a.includes('rel="sponsored noopener"') && a.includes('target="_blank"'), name);
    assert.ok(a.includes(`data-quote-cat="${cat}"`), name);
    assert.match(body, /CalcuBati ne reçoit pas vos coordonnées ; il perçoit une commission/, name);
    assert.doesNotMatch(body, /<form[^>]*quote|name="(email|phone|telephone|tel)"/i, name);
  }
});

test('geen offerteknop op de overige pagina\'s', async () => {
  for (const name of WITHOUT) {
    const { body } = await import(`../../src/pages/${name}.mjs`);
    assert.doesNotMatch(body, /viteundevis|data-quote-cta/, name);
  }
});

test('isolatie: categorie schakelt mee (combles → 153, overige parois → 12, fenêtres → 72)', async () => {
  const { body } = await import('../../src/pages/calcul-isolation.mjs');
  const raw = body.match(/data-quote-map="([^"]+)"/)[1].replace(/&quot;/g, '"');
  assert.deepEqual(JSON.parse(raw), { part: { comblesPerdus: '153', rampants: '12', murs: '12', plancherBas: '12' }, mode: { fenetre: '72' } });
});

test('transparantie: à propos en confidentialité noemen de affiliatielink', async () => {
  const { body: ap } = await import('../../src/pages/a-propos.mjs');
  assert.match(ap, /id="partenaire"/); assert.match(ap, /lien d’affiliation/); assert.doesNotMatch(ap, /ne contient pas de liens d’affiliation/);
  const { body: pr } = await import('../../src/pages/confidentialite.mjs');
  assert.match(pr, /ViteUnDevis\.com \(lien d’affiliation\)/);
});
