import { url } from '../templates/layout.mjs';
import { sourcesBlock } from '../templates/components.mjs';
import frFR from '../assets/js/regions/fr-FR.js';

const d = frFR.datasets;
const mpr = d.mprParGeste;
const ceil = d.incomeCeilings;
const euro = n => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);

// Bedragen uit Service-Public F35083 (vérifié le 1er septembre 2026). PAC-bedragen komen uit de dataset; de overige
// gestes staan alleen op deze uitlegpagina (geen simulator).
const gestures = [
  ['Pompe à chaleur géothermique ou solarothermique', mpr.gestures.pac_geo.tres_modeste, mpr.gestures.pac_geo.modeste, mpr.gestures.pac_geo.intermediaire, mpr.gestures.pac_geo.expenseCap],
  ['Pompe à chaleur air/eau', mpr.gestures.pac_air_eau.tres_modeste, mpr.gestures.pac_air_eau.modeste, mpr.gestures.pac_air_eau.intermediaire, mpr.gestures.pac_air_eau.expenseCap],
  ['Raccordement à un réseau de chaleur ou de froid', 1200, 800, 400, 1800],
  ['Dépose d’une cuve à fioul', 1200, 800, 400, 4000],
  ['Audit énergétique (hors obligation réglementaire)', 500, 400, 300, 800],
];
const gestureRows = gestures.map(([l, a, b, c, cap]) => `<tr><th scope="row">${l}</th><td class="num">${euro(a)}</td><td class="num">${euro(b)}</td><td class="num">${euro(c)}</td><td class="num">${euro(cap)}</td></tr>`).join('');

const ceilTable = (zone, caption) => {
  const z = ceil[zone];
  const rows = [1, 2, 3, 4, 5].map(n => `<tr><th scope="row">${n} personne${n > 1 ? 's' : ''}</th><td class="num">${euro(z.tres_modeste.base[n - 1])}</td><td class="num">${euro(z.modeste.base[n - 1])}</td><td class="num">${euro(z.intermediaire.base[n - 1])}</td></tr>`).join('');
  return `<div class="table-wrap" tabindex="0" role="region" aria-label="${caption}"><table><caption>${caption}</caption>
<thead><tr><th scope="col">Foyer</th><th scope="col">Très modestes (Bleu)</th><th scope="col">Modestes (Jaune)</th><th scope="col">Intermédiaires (Violet)</th></tr></thead>
<tbody>${rows}<tr><th scope="row">Par personne en plus</th><td class="num">+ ${euro(z.tres_modeste.extra)}</td><td class="num">+ ${euro(z.modeste.extra)}</td><td class="num">+ ${euro(z.intermediaire.extra)}</td></tr></tbody></table></div>`;
};

export default {
  slug: 'aides-renovation/',
  title: 'Aides rénovation 2026 : MaPrimeRénov’, CEE et TVA | CalcuBati',
  description: 'MaPrimeRénov’ par geste depuis le 1er septembre 2026, plafonds de revenus, CEE, TVA à 5,5 % et annonce pour 2027 : ce que nos simulateurs prennent en compte.',
  breadcrumb: 'Aides à la rénovation 2026', kind: 'legal', scripts: [],
  faq: [
    { q: 'Peut-on encore obtenir MaPrimeRénov’ pour isoler ses combles ?', a: 'Pas en geste isolé : depuis le 1er septembre 2026, l’isolation ne fait plus partie du parcours par geste. Elle reste possible dans une rénovation d’ampleur accompagnée, et une prime CEE peut être proposée par un fournisseur d’énergie.' },
    { q: 'Quel revenu est pris en compte ?', a: 'Le revenu fiscal de référence du foyer de l’année N-1, soit les revenus 2025 pour une demande déposée en 2026, comparé à des plafonds qui dépendent du nombre de personnes et de la localisation (Île-de-France ou non).' },
    { q: 'Les montants affichés par CalcuBati sont-ils garantis ?', a: 'Non. Ce sont des estimations à partir des barèmes publiés. Seule l’Anah fixe le montant, après dépôt de la demande ; les travaux ne peuvent commencer qu’après l’accusé de réception.' },
  ],
};

