import { field, group, row, resultPanel, radios, select, when, repeatList } from '../templates/components.mjs';
import { calculatorPage } from '../templates/page.mjs';
import { calcWallpaper } from '../assets/js/calc/materials.js';
import { n, nf } from '../templates/fmt.mjs';

const wallFields = i => `
  ${field({ name: `wallW_${i}`, label: 'Largeur', unit: 'm', value: i === '__i__' ? '' : ['4', '3,5'][i] ?? '' })}
  ${field({ name: `wallH_${i}`, label: 'Hauteur', unit: 'm', value: i === '__i__' ? '2,5' : '2,5' })}`;

const form = `
${group('Murs à tapisser', repeatList({ count: 2, fields: wallFields, addLabel: 'Ajouter un mur', note: 'Jusqu’à 12 murs.' }),
  'Mesurez chaque mur d’angle à angle, sans déduire portes ni fenêtres (voir le détail du calcul).')}
${group('Rouleau', `
  ${select({ name: 'rollPreset', label: 'Format du rouleau', value: '0.53x10.05', wide: true, options: [
    { value: '0.53x10.05', label: 'Standard 0,53 × 10,05 m' }, { value: '0.70x10.05', label: '0,70 × 10,05 m' },
    { value: '1.06x10.05', label: 'Grande largeur 1,06 × 10,05 m' }, { value: 'custom', label: 'Autre format (saisie libre)' }],
    hint: 'Vérifiez les dimensions sur l’étiquette du rouleau.' })}
  ${field({ name: 'rollWidth', label: 'Largeur du rouleau', unit: 'm', value: '0,53' })}
  ${field({ name: 'rollLength', label: 'Longueur du rouleau', unit: 'm', value: '10,05' })}
`)}
${group('Raccord du motif', `
  ${radios({ name: 'pattern', legend: 'Type de raccord', value: 'none', toggle: true, options: [
    { value: 'none', label: 'Sans raccord' }, { value: 'straight', label: 'Raccord droit' }, { value: 'offset', label: 'Raccord sauté (décalé)' }],
    hint: 'Indiqué sur l’étiquette par un pictogramme, avec la valeur du raccord en cm.' })}
  ${when('pattern', 'straight offset', `<div class="grid">${field({ name: 'repeatCm', label: 'Valeur du raccord', unit: 'cm', value: '53', hint: 'Hauteur après laquelle le motif se répète.' })}</div>`, 'none')}
  ${when('pattern', 'offset', `<div class="grid">${field({ name: 'offsetCm', label: 'Décalage entre deux lés', unit: 'cm', value: '', required: false, hint: 'Laissez vide pour la moitié du raccord (cas le plus courant).' })}</div>`, 'none')}
`)}
${group('Options', `
  ${field({ name: 'trimCm', label: 'Marge de coupe par lé', unit: 'cm', value: '10', hint: 'Haut + bas, souvent 5 cm de chaque côté.' })}
  ${field({ name: 'reserve', label: 'Réserve', unit: '%', value: '', required: false, hint: 'Appliquée au nombre de rouleaux, arrondie au rouleau entier.' })}
  ${field({ name: 'price', label: 'Prix par rouleau', unit: '€', value: '', required: false })}
  ${field({ name: 'openings', label: 'Surface des portes et fenêtres', unit: 'm²', value: '', required: false, hint: 'Pour information : ne réduit pas le nombre de lés.' })}
`)}
`;

const result = resultPanel({
  headline: 'Rouleaux à acheter', headlineKey: 'rolls', sub: 'rollsLine',
  rows: [row('Nombre de lés', 'strips'), row('Lés par mur', 'perWall'), row('Longueur de coupe d’un lé', 'cutLength', 'hauteur + marge de coupe'),
    row('Longueur consommée par lé', 'stepLength', 'avec le raccord'), row('Lés par rouleau', 'stripsPerRoll'), row('Perte en début de rouleau', 'startLoss'),
    row('Rouleaux sans réserve', 'rollsBase'), row('Surface des murs', 'wallArea'), row('Surface à couvrir hors ouvertures', 'netArea'),
    row('Surface achetée', 'purchaseArea'), row('Coût estimé', 'cost')].join(''),
  extra: '<p class="note">Achetez tous les rouleaux avec le même numéro de bain (lot) : les teintes peuvent varier d’un lot à l’autre.</p>',
});

