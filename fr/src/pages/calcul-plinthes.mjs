import { field, group, row, resultPanel, radios, when, repeatList } from '../templates/components.mjs';
import { calculatorPage } from '../templates/page.mjs';
import { calcPlinths } from '../assets/js/calc/materials.js';
import { n } from '../templates/fmt.mjs';

const wallFields = i => field({ name: `wallL_${i}`, label: 'Longueur', unit: 'm', value: i === '__i__' ? '' : ['4,2', '3,5', '4,2', '3,5'][i] ?? '', wide: true });

const form = `
${radios({ name: 'mode', legend: 'Comment voulez-vous saisir les longueurs ?', value: 'perimeter', toggle: true, options: [{ value: 'perimeter', label: 'Périmètre total' }, { value: 'walls', label: 'Mur par mur' }] })}
${when('mode', 'perimeter', group('Périmètre', field({ name: 'perimeter', label: 'Périmètre de la pièce', unit: 'm', value: '15,4', wide: true, hint: 'Pièce rectangulaire : 2 × (longueur + largeur).' })), 'perimeter')}
${when('mode', 'walls', group('Longueur de chaque mur', repeatList({ count: 4, fields: wallFields, addLabel: 'Ajouter un mur', note: 'Jusqu’à 20 murs.' })), 'perimeter')}
${group('Déductions et conditionnement', `
  ${field({ name: 'excluded', label: 'Longueurs à exclure', unit: 'm', value: '0,9', required: false, hint: 'Portes, baies, meubles encastrés : additionnez leurs largeurs.', wide: true })}
  ${field({ name: 'waste', label: 'Marge de coupe', unit: '%', value: '10', hint: 'Coupes d’angle et raccords : 10 % est courant, plus pour beaucoup d’angles.' })}
  ${field({ name: 'pieceLength', label: 'Longueur d’une plinthe', unit: 'm', value: '2,4', hint: 'Longueur de vente indiquée par le magasin (ex. 2,40 m).' })}
  ${field({ name: 'price', label: 'Prix par plinthe', unit: '€', value: '', required: false })}
`)}
`;

const result = resultPanel({
  headline: 'Plinthes à acheter', headlineKey: 'pieces', sub: 'piecesLine',
  rows: [row('Longueur totale', 'gross'), row('Longueur à exclure', 'excluded'), row('Longueur à poser', 'net'),
    row('Avec marge de coupe', 'withWaste'), row('Longueur achetée', 'bought'), row('Reste estimé', 'leftover'), row('Coût estimé', 'cost')].join(''),
});

const method = `
<p class="formula">longueur à poser = périmètre (ou somme des murs) − longueurs exclues
plinthes = ⌈ longueur à poser × (1 + marge) ÷ longueur d’une plinthe ⌉</p>
<p>Le résultat est arrondi à la <strong>plinthe entière</strong> supérieure : on ne peut acheter que des longueurs de vente complètes. C’est la même règle que dans le calculateur parquet et stratifié, qui utilise une marge fixe de 10 %.</p>
<h3>Hypothèses et limites</h3>
<ul>
  <li>Le calcul se fait sur la longueur totale : les chutes d’un mur peuvent servir sur un autre. Si vous ne voulez aucun raccord sur un mur, comptez ce mur à part.</li>
  <li>Les angles rentrants et sortants consomment de la longueur en coupe d’onglet : augmentez la marge si la pièce en a beaucoup.</li>
  <li>Les accessoires (angles préformés, embouts, colle, pointes) ne sont pas comptés.</li>
  <li>Valeurs acceptées : périmètre jusqu’à 2 000 m, murs de 0,05 à 200 m, plinthe de 0,1 à 6 m, marge de 0 à 30 %.</li>
</ul>`;

