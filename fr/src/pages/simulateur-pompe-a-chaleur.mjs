import { field, group, row, resultPanel, select, radios, checkbox } from '../templates/components.mjs';
import { calculatorPage } from '../templates/page.mjs';
import { url } from '../templates/layout.mjs';
import frFR from '../assets/js/regions/fr-FR.js';
import { heatPumpSizing } from '../assets/js/calc/energy.js';
import { n } from '../templates/fmt.mjs';
import { costTop, costTable } from '../templates/cost.mjs';

const mpr = frFR.datasets.mprParGeste;
const ceil = frFR.datasets.incomeCeilings;
const elec = frFR.datasets.electricityPrice;
const euro = n => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
const priceStr = String(elec.value).replace('.', ',');

const costDate = 'Mis à jour le 13 décembre 2026. Prix indicatifs TTC, pose comprise, avant aides.';
const costTopHtml = costTop({
  title: 'Combien coûte une pompe à chaleur ? L’essentiel',
  date: costDate,
  cards: [['9 000 – 18 000 €', 'PAC air/eau posée (TVA 5,5 %)'], ['10 000 – 25 000 €', 'PAC géothermique (sur devis après étude)'], [`jusqu’à ${euro(mpr.gestures.pac_air_eau.tres_modeste)}`, 'MaPrimeRénov’ par geste, air/eau, revenus très modestes (2026)']],
  category: '158', ctaText: 'Obtenir un chiffrage pour votre logement : comparez des devis d’installateurs.',
  small: 'Les fourchettes varient selon la source et le logement. <a href="#prix-pac">Voir le tableau des prix et des aides</a>. Formulaire hébergé par notre partenaire ViteUnDevis.com, qui nous verse une commission si votre demande est transmise.',
});
const costTableHtml = costTable({
  id: 'prix-pac', title: 'Prix d’une pompe à chaleur et aides en 2026', date: costDate,
  blocks: [
    ['table', 'Prix indicatifs par type de pompe à chaleur', ['Type', 'Prix posé (TTC)', 'Aide MaPrimeRénov’ par geste'], [
      ['Air/air (climatisation réversible)', 'monosplit 2 000 – 4 000 € ; multisplit 3 000 – 13 000 €', 'Non éligible'],
      ['Air/eau', '9 000 – 18 000 €', `${euro(mpr.gestures.pac_air_eau.tres_modeste)} / ${euro(mpr.gestures.pac_air_eau.modeste)} / ${euro(mpr.gestures.pac_air_eau.intermediaire)}*`],
      ['Géothermique (sol/eau, eau/eau)', '10 000 – 25 000 € environ, sur devis après étude', `${euro(mpr.gestures.pac_geo.tres_modeste)} / ${euro(mpr.gestures.pac_geo.modeste)} / ${euro(mpr.gestures.pac_geo.intermediaire)}*`]]],
    ['small', `* Forfaits 2026 pour les revenus très modestes / modestes / intermédiaires (métropole), pour une demande déposée en 2026, sous conditions (entreprise RGE, logement de plus de 15 ans). Plafond de dépenses : ${euro(mpr.gestures.pac_air_eau.expenseCap)} (air/eau), ${euro(mpr.gestures.pac_geo.expenseCap)} (géothermique).`],
    ['h3', 'TVA et autres aides'],
    ['p', 'La TVA est de 5,5 % pour l’achat et la pose d’une pompe à chaleur air/eau ou géothermique dans un logement de plus de deux ans, par une entreprise RGE. Un appareil acheté seul est à 20 %. Les primes CEE (Coup de pouce Chauffage) s’ajoutent selon le fournisseur : demandez le montant avant de signer.'],
    ['p', `<strong>2027 :</strong> ${mpr.announcement.text} Vérifiez les règles en vigueur à la date de votre devis.`],
    ['small', 'Sources prix : <a href="https://proxi.totalenergies.fr/particuliers/actualites/prix-d-une-pompe-a-chaleur-le-guide-complet-2026" target="_blank" rel="noopener">TotalEnergies Proxi (30 novembre 2026)</a> et <a href="https://www.hellowatt.fr/pompe-a-chaleur/installation-pompe-chaleur/prix-pompe-a-chaleur" target="_blank" rel="noopener">Hello Watt (11 décembre 2026)</a> ; ce sont des guides commerciaux, les prix réels viennent des devis. Aides : voir les sources officielles en bas de page.'],
  ],
});

