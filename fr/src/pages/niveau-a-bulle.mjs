import { url } from '../templates/layout.mjs';
import { slope } from '../assets/js/calc/level.js';
import { exampleBlock, mistakesBlock, nextBlock } from '../templates/page.mjs';

export default {
  slug: 'niveau-a-bulle/',
  title: 'Niveau à bulle en ligne pour smartphone (gratuit) | CalcuBati',
  description: 'Niveau à bulle numérique dans le navigateur : utilisez le capteur de votre téléphone pour vérifier l’horizontalité, avec angle, pente en % et en mm/m.',
  breadcrumb: 'Niveau à bulle', kind: 'calculator',
  scripts: ['pages/niveau.js'],
  faq: [
    { q: 'Le niveau fonctionne-t-il sur ordinateur ?', a: 'Non : un ordinateur n’a généralement pas de capteur d’orientation. Sur ordinateur, la page propose une démonstration que vous pouvez manipuler, qui ne mesure aucun angle réel.' },
    { q: 'Pourquoi faut-il autoriser l’accès aux capteurs ?', a: 'Sur iPhone et iPad, Safari demande votre accord avant de donner l’orientation de l’appareil à une page web. L’autorisation est demandée seulement quand vous appuyez sur « Démarrer la mesure ».' },
    { q: 'Quelle est la précision ?', a: 'Elle dépend des capteurs du téléphone et de sa coque. Calibrez sur une surface connue et utilisez un niveau professionnel pour les travaux qui exigent une grande précision.' },
    { q: 'Comment convertir un angle en pente ?', a: 'La pente en pourcentage vaut la tangente de l’angle × 100. Par exemple, 1° correspond à environ 1,7 %, soit 17 mm par mètre.' },
  ],
};

const s1 = slope(1), s05 = slope(0.5);
export const examples = [{ fn: 'slope', input: 1, output: s1 }, { fn: 'slope', input: 0.5, output: s05 }];
const exampleView = {
  situation: 'Le téléphone indique un écart de 1,0° sur une terrasse, puis de 0,5° sur une étagère de 80 cm.',
  steps: [
    ['Pente pour 1,0°', `tan(1°) × 100 = ${String(s1.percent).replace('.', ',')} %`],
    ['En millimètres par mètre', `tan(1°) × 1 000 ≈ ${s1.mmPerM} mm/m`],
    ['Pour 0,5° (tolérance par défaut)', `${String(s05.percent).replace('.', ',')} %, soit ≈ ${s05.mmPerM} mm/m`],
    ['Sur l’étagère de 80 cm', `${s05.mmPerM} × 0,8 ≈ ${Math.round(s05.mmPerM * 0.8)} mm d’écart entre les deux extrémités`],
  ],
  result: `<strong>1° ≈ ${String(s1.percent).replace('.', ',')} % ≈ ${s1.mmPerM} mm par mètre.</strong> Un demi-degré suffit déjà à décaler une étagère de 80 cm d’environ ${Math.round(s05.mmPerM * 0.8)} mm.`,
};
const mistakes = [
  ['Mesurer avec une coque bombée.', 'Retirez l’étui ou calibrez avec, sur une surface de référence : une coque ou un bloc photo saillant fausse l’angle.'],
  ['Oublier de calibrer.', 'Les capteurs ont un petit décalage propre à chaque appareil : calibrez sur une surface connue avant une mesure fine.'],
  ['Se fier au téléphone pour un ouvrage exigeant.', 'Pour une chape, un grand format de carrelage ou la pose d’une menuiserie, un niveau à bulle de qualité ou un niveau laser reste la référence.'],
];
const next = [
  ['calcul-paves/', 'Calcul pavés', 'Terrasse ou allée : quantités de pavés et de sable.'],
  ['calcul-parpaings-briques/', 'Parpaings & briques', 'Monter un mur droit, rang après rang.'],
  ['calcul-carrelage/', 'Calcul carrelage', 'Préparer la pose sur un support de niveau.'],
];

