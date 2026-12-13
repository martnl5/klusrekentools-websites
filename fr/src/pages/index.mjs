import { url } from '../templates/layout.mjs';

const svg = (d) => `<svg class="tile-ico-svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const ICONS = {
  tegels: 'tegels', verf: 'verf', behang: 'behang', laminaat: 'laminaat', plint: 'plint', beton: 'beton', metsel: 'metsel', iso: 'iso', zon: 'zon',
  surface: svg('M4 4h16v16H4zM4 12h16M12 4v16'),
  paves: svg('M4 5h4v4H4zM10 5h4v4h-4zM16 5h4v4h-4zM4 11h4v4H4zM10 11h4v4h-4zM16 11h4v4h-4z'),
  pac: svg('M12 3c3 4 5 6 5 9a5 5 0 0 1-10 0c0-3 2-5 5-9z'),
  aides: svg('M12 3v18M7 8c0-2 2-3 5-3s5 1 5 3-2 3-5 3-5 1-5 3 2 3 5 3 5-1 5-3'),
  niveau: svg('M3 9h18v6H3zM10 11h4v2h-4z'),
};
const ico = (k) => { const v = ICONS[k]; if (!v) return ''; return v.startsWith('<svg') ? `<i class="tile-ico">${v}</i>` : `<i class="tile-ico"><img src="${url('assets/img/ico/' + v + '.png')}" width="44" height="44" alt="" loading="lazy" decoding="async"></i>`; };
const tile = (slug, title, text, kind, icon) => `<li class="tile tile--${kind}"><a href="${url(slug)}">${ico(icon)}<strong>${title}</strong><span>${text}</span></a></li>`;

export default {
  slug: '',
  title: 'CalcuBati : calculateurs travaux et matériaux gratuits',
  description: 'Calculateurs gratuits arrondis à l’achat : carrelage, peinture, papier peint, parquet, plinthes, béton, pavés, parpaings ; simulateurs PAC, solaire, isolation.',
  breadcrumb: 'Accueil', kind: 'home',
  scripts: [],
  faq: [
    { q: 'Les calculateurs CalcuBati sont-ils gratuits ?', a: 'Oui. Ils fonctionnent dans votre navigateur, sans inscription, et vos saisies ne sont pas envoyées.' },
    { q: 'Les résultats sont-ils fiables ?', a: 'Ce sont des estimations à partir de vos mesures et d’hypothèses détaillées sur chaque page. Vérifiez toujours les dimensions sur place, les fiches des fabricants et, pour les aides, le simulateur officiel France Rénov’.' },
    { q: 'Les règles utilisées valent-elles pour la Belgique ou la Suisse ?', a: 'Non. Les aides, tarifs et seuils utilisés concernent la France métropolitaine. Les calculs de matériaux restent valables partout, à condition d’utiliser les formats de vos produits.' },
  ],
};

export const body = `<div class="hero home-hero">
  <div class="wrap">
    <p class="eyebrow">CalcuBati — Calculateurs gratuits pour vos travaux</p>
    <h1>Calculez vos matériaux et vos projets de rénovation</h1>
    <p class="tagline">Des calculs justes, que vous pouvez vérifier.</p>
    <p class="lead">Des calculateurs qui disent ce qu’il faut acheter, arrondi aux cartons, rouleaux et sacs du commerce, et des simulateurs énergie qui montrent leurs formules, leurs hypothèses et leurs sources. Quand une donnée manque, nous ne l’inventons pas.</p>
    <div class="hero-actions"><a class="btn" href="#sols">Sols et murs</a><a class="btn btn-secondary" href="#maconnerie">Maçonnerie</a><a class="btn btn-secondary" href="#energie">Énergie</a></div>
  </div>
