import { field, group, row, resultPanel } from '../templates/components.mjs';
import { calculatorPage } from '../templates/page.mjs';
import { calcPavers } from '../assets/js/calc/materials.js';
import { n } from '../templates/fmt.mjs';

const form = `
${group('Surface', `
  ${field({ name: 'area', label: 'Surface à paver', unit: 'm²', value: '20', wide: true, hint: 'Terrasse, allée ou entrée de garage.' })}
`)}
${group('Pavé et pose', `
  ${field({ name: 'paverL', label: 'Longueur du pavé', unit: 'cm', value: '20' })}
  ${field({ name: 'paverW', label: 'Largeur du pavé', unit: 'cm', value: '10' })}
  ${field({ name: 'jointMm', label: 'Largeur du joint', unit: 'mm', value: '3' })}
  ${field({ name: 'waste', label: 'Marge de coupe', unit: '%', value: '5', hint: 'Plus élevée pour les courbes et motifs.' })}
  ${field({ name: 'beddingCm', label: 'Épaisseur du lit de pose', unit: 'cm', value: '3', required: false, hint: 'Sable ou gravillon de pose, souvent 3 à 4 cm.' })}
`)}
${group('Donnée du fabricant', `
  ${field({ name: 'perM2Fiche', label: 'Pavés par m² selon la fiche', unit: 'pcs/m²', value: '', required: false, wide: true, hint: 'Si la fiche du pavé l’indique, saisissez-la : elle remplace le calcul à partir des dimensions (utile pour les pavés à emboîtement).' })}
`)}
`;

const result = resultPanel({
  headline: 'Pavés à commander', headlineKey: 'total', sub: 'totalLine',
  rows: [row('Pavés par m²', 'perM2'), row('Pavés sans marge', 'net'), row('Pavés de réserve', 'extra'), row('Lit de pose', 'bedding', 'densité supposée 1,5 t/m³')].join(''),
});

const method = `
<p>Chaque pavé occupe sa propre surface plus la moitié du joint de chaque côté. Le nombre par m² vaut donc :</p>
<p class="formula">pavés/m² = 1 ÷ ((longueur + joint) × (largeur + joint))
à commander = ⌈ surface × pavés/m² × (1 + marge) ⌉
lit de pose (m³) = surface × épaisseur</p>
<p>Si vous saisissez le nombre de pavés par m² de la fiche du fabricant, cette valeur remplace le calcul à partir des dimensions.</p>
<h3>Limites</h3>
<ul>
  <li>Les fabricants indiquent souvent le nombre de pavés par m² ou par palette : vérifiez-le, il peut inclure des pavés de formats mixtes.</li>
  <li>La fondation (grave, géotextile) et les bordures ne sont pas calculées.</li>
  <li>Le poids du sable est un ordre de grandeur (1,5 t/m³ supposé) ; il varie avec l’humidité et la granulométrie.</li>
</ul>`;

export default {
  slug: 'calcul-paves/',
  title: 'Calcul pavés : nombre de pavés par m² et sable de pose | CalcuBati',
  description: 'Calculez le nombre de pavés autobloquants par m² et à commander, joint compris, ainsi que le volume de sable de pose. Gratuit.',
  breadcrumb: 'Calcul pavés', kind: 'calculator',
  scripts: ['pages/paves.js', 'ui/lead.js'],
  faq: [
    { q: 'Combien de pavés 20 × 10 par m² ?', a: 'Sans joint, 50 pavés par m². Avec un joint de 3 mm, environ 47,8 pavés par m².' },
    { q: 'Quelle marge prévoir pour des pavés ?', a: 'Environ 5 % pour une surface rectangulaire, davantage pour les courbes, les découpes autour d’obstacles ou les motifs en arêtes de poisson.' },
    { q: 'Quelle quantité de sable de pose ?', a: 'Multipliez la surface par l’épaisseur du lit de pose. Pour 20 m² et 3 cm, il faut 0,6 m³ de sable.' },
  ],
};

const exInput = { area: '20', paverL: '20', paverW: '10', jointMm: '3', waste: '5', beddingCm: '3' };
const ex = calcPavers(exInput);
const exNoJoint = calcPavers({ ...exInput, jointMm: '0' });
export const examples = [{ fn: 'calcPavers', input: exInput, output: ex }];
const exampleView = {
  situation: 'Terrasse de 20 m² en pavés de 20 × 10 cm, joint de 3 mm, 5 % de marge, lit de pose de 3 cm.',
  steps: [
    ['Pavés par m², joint compris', `1 ÷ (0,203 × 0,103) = ${n(ex.perM2)}`],
    ['Sans marge', `20 × ${n(ex.perM2)} = ${n(20 * ex.perM2, 1)} → ${n(ex.net, 0)} pavés`],
    ['Avec 5 % de marge', `${n(20 * ex.perM2, 1)} × 1,05 → ${n(ex.total, 0)} pavés`],
    ['Lit de pose', `20 × 0,03 = ${n(ex.beddingM3)} m³ (≈ ${n(ex.beddingT, 1)} t)`],
  ],
  result: `<strong>${n(ex.total, 0)} pavés</strong> et ${n(ex.beddingM3)} m³ de sable de pose. Sans tenir compte du joint, on en aurait compté ${exNoJoint.net - ex.net} de trop.`,
  note: 'Si la fiche du fabricant indique un nombre de pavés par m², saisissez-le : il tient compte de la forme réelle du pavé.',
};
const mistakes = [
  ['Oublier le joint.', 'Sans joint, un pavé de 20 × 10 cm donne 50 pièces par m² ; avec 3 mm de joint, environ 48.'],
  ['Calculer longueur × largeur pour un pavé à emboîtement.', 'Pour une forme complexe, le nombre de pavés par m² indiqué par le fabricant est plus fiable.'],
  ['Oublier la pente.', 'Une terrasse ou une allée doit évacuer l’eau : prévoyez une légère pente, selon les recommandations du fabricant, et contrôlez-la.'],
  ['Négliger la fondation.', 'Le lit de pose repose sur une fondation compactée dont l’épaisseur dépend de l’usage (piéton ou véhicules) ; elle n’est pas calculée ici.'],
];
const next = [
  ['niveau-a-bulle/', 'Niveau à bulle', 'Contrôler la pente en % et en mm par mètre.'],
  ['calcul-beton/', 'Calcul béton', 'Pour une bordure scellée ou une dalle coulée.'],
  ['maconnerie-exterieur/', 'Maçonnerie et extérieur', 'Tous les calculateurs pour les travaux extérieurs.'],
];

export const body = calculatorPage({
  materialApp: true,
  breadcrumb: 'Calcul pavés',
  h1: 'Calcul pavés : combien de pavés par m² ?',
  intro: 'Indiquez la surface, le format du pavé et la largeur du joint : vous obtenez le nombre de pavés par m², la quantité à commander et le volume du lit de pose.',
  form, result, method,
  lead: { categories: [['terrasse', 'Terrasse / allée pavée']] },
  example: exampleView, mistakes, next,
});
