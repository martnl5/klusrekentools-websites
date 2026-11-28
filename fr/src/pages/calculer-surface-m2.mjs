import { n, nf } from '../templates/fmt.mjs';
import { exampleBlock, mistakesBlock, nextBlock } from '../templates/page.mjs';

// Voorbeelden: berekend tijdens de build, nagerekend in tests/unit/examples.test.mjs.
export const examples = [
  { fn: 'rect', input: { l: 4.5, w: 3.2 }, output: 4.5 * 3.2 },
  { fn: 'lshape', input: { a: [5, 4], b: [2, 1.5] }, output: 5 * 4 + 2 * 1.5 },
  { fn: 'walls', input: { l: 4, w: 3.5, h: 2.5, openings: 3.5 }, output: 2 * (4 + 3.5) * 2.5 - 3.5 },
  { fn: 'gable', input: { base: 6, height: 2.4 }, output: (6 * 2.4) / 2 },
  { fn: 'perimeter', input: { l: 4.2, w: 3.1, doors: 1.7 }, output: 2 * (4.2 + 3.1) - 1.7 },
];
const [rect, lshape, walls, gable, perim] = examples.map(e => e.output);

export default {
  slug: 'calculer-surface-m2/',
  title: 'Calcul surface en m² : sol, murs et pièce en L | CalcuBati',
  description: 'Comment calculer une surface en m² : sol rectangulaire, pièce en L, murs moins les ouvertures, pignon et périmètre pour les plinthes. Formules et exemples.',
  breadcrumb: 'Calculer une surface en m²', kind: 'guide', scripts: [],
  faq: [
    { q: 'Comment calculer des m² à partir de centimètres ?', a: 'Convertissez d’abord en mètres (350 cm = 3,50 m), puis multipliez. Si vous multipliez des centimètres, divisez le résultat par 10 000 : 350 × 280 = 98 000 cm², soit 9,8 m².' },
    { q: 'Faut-il déduire les portes et fenêtres ?', a: 'Pour la peinture et le carrelage mural, oui. Pour le papier peint, comptez plutôt les lés sur toute la largeur du mur : une ouverture réduit peu le nombre de rouleaux.' },
    { q: 'Comment calculer la surface d’une pièce en L ?', a: 'Découpez-la en deux rectangles qui ne se chevauchent pas, calculez chaque surface, puis additionnez.' },
  ],
};

const lFigure = `<figure class="figure">
  <svg viewBox="0 0 320 220" role="img" aria-labelledby="fig-l-title fig-l-desc" class="tech-figure">
    <title id="fig-l-title">Pièce en L découpée en deux rectangles</title>
    <desc id="fig-l-desc">Un rectangle A de 5 m sur 4 m et un rectangle B de 2 m sur 1,5 m accolé à sa droite.</desc>
    <rect x="20" y="30" width="200" height="160" class="fig-a"/>
    <rect x="220" y="30" width="80" height="60" class="fig-b"/>
    <text x="120" y="118" class="fig-label">A</text><text x="260" y="66" class="fig-label">B</text>
    <text x="120" y="22" class="fig-dim">5 m</text><text x="8" y="114" class="fig-dim" transform="rotate(-90 8 114)">4 m</text>
    <text x="260" y="22" class="fig-dim">2 m</text><text x="308" y="62" class="fig-dim" transform="rotate(90 308 62)">1,5 m</text>
  </svg>
  <figcaption>Pièce en L : A = 5 × 4 m, B = 2 × 1,5 m. Surface = A + B.</figcaption>
</figure>`;

const exampleView = {
  situation: 'Séjour en L : une partie principale de 5 × 4 m et un retour de 2 × 1,5 m, hauteur 2,50 m.',
  steps: [
    ['Rectangle A', `5 × 4 = ${n(20)} m²`],
    ['Rectangle B', `2 × 1,5 = ${n(3)} m²`],
    ['Surface au sol', `${n(20)} + ${n(3)} = ${n(lshape)} m²`],
  ],
  result: `<strong>${n(lshape)} m²</strong> au sol : c’est la valeur à saisir dans les calculateurs de carrelage ou de parquet (en additionnant les deux rectangles).`,
};

