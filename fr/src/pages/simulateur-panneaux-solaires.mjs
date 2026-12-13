import { field, group, row, resultPanel, select } from '../templates/components.mjs';
import { calculatorPage } from '../templates/page.mjs';
import frFR from '../assets/js/regions/fr-FR.js';
import { solar } from '../assets/js/calc/energy.js';
import { n } from '../templates/fmt.mjs';
import { costTop, costTable } from '../templates/cost.mjs';

const d = frFR.datasets;
const dec = v => String(v).replace('.', ',');

const costTopHtml = costTop({
  title: 'Combien coûtent des panneaux solaires ? L’essentiel',
  date: 'Mis à jour le 13 décembre 2026. Prix indicatifs TTC, pose comprise.',
  cards: [['6 700 – 12 000 €', 'Installation de 3 kWc'], ['10 900 – 20 000 €', 'Installation de 6 kWc'], ['14 000 – 22 000 €', 'Installation de 9 kWc']],
  category: '37', ctaText: 'Obtenir un chiffrage pour votre toiture : comparez des devis d’installateurs.',
  small: 'La TVA de 5,5 % peut s’appliquer jusqu’à 9 kWc sous conditions. <a href="#prix-solaire">Voir le tableau des prix</a>. Formulaire hébergé par notre partenaire ViteUnDevis.com, qui nous verse une commission si votre demande est transmise.',
});
const costTableHtml = costTable({
  id: 'prix-solaire', title: 'Prix d’une installation solaire en 2026', date: 'Mis à jour le 13 décembre 2026. Prix indicatifs TTC, pose comprise.',
  blocks: [
    ['table', 'Prix indicatifs par puissance installée', ['Puissance', 'Prix posé (TTC)', 'Production indicative'], [
      ['3 kWc', '6 700 – 12 000 €', 'environ 2 900 – 4 000 kWh/an'], ['6 kWc', '10 900 – 20 000 €', 'environ 5 800 – 8 000 kWh/an'], ['9 kWc', '14 000 – 22 000 €', 'environ 8 700 – 12 000 kWh/an']]],
    ['small', 'Les fourchettes mélangent des offres très différentes (kits, marques, pose) : c’est un ordre de grandeur, pas un devis. La production dépend de la région, de l’orientation et de l’ombrage (voir PVGIS).'],
    ['h3', 'TVA et aides'],
    ['p', 'La TVA de 5,5 % peut s’appliquer aux installations jusqu’à 9 kWc sous conditions techniques. Elle est de 20 % pour une batterie, au-delà de 9 kWc et pour un kit posé soi-même. La prime à l’autoconsommation n’existe plus pour les demandes de contrat complètes depuis le 5 juin 2026. Le surplus injecté est racheté à 0,011 €/kWh (voir le détail dans la méthode).'],
    ['small', 'Sources prix : <a href="https://www.edf-solutions-solaires.com/guide-solaire/prix-panneau-solaire-3kwc-6kwc-9kwc/" target="_blank" rel="noopener">EDF Solutions Solaires (12 novembre 2026)</a> et <a href="https://www.potentielsolaire.com/prix-panneaux-solaires" target="_blank" rel="noopener">Potentiel Solaire (3 décembre 2026)</a> ; guides commerciaux, les prix réels viennent des devis.'],
  ],
});

const form = `
${group('Installation', `
  ${field({ name: 'kwc', label: 'Puissance crête', unit: 'kWc', value: '3', hint: 'Somme des puissances des panneaux (ex. 8 × 375 Wc = 3 kWc).' })}
  ${select({ name: 'yieldPreset', label: 'Zone (ordre de grandeur)', value: '1100', options: [...d.pvYieldPresets.presets.map(p => ({ value: String(p.value), label: `${p.label} ≈ ${p.value}` })), { value: 'custom', label: 'Valeur PVGIS saisie' }] })}
  ${field({ name: 'yield', label: 'Productible annuel', unit: 'kWh/kWc', value: '1100', hint: 'Pour votre toit : outil PVGIS de la Commission européenne (orientation, inclinaison, ombrage).' })}