export default {
  slug: 'calcul-plinthes/',
  title: 'Calcul plinthes : nombre de plinthes et longueur à acheter | CalcuBati',
  description: 'Calculez le nombre de plinthes à acheter à partir du périmètre ou des murs, en déduisant portes et meubles, avec marge de coupe et prix.',
  breadcrumb: 'Calcul plinthes', kind: 'calculator',
  scripts: ['pages/plinthes.js', 'ui/lead.js'],
  faq: [
    { q: 'Comment calculer le nombre de plinthes ?', a: 'Mesurez le périmètre de la pièce, retirez la largeur des portes, ajoutez une marge de coupe d’environ 10 %, puis divisez par la longueur d’une plinthe et arrondissez au-dessus.' },
    { q: 'Faut-il compter les portes ?', a: 'Non : la plinthe s’arrête au chambranle. Déduisez la largeur de chaque porte, ainsi que les meubles encastrés devant lesquels vous ne posez pas de plinthe.' },
    { q: 'Quelle est la longueur d’une plinthe ?', a: 'En magasin de bricolage, les plinthes en MDF se vendent surtout en 2,20 m, 2,24 m, 2,40 m ou 2,44 m. Certaines se vendent au mètre linéaire. Vérifiez la longueur sur l’étiquette : elle change le nombre de plinthes à acheter.' },
    { q: 'Quelle hauteur de plinthe choisir ?', a: 'Les hauteurs courantes vont d’environ 7 cm à 15 cm ; 7 à 8 cm est la plus courante dans les gammes standard, 10 à 15 cm se voit dans les pièces hautes ou de style ancien. Ce n’est pas une norme : c’est un choix esthétique, et la plinthe doit couvrir le joint de dilatation du sol.' },
  ],
};

const exInput = { mode: 'walls', wallL_0: '4,2', wallL_1: '3,1', wallL_2: '4,2', wallL_3: '3,1', excluded: '1,7', waste: '10', pieceLength: '2,4' };
const ex = calcPlinths(exInput);
export const examples = [{ fn: 'calcPlinths', input: exInput, output: ex }];
const exampleView = {
  situation: 'Chambre de 4,20 × 3,10 m avec deux portes de 0,85 m, plinthes vendues en 2,40 m, 10 % pour les coupes d’angle.',
  steps: [
    ['Longueur des murs', `4,20 + 3,10 + 4,20 + 3,10 = ${n(ex.gross)} m`],
    ['Moins deux portes', `${n(ex.gross)} − 1,70 = ${n(ex.net)} m`],
    ['Avec 10 % de coupes', `${n(ex.net)} × 1,10 = ${n(ex.withWaste)} m`],
    ['Plinthes de 2,40 m', `${n(ex.withWaste)} ÷ 2,40 = ${n(ex.withWaste / 2.4)} → ${ex.pieces} plinthes`],
  ],
  result: `<strong>${ex.pieces} plinthes de 2,40 m</strong> : ${n(ex.bought)} m achetés, ${n(ex.leftover)} m de reste après les coupes prévues.`,
};
const mistakes = [
  ['Oublier de déduire les portes.', 'Pas de plinthe au droit d’une porte : retirez la largeur de chaque ouverture.'],
  ['Compter au mètre près.', 'Les coupes d’angle et les chutes trop courtes pour un autre mur font perdre de la longueur : gardez environ 10 %.'],
  ['Raisonner en mètres au lieu de pièces.', 'Les plinthes se vendent en longueurs fixes (par exemple 2,40 m) : c’est le nombre de pièces qu’il faut commander.'],
  ['Sous-estimer les angles.', 'Chaque angle rentrant ou sortant demande une coupe ou une pièce d’angle : plus il y a d’angles, plus la marge doit être élevée.'],
];
const ex22 = calcPlinths({ ...exInput, pieceLength: '2,2' });
const dimensions = `<section class="dimensions" aria-labelledby="dim-title">
  <h2 id="dim-title">Dimensions courantes des plinthes</h2>
  <p>Repères relevés en décembre 2026 dans les gammes de plinthes en MDF de grandes enseignes de bricolage en France (Leroy Merlin, Brico Dépôt). Ce ne sont pas des normes : vérifiez toujours l’étiquette du produit choisi.</p>
  <div class="table-wrap" tabindex="0" role="region" aria-label="Dimensions courantes des plinthes"><table>
    <caption>Dimensions courantes des plinthes en MDF</caption>
    <thead><tr><th scope="col">Dimension</th><th scope="col">Valeurs courantes</th><th scope="col">À savoir</th></tr></thead>
    <tbody>
      <tr><th scope="row">Longueur</th><td>2,20 m · 2,24 m · 2,40 m · 2,44 m</td><td>Certaines plinthes se vendent aussi au mètre linéaire.</td></tr>
      <tr><th scope="row">Hauteur</th><td>environ 5 · 7 · 8 · 10 · 12 · 15 cm</td><td>7 à 8 cm est le plus courant dans les gammes standard ; 10 à 15 cm pour un style ancien ou une pièce haute.</td></tr>
      <tr><th scope="row">Épaisseur</th><td>9 à 16 mm</td><td>Une plinthe plus épaisse cache mieux un mur irrégulier ou une ancienne plinthe (surplinthe de rénovation ≈ 19 mm).</td></tr>
    </tbody>
  </table></div>
  <p>La longueur de vente compte : pour la chambre de l’exemple (${n(ex.withWaste)} m avec la marge), il faut <strong>${ex.pieces} plinthes de 2,40 m</strong> mais <strong>${ex22.pieces} plinthes de 2,20 m</strong>. Saisissez la longueur exacte du produit dans le calculateur.</p>
</section>`;