export const body = `<div class="hero">
  <div class="wrap">
    <!--breadcrumb-->
    <!--eyebrow-->
    <h1>Calculer une surface en m² : sol, murs et pièce en L</h1>
    <p class="lead">Toutes les quantités de matériaux partent d’une surface ou d’une longueur bien mesurée. Voici les formules utiles, avec des exemples chiffrés et les erreurs à éviter.</p>
  </div>
</div>
<div class="wrap content guide">
  <section aria-labelledby="g-rect">
    <h2 id="g-rect">Surface d’un sol rectangulaire</h2>
    <p class="formula">surface (m²) = longueur (m) × largeur (m)</p>
    <p>Une pièce de 4,50 × 3,20 m mesure ${n(rect)} m². Mesurez au niveau du sol, au plus large, et d’un mur à l’autre (sous les plinthes si vous les remplacez).</p>
  </section>
  <section aria-labelledby="g-l">
    <h2 id="g-l">Pièce en L ou avec renfoncement</h2>
    <p>Découpez la pièce en rectangles qui ne se chevauchent pas, calculez chacun, puis additionnez. Retranchez ce qui ne sera pas couvert : receveur de douche, îlot fixe, trémie.</p>
    ${lFigure}
  </section>
  ${exampleBlock(exampleView)}
  <section aria-labelledby="g-walls">
    <h2 id="g-walls">Surface des murs</h2>
    <p class="formula">surface des murs = périmètre × hauteur − ouvertures
périmètre = 2 × (longueur + largeur)</p>
    <p>Pour une chambre de 4 × 3,5 m et 2,50 m de haut, avec une porte et une fenêtre totalisant 3,5 m² : 2 × (4 + 3,5) × 2,5 − 3,5 = ${n(walls)} m². Pour la peinture, multipliez ensuite par le nombre de couches. Pour le papier peint, raisonnez en lés plutôt qu’en m².</p>
  </section>
  <section aria-labelledby="g-gable">
    <h2 id="g-gable">Mur en pignon (triangle)</h2>
    <p class="formula">surface du triangle = base × hauteur ÷ 2</p>
    <p>Un pignon de 6 m de large et 2,40 m de haut sous le faîtage fait ${n(gable)} m². Ajoutez la partie rectangulaire du mur en dessous, s’il y en a une.</p>
  </section>
  <section aria-labelledby="g-perim">
    <h2 id="g-perim">Périmètre pour les plinthes</h2>
    <p>Additionnez la longueur de chaque mur et retirez la largeur des portes. Chambre de 4,20 × 3,10 m avec deux portes de 0,85 m : 2 × (4,20 + 3,10) − 1,70 = ${nf(perim)} m de plinthes, avant la marge pour les coupes.</p>
  </section>
  <section aria-labelledby="g-units">
    <h2 id="g-units">Conversions utiles</h2>
    <div class="table-wrap" tabindex="0" role="region" aria-label="Tableau des conversions"><table>
      <thead><tr><th scope="col">De</th><th scope="col">Vers</th><th scope="col">Opération</th></tr></thead>
      <tbody>
        <tr><th scope="row">cm</th><td>m</td><td>÷ 100 (350 cm = 3,50 m)</td></tr>
        <tr><th scope="row">cm²</th><td>m²</td><td>÷ 10 000 (98 000 cm² = 9,8 m²)</td></tr>
        <tr><th scope="row">mm</th><td>m</td><td>÷ 1 000 (12 mm = 0,012 m)</td></tr>
        <tr><th scope="row">m² × épaisseur en m</th><td>m³</td><td>20 m² × 0,03 m = 0,6 m³</td></tr>
      </tbody>
    </table></div>
  </section>
  ${mistakesBlock([
    ['Multiplier des unités différentes.', 'Des mètres par des centimètres donnent un résultat faux d’un facteur 100 : convertissez tout en mètres avant de calculer.'],
    ['Supposer des murs d’équerre.', 'Dans l’ancien, mesurez les deux longueurs opposées et gardez la plus grande pour les quantités.'],
    ['Oublier les zones cachées.', 'Dessous d’un meuble que l’on déplacera, placards, ébrasements de fenêtre : décidez avant de mesurer ce qui sera couvert.'],
  ])}
  ${nextBlock([
    ['calcul-carrelage/', 'Calcul carrelage', 'Carreaux et cartons à partir de la surface.'],
    ['calcul-parquet-stratifie/', 'Parquet & stratifié', 'Paquets, sous-couche et plinthes.'],
    ['calcul-peinture/', 'Calcul peinture', 'Litres et pots selon les couches.'],
    ['calcul-papier-peint/', 'Calcul papier peint', 'Rouleaux à partir des murs, avec raccord.'],
    ['calcul-plinthes/', 'Calcul plinthes', 'Nombre de plinthes à partir du périmètre.'],
  ], 'Calculer les quantités')}
</div>`;