`)}
${group('Consommation', `
  ${field({ name: 'consumption', label: 'Consommation électrique annuelle', unit: 'kWh/an', value: '4500', hint: 'Exemple : remplacez par le total de vos factures.' })}
  ${field({ name: 'selfShare', label: 'Part de la production autoconsommée', unit: '%', value: '35', hint: 'Hypothèse à ajuster : souvent 25 à 40 % sans batterie ni pilotage, davantage avec des usages en journée.' })}
`)}
${group('Prix', `
  ${field({ name: 'elecPrice', label: 'Prix de l’électricité achetée', unit: '€/kWh', value: dec(d.electricityPrice.value), hint: 'Valeur par défaut relevée sur un comparateur (Tarif Bleu Base 3–6 kVA, 1er août 2026), non confirmée par la grille officielle : remplacez-la par votre prix.' })}
  ${field({ name: 'feedIn', label: 'Tarif d’achat du surplus', unit: '€/kWh', value: dec(d.pvFeedIn.value), hint: 'Tarif initial S21 pour une demande complète de contrat depuis le 5 juin 2026. Si vous avez déjà un contrat, saisissez votre tarif.' })}
  ${field({ name: 'capPerKWc', label: 'Surplus rémunéré au maximum', unit: 'kWh/kWc/an', value: String(d.pvFeedIn.capKWhPerKWc), required: false, hint: 'Plafond annuel du contrat S21. Vous pouvez le modifier.' })}
  ${field({ name: 'maintenance', label: 'Entretien, assurance, onduleur', unit: '€/an', value: '', required: false })}
  ${field({ name: 'investment', label: 'Coût TTC de l’installation (devis)', unit: '€', value: '', required: false, wide: true, hint: 'Nécessaire pour un temps de retour.' })}
`)}
`;

const result = resultPanel({
  headline: 'Production annuelle estimée', headlineKey: 'production', sub: 'productionLine',
  rows: [row('Autoconsommée', 'selfConsumed'), row('Injectée sur le réseau (surplus)', 'surplus'), row('dont surplus non rémunéré (plafond)', 'unpaidSurplus'),
    row('Couverture de votre consommation', 'coverage'), row('Économie sur la facture', 'avoided'), row('Vente du surplus', 'sales'),
    row('Gain net annuel', 'net'), row('Temps de retour', 'payback')].join(''),
  extra: '<p class="note note--warn" data-out="paybackNote" data-show="paybackNote"></p><p class="note">Avec un tarif d’achat très bas, la rentabilité dépend presque entièrement de l’électricité que vous consommez vous-même.</p>',
});

const method = `
<h3>kWc, kWh, autoconsommation et surplus</h3>
<p>Le <strong>kWc</strong> (kilowatt-crête) est la puissance des panneaux en conditions de test. Le <strong>kWh</strong> est l’énergie produite sur une période. Le lien entre les deux est le productible, en kWh par kWc et par an, qui dépend du lieu, de l’orientation, de l’inclinaison et des ombres.</p>
<p class="formula">production (kWh/an) = puissance (kWc) × productible (kWh/kWc/an)
autoconsommée = min(production × part autoconsommée, consommation annuelle)
surplus = production − autoconsommée ; surplus rémunéré = min(surplus, plafond × kWc)
gain net = autoconsommée × prix élec. + surplus rémunéré × tarif d’achat − entretien
temps de retour = coût TTC ÷ gain net   — uniquement si le gain net est positif</p>
<h3>Données utilisées</h3>
<ul>
  <li>Productibles par zone : ordres de grandeur pour une orientation sud et environ 30° d’inclinaison, sans ombrage. Ce ne sont pas des données officielles par commune : utilisez PVGIS pour votre adresse.</li>
  <li>Tarif d’achat du surplus : ${dec(d.pvFeedIn.value)} €/kWh hors TVA à l’origine du contrat pour les demandes complètes de contrat depuis le 5 juin 2026 (arrêté du 1er juin 2026), avec un surplus rémunéré limité à ${d.pvFeedIn.capKWhPerKWc} kWh par kWc et par an. La prime à l’autoconsommation n’existe plus pour ces demandes. Le tarif peut évoluer : vérifiez-le avant de signer.</li>
  <li>Le simulateur applique le tarif saisi à une seule année. Le contrat S21 prévoit une indexation de 2 % à chaque date anniversaire.</li>
  <li>Pas de projection de la hausse des prix, de la dégradation des panneaux ni du remplacement de l’onduleur.</li>
  <li><strong>Pas de calcul de CO₂ évité.</strong> Il faudrait choisir un facteur d’émission (moyen ou marginal) pour l’électricité remplacée et tenir compte de la fabrication des panneaux. L’électricité française étant déjà très peu carbonée, le résultat dépend fortement de ce choix ; nous n’avons pas retenu de facteur suffisamment établi pour afficher un chiffre.</li>
  <li>La TVA réduite de 5,5 % peut s’appliquer aux installations jusqu’à 9 kWc sous conditions : elle est supposée incluse dans le coût TTC que vous saisissez.</li>
</ul>
<p>Pour comparer les façons de consommer ou de vendre votre production et préparer les démarches de raccordement, consultez <a href="https://www.mon-parcours-solaire.org/">Mon Parcours Solaire</a>, un outil gratuit créé avec le soutien de l’ADEME et de la DGEC.</p>`;