const form = `
${group('1. Puissance indicative', `
  ${field({ name: 'surface', label: 'Surface chauffée', unit: 'm²', value: '100' })}
  ${field({ name: 'height', label: 'Hauteur sous plafond moyenne', unit: 'm', value: '2,5' })}
  ${select({ name: 'g', label: 'Niveau d’isolation du logement', value: '1.2', wide: true, options: [
    { value: '0.65', label: 'Très bien isolé (construction récente, BBC)' }, { value: '0.9', label: 'Bien isolé (murs, toiture et fenêtres rénovés)' },
    { value: '1.2', label: 'Isolation partielle (années 1980–2000)' }, { value: '1.6', label: 'Peu isolé' }, { value: '2', label: 'Non isolé (avant 1975, sans travaux)' }],
    hint: 'Coefficient G indicatif (W/m³·K) : ce n’est pas une mesure de votre logement.' })}
  ${select({ name: 'tBase', label: 'Température extérieure de base', value: '-7', wide: true, options: [
    { value: '-15', label: '−15 °C : montagne, Est continental' }, { value: '-10', label: '−10 °C : Nord-Est, Centre continental' },
    { value: '-7', label: '−7 °C : Nord, Île-de-France, Centre' }, { value: '-5', label: '−5 °C : Ouest atlantique' }, { value: '-2', label: '−2 °C : littoral méditerranéen' }],
    hint: 'Ordres de grandeur. L’installateur utilise la température de base de votre commune.' })}
  ${field({ name: 'tIn', label: 'Température intérieure visée', unit: '°C', value: '19', required: false })}
`, 'Une puissance fiable demande un calcul des déperditions pièce par pièce (étude thermique). Cette estimation sert uniquement à situer l’ordre de grandeur.')}
${group('2. Coûts de chauffage actuels et futurs', `
  ${select({ name: 'energy', label: 'Énergie de chauffage actuelle', value: 'gaz', wide: true, options: [
    { value: 'gaz', label: 'Gaz naturel (kWh sur la facture)' }, { value: 'fioul', label: 'Fioul (litres)' }, { value: 'elec', label: 'Électricité, radiateurs (kWh)' }] })}
  ${field({ name: 'consumption', label: 'Consommation annuelle de chauffage', unit: '<span data-unit-cons>kWh/an</span>', value: '', required: false, hint: 'Sur vos factures, hors eau chaude et cuisson si possible.' })}
  ${field({ name: 'unitPrice', label: 'Prix de cette énergie', unit: '<span data-unit-price>€/kWh</span>', value: '', required: false, hint: 'Prix TTC du kWh ou du litre sur votre facture, abonnement exclu.' })}
  ${field({ name: 'efficiency', label: 'Rendement du chauffage actuel', unit: '', value: '0,85', hint: 'Ex. chaudière ancienne 0,75 ; condensation 0,9 ; radiateurs électriques 1.' })}
  ${field({ name: 'scop', label: 'SCOP de la pompe à chaleur', unit: '', value: '3', hint: 'Sur la fiche produit, pour votre régime d’eau : radiateurs ≈ 2,5–3,2 ; plancher chauffant ≈ 3,5–4,5.' })}
  ${field({ name: 'elecPrice', label: 'Prix de l’électricité', unit: '€/kWh', value: priceStr, hint: `Valeur par défaut relevée sur un comparateur (Tarif Bleu option Base 3–6 kVA, 1er août 2026), non confirmée par la grille officielle : remplacez-la par le prix de votre contrat.` })}
  ${field({ name: 'maintOld', label: 'Entretien annuel actuel', unit: '€/an', value: '', required: false })}
  ${field({ name: 'maintNew', label: 'Entretien annuel de la PAC', unit: '€/an', value: '', required: false })}
  ${field({ name: 'investment', label: 'Coût TTC du projet (devis)', unit: '€', value: '', required: false, wide: true, hint: 'Nécessaire pour un temps de retour.' })}
