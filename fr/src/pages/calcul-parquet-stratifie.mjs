import { field, group, row, resultPanel } from '../templates/components.mjs';
import { calculatorPage } from '../templates/page.mjs';
import { calcFloor } from '../assets/js/calc/materials.js';
import { n } from '../templates/fmt.mjs';

const form = `
${group('Pièce', `
  ${field({ name: 'length', label: 'Longueur', unit: 'm', value: '5' })}
  ${field({ name: 'width', label: 'Largeur', unit: 'm', value: '4' })}
  ${field({ name: 'waste', label: 'Marge de coupe', unit: '%', value: '7', hint: 'Pose droite : 5 à 7 %. Diagonale : 10 à 15 %. Bâtons rompus : 15 % ou plus.', wide: true })}
`)}
${group('Conditionnement', `
  ${field({ name: 'packM2', label: 'Surface par paquet', unit: 'm²', value: '2,22', hint: 'Indiquée sur l’emballage.' })}
  ${field({ name: 'underlayRollM2', label: 'Surface d’un rouleau de sous-couche', unit: 'm²', value: '15', required: false })}
`)}
${group('Plinthes', `
  ${field({ name: 'perimeter', label: 'Périmètre', unit: 'm', value: '', required: false, hint: 'Laissez vide pour utiliser 2 × (longueur + largeur).' })}
  ${field({ name: 'doors', label: 'Largeur des portes à déduire', unit: 'm', value: '0,9', required: false })}
  ${field({ name: 'plinthLength', label: 'Longueur d’une plinthe', unit: 'm', value: '2,4', required: false })}
`)}
`;

const result = resultPanel({
  headline: 'Paquets à acheter', headlineKey: 'packs', sub: 'packsLine',
  rows: [row('Surface de la pièce', 'area'), row('Surface avec marge', 'withWaste'), row('Sous-couche', 'underlay'),
    row('Longueur de plinthes', 'plinthRun'), row('Plinthes', 'plinths', 'avec 10 % de chutes')].join(''),
});

const method = `
<p class="formula">paquets = ⌈ longueur × largeur × (1 + marge) ÷ m² par paquet ⌉
rouleaux de sous-couche = ⌈ surface ÷ m² par rouleau ⌉
plinthes = ⌈ (périmètre − portes) × 1,10 ÷ longueur d’une plinthe ⌉</p>
<h3>Limites</h3>
<ul>
  <li>Pour une pièce en L, additionnez les surfaces des rectangles et saisissez le résultat comme longueur × 1 m.</li>
  <li>La sous-couche est comptée sans recouvrement ; suivez la notice si elle doit chevaucher.</li>
  <li>Laissez les lames 48 h dans la pièce avant la pose et respectez le joint de dilatation périphérique indiqué par le fabricant.</li>
</ul>`;

export default {
  slug: 'calcul-parquet-stratifie/',
  title: 'Calcul parquet et stratifié : paquets et plinthes | CalcuBati',
  description: 'Calculez le nombre de paquets de parquet ou de stratifié, de rouleaux de sous-couche et de plinthes, avec la marge de coupe adaptée à la pose.',
  breadcrumb: 'Parquet & stratifié', kind: 'calculator',
  scripts: ['pages/parquet.js', 'ui/lead.js'],
  faq: [
    { q: 'Quelle marge pour un parquet flottant ?', a: 'Comptez 5 à 7 % pour une pose droite dans une pièce rectangulaire, 10 à 15 % en diagonale et davantage pour les poses en bâtons rompus ou en point de Hongrie.' },
    { q: 'Comment calculer le nombre de paquets ?', a: 'Multipliez la surface par 1 + la marge, divisez par la surface d’un paquet et arrondissez à l’unité supérieure.' },
  ],
};

const exInput = { length: '5', width: '3,8', waste: '7', packM2: '2,22', underlayRollM2: '15', perimeter: '', doors: '0,9', plinthLength: '2,4' };
const ex = calcFloor(exInput);
export const examples = [{ fn: 'calcFloor', input: exInput, output: ex }];
const exampleView = {
  situation: 'Séjour de 5 × 3,80 m en pose droite (marge de 7 %), paquets de 2,22 m², sous-couche en rouleaux de 15 m², une porte de 0,90 m, plinthes de 2,40 m.',
  steps: [
    ['Surface', `5 × 3,80 = ${n(ex.area)} m²`],
    ['Avec 7 % de marge', `${n(ex.area)} × 1,07 = ${n(ex.withWaste)} m²`],
    ['Paquets de 2,22 m²', `${n(ex.withWaste)} ÷ 2,22 = ${n(ex.withWaste / 2.22)} → ${ex.packs} paquets (${n(ex.boughtM2)} m²)`],
    ['Sous-couche', `${n(ex.area)} ÷ 15 = ${n(ex.area / 15)} → ${ex.underlayRolls} rouleaux`],
    ['Plinthes de 2,40 m', `(${n(ex.perimeter)} − 0,90) × 1,10 ÷ 2,40 = ${n(ex.plinthRun * 1.1 / 2.4)} → ${ex.plinths} plinthes`],
  ],
  result: `<strong>${ex.packs} paquets</strong>, ${ex.underlayRolls} rouleaux de sous-couche et ${ex.plinths} plinthes de 2,40 m.`,
};
const mistakes = [
  ['Prendre la même marge pour toutes les poses.', 'Une pose droite demande environ 5 à 7 % ; une pose en diagonale, à bâtons rompus ou en point de Hongrie davantage, car les coupes se réutilisent moins.'],
  ['Oublier l’espace de dilatation.', 'Le fabricant impose un jeu en périphérie (cote sur la notice) ; il est caché par les plinthes, d’où l’intérêt de les prévoir dans la même commande.'],
  ['Poser sans acclimatation.', 'Les notices demandent en général de laisser les paquets fermés dans la pièce avant la pose : respectez la durée indiquée.'],
  ['Négliger l’humidité du support.', 'Sur une chape récente, l’humidité résiduelle doit être contrôlée avant la pose ; suivez la notice du fabricant.'],
];
const next = [
  ['calcul-plinthes/', 'Calcul plinthes', 'Le détail mur par mur, avec la longueur de plinthe de votre choix.'],
  ['calculer-surface-m2/', 'Calculer une surface en m²', 'Pièce en L ou avec renfoncement : découper en rectangles.'],
  ['calcul-carrelage/', 'Calcul carrelage', 'Pour les pièces humides, où le carrelage remplace souvent le parquet.'],
];

export const body = calculatorPage({
  materialApp: true,
  quote: { category: '26', title: 'Faire poser votre parquet', text: 'Comparez des devis d’artisans pour la pose de votre parquet ou stratifié, gratuitement et sans engagement.' },
  breadcrumb: 'Parquet & stratifié',
  h1: 'Calcul parquet et stratifié : combien de paquets ?',
  intro: 'Calculez les paquets de lames, la sous-couche et les plinthes pour une pièce rectangulaire. Le résultat est arrondi aux conditionnements à acheter.',
  form, result, method,
  lead: { categories: [['sols', 'Pose de sol']] },
  example: exampleView, mistakes, next,
});
