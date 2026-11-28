import { field, group, row, resultPanel, select, radios, when } from '../templates/components.mjs';
import { calculatorPage } from '../templates/page.mjs';
import frFR from '../assets/js/regions/fr-FR.js';
import { insulation } from '../assets/js/calc/energy.js';
import { n } from '../templates/fmt.mjs';

const d = frFR.datasets;
const R = d.ceeThresholds.R;
const dec = v => String(v).replace('.', ',');

const savings = group('Économie (facultatif)', `
  ${select({ name: 'djuPreset', label: 'Climat (degrés-jours)', value: '', options: [{ value: '', label: 'Je ne sais pas / pas d’estimation' }, ...d.djuPresets.presets.map(p => ({ value: String(p.value), label: p.label })), { value: 'custom', label: 'Valeur de mon département' }] })}
  ${field({ name: 'dju', label: 'Degrés-jours unifiés', unit: 'DJU/an', value: '', required: false, hint: 'Base 18 °C. Valeur départementale publiée par le SDES.' })}
  ${field({ name: 'efficiency', label: 'Rendement du chauffage', unit: '', value: '', required: false, hint: 'Chaudière 0,75–0,9 ; radiateurs électriques 1 ; PAC : son SCOP (ex. 3).' })}
  ${field({ name: 'energyPrice', label: 'Prix de l’énergie de chauffage', unit: '€/kWh', value: '', required: false })}
`, 'Une économie n’est calculée que si vous renseignez les degrés-jours ; la conversion en euros demande aussi le rendement et le prix.');

const form = `
${radios({ name: 'mode', legend: 'Que voulez-vous calculer ?', value: 'paroi', toggle: true, options: [{ value: 'paroi', label: 'Isolation d’une paroi' }, { value: 'fenetre', label: 'Fenêtres / vitrage' }] })}
${when('mode', 'paroi', `
${group('Paroi et isolant', `
  ${select({ name: 'part', label: 'Partie isolée', value: 'comblesPerdus', wide: true, options: [
    { value: 'comblesPerdus', label: 'Combles perdus (plancher des combles)' }, { value: 'rampants', label: 'Rampants de toiture' },
    { value: 'murs', label: 'Murs (par l’intérieur)' }, { value: 'plancherBas', label: 'Plancher bas (sur vide sanitaire, sous-sol)' }] })}
  ${field({ name: 'area', label: 'Surface à isoler', unit: 'm²', value: '60' })}
  ${select({ name: 'insulant', label: 'Isolant (λ typique)', value: '0.04', options: [
    { value: '0.032', label: 'Laine de verre λ 0,032' }, { value: '0.035', label: 'Laine de roche λ 0,035' }, { value: '0.04', label: 'Laine soufflée / ouate λ 0,040' },
    { value: '0.038', label: 'Fibre de bois λ 0,038' }, { value: '0.031', label: 'Polystyrène graphité λ 0,031' }, { value: '0.022', label: 'Polyuréthane λ 0,022' }, { value: 'custom', label: 'Autre (λ de la fiche)' }] })}
  ${field({ name: 'lambda', label: 'Conductivité λ du produit', unit: 'W/m·K', value: '0,04', hint: 'Sur l’étiquette ou la certification ACERMI du produit.' })}
  ${field({ name: 'thicknessCm', label: 'Épaisseur d’isolant', unit: 'cm', value: '30' })}
  ${field({ name: 'rExisting', label: 'Résistance de la paroi existante', unit: 'm²·K/W', value: '0,2', required: false, hint: 'Hors isolant ajouté. Ordres de grandeur : plancher de combles ≈ 0,2 ; mur en parpaing ≈ 0,2–0,3 ; brique ≈ 0,4.' })}
  ${field({ name: 'packM2', label: 'Surface par rouleau ou paquet', unit: 'm²', value: '', required: false })}
  ${field({ name: 'waste', label: 'Marge de coupe', unit: '%', value: '5' })}
`)}
`, 'paroi')}
${when('mode', 'fenetre', `
${group('Fenêtres', `
  ${field({ name: 'winArea', label: 'Surface totale des fenêtres', unit: 'm²', value: '12' })}
  ${select({ name: 'uwPreset', label: 'Fenêtres actuelles', value: '2.9', options: [
    { value: '5', label: 'Simple vitrage (Uw ≈ 5)' }, { value: '2.9', label: 'Double vitrage ancien (Uw ≈ 2,9)' }, { value: '1.4', label: 'Double vitrage récent (Uw ≈ 1,4)' }, { value: 'custom', label: 'Uw connu' }] })}
  ${field({ name: 'uwBefore', label: 'Uw actuel', unit: 'W/m²·K', value: '2,9' })}
  ${field({ name: 'uwAfter', label: 'Uw des nouvelles fenêtres', unit: 'W/m²·K', value: '1,3', hint: 'Coefficient de la fenêtre complète (Uw), pas du seul vitrage (Ug).' })}
  ${field({ name: 'sw', label: 'Facteur solaire Sw', unit: '', value: '', required: false, hint: 'Sur la fiche de la fenêtre (ex. 0,40).' })}
`)}
`, 'paroi')}
${savings}
`;