</div>
<div class="wrap">
  <section class="home-section" id="sols" aria-labelledby="sols-title">
    <h2 id="sols-title">Sols et murs</h2>
    <p class="section-intro">Revêtements intérieurs : quantités arrondies aux cartons, pots, rouleaux et paquets. <a href="${url('sols-et-murs/')}">Vue d’ensemble et repères de marge</a></p>
    <ul class="tiles">
      ${tile('calcul-carrelage/', 'Carrelage', 'Carreaux, cartons, mortier joint et colle.', 'materials', 'tegels')}
      ${tile('calcul-peinture/', 'Peinture', 'Litres et pots selon les couches et le rendement.', 'materials', 'verf')}
      ${tile('calcul-papier-peint/', 'Papier peint', 'Lés et rouleaux, mur par mur, avec raccord droit ou sauté.', 'materials', 'behang')}
      ${tile('calcul-parquet-stratifie/', 'Parquet & stratifié', 'Paquets, sous-couche et plinthes.', 'materials', 'laminaat')}
      ${tile('calcul-plinthes/', 'Plinthes', 'Nombre de plinthes à partir du périmètre ou des murs.', 'materials', 'plint')}
      ${tile('calculer-surface-m2/', 'Calculer une surface', 'Sol, murs, pièce en L, périmètre : la méthode avec exemples.', 'materials', 'surface')}
    </ul>
  </section>
  <section class="home-section" id="maconnerie" aria-labelledby="mac-title">
    <h2 id="mac-title">Maçonnerie et extérieur</h2>
    <p class="section-intro">Dalle, mur, terrasse ou allée : volumes, sacs et blocs à commander. <a href="${url('maconnerie-exterieur/')}">Vue d’ensemble et limites</a></p>
    <ul class="tiles">
      ${tile('calcul-beton/', 'Béton', 'Volume, sacs de ciment, sable et gravillons.', 'materials', 'beton')}
      ${tile('calcul-paves/', 'Pavés', 'Pavés par m², joint compris, et sable de pose.', 'materials', 'paves')}
      ${tile('calcul-parpaings-briques/', 'Parpaings & briques', 'Éléments par m² et mortier de montage.', 'materials', 'metsel')}
    </ul>
  </section>
  <section class="home-section" id="energie" aria-labelledby="energy-title">
    <h2 id="energy-title">Rénovation énergétique</h2>
    <p class="section-intro">Ordres de grandeur, coûts et aides, avec des sources datées et des valeurs modifiables. <a href="${url('renovation-energetique/')}">Vue d’ensemble : dans quel ordre ?</a></p>
    <ul class="tiles">
      ${tile('calcul-isolation/', 'Isolation & vitrage', 'Résistance R, coefficient U, épaisseur et fenêtres (Uw).', 'energy', 'iso')}
      ${tile('simulateur-pompe-a-chaleur/', 'Pompe à chaleur', 'Puissance indicative, coûts de chauffage et MaPrimeRénov’ par geste.', 'energy', 'pac')}
      ${tile('simulateur-panneaux-solaires/', 'Panneaux solaires', 'Production en kWh, autoconsommation et surplus injecté.', 'energy', 'zon')}
      ${tile('aides-renovation/', 'Aides à la rénovation 2026', 'MaPrimeRénov’, CEE, TVA à 5,5 % : ce qui s’applique et ce que nous calculons.', 'energy', 'aides')}
    </ul>
  </section>
  <section class="home-section" aria-labelledby="tool-title">
    <h2 id="tool-title">Outil</h2>
    <ul class="tiles">
      ${tile('niveau-a-bulle/', 'Niveau à bulle', 'Le capteur de votre téléphone devient un niveau, avec la pente en % et en mm/m.', 'tool', 'niveau')}
    </ul>
  </section>
  <section class="home-section" aria-labelledby="method-home-title">
    <h2 id="method-home-title">Une méthode de calcul transparente</h2>
    <ol class="method-steps">
      <li><strong>Virgule ou point, au choix</strong>Saisissez 2,5 ou 2.5 : les virgules décimales sont acceptées, les unités sont toujours affichées.</li>
      <li><strong>Une formule visible et un exemple chiffré</strong>Chaque page détaille sa formule, ses hypothèses, ses arrondis et un exemple complet.</li>
      <li><strong>Arrondi à l’achat</strong>Carreaux, rouleaux, plinthes, pots et sacs sont arrondis à l’unité supérieure.</li>
      <li><strong>Des données datées</strong>Aides et tarifs viennent de sources officielles quand elles existent, avec leur date de vérification. Une valeur non confirmée est signalée et reste modifiable.</li>
      <li><strong>Pas de résultat inventé</strong>Sans données suffisantes, aucune économie ni aucun temps de retour n’est affiché.</li>
    </ol>
    <p class="section-intro after-steps">Les calculs se font dans votre navigateur ; vos saisies ne sont pas envoyées. Les règles d’aides et de tarifs concernent la France métropolitaine. <a href="${url('a-propos/')}">Notre méthode en détail</a></p>
  </section>
</div>`;
