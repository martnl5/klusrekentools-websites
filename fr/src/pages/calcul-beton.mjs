import { field, group, row, resultPanel, select } from '../templates/components.mjs';
import { calculatorPage } from '../templates/page.mjs';
import { calcConcrete } from '../assets/js/calc/materials.js';
import { n } from '../templates/fmt.mjs';

const form = `
${group('Dimensions de l’ouvrage', `
  ${field({ name: 'length', label: 'Longueur', unit: 'm', value: '4' })}
  ${field({ name: 'width', label: 'Largeur', unit: 'm', value: '3' })}
  ${field({ name: 'thicknessCm', label: 'Épaisseur ou profondeur', unit: 'cm', value: '12', hint: 'Dalle piétonne ≈ 10 à 12 cm ; consultez un professionnel pour une dalle porteuse ou des fondations.' })}
  ${field({ name: 'reserve', label: 'Réserve (pertes, irrégularités)', unit: '%', value: '5' })}
`)}
${group('Matériaux', `
  ${select({ name: 'cementBag', label: 'Sac de ciment', value: '35', options: [{ value: '25', label: '25 kg' }, { value: '35', label: '35 kg' }] })}
  ${field({ name: 'readyBagYieldL', label: 'Ou : rendement d’un sac de béton prêt à l’emploi', unit: 'L', value: '', required: false, hint: 'Indiqué sur l’emballage (litres de béton frais par sac).' })}
`)}
`;

const result = resultPanel({
  headline: 'Volume de béton', headlineKey: 'volume', sub: 'volumeLine',
  rows: [row('Volume net (sans réserve)', 'netVolume'), row('Ciment (dosage 350 kg/m³)', 'cement'), row('Sable 0/4', 'sand'),
    row('Gravillons 5/20', 'gravel'), row('Eau (ordre de grandeur)', 'water'), row('Sacs de béton prêt à l’emploi', 'readyBags')].join(''),
});

const method = `
<p class="formula">volume = longueur × largeur × épaisseur × (1 + réserve)
ciment = volume × 350 kg/m³   →   sacs = ⌈ ciment ÷ poids du sac ⌉</p>
<p>Pour 1 m³ de béton courant dosé à 350 kg/m³, nous utilisons la recette indicative suivante : <strong>350 kg de ciment, 680 kg de sable 0/4, 1 175 kg de gravillons 5/20 et environ 175 L d’eau</strong>. C’est une hypothèse de chantier courante, pas une norme : suivez les indications du fabricant du ciment et adaptez l’eau à l’humidité des granulats.</p>
<h3>Limites</h3>
<ul>
  <li>Le calcul ne remplace pas une étude de structure : dalles porteuses, fondations et béton armé relèvent d’un professionnel.</li>
  <li>Le rendement d’un sac de béton prêt à l’emploi varie selon la marque : il n’est utilisé que si vous le saisissez.</li>
  <li>Valeurs acceptées : 0,05 à 100 m de côté, épaisseur de 1 à 200 cm, réserve de 0 à 25 %.</li>
</ul>`;

export default {
  slug: 'calcul-beton/',
  title: 'Calcul béton : volume, sacs de ciment, sable et gravier | CalcuBati',
  description: 'Calculez le volume de béton pour une dalle ou une semelle, le nombre de sacs de ciment et les quantités de sable et de gravillons. Calcul gratuit.',
  breadcrumb: 'Calcul béton', kind: 'calculator',
  scripts: ['pages/beton.js', 'ui/lead.js'],
  faq: [
    { q: 'Combien de sacs de ciment pour 1 m³ de béton ?', a: 'Avec un dosage de 350 kg/m³, il faut 10 sacs de 35 kg ou 14 sacs de 25 kg, sans compter la réserve.' },
    { q: 'Comment calculer le volume d’une dalle ?', a: 'Multipliez la longueur par la largeur et par l’épaisseur en mètres. Une dalle de 4 × 3 m et 12 cm d’épaisseur représente 1,44 m³, avant réserve.' },
    { q: 'Quel est le poids d’un m³ de béton ?', a: 'Un béton courant pèse environ 2,4 tonnes par m³, et environ 2,5 tonnes une fois armé (valeurs de calcul de l’Eurocode 1). La norme NF EN 206 range dans les bétons « normaux » ceux de 2 000 à 2 600 kg/m³.' },
    { q: 'Comment calculer le béton d’une fondation (semelle filante) ?', a: 'Multipliez la longueur totale des semelles par leur largeur et leur profondeur, en mètres. 12 m de semelle de 40 cm de large et 30 cm de profondeur représentent 1,44 m³ avant réserve. Les dimensions de la semelle dépendent du sol et des charges : faites-les définir par un professionnel.' },
    { q: 'Quel dosage pour une dalle ?', a: 'Le dosage de 350 kg/m³ est couramment utilisé pour les dalles et fondations de particuliers. Pour un ouvrage porteur, faites valider la composition par un professionnel.' },
  ],
};