const result = resultPanel({
  headline: 'Résultat', headlineKey: 'main', sub: 'mainSub',
  rows: '',
  extra: `<dl class="result-list" data-show="paroi">${row('R de l’isolant (matériau)', 'rNew', 'épaisseur ÷ λ')}${row('R total de la paroi avant → après', 'rTotal', 'avec paroi existante et échanges de surface')}${row('U de la paroi avant', 'uBefore')}${row('U de la paroi après', 'uAfter')}${row('Déperditions avant → après', 'loss', 'W par degré d’écart')}${row('Épaisseur pour le seuil CEE', 'thicknessForThreshold')}${row('Rouleaux / paquets', 'packs')}</dl>
  <dl class="result-list" data-show="fenetre">${row('Gain sur Uw', 'deltaUw')}${row('Déperditions avant → après', 'winLoss', 'W par degré d’écart')}${row('Seuil CEE (Uw et Sw)', 'winThreshold')}</dl>
  <div class="result-block"><h3>Économie estimée</h3><dl class="result-list" data-show="saving">${row('Chaleur économisée', 'usefulKWh')}${row('Énergie économisée', 'savingKWh')}${row('Économie annuelle', 'savingEur')}</dl><p class="note" data-out="savingNote" data-show="savingNote"></p></div>
  <p class="note note--warn" data-out="aidNote" data-show="aidNote"></p>`,
});

