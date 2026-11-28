import { field, group, row, resultPanel, radios, select, checkbox, when } from '../templates/components.mjs';
import { calculatorPage } from '../templates/page.mjs';
import { calcPaint } from '../assets/js/calc/materials.js';
import { n } from '../templates/fmt.mjs';

const form = `
${radios({ name: 'mode', legend: 'Comment voulez-vous indiquer la surface ?', value: '0', toggle: true, options: [{ value: '0', label: 'Surface en m²' }, { value: '1', label: 'Dimensions de la pièce' }] })}
${when('mode', '0', `<div class="grid">${field({ name: 'surface', label: 'Surface à peindre', unit: 'm²', value: '40', wide: true })}</div>`, '0')}
${when('mode', '1', `<div class="grid">
  ${field({ name: 'roomL', label: 'Longueur de la pièce', unit: 'm', value: '4' })}
  ${field({ name: 'roomW', label: 'Largeur de la pièce', unit: 'm', value: '3,5' })}
  ${field({ name: 'roomH', label: 'Hauteur sous plafond', unit: 'm', value: '2,5' })}
  ${checkbox({ name: 'ceiling', label: 'Peindre aussi le plafond' })}
</div>`, '0')}
${group('Déductions et peinture', `
  ${field({ name: 'openings', label: 'Portes et fenêtres à déduire', unit: 'm²', value: '', required: false, hint: 'Porte standard ≈ 1,6 m² ; fenêtre ≈ 1,5 m².', wide: true })}
  ${field({ name: 'coats', label: 'Nombre de couches', unit: 'couches', value: '2', inputmode: 'numeric', hint: 'Souvent 2 couches ; 3 pour un changement de teinte fort.' })}
  ${field({ name: 'coverage', label: 'Rendement de la peinture', unit: 'm²/L', value: '10', hint: 'Indiqué sur le pot, par couche (souvent 8 à 12 m²/L).' })}
  ${field({ name: 'reserve', label: 'Réserve (supports poreux, retouches)', unit: '%', value: '10' })}
  ${select({ name: 'potL', label: 'Contenance du pot', value: '2.5', options: [0.5, 1, 2.5, 3, 5, 10, 15].map(v => ({ value: String(v), label: `${String(v).replace('.', ',')} L` })) })}
`)}
`;

const result = resultPanel({
  headline: 'Pots à acheter', headlineKey: 'pots', sub: 'litresLine',
  rows: [row('Surface brute', 'gross'), row('Surface à peindre', 'paintable'), row('Surface totale (toutes couches)', 'paintedArea'),
    row('Peinture sans réserve', 'litresExact'), row('Peinture avec réserve', 'litres'), row('Volume acheté', 'bought'), row('Reste estimé', 'leftover')].join(''),
});

const method = `
<p class="formula">surface à peindre = surface brute − ouvertures
litres = surface à peindre × couches ÷ rendement × (1 + réserve)
pots = ⌈ litres ÷ contenance ⌉</p>
<p>En mode « pièce », la surface brute vaut le périmètre × la hauteur (2 × (L + l) × h), plus le plafond (L × l) si vous le cochez.</p>
<h3>Hypothèses et limites</h3>
<ul>
  <li>Le rendement est celui de la fiche produit, <strong>par couche</strong>. Un plâtre neuf, un enduit ou un bois brut absorbent davantage : appliquez d’abord une sous-couche ou augmentez la réserve.</li>
  <li>Les pots sont arrondis à l’unité supérieure. Combiner plusieurs contenances peut réduire le reste ; vérifiez les formats disponibles.</li>
  <li>Boiseries, radiateurs et plinthes ne sont pas comptés.</li>
  <li>Valeurs acceptées : 1 à 5 couches, rendement de 1 à 30 m²/L, réserve de 0 à 30 %.</li>
</ul>`;