const method = `
<p>Le papier peint se pose en <strong>lés</strong> verticaux. Le calcul part donc du nombre de lés et de leur longueur, puis du nombre de lés que l’on peut couper dans un rouleau. Il ne se fait pas en divisant la surface du mur par la surface d’un rouleau, ce qui sous-estime presque toujours le besoin.</p>
<p class="formula">lés par mur = ⌈ largeur du mur ÷ largeur du rouleau ⌉
longueur de coupe c = hauteur du mur + marge de coupe
longueur consommée par lé :
  sans raccord      → c
  raccord droit R   → ⌈ c ÷ R ⌉ × R
  raccord sauté R,D → c + ((D − c) modulo R)
lés par rouleau = ⌊ (longueur du rouleau − perte de début − c) ÷ longueur consommée ⌋ + 1
rouleaux = lés coupés dans l’ordre de pose, puis × (1 + réserve), arrondi au rouleau entier</p>
<h3>Raccord droit et raccord sauté</h3>
<p>Avec un <strong>raccord droit</strong>, chaque lé doit commencer au même point du motif : on avance donc d’un nombre entier de raccords entre deux lés. Avec un <strong>raccord sauté</strong>, chaque lé est décalé du précédent (le plus souvent d’un demi-raccord) : on avance jusqu’au point du motif décalé de D. Dans les deux cas, en début de rouleau, on peut perdre jusqu’à un raccord pour retrouver le motif ; nous comptons cette perte (hypothèse prudente). Le dernier lé d’un rouleau n’utilise que sa longueur de coupe.</p>
<h3>Portes et fenêtres</h3>
<p>Mesurez les murs entiers. Au-dessus d’une porte ou sous une fenêtre, on pose des morceaux de lé : ils sont souvent coupés dans des chutes, mais le raccord et la position des chutes ne le permettent pas toujours. C’est pourquoi déduire la surface des ouvertures <strong>ne réduit pas automatiquement le nombre de lés</strong>. Le champ « portes et fenêtres » sert uniquement à afficher la surface réellement couverte.</p>
<h3>Arrondis et limites</h3>
<ul>
  <li>Lés et rouleaux sont arrondis à l’unité supérieure ; un mur de 1,59 m avec des rouleaux de 0,53 m donne exactement 3 lés.</li>
  <li>Les lés sont coupés dans l’ordre de pose, mur après mur. Regrouper les lés de même hauteur ou alterner deux rouleaux (raccord sauté) peut économiser un peu de papier ; ce n’est pas modélisé.</li>
  <li>Plafonds, rampants, niches et papier panoramique ne sont pas pris en compte.</li>
  <li>Valeurs acceptées : murs de 0,1 à 30 m de large et de 0,3 à 6 m de haut ; rouleau de 0,3 à 1,6 m de large et de 1 à 50 m de long ; raccord de 1 à 150 cm.</li>
</ul>`;

export default {
  slug: 'calcul-papier-peint/',
  title: 'Calculateur de papier peint : lés, rouleaux et raccord | CalcuBati',
  description: 'Calculez le nombre de lés et de rouleaux de papier peint pour un ou plusieurs murs, avec raccord droit ou sauté, réserve et prix par rouleau.',
  breadcrumb: 'Calculateur de papier peint', kind: 'calculator',
  scripts: ['pages/papier-peint.js', 'ui/lead.js'],
  faq: [
    { q: 'Combien de rouleaux de papier peint pour une pièce ?', a: 'Comptez les lés mur par mur (largeur du mur divisée par la largeur du rouleau, arrondie au-dessus), puis le nombre de lés que contient un rouleau selon la hauteur et le raccord. Le calculateur fait ce calcul et arrondit au rouleau entier.' },
    { q: 'Qu’est-ce qu’un raccord sauté ?', a: 'Le motif d’un lé est décalé par rapport au lé voisin, le plus souvent d’un demi-raccord. Il faut donc avancer dans le rouleau jusqu’au bon point du motif avant chaque coupe, ce qui augmente les chutes.' },
    { q: 'Faut-il déduire les portes et fenêtres ?', a: 'En général non pour le nombre de lés : les parties au-dessus des portes et sous les fenêtres demandent quand même des morceaux de lé, souvent difficiles à couper dans les chutes avec un raccord.' },
    { q: 'Quelle marge de coupe prévoir ?', a: 'On prévoit habituellement 5 cm en haut et 5 cm en bas de chaque lé, soit 10 cm au total, pour ajuster au plafond et à la plinthe.' },
  ],
};

