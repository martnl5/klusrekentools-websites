import { field, group, row, resultPanel } from '../templates/components.mjs';
import { calculatorPage } from '../templates/page.mjs';
import { calcTiles } from '../assets/js/calc/materials.js';
import { n } from '../templates/fmt.mjs';

const form = `
${group('Surface à carreler', `
  ${field({ name: 'length', label: 'Longueur de la pièce', unit: 'm', value: '4' })}
  ${field({ name: 'width', label: 'Largeur de la pièce', unit: 'm', value: '3' })}
  ${field({ name: 'deduction', label: 'Surface à déduire', unit: 'm²', value: '', required: false, hint: 'Receveur de douche, meuble fixe, trémie…', wide: true })}
`)}
${group('Carreau', `
  ${field({ name: 'tileL', label: 'Longueur du carreau', unit: 'cm', value: '60' })}
  ${field({ name: 'tileW', label: 'Largeur du carreau', unit: 'cm', value: '60' })}
  ${field({ name: 'waste', label: 'Marge de coupe et casse', unit: '%', value: '10', hint: 'Pose droite : 5 à 10 %. Pose en diagonale ou pièce irrégulière : 15 %.', wide: true })}
`)}
${group('Conditionnement', `
  ${field({ name: 'boxM2', label: 'Surface par carton', unit: 'm²', value: '1,44', required: false, hint: 'Indiquée sur le carton (ex. 1,44 m²).' })}
  ${field({ name: 'tilesPerBox', label: 'Ou nombre de carreaux par carton', unit: 'pcs', value: '', required: false, inputmode: 'numeric', hint: 'Prioritaire sur la surface si rempli.' })}
`)}
${group('Colle et joints', `
  ${field({ name: 'jointMm', label: 'Largeur du joint', unit: 'mm', value: '3', required: false })}
  ${field({ name: 'thicknessMm', label: 'Épaisseur du carreau', unit: 'mm', value: '9', required: false })}
  ${field({ name: 'groutBag', label: 'Sac de mortier joint', unit: 'kg', value: '5', required: false })}
  ${field({ name: 'adhesiveRate', label: 'Consommation de colle', unit: 'kg/m²', value: '', required: false, hint: 'Selon la fiche du mortier-colle et la taille de peigne. Laissez vide pour une estimation à 4 kg/m².' })}
  ${field({ name: 'adhesiveBag', label: 'Sac de mortier-colle', unit: 'kg', value: '25', required: false })}
`, 'Le mortier-colle dépend du produit et du peigne. Sans consommation indiquée, nous l’estimons à 4 kg/m² ; indiquez celle de la fiche technique pour une valeur exacte.')}
`;

const result = resultPanel({
  headline: 'Carreaux à acheter', headlineKey: 'tilesTotal', sub: 'boxesLine',
  rows: [
    row('Surface brute', 'area'), row('Surface nette à carreler', 'net'), row('Surface avec marge', 'withWaste'),
    row('Carreaux par m²', 'tilesPerM2'), row('Carreaux sans marge', 'tilesNet'), row('Carreaux de réserve', 'extraTiles'),
    row('Cartons', 'boxes'), row('Mortier joint', 'grout'), row('Mortier-colle', 'adhesive'),
  ].join(''),
});

const method = `
<p>La surface nette est la longueur × la largeur, moins les zones non carrelées. On y ajoute la marge choisie, puis on divise par la surface d’un carreau. Le nombre de carreaux est toujours <strong>arrondi à l’unité supérieure</strong> ; les cartons aussi.</p>
<p class="formula">carreaux = ⌈ surface nette × (1 + marge) ÷ (L × l du carreau) ⌉
cartons = ⌈ carreaux ÷ carreaux par carton ⌉   ou   ⌈ surface avec marge ÷ m² par carton ⌉</p>
<h3>Mortier joint</h3>
<p>Nous utilisons la formule courante des fabricants de mortiers joints (dimensions en mm) :</p>
<p class="formula">kg/m² = (A + B) ÷ (A × B) × épaisseur × largeur du joint × 1,6</p>
<p>Le coefficient 1,6 correspond à la masse volumique apparente d’un joint à base de ciment. Il varie selon le produit : vérifiez la fiche technique, surtout pour les joints époxy.</p>
<h3>Limites</h3>
<ul>
  <li>Les découpes réelles dépendent du calepinage, des seuils et des angles. En cas de doute, gardez 15 %.</li>
  <li>Les carreaux d’un même lot (nuance, calibre) doivent être achetés ensemble : prévoyez une réserve pour les réparations futures.</li>
  <li>Plinthes et faïence murale ne sont pas incluses.</li>
  <li>Valeurs acceptées : pièce de 0,1 à 100 m de côté, carreau de 1 à 300 cm, marge de 0 à 30 %.</li>
</ul>`;