export default {
  slug: 'calcul-peinture/',
  title: 'Calcul peinture : litres et pots pour murs et plafond | CalcuBati',
  description: 'Calculez la quantité de peinture et le nombre de pots selon la surface, les couches et le rendement indiqué sur le pot. Gratuit, avec mode pièce.',
  breadcrumb: 'Calcul peinture', kind: 'calculator',
  scripts: ['pages/peinture.js', 'ui/lead.js'],
  faq: [
    { q: 'Combien de litres de peinture pour 10 m² ?', a: 'Avec 2 couches et un rendement de 10 m²/L, il faut 2 litres, soit environ 2,2 litres avec 10 % de réserve.' },
    { q: 'Faut-il déduire les portes et fenêtres ?', a: 'Oui pour les grandes ouvertures. Pour de petites surfaces, beaucoup de peintres ne déduisent rien et gardent cette marge comme réserve.' },
    { q: 'Où trouver le rendement de la peinture ?', a: 'Sur l’étiquette ou la fiche technique du produit, en m² par litre et par couche. Il varie selon la qualité de la peinture et la porosité du support.' },
  ],
};

const exInput = { mode: '1', roomL: '4', roomW: '3,5', roomH: '2,5', ceiling: '0', openings: '3,5', coats: '2', coverage: '10', reserve: '10', potL: '2,5' };
const ex = calcPaint(exInput);
export const examples = [{ fn: 'calcPaint', input: exInput, output: ex }];
const exampleView = {
  situation: 'Chambre de 4 × 3,5 m, hauteur sous plafond 2,50 m, murs seulement. Une porte et une fenêtre (3,5 m² au total), deux couches d’une peinture qui couvre 10 m²/L par couche, 10 % de réserve, pots de 2,5 L.',
  steps: [
    ['Surface des murs', `2 × (4 + 3,5) × 2,5 = ${n(ex.gross)} m²`],
    ['Moins les ouvertures', `${n(ex.gross)} − 3,5 = ${n(ex.paintable)} m²`],
    ['Deux couches à 10 m²/L', `${n(ex.paintable)} × 2 ÷ 10 = ${n(ex.litresExact)} L`],
    ['Avec 10 % de réserve', `${n(ex.litresExact)} × 1,10 = ${n(ex.litres)} L`],
    ['Pots de 2,5 L', `${n(ex.litres)} ÷ 2,5 = ${n(ex.litres / 2.5)} → ${ex.pots} pots`],
  ],
  result: `<strong>À acheter : ${ex.pots} pots de 2,5 L</strong>, soit ${n(ex.bought)} L.`,
  note: 'Le rendement par couche figure sur le pot ou la fiche technique ; il baisse sur un support poreux ou rugueux.',
};
const mistakes = [
  ['Appliquer le rendement à toutes les couches à la fois.', 'Le rendement indiqué (par exemple 10 m²/L) vaut pour une couche : deux couches demandent deux fois plus de peinture.'],
  ['Oublier la sous-couche.', 'Sur un plâtre neuf, un support très absorbant ou un changement de couleur marqué, une sous-couche est souvent nécessaire ; calculez-la à part avec son propre rendement.'],
  ['Déduire ce qui ne compte pas.', 'Ne retirez que les portes, fenêtres et baies ; les prises, interrupteurs et radiateurs ne changent presque rien.'],
  ['Acheter au litre près.', 'Gardez un fond pour les retouches, issu du même lot, surtout pour une teinte préparée en magasin.'],
];
const next = [
  ['calculer-surface-m2/', 'Calculer une surface en m²', 'Murs, plafond et ouvertures : la méthode avec exemples.'],
  ['calcul-papier-peint/', 'Calcul papier peint', 'Si vous hésitez entre peinture et papier peint pour un mur.'],
  ['calcul-plinthes/', 'Calcul plinthes', 'Remplacer les plinthes en même temps que les murs.'],
];

export const body = calculatorPage({
  materialApp: true,
  quote: { category: '28', title: 'Faire réaliser vos travaux de peinture', text: 'Comparez des devis de peintres pour votre chantier, gratuitement et sans engagement.' },
  breadcrumb: 'Calcul peinture',
  h1: 'Calcul peinture : combien de litres et de pots ?',
  intro: 'Saisissez la surface ou les dimensions de la pièce, le nombre de couches et le rendement indiqué sur le pot. Le calculateur arrondit au nombre de pots à acheter.',
  form, result, method,
  lead: { categories: [['peinture', 'Travaux de peinture']] },
  example: exampleView, mistakes, next,
});