const walls = [{ width: '4', height: '2,4' }, { width: '3,5', height: '2,4' }, { width: '4', height: '2,4' }, { width: '3,5', height: '2,4' }];
const base = { rollWidth: '0,53', rollLength: '10,05', trimCm: '10', reserve: '0', walls };
const exNoneInput = { ...base, pattern: 'none' };
const exRaccordInput = { ...base, pattern: 'straight', repeatCm: '53' };
const exNone = calcWallpaper(exNoneInput);
const exR = calcWallpaper(exRaccordInput);
export const examples = [{ fn: 'calcWallpaper', input: exNoneInput, output: exNone }, { fn: 'calcWallpaper', input: exRaccordInput, output: exR }];
const exampleView = {
  situation: 'Chambre de 4 × 3,5 m, murs de 2,40 m de haut, rouleaux standard de 0,53 × 10,05 m, 10 cm de marge de coupe par lé (haut + bas). On compare un papier sans motif et un papier à raccord droit de 53 cm.',
  steps: [
    ['Lés par mur', `4,00 ÷ 0,53 → ${exR.walls[0].strips} ; 3,50 ÷ 0,53 → ${exR.walls[1].strips} ; total ${exR.strips} lés`],
    ['Longueur à couper par lé', `2,40 + 0,10 = ${nf(exR.cutLength)} m`],
    ['Sans motif', `${exNone.stripsPerRoll} lés par rouleau → ${exNone.rolls} rouleaux`],
    ['Raccord droit de 53 cm', `chaque lé consomme ${nf(exR.stepLength)} m ; rouleau utile 10,05 − 0,53 = ${nf(10.05 - exR.startLoss)} m → ${exR.stripsPerRoll} lés par rouleau → ${exR.rolls} rouleaux`],
  ],
  result: `<strong>${exR.rolls} rouleaux</strong> avec le raccord, contre ${exNone.rolls} pour un papier sans motif : ici, le raccord coûte ${exR.rolls - exNone.rolls} rouleaux.`,
  note: 'Portes et fenêtres ne réduisent presque pas le nombre de lés : on y coupe des morceaux plus courts, mais dans des rouleaux déjà entamés.',
};
const mistakes = [
  ['Diviser la surface des murs par celle d’un rouleau.', 'Cette méthode ignore les chutes en haut et en bas de chaque lé et le raccord : elle sous-estime souvent le nombre de rouleaux.'],
  ['Déduire les portes et fenêtres en m².', 'Un lé interrompu par une fenêtre se coupe quand même dans un rouleau : comptez les lés sur toute la largeur du mur.'],
  ['Ignorer le raccord.', 'Avec un motif, chaque lé doit commencer au même point du dessin : la longueur consommée par lé augmente.'],
  ['Mélanger les bains.', 'Vérifiez le numéro de bain (lot) sur chaque rouleau : deux bains peuvent avoir une teinte légèrement différente.'],
];
const next = [
  ['calculer-surface-m2/', 'Calculer une surface en m²', 'Mesurer la largeur et la hauteur de chaque mur.'],
  ['calcul-peinture/', 'Calcul peinture', 'Pour le plafond, les boiseries ou un mur d’accent peint.'],
  ['calcul-plinthes/', 'Calcul plinthes', 'Finir la pièce avec des plinthes neuves.'],
];

export const body = calculatorPage({
  materialApp: true,
  breadcrumb: 'Calculateur de papier peint',
  h1: 'Calculateur de papier peint : lés et rouleaux',
  intro: 'Saisissez vos murs, le format du rouleau et le type de raccord : vous obtenez le nombre de lés, de rouleaux entiers à acheter et le coût si vous indiquez un prix.',
  form, result, method,
  lead: { categories: [['peinture', 'Peinture et papier peint']] },
  example: exampleView, mistakes, next,
});