const method = `
<h3>Trois grandeurs à distinguer</h3>
<ul>
  <li><strong>λ (lambda)</strong>, en W/m·K : conductivité du matériau. Plus elle est faible, plus il isole.</li>
  <li><strong>R</strong>, en m²·K/W : résistance d’une couche. Pour l’isolant : R = épaisseur (m) ÷ λ. C’est la valeur exigée par les aides.</li>
  <li><strong>U</strong>, en W/m²·K : flux de chaleur à travers toute la paroi. Il tient compte de la paroi existante et des échanges de surface : U = 1 ÷ (Rsi + R existant + R isolant + Rse).</li>
</ul>
<p>Résistances superficielles conventionnelles utilisées (NF EN ISO 6946, simplifiées) : murs 0,13 + 0,04 ; rampants 0,10 + 0,04 ; combles perdus 0,10 + 0,10 ; plancher bas 0,17 + 0,17 m²·K/W. Les ponts thermiques, l’étanchéité à l’air et le tassement des isolants soufflés ne sont pas pris en compte.</p>
<h3>Fenêtres : Uw, pas une épaisseur</h3>
<p>Pour une fenêtre, on compare directement le coefficient <strong>Uw</strong> de la fenêtre complète (cadre + vitrage). Les valeurs proposées pour les fenêtres actuelles sont des ordres de grandeur ; utilisez l’Uw du devis pour la nouvelle fenêtre.</p>
<h3>Économie</h3>
<p class="formula">chaleur économisée (kWh/an) = (U avant − U après) × surface × DJU × 24 ÷ 1 000
énergie économisée = chaleur économisée ÷ rendement du chauffage ; euros = énergie × prix</p>
<p>Cette méthode des degrés-jours donne un ordre de grandeur, souvent optimiste : elle ignore les apports solaires et internes, l’intermittence du chauffage et le comportement. Les préréglages de DJU sont approximatifs ; préférez la valeur de votre département.</p>
<h3>Seuils de référence</h3>
<p>Fiches CEE en vigueur consultées : R ≥ ${dec(R.comblesPerdus)} en combles perdus, R ≥ ${dec(R.rampants)} en rampants, R ≥ ${dec(R.murs)} pour les murs par l’intérieur, R ≥ ${dec(R.plancherBas)} en plancher bas ; fenêtres Uw ≤ 1,3 et Sw ≥ 0,3, ou Uw ≤ 1,7 et Sw ≥ 0,36. Seule la résistance du <em>nouvel</em> isolant compte.</p>
<p><strong>Aides :</strong> ${d.mprParGeste.notEligible.isolation} Ces travaux restent finançables dans une rénovation d’ampleur accompagnée, et peuvent ouvrir droit à une prime CEE, dont le montant varie selon le fournisseur : nous ne le calculons pas.</p>`;

export default {
  slug: 'calcul-isolation/',
  title: 'Calcul isolation : épaisseur et résistance thermique | CalcuBati',
  description: 'Calculez la résistance thermique R d’un isolant, le coefficient U de la paroi avant et après travaux, l’épaisseur nécessaire et le gain des nouvelles fenêtres (Uw).',
  breadcrumb: 'Calcul isolation', kind: 'calculator',
  scripts: ['pages/isolation.js', 'ui/lead.js'],
  faq: [
    { q: 'Quelle épaisseur d’isolant pour des combles perdus ?', a: 'Pour atteindre R = 7 m²·K/W exigé par la fiche CEE des combles perdus, il faut environ 28 cm d’un isolant de λ 0,040, ou 22,4 cm avec λ 0,032.' },
    { q: 'Quelle est la différence entre R et U ?', a: 'R mesure la résistance d’une couche (plus c’est élevé, mieux c’est). U mesure le flux de chaleur à travers toute la paroi (plus c’est bas, mieux c’est). U se calcule à partir de la somme des résistances.' },
    { q: 'L’isolation est-elle encore aidée par MaPrimeRénov’ ?', a: 'Pas en geste isolé : depuis le 1er septembre 2026, l’isolation et les fenêtres sont exclues du parcours par geste. Elles restent possibles dans une rénovation d’ampleur et via les primes CEE.' },
  ],
};