export default {
  slug: 'simulateur-panneaux-solaires/',
  title: 'Calcul panneaux solaires : production et économies | CalcuBati',
  description: 'Estimez la production de vos panneaux solaires en kWh, la part autoconsommée, la vente du surplus au tarif 2026 et le temps de retour. Hypothèses transparentes.',
  breadcrumb: 'Simulateur panneaux solaires', kind: 'calculator',
  scripts: ['pages/solaire.js', 'ui/lead.js'],
  faq: [
    { q: 'Combien coûte une installation de panneaux solaires ?', a: 'D’après deux guides de prix de fin 2026, une installation de 3 kWc coûte environ 6 700 à 12 000 € TTC posée, 6 kWc environ 10 900 à 20 000 € et 9 kWc environ 14 000 à 22 000 €. Comparez plusieurs devis.' },
    { q: 'Combien produit une installation de 3 kWc ?', a: 'Environ 2 900 à 4 000 kWh par an en France métropolitaine selon la région, l’orientation et l’ombrage. Utilisez PVGIS pour votre adresse exacte.' },
    { q: 'Quel est le tarif de rachat du surplus en 2026 ?', a: 'Pour une installation éligible au contrat S21 et une demande complète de contrat depuis le 5 juin 2026, le tarif initial est de 0,011 € par kWh hors TVA, avec un plafond de 1 600 kWh rémunérés par kWc et par an. Si vous avez déjà un contrat, vérifiez le tarif qui y figure.' },
    { q: 'Pourquoi le simulateur n’affiche-t-il pas de CO₂ évité ?', a: 'Le résultat dépend du facteur d’émission choisi pour l’électricité remplacée (moyen ou marginal) et de l’empreinte de fabrication des panneaux. Faute de facteur suffisamment établi pour ce calcul, nous préférons ne pas afficher de chiffre.' },
    { q: 'Les panneaux solaires sont-ils encore rentables ?', a: 'Cela dépend surtout de la part de production que vous consommez vous-même, car chaque kWh autoconsommé évite un achat à environ 0,20 €. Le simulateur calcule un temps de retour seulement si le gain annuel est positif.' },
  ],
};