`)}
${group('3. MaPrimeRénov’ par geste (estimation indicative)', `
  ${select({ name: 'gesture', label: 'Type de pompe à chaleur', value: 'pac_air_eau', wide: true, options: [
    { value: 'pac_air_eau', label: 'Air/eau' }, { value: 'pac_geo', label: 'Géothermique ou solarothermique' }, { value: 'pac_air_air', label: 'Air/air (climatisation réversible)' }] })}
  ${select({ name: 'occupancy', label: 'Votre situation', value: 'occupant', wide: true, options: [
    { value: 'occupant', label: 'Propriétaire occupant (résidence principale)' }, { value: 'bailleur', label: 'Propriétaire bailleur' },
    { value: 'secondaire', label: 'Résidence secondaire' }, { value: 'locataire', label: 'Locataire' }] })}
  ${radios({ name: 'idf', legend: 'Le logement est-il en Île-de-France ?', value: '0', options: [{ value: '0', label: 'Non' }, { value: '1', label: 'Oui' }] })}
  ${field({ name: 'persons', label: 'Personnes dans le foyer fiscal', unit: '', value: '', required: false, inputmode: 'numeric' })}
  ${field({ name: 'rfr', label: 'Revenu fiscal de référence (N-1)', unit: '€', value: '', required: false, hint: 'Sur votre avis d’imposition 2026 (revenus 2025).' })}
  ${field({ name: 'dwellingAge', label: 'Âge du logement', unit: 'ans', value: '', required: false, hint: 'Âge du logement à la date prévue de la décision de l’Anah.' })}
  ${checkbox({ name: 'removeOilTank', label: 'Ma demande inclut aussi la dépose d’une cuve à fioul', hint: 'Cochez cette case si vous demandez cette dépose pour un logement de moins de 15 ans. L’aide pour la dépose elle-même n’est pas incluse.' })}
  ${field({ name: 'previousMpr', label: 'Aides MaPrimeRénov’ par geste reçues sur 5 ans', unit: '€', value: '', required: false })}
  ${checkbox({ name: 'rge', label: 'Les travaux seront réalisés par une entreprise RGE', checked: true })}
`, 'Ces informations restent dans votre navigateur : rien n’est envoyé.')}
`;

const result = resultPanel({
  headline: 'Puissance indicative', headlineKey: 'kw', sub: 'kwRange',
  rows: [
    row('Volume chauffé', 'volume'), row('Écart de température', 'deltaT'),
  ].join(''),
  extra: `<div class="assumptions"><strong>Hypothèses de cette indication</strong><ul><li>coefficient G choisi : <span data-out="gUsed">—</span> W/m³·K (niveau d’isolation estimé, non mesuré)</li><li>température de base : <span data-out="tBaseUsed">—</span> ; intérieur : <span data-out="tInUsed">—</span></li><li>sans eau chaude sanitaire, ventilation ni altitude ; ne remplace pas une étude des déperditions par l’installateur</li></ul></div>
  <div class="result-block"><h3>Coûts annuels</h3><p class="note" data-show="ecoMissing">Renseignez la consommation et le prix de votre énergie (section 2) pour comparer les coûts.</p>
  <dl class="result-list" data-show="eco">${row('Coût actuel', 'costOld')}${row('Électricité de la PAC', 'hpKWh')}${row('Coût avec PAC', 'costNew')}${row('Économie annuelle', 'saving')}</dl></div>
  <div class="result-block"><h3>MaPrimeRénov’ par geste</h3><p class="note" data-show="mprMissing">Indiquez la composition du foyer, le revenu fiscal et l’âge du logement dans « Affiner le calcul ».</p>
  <dl class="result-list" data-show="mpr">${row('Catégorie de revenus', 'category')}${row('Aide estimée', 'mprAmount')}</dl>
  <p class="note" data-out="mprNote" data-show="mprNote"></p></div>
  <div class="result-block"><h3>Investissement</h3><dl class="result-list">${row('Investissement net estimé', 'netInvestment')}${row('Temps de retour', 'payback')}</dl>
  <p class="note note--warn" data-out="paybackNote" data-show="paybackNote"></p></div>
  <p class="note note--warn">Estimation indicative, sans valeur d’accord : seule l’Anah fixe le montant de MaPrimeRénov’. ${mpr.worksAfterReceipt}</p>
  <p class="note">${mpr.announcement.text}</p>`,
});