const thr = frFR.datasets.ceeThresholds;
const exInput = { part: 'murs', area: '40', lambda: '0,032', thicknessCm: '12', rExisting: '0,5', waste: '5' };
const ex = insulation(exInput, thr);
const ex2Input = { part: 'comblesPerdus', area: '50', lambda: '0,045', thicknessCm: '30', waste: '5' };
const ex2 = insulation(ex2Input, thr);
export const examples = [{ fn: 'insulation', input: exInput, output: ex, thresholds: 'ceeThresholds' }, { fn: 'insulation', input: ex2Input, output: ex2, thresholds: 'ceeThresholds' }];
const exampleView = {
  situation: 'Mur ancien (R existant estimé à 0,5 m²·K/W) isolé par l’intérieur avec 12 cm d’une laine à λ = 0,032 W/m·K. Puis, pour comparer, des combles perdus avec un isolant soufflé à λ = 0,045.',
  steps: [
    ['Résistance de l’isolant', `R = e ÷ λ = 0,12 ÷ 0,032 = ${n(ex.rNew)} m²·K/W`],
    ['Paroi avant / après', `0,13 + 0,5 + 0,04 = ${n(ex.rBefore)} → ${n(ex.rBefore)} + ${n(ex.rNew)} = ${n(ex.rAfter)} m²·K/W`],
    ['Coefficient U', `U = 1 ÷ R : ${n(ex.uBefore, 3)} → ${n(ex.uAfter, 3)} W/m²·K`],
    ['Épaisseur pour R = 3,7 (murs)', `3,7 × 0,032 = ${n(3.7 * 0.032, 4)} m ≈ ${n(ex.thicknessForThreshold, 1)} cm`],
    ['Combles perdus, R = 7 avec λ = 0,045', `7 × 0,045 = ${n(7 * 0.045, 4)} m = ${n(ex2.thicknessForThreshold, 1)} cm`],
  ],
  result: `<strong>12 cm à λ = 0,032 donnent R = ${n(ex.rNew)}</strong>, au-dessus du seuil de 3,7 retenu pour les murs ; en combles perdus, il faut ${n(ex2.thicknessForThreshold, 1)} cm d’un isolant à λ = 0,045 pour atteindre R = 7 (avant tassement).`,
  note: 'Les seuils de 3,7 (murs) et 7 (combles perdus) sont ceux des fiches CEE citées dans les sources ; vérifiez la version en vigueur à la signature du devis.',
};
const mistakes = [
  ['Inverser la formule.', 'R = épaisseur (en mètres) ÷ λ. Plus λ est petit, plus l’isolant est performant à épaisseur égale.'],
  ['Oublier de convertir les centimètres.', '12 cm = 0,12 m : avec 12 au lieu de 0,12, le résultat est 100 fois trop grand.'],
  ['Comparer des épaisseurs sans regarder λ.', 'Deux isolants de même épaisseur n’ont pas la même résistance : comparez les R indiqués sur les fiches (certification ACERMI le cas échéant).'],
  ['Oublier le tassement et les ponts thermiques.', 'Un isolant soufflé se tasse et les jonctions mal traitées laissent passer la chaleur : le R réel d’une paroi peut être inférieur au calcul.'],
];
const next = [
  ['simulateur-pompe-a-chaleur/', 'Simulateur pompe à chaleur', 'Recalculer la puissance de chauffage après isolation.'],
  ['aides-renovation/', 'Aides à la rénovation', 'Conditions de résistance thermique et aides en vigueur.'],
  ['renovation-energetique/', 'Rénovation énergétique', 'Tous les simulateurs énergie.'],
];

export const body = calculatorPage({
  quote: { category: '153', title: 'Faire chiffrer vos travaux d’isolation', text: 'Comparez des devis d’artisans pour les travaux d’isolation calculés ci-dessus, gratuitement et sans engagement.', map: {"part": {"comblesPerdus": "153", "rampants": "12", "murs": "12", "plancherBas": "12"}, "mode": {"fenetre": "72"}} },
  breadcrumb: 'Calcul isolation',
  h1: 'Calcul isolation : résistance R, coefficient U et fenêtres',
  intro: 'Calculez la résistance thermique d’un isolant, le coefficient U de la paroi avant et après travaux et l’épaisseur nécessaire. Pour les fenêtres, comparez les coefficients Uw.',
  form, result, method,
  sources: [...d.ceeThresholds.sources.map(x => ({ ...x, badge: 'official' })), ...d.djuPresets.sources.map(x => ({ ...x, badge: 'reference' })), { ...d.mprParGeste.sources[1], badge: 'official' }],
  sourcesMeta: { checked: '18 novembre 2026' },
  lead: { categories: [['isolation', 'Isolation'], ['fenetres', 'Fenêtres']] },
  example: exampleView, mistakes, next,
});