export const body = `<div class="hero">
  <div class="wrap">
    <!--breadcrumb-->
    <!--eyebrow-->
    <h1>Aides à la rénovation énergétique en 2026</h1>
    <p class="lead">Ce que disent les sources officielles au 27 novembre 2026, et ce que nos simulateurs en reprennent. Les règles changent souvent : vérifiez votre situation sur le simulateur officiel France Rénov’ avant de signer un devis.</p>
  </div>
</div>
<article class="legal">
  <h2>MaPrimeRénov’ Parcours par geste : ce qui reste aidé</h2>
  <p>Pour les demandes déposées depuis le 1er septembre 2026, le parcours par geste ne finance plus en France métropolitaine que les travaux ci-dessous. Les montants sont des forfaits selon la catégorie de revenus du foyer ; les ménages aux revenus supérieurs (catégorie Rose) n’y ont pas droit en métropole.</p>
  <div class="table-wrap" tabindex="0" role="region" aria-label="Forfaits MaPrimeRénov’ par geste"><table><caption>Forfaits MaPrimeRénov’ par geste en métropole</caption>
  <thead><tr><th scope="col">Travaux</th><th scope="col">Très modestes</th><th scope="col">Modestes</th><th scope="col">Intermédiaires</th><th scope="col">Plafond de dépenses</th></tr></thead>
  <tbody>${gestureRows}</tbody></table></div>
  <p>Conditions principales : logement construit depuis au moins 15 ans (plus de 2 ans si la demande associe la dépose d’une cuve à fioul à l’installation d’une PAC éligible ou au raccordement à un réseau de chaleur ou de froid), résidence principale du propriétaire ou logement loué en résidence principale pendant au moins 6 ans, travaux réalisés par une entreprise RGE (sauf raccordement à un réseau de chaleur), cumul des primes par geste limité à 20 000 € sur 5 ans. ${mpr.worksAfterReceipt}</p>

  <h2>Ce qui n’est plus aidé par geste</h2>
  <p>Depuis le 1er septembre 2026, les travaux d’isolation (combles, rampants, toitures-terrasses, murs, planchers) et le remplacement des fenêtres ne sont plus financés par le parcours par geste. Le ballon thermodynamique, la ventilation et les appareils de chauffage au bois ne figurent pas non plus dans la liste des travaux retenus en métropole. Ces travaux peuvent rester finançables dans une rénovation d’ampleur ou par une prime CEE.</p>

  <h2>Annonce pour 2027 : pompes à chaleur</h2>
  <p>${mpr.announcement.text} Notre simulateur applique le barème 2026 et cesse d’afficher un montant à partir du 1er janvier 2027 tant que les nouvelles règles n’ont pas été vérifiées.</p>

  <h2>Plafonds de revenus 2026</h2>
  <p>La catégorie dépend du <strong>revenu fiscal de référence</strong> (RFR) de l’année N-1 de toutes les personnes du foyer, du nombre de personnes et de la localisation du logement.</p>
  ${ceilTable('horsIdf', 'Plafonds de revenu fiscal de référence 2026 hors Île-de-France')}
  ${ceilTable('idf', 'Plafonds de revenu fiscal de référence 2026 en Île-de-France')}
  <p>Au-delà du plafond « intermédiaires », le foyer est en catégorie « supérieurs » (Rose).</p>

  <h2>Primes CEE (certificats d’économies d’énergie)</h2>
  <p>Les primes CEE sont versées par des fournisseurs d’énergie ou leurs partenaires. Elles sont cumulables avec MaPrimeRénov’ par geste lorsqu’elles sont versées directement par les fournisseurs, et toutes les aides perçues doivent être déclarées à l’Anah. Leur montant et leurs conditions, notamment le moment où l’offre doit être acceptée, varient selon l’offre : lisez-les avant de signer un devis. Nos simulateurs ne calculent pas les primes CEE.</p>

  <p>Pour les travaux engagés depuis le 16 novembre 2026, les plafonds de revenus des CEE ont changé et les bonifications pour certaines rénovations d’ampleur ont été renforcées. Les plafonds MaPrimeRénov’ ci-dessus ne permettent donc pas de déduire le montant d’une prime CEE. Demandez une offre chiffrée au fournisseur avant de signer le devis. <a href="https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000055075316">Arrêté du 5 novembre 2026</a>.</p>

  <h2>TVA à 5,5 %</h2>
  <p>Les travaux de rénovation énergétique réalisés par un professionnel dans un logement achevé depuis plus de 2 ans peuvent être facturés avec une TVA à 5,5 %. L’administration fiscale précise que l’attestation spécifique n’est plus requise. Dans nos simulateurs, saisissez simplement le coût TTC indiqué sur votre devis.</p>

  <h2>Rénovation d’ampleur (Parcours accompagné)</h2>
  <p>Pour une rénovation globale, MaPrimeRénov’ propose un parcours accompagné par un accompagnateur agréé (Mon Accompagnateur Rénov’). Depuis le 1er septembre 2026, les travaux financés dans une maison individuelle doivent laisser un chauffage et une production d’eau chaude sans combustible fossile, sous réserve de l’exception prévue pour le raccordement à un réseau de chaleur ou de froid. Ce parcours n’est pas simulé sur CalcuBati : renseignez-vous auprès d’un conseiller France Rénov’.</p>

  <p>À partir du 1er janvier 2027, le coefficient de conversion de l’électricité dans le DPE et les audits passe de 1,9 à 1,7. L’étiquette du logement peut évoluer à consommation identique. <a href="https://www.ecologie.gouv.fr/presse/dpe-audits-energetiques-publication-larrete-abaissant-facteur-conversion-lelectricite-17-1er">Explication du ministère</a>.</p>

  <h2>Ce que font nos simulateurs</h2>
  <ul>
    <li><a href="${url('simulateur-pompe-a-chaleur/')}">Pompe à chaleur</a> : estimation du forfait par geste (air/eau, géothermique) selon vos revenus, barème des demandes 2026.</li>
    <li><a href="${url('calcul-isolation/')}">Isolation et vitrage</a> : aucun montant d’aide, puisque ces travaux ne sont plus aidés par geste ; indication des seuils techniques des fiches CEE.</li>
    <li><a href="${url('simulateur-panneaux-solaires/')}">Panneaux solaires</a> : pas d’aide calculée ; le tarif d’achat du surplus est modifiable.</li>
  </ul>
  ${sourcesBlock([
    { ...mpr.sources[0], badge: 'official' }, { ...mpr.sources[1], badge: 'official' }, { ...mpr.announcement.source, badge: 'announcement' },
    { title: 'impots.gouv.fr — Quel taux de TVA appliquer pour les travaux réalisés dans les logements ?', url: 'https://www.impots.gouv.fr/professionnel/questions/quel-taux-de-tva-appliquer-pour-les-travaux-realises-dans-les-logements', badge: 'official' },
    { ...mpr.sources[2], badge: 'official' },
    { title: 'Légifrance — conditions de logement pour MaPrimeRénov’', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000054751685/2026-09-01', badge: 'official' },
  ], { checked: '27 novembre 2026', note: 'Barème MaPrimeRénov’ valable pour les demandes déposées du 1er septembre au 31 décembre 2026 ; plafonds de revenus 2026. L’annonce pour 2027 n’avait pas de texte publié à cette date.' })}
</article>`;
