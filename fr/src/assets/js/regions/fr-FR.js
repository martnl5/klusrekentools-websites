// Regionale gegevens France métropolitaine (fr-FR).
// Elk gegeven heeft: waarde, bron (titel + URL), controledatum, toepassingsgebied, geldigheid en status.
// status: 'official'  = rechtstreeks uit een officiële bron gelezen
//         'secondary' = bedrag uit secundaire bron(nen); officieel kader genoemd; instelbaar in de calculator
//         'assumption'= ordegrootte/aanname zonder officiële tabel; instelbaar en zo gelabeld
// Wijzig bij een update ook de zichtbare uitleg op de betrokken pagina (src/pages) en draai `npm test`.

const CHECKED = '2026-11-18';

const SP_MPR = {
  title: "Service-Public.fr — MaPrimeRénov' Parcours par geste (vérifié le 1er septembre 2026)",
  url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F35083',
};
const SP_MPR_NEWS = {
  title: "Service-Public.fr — Rénovation énergétique : évolutions de MaPrimeRénov' (mise à jour le 27 août 2026)",
  url: 'https://www.service-public.gouv.fr/particuliers/actualites/A18332',
};
const FRANCE_RENOV = {
  title: 'France Rénov’ — simulateur officiel des aides',
  url: 'https://france-renov.gouv.fr/',
};