const ceilRows = ['tres_modeste', 'modeste', 'intermediaire'].map((k, i) =>
  `<tr><th scope="row">${['Très modestes (Bleu)', 'Modestes (Jaune)', 'Intermédiaires (Violet)'][i]}</th><td>${euro(ceil.horsIdf[k].base[0])}</td><td>${euro(ceil.horsIdf[k].base[3])}</td><td>${euro(ceil.idf[k].base[0])}</td><td>${euro(ceil.idf[k].base[3])}</td></tr>`).join('');

const method = `
<h3>Puissance : un simple ordre de grandeur</h3>
<p class="formula">P (kW) ≈ G × volume × (T° intérieure − T° de base) ÷ 1 000</p>
<p>Le coefficient G résume les pertes du logement par m³ et par degré. Nous proposons des valeurs indicatives selon le niveau d’isolation ; elles ne tiennent pas compte de l’orientation, de l’étanchéité à l’air, de la ventilation, de l’altitude, ni de l’eau chaude sanitaire. Le résultat est donné avec une fourchette de ±15 %. <strong>Le DPE et la surface ne suffisent pas à dimensionner une PAC</strong> : demandez un calcul des déperditions (norme NF EN 12831) à l’installateur. Une PAC surdimensionnée fonctionne par cycles courts et s’use plus vite.</p>
<h3>Coûts et économies</h3>
<p class="formula">chaleur utile = consommation (kWh ; fioul : litres × 10 kWh) × rendement actuel
électricité PAC = chaleur utile ÷ SCOP
économie = (consommation × prix + entretien actuel) − (électricité PAC × prix élec. + entretien PAC)
temps de retour = (coût TTC − aide estimée) ÷ économie   — uniquement si l’économie est positive</p>
<p>Nous ne calculons pas de temps de retour sans coût de projet, ni lorsque l’économie est nulle ou négative. Les prix de l’énergie, l’inflation et l’usure ne sont pas projetés.</p>
<h3>DPE et surface ne suffisent pas</h3>
<p>Le DPE classe le logement selon sa consommation d’énergie primaire en kWh/m².an et ses émissions ; il ne donne pas les déperditions pièce par pièce à la température de base. Deux logements de même surface et de même étiquette peuvent demander des puissances très différentes. Le simulateur ne propose donc qu’un ordre de grandeur.</p>
<p>À compter du 1er janvier 2027, le coefficient de conversion de l’électricité du DPE et des audits passe de 1,9 à 1,7. L’étiquette peut évoluer, même sans travaux. Vos kWh facturés et le calcul de puissance sur cette page restent les mêmes. <a href="https://www.ecologie.gouv.fr/presse/dpe-audits-energetiques-publication-larrete-abaissant-facteur-conversion-lelectricite-17-1er">Explication du ministère</a>.</p>
<h3>MaPrimeRénov’ par geste (métropole)</h3>
<p>Depuis le 1er septembre 2026, le parcours par geste ne finance en métropole que quelques travaux de chauffage, dont la pompe à chaleur air/eau (${euro(mpr.gestures.pac_air_eau.tres_modeste)} / ${euro(mpr.gestures.pac_air_eau.modeste)} / ${euro(mpr.gestures.pac_air_eau.intermediaire)} selon les revenus, plafond de dépenses ${euro(mpr.gestures.pac_air_eau.expenseCap)}) et la PAC géothermique ou solarothermique (${euro(mpr.gestures.pac_geo.tres_modeste)} / ${euro(mpr.gestures.pac_geo.modeste)} / ${euro(mpr.gestures.pac_geo.intermediaire)}, plafond ${euro(mpr.gestures.pac_geo.expenseCap)}). Conditions reprises dans le simulateur : propriétaire occupant (résidence principale) ou bailleur, logement âgé d’au moins 15 ans, ou de plus de 2 ans si la demande inclut aussi la dépose d’une cuve à fioul, entreprise RGE, revenus très modestes à intermédiaires, cumul des primes par geste limité à 20 000 € sur 5 ans. La pompe à chaleur air/air et le ballon thermodynamique ne sont pas éligibles au parcours par geste. ${mpr.worksAfterReceipt}</p>
<p><strong>2027 :</strong> ${mpr.announcement.text} Le simulateur applique le barème des demandes déposées en 2026 et n’affiche plus de montant à partir du 1er janvier 2027 tant que les nouvelles règles n’ont pas été vérifiées. Voir aussi <a href="${url('aides-renovation/')}">Aides à la rénovation 2026</a>.</p>
<p>Pour le Coup de pouce Chauffage, demandez au fournisseur si le modèle est agréé et à combien s’élève la prime avant de signer. Depuis le 17 novembre 2026, les offres intégrées air/eau sélectionnées par l’ADEME peuvent ouvrir droit à une bonification CEE spécifique. Le simulateur ne déduit que l’estimation MaPrimeRénov’ affichée. <a href="https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000055075355">Arrêté sur les offres intégrées</a>.</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="Plafonds de revenus 2026"><table><caption>Plafonds de revenu fiscal de référence 2026 (extrait)</caption>
<thead><tr><th scope="col">Catégorie</th><th scope="col">1 pers. hors IDF</th><th scope="col">4 pers. hors IDF</th><th scope="col">1 pers. IDF</th><th scope="col">4 pers. IDF</th></tr></thead>
<tbody>${ceilRows}</tbody></table></div>
<p>Au-delà du plafond « intermédiaires », le ménage est en catégorie « supérieurs » (Rose).</p>`;