const exInput = { length: '4', width: '3', thicknessCm: '12', reserve: '5', cementBag: '35' };
const ex = calcConcrete(exInput);
export const examples = [{ fn: 'calcConcrete', input: exInput, output: ex }];
const exampleView = {
  situation: 'Dalle de 4 × 3 m sur 12 cm d’épaisseur, béton dosé à 350 kg de ciment par m³, 5 % de réserve, sacs de ciment de 35 kg.',
  steps: [
    ['Volume', `4 × 3 × 0,12 = ${n(ex.netVolume, 3)} m³`],
    ['Avec 5 % de réserve', `${n(ex.netVolume, 3)} × 1,05 = ${n(ex.volume, 3)} m³`],
    ['Ciment', `${n(ex.volume, 3)} × 350 = ${n(ex.cementKg, 0)} kg → ${ex.cementBags} sacs de 35 kg`],
    ['Sable et gravillons', `${n(ex.volume, 3)} × 680 = ${n(ex.sandKg, 0)} kg ; ${n(ex.volume, 3)} × 1 175 = ${n(ex.gravelKg, 0)} kg`],
    ['Eau', `${n(ex.volume, 3)} × 175 ≈ ${n(ex.waterL, 0)} L`],
  ],
  result: `<strong>${ex.cementBags} sacs de ciment de 35 kg</strong>, environ ${n(ex.sandKg / 1000, 1)} t de sable et ${n(ex.gravelKg / 1000, 1)} t de gravillons pour ${n(ex.volume, 2)} m³ de béton.`,
  note: 'Le dosage de 350 kg/m³ est un repère courant pour une dalle ; suivez la prescription de votre projet et la fiche du ciment.',
};
const mistakes = [
  ['Confondre centimètres et mètres.', 'Une dalle de 12 cm fait 0,12 m d’épaisseur : une erreur d’unité multiplie le volume par 100.'],
  ['Commander au volume exact.', 'Un fond de forme irrégulier consomme plus que prévu : gardez une réserve de 5 à 10 %.'],
  ['Oublier la fondation de la dalle.', 'La couche de forme compactée (grave, hérisson) et l’isolant éventuel se calculent à part.'],
  ['Ignorer le ferraillage et les joints.', 'Treillis soudé, joints de fractionnement et épaisseur minimale dépendent de l’usage (terrasse, garage) : ils ne sont pas calculés ici.'],
];
const fInput = { length: '12', width: '0,4', thicknessCm: '30', reserve: '5', cementBag: '35' };
const f = calcConcrete(fInput);
const extra = `<section class="foundation" aria-labelledby="foundation-title">
  <h2 id="foundation-title">Fondation : volume de béton d’une semelle filante</h2>
  <p>Une semelle filante se calcule comme une dalle très étroite : <strong>longueur totale × largeur × profondeur</strong>. Saisissez la longueur totale des semelles dans « Longueur », leur largeur dans « Largeur » et leur profondeur dans « Épaisseur ou profondeur ».</p>
  <p>Exemple pour un petit abri de 3 × 3 m : 12 m de semelle de 40 cm de large et 30 cm de profondeur donnent ${n(f.netVolume, 2)} m³, soit ${n(f.volume, 2)} m³ avec 5 % de réserve, ${f.cementBags} sacs de ciment de 35 kg pour un dosage de 350 kg/m³, et environ ${n(f.volume * 2.4, 1)} t de béton frais.</p>
  <p>Ces dimensions sont un exemple de calcul, pas une recommandation : la largeur et la profondeur d’une fondation dépendent du sol, du gel et des charges (DTU 13.1). Faites-les définir par un professionnel.</p>
  <h3>Poids du béton</h3>
  <p>Pour estimer une livraison ou la charge d’une remorque, comptez environ <strong>2,4 t par m³</strong> de béton courant et <strong>2,5 t par m³</strong> de béton armé (valeurs de calcul de l’Eurocode 1). La norme NF EN 206 range dans les bétons « normaux » ceux de 2 000 à 2 600 kg/m³ ; au-dessous on parle de béton léger, au-dessus de béton lourd.</p>
</section>`;

const next = [
  ['calcul-parpaings-briques/', 'Parpaings & briques', 'Monter un mur sur votre fondation : blocs et mortier.'],
  ['calcul-paves/', 'Calcul pavés', 'Pour une allée ou une terrasse posée sur lit de sable plutôt que coulée.'],
  ['niveau-a-bulle/', 'Niveau à bulle', 'Vérifier le niveau ou la pente du coffrage avant de couler.'],
];

export const body = calculatorPage({
  materialApp: true,
  quote: { category: '7', title: 'Faire réaliser votre dalle ou maçonnerie', text: 'Comparez des devis de maçons pour votre dalle ou vos travaux de béton, gratuitement et sans engagement.' },
  breadcrumb: 'Calcul béton',
  h1: 'Calcul béton : volume et sacs de ciment',
  intro: 'Calculez le volume de béton d’une dalle, d’une semelle ou d’un plot, puis les quantités de ciment, de sable et de gravillons pour un béton dosé à 350 kg/m³.',
  form, result, method,
  lead: { categories: [['beton', 'Dalle / béton'], ['maconnerie', 'Maçonnerie']] },
  extra,
  sources: [
    { title: 'Wikipédia — Béton : classification selon la masse volumique (NF EN 206)', url: 'https://fr.wikipedia.org/wiki/B%C3%A9ton#Classification_des_b%C3%A9tons', badge: 'reference' },
  ],
  sourcesMeta: { checked: '3 décembre 2026' },
  example: exampleView, mistakes, next,
});