export default Object.freeze({
  id: 'fr-FR',
  active: true,
  label: 'France métropolitaine',
  locale: 'fr-FR',
  currency: 'EUR',
  datasets: {
    /* ------------------------------------------------ MaPrimeRénov' par geste */
    mprParGeste: {
      status: 'official',
      checked: CHECKED,
      scope: "France métropolitaine ; propriétaires occupants ou bailleurs ; demande déposée à compter du 1er septembre 2026",
      validity: { from: '2026-09-01', to: '2026-12-31', note: "Barème applicable aux demandes déposées en 2026. Le Gouvernement a annoncé le 15 octobre 2026 qu’à partir du 1er janvier 2027 les pompes à chaleur air/eau et géothermiques seraient aidées uniquement par les CEE ; au 27 novembre 2026, le texte d’application n’était pas publié (projet de loi de finances 2027 en cours d’examen). Après le 31 décembre 2026, le simulateur n’affiche plus de montant tant que la donnée n’est pas revérifiée." },
      sources: [SP_MPR, SP_MPR_NEWS, FRANCE_RENOV],
      announcement: {
        date: '2026-10-15',
        text: "Annonce du Gouvernement (plan d’électrification, 15 octobre 2026) : à partir du 1er janvier 2027, les pompes à chaleur air/eau et géothermiques ne seraient plus financées par MaPrimeRénov' par geste, mais uniquement par les CEE. Annonce non encore traduite dans un texte publié au 27 novembre 2026.",
        source: { title: 'economie.gouv.fr — Lancement de la seconde phase du plan d’électrification (15 octobre 2026)', url: 'https://www.economie.gouv.fr/actualites/lancement-de-la-seconde-phase-du-plan-delectrification' },
      },
      worksAfterReceipt: "Les travaux ne peuvent commencer qu’après l’accusé de réception de la demande par l’Anah.",
      // Forfaits (€) par catégorie de revenus ; plafond de dépenses (€).
      gestures: {
        pac_air_eau: { label: 'Pompe à chaleur air/eau', tres_modeste: 5000, modeste: 4000, intermediaire: 3000, expenseCap: 12000, minDwellingAgeYears: 15 },
        pac_geo: { label: 'Pompe à chaleur géothermique ou solarothermique', tres_modeste: 11000, modeste: 9000, intermediaire: 6000, expenseCap: 18000, minDwellingAgeYears: 15 },
      },
      notEligible: {
        pac_air_air: "La pompe à chaleur air/air n’ouvre pas droit au forfait MaPrimeRénov' Parcours par geste.",
        isolation: "Depuis le 1er septembre 2026, les travaux d’isolation et le remplacement des fenêtres ne sont plus financés par MaPrimeRénov' Parcours par geste (demandes déposées à partir de cette date).",
        ballon_thermodynamique: "Depuis le 1er septembre 2026, le ballon thermodynamique (chauffe-eau thermodynamique) ne figure plus parmi les travaux du parcours par geste en métropole.",
      },
      superieurEligible: false,
      cap5YearsEur: 20000,
      oilTankAgeThreshold: 2,
      requiresRge: true,
    },

    /* ------------------------------------------------ Plafonds de ressources Anah 2026 */
    incomeCeilings: {
      status: 'official',
      checked: CHECKED,
      scope: "Revenu fiscal de référence (RFR) de l’année N-1 du foyer ; Île-de-France vs autres régions métropolitaines",
      validity: { from: '2026-01-01', to: '2026-12-31', note: 'Plafonds révisés chaque 1er janvier.' },
      sources: [SP_MPR],
      // [1, 2, 3, 4, 5 personnes], puis + par personne supplémentaire
      idf: {
        tres_modeste: { base: [24031, 35270, 42357, 49455, 56580], extra: 7116 },
        modeste: { base: [29253, 42933, 51564, 60208, 68877], extra: 8663 },
        intermediaire: { base: [40851, 60051, 71846, 84562, 96817], extra: 12257 },
      },
      horsIdf: {
        tres_modeste: { base: [17363, 25393, 30540, 35676, 40835], extra: 5151 },
        modeste: { base: [22259, 32553, 39148, 45735, 52348], extra: 6598 },
        intermediaire: { base: [31185, 45842, 55196, 64550, 73907], extra: 9357 },
      },
    },

    /* ------------------------------------------------ Électricité */
    electricityPrice: {
      status: 'secondary',
      value: 0.2001,
      unit: '€/kWh TTC',
      checked: CHECKED,
      scope: 'Tarif Bleu EDF (tarif réglementé), option Base, puissance 3 à 6 kVA, France métropolitaine continentale',
      validity: { from: '2026-08-01', to: null, note: 'Révisé en général au 1er février et au 1er août. Valeur par défaut modifiable : saisissez le prix de votre contrat.' },
      sources: [
        { title: 'CRE — délibération n° 2026-147 du 15 juillet 2026 (cadre du tarif au 1er août 2026 ; montant non lu dans le texte)', url: 'https://www.cre.fr/' },
        { title: 'EDF — évolution du tarif réglementé au 1er août 2026', url: 'https://particulier.edf.fr/fr/accueil/guide-energie/electricite/prix-electricite-fournisseurs.html' },
      ],
      note: "Le montant 0,2001 €/kWh a été relevé sur un comparateur (grille au 1er août 2026) ; la grille PDF officielle EDF n’a pas pu être consultée directement.",
    },

    /* ------------------------------------------------ Photovoltaïque : obligation d'achat */
    pvFeedIn: {
      status: 'official',
      value: 0.011,
      unit: '€/kWh',
      capKWhPerKWc: 1600,
      maxKWcSurplusOnly: 9,
      selfConsumptionPremium: 0,
      checked: '2026-11-27',
      scope: "Vente du surplus, installations sur bâtiment ≤ 100 kWc, demande complète de contrat à partir du 5 juin 2026, métropole continentale",
      validity: { from: '2026-06-05', to: null, note: 'Tarif initial hors TVA. Le contrat prévoit une indexation de 2 % à chaque date anniversaire.' },
      sources: [
        { title: 'Légifrance — arrêté du 1er juin 2026 (S21), articles 8 et 10', url: 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000054190669' },
        { title: 'photovoltaique.info (association Hespul, centre de ressources) — 1,1 c€/kWh pour les demandes à partir du 5 juin 2026', url: 'https://www.photovoltaique.info/fr/tarifs-dachat-et-autoconsommation/' },
      ],
      note: "L’arrêté fixe le tarif initial à 1,1 c€/kWh hors TVA et plafonne la quantité rémunérée à 1 600 kWh par kWc et par an. Pour un contrat existant, saisissez le tarif et le plafond indiqués dans votre contrat.",
    },

    /* ------------------------------------------------ Productible PV (ordres de grandeur) */
    pvYieldPresets: {
      status: 'assumption',
      checked: CHECKED,
      unit: 'kWh/kWc/an',
      scope: 'Orientation sud, inclinaison ≈ 30°, sans ombrage. Ordres de grandeur ; remplacez par la valeur PVGIS de votre adresse.',
      presets: [
        { id: 'nord', label: 'Nord / Nord-Est (Hauts-de-France, Grand Est…)', value: 950 },
        { id: 'centre', label: 'Centre / Ouest / Île-de-France', value: 1100 },
        { id: 'sudouest', label: 'Sud-Ouest / Rhône-Alpes', value: 1200 },
        { id: 'sud', label: 'Méditerranée / Sud-Est', value: 1350 },
      ],
      sources: [
        { title: 'PVGIS — outil de la Commission européenne (JRC) pour estimer le productible à votre adresse', url: 'https://re.jrc.ec.europa.eu/pvg_tools/fr/' },
        { title: 'photovoltaique.info — carte de productible', url: 'https://www.photovoltaique.info/fr/' },
      ],
    },

    /* ------------------------------------------------ Seuils CEE (référence technique) */
    ceeThresholds: {
      status: 'official',
      checked: CHECKED,
      scope: 'Résistance thermique minimale de l’isolant posé (fiches CEE BAR-EN) ; fenêtres : Uw/Sw',
      validity: { from: null, to: null, note: 'Les fiches CEE sont révisées par arrêté ; vérifiez la version en vigueur à la signature du devis.' },
      R: { comblesPerdus: 7, rampants: 6, murs: 3.7, plancherBas: 3 },
      windows: [{ uwMax: 1.3, swMin: 0.3 }, { uwMax: 1.7, swMin: 0.36 }],
      sources: [
        { title: 'ADEME — calculateur CEE, fiche BAR-EN-101 (combles / rampants)', url: 'https://calculateur-cee.ademe.fr/pdf/display/286/BAR-EN-101' },
        { title: 'Ministère de la Transition écologique — catalogue des fiches CEE (fiche BAR-TH-175 : seuils R et Uw/Sw)', url: 'https://www.ecologie.gouv.fr/politiques-publiques/operations-standardisees-deconomies-denergie' },
      ],
    },

    /* ------------------------------------------------ Degrés-jours (ordres de grandeur) */
    djuPresets: {
      status: 'assumption',
      checked: CHECKED,
      unit: 'DJU base 18 °C / an',
      scope: 'Ordres de grandeur pour une première estimation ; remplacez par la valeur de votre département.',
      presets: [
        { id: 'nord', label: 'Nord / Est (≈ 2 500)', value: 2500 },
        { id: 'centre', label: 'Intermédiaire (≈ 2 000)', value: 2000 },
        { id: 'sud', label: 'Méditerranée (≈ 1 500)', value: 1500 },
      ],
      sources: [
        { title: 'SDES — degrés-jours unifiés par département', url: 'https://www.statistiques.developpement-durable.gouv.fr/indice-de-rigueur-degres-jours-unifies-aux-niveaux-national-regional-et-departemental' },
      ],
    },
  },
});