export default {
  slug: 'simulateur-pompe-a-chaleur/',
  title: 'Calcul pompe à chaleur : puissance et économies | CalcuBati',
  description: 'Estimez la puissance indicative d’une pompe à chaleur, comparez vos coûts de chauffage et vérifiez le forfait MaPrimeRénov’ par geste 2026. Hypothèses détaillées.',
  breadcrumb: 'Simulateur pompe à chaleur', kind: 'calculator',
  scripts: ['pages/pac.js', 'ui/lead.js'],
  faq: [
    { q: 'Combien coûte une pompe à chaleur posée ?', a: 'D’après deux guides de prix de fin 2026, une pompe à chaleur air/eau coûte environ 9 000 à 18 000 € TTC pose comprise, une géothermique environ 10 000 à 25 000 € après étude. Une air/air monosplit coûte 2 000 à 4 000 €. Le prix dépend du logement, de la puissance et de l’installateur : comparez plusieurs devis.' },
    { q: 'Quelle TVA pour une pompe à chaleur ?', a: 'Une TVA de 5,5 % s’applique à l’achat et à la pose d’une pompe à chaleur air/eau ou géothermique dans un logement de plus de deux ans, par une entreprise RGE. Un appareil acheté seul est à 20 %.' },
    { q: 'Quelle puissance de pompe à chaleur pour 100 m² ?', a: 'Cela dépend surtout de l’isolation et du climat. Pour 100 m² sous 2,5 m avec une isolation partielle et −7 °C de température de base, l’ordre de grandeur est d’environ 8 kW, mais seul un calcul des déperditions par un professionnel permet de choisir le modèle.' },
    { q: 'Quel montant MaPrimeRénov’ pour une pompe à chaleur air/eau en 2026 ?', a: 'En métropole, le forfait par geste est de 5 000 € pour les revenus très modestes, 4 000 € pour les revenus modestes et 3 000 € pour les revenus intermédiaires, sous conditions. Les revenus supérieurs n’y ont pas droit.' },
    { q: 'La pompe à chaleur air/air est-elle aidée par MaPrimeRénov’ ?', a: 'Non, pas dans le parcours par geste. Elle peut éventuellement être prise en compte dans une rénovation d’ampleur accompagnée.' },
    { q: 'Les aides pour une pompe à chaleur changent-elles en 2027 ?', a: 'Le Gouvernement a annoncé le 15 octobre 2026 qu’à partir du 1er janvier 2027 les pompes à chaleur air/eau et géothermiques seraient aidées uniquement par les CEE. Au 27 novembre 2026, le texte n’était pas publié : vérifiez la situation sur France Rénov’ avant de déposer un dossier.' },
    { q: 'Comment est calculé le temps de retour ?', a: 'C’est le coût TTC du projet, moins l’aide estimée, divisé par l’économie annuelle. Il n’est affiché que si vous saisissez le coût et que l’économie est positive.' },
  ],
};