const next = [
  ['calcul-parquet-stratifie/', 'Parquet & stratifié', 'Paquets de lames et sous-couche pour la même pièce.'],
  ['calcul-carrelage/', 'Calcul carrelage', 'Plinthes carrelées assorties au sol.'],
  ['calculer-surface-m2/', 'Calculer une surface en m²', 'Mesurer le périmètre d’une pièce en L.'],
];

export const body = calculatorPage({
  materialApp: true,
  breadcrumb: 'Calcul plinthes',
  h1: 'Calcul plinthes : combien de plinthes acheter ?',
  intro: 'Indiquez le périmètre ou la longueur de chaque mur, les longueurs à exclure et la longueur de vente : vous obtenez le nombre de plinthes entières à acheter.',
  form, result, method,
  lead: { categories: [['sols', 'Pose de sol et plinthes']] },
  extra: dimensions,
  sources: [
    { title: 'Leroy Merlin — Plinthe médium (MDF) réversible 12 × 70 mm, L. 2,44 m', url: 'https://www.leroymerlin.fr/produits/plinthe-medium-mdf-reversible-12-x-70-mm-l-2-44-m-68770170.html', badge: 'reference' },
    { title: 'Leroy Merlin — Plinthe médium (MDF) arrondie 14 × 80 mm, L. 2,2 m', url: 'https://www.leroymerlin.fr/produits/plinthe-medium-mdf-arrondie-14-x-80-mm-l-2-2-m-68766733.html', badge: 'reference' },
    { title: 'Leroy Merlin — Plinthe médium (MDF) moulurée 16 × 150 mm, L. 2,24 m', url: 'https://www.leroymerlin.fr/produits/plinthe-medium-mdf-mouluree-16-x-150-mm-l-2-24-m-68766831.html', badge: 'reference' },
    { title: 'Leroy Merlin — Surplinthe de rénovation MDF 19 × 110 mm, L. 2,4 m', url: 'https://www.leroymerlin.fr/produits/surplinthe-de-renovation-medium-mdf-melamine-blanc-19-x-110-mm-l-2-4-m-70540995.html', badge: 'reference' },
    { title: 'Brico Dépôt — Plinthe MDF brut réversible 9 × 69 × 2400 mm', url: 'https://www.bricodepot.fr/p/5059340803326/plinthe-mdf-brut-reversible-9x69x2400-mm', badge: 'reference' },
  ],
  sourcesMeta: { checked: '3 décembre 2026', note: 'Dimensions relevées dans les fiches produits ; les gammes changent selon les magasins.' },
  example: exampleView, mistakes, next,
});