export default {
  slug: 'calcul-carrelage/',
  title: 'Calcul carrelage : carreaux, cartons et joints | CalcuBati',
  description: 'Calculez le nombre de carreaux et de cartons à acheter, avec marge de coupe, mortier joint et mortier-colle. Calcul gratuit, arrondi à l’achat.',
  h1: 'Calcul carrelage : combien de carreaux et de cartons ?',
  breadcrumb: 'Calcul carrelage',
  kind: 'calculator',
  scripts: ['pages/carrelage.js', 'ui/lead.js'],
  lead: { categories: [['carrelage', 'Pose de carrelage'], ['salle-de-bain', 'Rénovation de salle de bain']] },
  faq: [
    { q: 'Quelle marge prévoir pour le carrelage ?', a: 'Comptez 5 à 10 % pour une pose droite dans une pièce simple, et environ 15 % pour une pose en diagonale, des grands formats ou une pièce avec beaucoup d’angles.' },
    { q: 'Comment calculer le nombre de cartons ?', a: 'Divisez la surface avec marge par la surface indiquée sur un carton, ou le nombre de carreaux par le nombre de carreaux par carton, puis arrondissez à l’unité supérieure.' },
    { q: 'Combien de mortier joint faut-il ?', a: 'Cela dépend du format, de l’épaisseur du carreau et de la largeur du joint. Pour un carreau de 30 × 30 cm de 8 mm avec un joint de 3 mm, on obtient environ 0,26 kg/m² selon la formule des fabricants.' },
  ],
};

const exInput = { length: '4,2', width: '3,1', deduction: '0,9', tileL: '60', tileW: '60', waste: '10', boxM2: '1,44', jointMm: '3', thicknessMm: '9', groutBag: '5', adhesiveBag: '25' };
const ex = calcTiles(exInput);
export const examples = [{ fn: 'calcTiles', input: exInput, output: ex }];
const perBox = Math.round(1.44 / 0.36);
const exampleView = {
  situation: 'Salle de bains de 4,20 × 3,10 m avec un receveur de douche de 0,90 m² non carrelé. Carreaux de 60 × 60 cm en pose droite (marge de 10 %), cartons de 1,44 m², joint de 3 mm, carreau de 9 mm d’épaisseur.',
  steps: [
    ['Surface nette', `4,20 × 3,10 − 0,90 = ${n(ex.net)} m²`],
    ['Avec la marge de 10 %', `${n(ex.net)} × 1,10 = ${n(ex.withWaste)} m²`],
    ['Carreaux', `${n(ex.withWaste)} ÷ (0,60 × 0,60) = ${n(ex.withWaste / 0.36)} → ${ex.tilesTotal} carreaux`],
    ['Cartons de 1,44 m²', `${n(ex.withWaste)} ÷ 1,44 = ${n(ex.withWaste / 1.44)} → ${ex.boxes} cartons`],
    ['Mortier joint', `(600 + 600) ÷ (600 × 600) × 9 × 3 × 1,6 = ${n(ex.groutPerM2, 3)} kg/m², × ${n(ex.net)} m² = ${n(ex.groutPerM2 * ex.net, 1)} kg`],
  ],
  result: `<strong>À acheter : ${ex.boxes} cartons</strong> (${ex.boxes * perBox} carreaux, soit ${ex.boxes * perBox - ex.tilesTotal} de plus que le minimum de ${ex.tilesTotal}) et <strong>${ex.groutBags} sac de 5 kg</strong> de mortier joint.`,
  note: 'Gardez les carreaux en trop : un carreau cassé se remplace plus tard avec la même nuance de fabrication.',
};
const mistakes = [
  ['Oublier la marge de coupe.', 'Sans marge, les carreaux coupés en bordure finissent toujours par manquer. Comptez 5 à 10 % en pose droite et environ 15 % en diagonale, avec de grands formats ou dans une pièce irrégulière.'],
  ['Arrondir au carreau au lieu du carton.', 'Le magasin vend des cartons entiers : c’est le nombre de cartons qui compte, et il laisse souvent quelques carreaux de réserve.'],
  ['Mélanger des lots.', 'Une nuance ou un calibre différent se voit une fois posé. Achetez tout en une fois, dans le même lot (même référence de lot sur les cartons).'],
  ['Estimer la colle au jugé.', 'La consommation dépend du peigne et du produit : prenez la valeur de la fiche technique du mortier-colle plutôt qu’une moyenne.'],
];
const next = [
  ['calcul-plinthes/', 'Calcul plinthes', 'Le périmètre de la pièce moins les portes, arrondi aux longueurs vendues.'],
  ['calculer-surface-m2/', 'Calculer une surface en m²', 'Pièce en L, renfoncement, zones à déduire : la méthode pas à pas.'],
  ['calcul-parquet-stratifie/', 'Parquet & stratifié', 'Pour comparer avec un sol en lames dans les pièces sèches.'],
  ['niveau-a-bulle/', 'Niveau à bulle', 'Contrôler l’horizontalité du support avant la pose.'],
];

export const body = calculatorPage({
  materialApp: true,
  breadcrumb: 'Calcul carrelage',
  h1: 'Calcul carrelage : combien de carreaux et de cartons ?',
  intro: 'Indiquez les dimensions de la pièce et du carreau : vous obtenez le nombre de carreaux et de cartons à acheter, avec la marge de coupe, le mortier joint et, si vous le souhaitez, le mortier-colle.',
  form, result, method,
  lead: { categories: [['carrelage', 'Pose de carrelage'], ['salle-de-bain', 'Rénovation de salle de bain']] },
  example: exampleView, mistakes, next,
});