const exInput = { surface: '100', height: '2,5', g: '1,2', tBase: '-7', tIn: '19' };
const ex = heatPumpSizing(exInput);
export const examples = [{ fn: 'heatPumpSizing', input: exInput, output: ex }];
const exampleView = {
  situation: 'Maison de 100 m² avec 2,50 m sous plafond, isolation moyenne (G = 1,2 W/m³·K), température de base de −7 °C, 19 °C à l’intérieur.',
  steps: [
    ['Volume chauffé', `100 × 2,5 = ${n(ex.volume)} m³`],
    ['Écart de température', `19 − (−7) = ${ex.deltaT} °C`],
    ['Déperditions à la température de base', `1,2 × ${n(ex.volume)} × ${ex.deltaT} = ${n(1.2 * ex.volume * ex.deltaT, 0)} W`],
    ['Fourchette indicative (± 15 %)', `${n(ex.low, 1)} à ${n(ex.high, 1)} kW`],
  ],
  result: `<strong>Environ ${n(ex.kw, 1)} kW</strong> de besoin de chauffage par −7 °C, soit une fourchette de ${n(ex.low, 1)} à ${n(ex.high, 1)} kW à confirmer par une étude thermique.`,
};
const mistakes = [
  ['Dimensionner à la surface seule.', 'Deux maisons de 100 m² peuvent avoir des besoins du simple au double, voire plus, selon l’isolation, le volume et le climat local.'],
  ['Surdimensionner par sécurité.', 'Une pompe à chaleur trop puissante fonctionne par cycles courts, ce qui peut dégrader son rendement et sa durée de vie : partez des déperditions.'],
  ['Oublier la température de base.', 'Elle dépend du département et de l’altitude ; c’est elle qui fixe le besoin maximal, pas la température moyenne de l’hiver.'],
  ['Choisir la PAC avant d’isoler.', 'Isoler d’abord réduit les déperditions, donc la puissance nécessaire : faites le calcul dans cet ordre.'],
];
const next = [
  ['calcul-isolation/', 'Isolation & vitrage', 'Réduire les déperditions avant de choisir la puissance.'],
  ['aides-renovation/', 'Aides à la rénovation', 'MaPrimeRénov’ par geste, CEE et TVA à 5,5 % : les conditions en vigueur.'],
  ['simulateur-panneaux-solaires/', 'Simulateur solaire', 'Estimer la production solaire de votre toiture.'],
];

export const body = calculatorPage({
  quote: { category: '158', title: 'Faire chiffrer votre pompe à chaleur', text: 'Comparez des devis d’installateurs de pompe à chaleur air/eau, gratuitement et sans engagement.' },
  breadcrumb: 'Simulateur pompe à chaleur',
  h1: 'Simulateur pompe à chaleur : puissance, coûts et MaPrimeRénov’',
  intro: 'Trois estimations séparées : un ordre de grandeur de puissance, la comparaison de vos coûts de chauffage, et le forfait MaPrimeRénov’ par geste en vigueur depuis le 1er septembre 2026. Chaque partie fonctionne seule.',
  costTop: costTopHtml, costTable: costTableHtml,
  form, result, method,
  sources: [...mpr.sources.map(x => ({ ...x, badge: 'official' })), { title: 'TotalEnergies Proxi — prix d’une pompe à chaleur (30 novembre 2026)', url: 'https://proxi.totalenergies.fr/particuliers/actualites/prix-d-une-pompe-a-chaleur-le-guide-complet-2026', badge: 'secondary' }, { title: 'Hello Watt — prix d’une pompe à chaleur (11 décembre 2026)', url: 'https://www.hellowatt.fr/pompe-a-chaleur/installation-pompe-chaleur/prix-pompe-a-chaleur', badge: 'secondary' }, { ...mpr.announcement.source, badge: 'announcement' }, ...elec.sources.map(x => ({ ...x, badge: 'secondary' }))],
  sourcesMeta: { checked: '27 novembre 2026 (prix : 13 décembre 2026)', note: `${elec.note} Le barème utilisé correspond aux demandes déposées du 1er septembre au 31 décembre 2026.` },
  lead: { categories: [['pompe-a-chaleur', 'Pompe à chaleur']] },
  example: exampleView, mistakes, next,
});