export const body = `<div class="hero hero--calc">
  <div class="wrap">
    <!--breadcrumb-->
    <p class="eyebrow">Outil</p>
    <h1>Niveau à bulle en ligne</h1>
    <p class="lead">Posez votre téléphone à plat et vérifiez l’horizontalité : l’angle, la pente en % et en mm par mètre s’affichent en direct. Rien n’est enregistré ni envoyé.</p>
  </div>
</div>
<div class="wrap calc-layout">
  <section class="calc-card level" id="niveau" data-level-status="unknown" aria-labelledby="level-title">
    <h2 id="level-title">Mesure</h2>
    <p class="demo-badge" data-demo-badge hidden>Démonstration — ne mesure aucun angle réel</p>
    <div class="level-visual" data-level-visual role="img" aria-label="Niveau : pas encore de mesure">
      <div class="bubble" data-bubble></div>
    </div>
    <div class="level-readout" aria-live="off">
      <div><span>État</span><strong data-level-label>Pas encore de mesure</strong></div>
      <div><span>Angle X</span><strong data-level-x>—</strong></div>
      <div><span>Angle Y</span><strong data-level-y>—</strong></div>
      <div><span>Pente</span><strong data-level-slope>—</strong></div>
    </div>
    <p class="result-status" data-level-message role="status" aria-live="polite">Appuyez sur « Démarrer la mesure » pour autoriser le capteur.</p>
    <div class="field"><label for="level-tolerance">Tolérance « de niveau »</label>
      <select id="level-tolerance" data-level-tolerance aria-describedby="level-tolerance-hint">
        <option value="0.2">0,2° (≈ 3,5 mm/m) — précis</option>
        <option value="0.5" selected>0,5° (≈ 9 mm/m) — courant</option>
        <option value="1">1° (≈ 17 mm/m) — tolérant</option>
      </select>
      <p class="hint" id="level-tolerance-hint">Orange jusqu’à 4 fois la tolérance, rouge au-delà. Un capteur de téléphone ne permet pas toujours la précision la plus fine.</p>
    </div>
    <div class="form-actions">
      <button type="button" class="btn" data-level-start>Démarrer la mesure</button>
      <button type="button" class="btn btn-secondary" data-level-stop hidden>Arrêter</button>
      <button type="button" class="btn btn-secondary" data-level-calibrate hidden>Calibrer sur cette surface</button>
      <button type="button" class="btn btn-secondary" data-level-demo>Essayer la démonstration</button>
    </div>
  </section>
  <div class="calc-side">
    <section class="card" aria-labelledby="howto-title">
      <h2 id="howto-title" class="result-title">Mode d’emploi</h2>
      <ol>
        <li>Ouvrez cette page sur votre téléphone (connexion HTTPS).</li>
        <li>Appuyez sur « Démarrer la mesure » et autorisez l’accès aux capteurs si le navigateur le demande.</li>
        <li>Posez le téléphone sur une surface que vous savez de niveau et appuyez sur « Calibrer ».</li>
        <li>Placez-le sur la surface à contrôler. Vert : écart dans la tolérance choisie ; orange : jusqu’à 4 fois la tolérance ; rouge : au-delà.</li>
      </ol>
      <p class="note note--warn">La mesure réelle demande un téléphone ou une tablette avec capteur d’orientation, une page ouverte en HTTPS et un navigateur qui transmet l’orientation (Safari sur iPhone/iPad après autorisation, Chrome sur Android). Verrouillez l’écran en mode portrait. Sur ordinateur, seule la démonstration est disponible.</p>
      <p class="note">Sur ordinateur, la démonstration se manipule à la souris, au doigt ou avec les flèches du clavier (bulle sélectionnée). Elle sert uniquement à découvrir l’outil.</p>
    </section>
  </div>
</div>
<div class="wrap content">
  ${exampleBlock(exampleView)}
  ${mistakesBlock(mistakes)}
  <details class="method" id="detail-calcul">
    <summary><h2 id="method-title">Hypothèses et détail du calcul</h2></summary>
    <div class="method-body">
    <p>Le navigateur fournit l’orientation de l’appareil (angles bêta et gamma) grâce à ses capteurs. Nous lissons légèrement les valeurs, retirons la calibration et affichons le plus grand des deux écarts. La pente correspond à la tangente de l’angle :</p>
    <p class="formula">pente (%) = tan(angle) × 100      mm par mètre = tan(angle) × 1 000</p>
    <h3>Conditions et limites</h3>
    <ul>
      <li>Fonctionne uniquement dans un navigateur mobile compatible, en HTTPS, avec un capteur d’orientation. Sur iPhone/iPad, l’accès est demandé après votre appui sur le bouton.</li>
      <li>La calibration n’est conservée que pendant la visite.</li>
      <li>La coque, les boutons saillants et la qualité des capteurs influencent le résultat : ce n’est pas un instrument de mesure certifié.</li>
      <li>Sans données du capteur (ordinateur, navigateur non compatible, autorisation refusée), aucun état « de niveau » n’est affiché.</li>
      <li>Calibration : posez le téléphone sur une surface de référence, appuyez sur « Calibrer » ; l’écart mesuré à ce moment est retiré des mesures suivantes jusqu’à la fin de la visite.</li>
    </ul>
    </div>
  </details>
  ${nextBlock(next)}
</div>`;