const exInput = { kwc: '3', yield: '1100', selfShare: '40', consumption: '4500', elecPrice: '0,2001', feedIn: '0,011', capPerKWc: '1600', maintenance: '0' };
const ex = solar(exInput);
export const examples = [{ fn: 'solar', input: exInput, output: ex }];
const exampleView = {
  situation: 'Installation de 3 kWc, productible supposé de 1 100 kWh/kWc/an (zone Centre/Ouest), 40 % de la production consommée sur place, foyer consommant 4 500 kWh/an, électricité à 0,2001 €/kWh, surplus vendu 0,011 €/kWh.',
  steps: [
    ['Production annuelle', `3 × 1 100 = ${n(ex.production, 0)} kWh`],
    ['Autoconsommée (40 %)', `${n(ex.production, 0)} × 0,40 = ${n(ex.selfConsumed, 0)} kWh`],
    ['Injectée sur le réseau', `${n(ex.production, 0)} − ${n(ex.selfConsumed, 0)} = ${n(ex.surplus, 0)} kWh`],
    ['Économie sur la facture', `${n(ex.selfConsumed, 0)} × 0,2001 = ${n(ex.avoided, 0)} €/an`],
    ['Vente du surplus', `${n(ex.paidSurplus, 0)} × 0,011 = ${n(ex.sales, 0)} €/an`],
  ],
  result: `<strong>≈ ${n(ex.net, 0)} € par an</strong> avec ces hypothèses : l’essentiel vient de l’électricité autoconsommée, pas de la vente du surplus.`,
  note: 'Productible, taux d’autoconsommation et tarifs sont des hypothèses de l’exemple. Le prix d’achat de l’électricité est un exemple. Le tarif initial de vente du surplus provient de l’arrêté S21.',
};
const mistakes = [
  ['Compter toute la production comme une économie.', 'Le surplus injecté est payé bien moins cher que l’électricité achetée : c’est la part autoconsommée qui pèse.'],
  ['Utiliser un productible national.', 'La production dépend de la région, de l’orientation, de l’inclinaison et des ombres : PVGIS (Commission européenne) donne une estimation pour votre adresse.'],
  ['Augmenter la puissance sans consommer en journée.', 'Plus de kWc sans consommation en journée augmente surtout le surplus, peu rémunéré.'],
  ['Oublier l’onduleur.', 'Il dure en général moins longtemps que les panneaux : intégrez son remplacement si vous calculez un temps de retour.'],
];
const next = [
  ['simulateur-pompe-a-chaleur/', 'Simulateur pompe à chaleur', 'Puissance et consommation électrique d’une PAC.'],
  ['calcul-isolation/', 'Isolation & vitrage', 'Réduire d’abord la consommation de chauffage.'],
  ['renovation-energetique/', 'Rénovation énergétique', 'Tous les simulateurs énergie et les aides.'],
];

export const body = calculatorPage({
  quote: { category: '37', title: 'Faire chiffrer votre installation solaire', text: 'Comparez des devis d’installateurs pour une installation photovoltaïque, gratuitement et sans engagement.' },
  breadcrumb: 'Simulateur panneaux solaires',
  h1: 'Simulateur panneaux solaires : production et rentabilité',
  intro: 'Convertissez la puissance de vos panneaux (kWc) en production annuelle (kWh), puis répartissez-la entre autoconsommation et surplus injecté. Prix et tarif d’achat restent modifiables.',
  costTop: costTopHtml, costTable: costTableHtml,
  form, result, method,
  sources: [
    { title: 'EDF Solutions Solaires — prix 3, 6 et 9 kWc (12 novembre 2026)', url: 'https://www.edf-solutions-solaires.com/guide-solaire/prix-panneau-solaire-3kwc-6kwc-9kwc/', badge: 'secondary' }, { title: 'Potentiel Solaire — prix des panneaux solaires (3 décembre 2026)', url: 'https://www.potentielsolaire.com/prix-panneaux-solaires', badge: 'secondary' },
    { ...d.pvFeedIn.sources[0], badge: 'official' }, { ...d.pvFeedIn.sources[1], badge: 'reference' },
    ...d.pvYieldPresets.sources.map(x => ({ ...x, badge: 'reference' })), ...d.electricityPrice.sources.map(x => ({ ...x, badge: 'secondary' })),
  ],
  sourcesMeta: { checked: '27 novembre 2026', note: `${d.pvFeedIn.note} ${d.electricityPrice.note}` },
  lead: { categories: [['solaire', 'Panneaux solaires']] },
  example: exampleView, mistakes, next,
});
