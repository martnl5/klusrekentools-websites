import { field, group, row, resultPanel, select } from '../templates/components.mjs';
import { calculatorPage } from '../templates/page.mjs';
import { calcMasonry } from '../assets/js/calc/materials.js';
import { n } from '../templates/fmt.mjs';

const form = `
${group('Mur', `
  ${field({ name: 'wallL', label: 'Longueur du mur', unit: 'm', value: '10' })}
  ${field({ name: 'wallH', label: 'Hauteur du mur', unit: 'm', value: '2' })}
  ${field({ name: 'openings', label: 'Ouvertures à déduire', unit: 'm²', value: '', required: false, wide: true })}
`)}
${group('Élément de maçonnerie', `
  ${select({ name: 'preset', label: 'Format', value: 'parpaing20', wide: true, options: [
    { value: 'parpaing20', label: 'Parpaing creux 50 × 20 × 20 cm' }, { value: 'parpaing15', label: 'Parpaing creux 50 × 20 × 15 cm' },
    { value: 'parpaing10', label: 'Parpaing 50 × 20 × 10 cm' }, { value: 'briquePleine', label: 'Brique pleine 22 × 10,5 × 5,5 cm' }, { value: 'custom', label: 'Autre format (saisie libre)' }] })}
  ${field({ name: 'blockL', label: 'Longueur', unit: 'cm', value: '50' })}
  ${field({ name: 'blockH', label: 'Hauteur', unit: 'cm', value: '20' })}
  ${field({ name: 'blockD', label: 'Épaisseur du mur', unit: 'cm', value: '20' })}
  ${field({ name: 'jointCm', label: 'Épaisseur du joint', unit: 'cm', value: '1' })}
  ${field({ name: 'waste', label: 'Marge de casse et coupe', unit: '%', value: '5' })}
  ${field({ name: 'mortarBagYieldL', label: 'Rendement d’un sac de mortier', unit: 'L', value: '', required: false, hint: 'Indiqué sur l’emballage. Laisser vide si inconnu.' })}
`)}
`;

const result = resultPanel({
  headline: 'Éléments à acheter', headlineKey: 'blocks', sub: 'blocksLine',
  rows: [row('Surface nette du mur', 'net'), row('Éléments par m²', 'perM2'), row('Éléments sans marge', 'blocksNet'),
    row('Mortier de montage', 'mortar', 'joints uniquement, alvéoles non remplies'), row('Sacs de mortier', 'mortarBags')].join(''),
});

const method = `
<p class="formula">éléments/m² = 1 ÷ ((longueur + joint) × (hauteur + joint))
éléments = ⌈ surface nette × éléments/m² × (1 + marge) ⌉
mortier (L) ≈ surface nette × part des joints × épaisseur du mur × (1 + marge)</p>
<p>Pour un parpaing de 50 × 20 cm avec un joint de 1 cm, on obtient 9,34 éléments par m².</p>
<h3>Limites</h3>
<ul>
  <li>Le mortier est estimé pour des joints pleins sur toute l’épaisseur. Pour des blocs posés à joint mince (colle) ou des briques à bancher, suivez la fiche du fabricant.</li>
  <li>Chaînages, linteaux, remplissage des alvéoles et fondations ne sont pas compris.</li>
  <li>Un mur porteur ou de soutènement doit être dimensionné par un professionnel.</li>
</ul>`;

export default {
  slug: 'calcul-parpaings-briques/',
  title: 'Calcul parpaings et briques : nombre par m² et mortier | CalcuBati',
  description: 'Calculez le nombre de parpaings ou de briques par m² et pour votre mur, avec joints, marge de casse et volume de mortier de montage.',
  breadcrumb: 'Parpaings & briques', kind: 'calculator',
  scripts: ['pages/maconnerie.js', 'ui/lead.js'],
  faq: [
    { q: 'Combien de parpaings au m² ?', a: 'Un parpaing de 50 × 20 cm posé avec un joint de 1 cm donne environ 9,3 parpaings par m², soit 10 avec une petite marge.' },
    { q: 'Faut-il compter les ouvertures ?', a: 'Oui : déduisez la surface des portes et fenêtres, mais gardez une marge pour les coupes autour des ouvertures.' },
  ],
};

const exInput = { wallL: '10', wallH: '1,6', openings: '0', blockL: '50', blockH: '20', blockD: '20', jointCm: '1', waste: '5' };
const ex = calcMasonry(exInput);
export const examples = [{ fn: 'calcMasonry', input: exInput, output: ex }];
const exampleView = {
  situation: 'Mur de clôture de 10 m de long sur 1,60 m de haut, sans ouverture, en parpaings de 50 × 20 × 20 cm, joints de 1 cm, 5 % de casse.',
  steps: [
    ['Surface du mur', `10 × 1,60 = ${n(ex.net)} m²`],
    ['Blocs par m²', `1 ÷ (0,51 × 0,21) = ${n(ex.perM2)}`],
    ['Blocs avec 5 % de casse', `${n(ex.net)} × ${n(ex.perM2)} × 1,05 = ${n(ex.net * ex.perM2 * 1.05, 1)} → ${ex.blocks} blocs`],
    ['Mortier de montage', `≈ ${n(ex.mortarL, 0)} L (joints pleins sur toute l’épaisseur, casse comprise)`],
  ],
  result: `<strong>${ex.blocks} parpaings</strong> de 50 × 20 × 20 cm et environ ${n(ex.mortarL, 0)} L de mortier.`,
  note: 'Des blocs creux se montent souvent avec moins de mortier que des joints pleins : le rendement indiqué sur le sac fait foi.',
};
const mistakes = [
  ['Oublier l’épaisseur du joint.', 'Un parpaing de 50 × 20 cm avec un joint de 1 cm occupe 51 × 21 cm : environ 9,3 blocs par m², et non 10.'],
  ['Déduire une ouverture sans prévoir son linteau.', 'Une porte ou une fenêtre réduit le nombre de blocs, mais demande un linteau et des blocs d’about à prévoir à part.'],
  ['Négliger les chaînages.', 'Chaînages horizontaux et verticaux (blocs d’angle ou en U, béton, aciers) ne sont pas comptés ici.'],
  ['Prendre une règle de mortier sans source.', 'Les estimations de mortier par m² varient beaucoup d’une source à l’autre ; utilisez le rendement indiqué sur votre sac.'],
];
const next = [
  ['calcul-beton/', 'Calcul béton', 'Semelle de fondation et chaînages en béton.'],
  ['niveau-a-bulle/', 'Niveau à bulle', 'Contrôler le niveau des premiers rangs.'],
  ['calcul-paves/', 'Calcul pavés', 'Aménager l’allée le long du mur.'],
];

export const body = calculatorPage({
  materialApp: true,
  quote: { category: '7', title: 'Faire réaliser votre maçonnerie', text: 'Comparez des devis de maçons pour votre mur, gratuitement et sans engagement.' },
  breadcrumb: 'Parpaings & briques',
  h1: 'Calcul parpaings et briques pour un mur',
  intro: 'Choisissez le format du bloc ou de la brique, indiquez les dimensions du mur : vous obtenez le nombre d’éléments à acheter et le volume de mortier de montage.',
  form, result, method,
  lead: { categories: [['maconnerie', 'Maçonnerie']] },
  example: exampleView, mistakes, next,
});
