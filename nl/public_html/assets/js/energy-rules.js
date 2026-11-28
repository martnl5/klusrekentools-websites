(function attachEnergyRules(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.KlusEnergyRules = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function energyRulesFactory() {
  'use strict';

  /*
   * Gedeelde Nederlandse energieregels voor de zonnepanelen- en thuisbatterijcalculator.
   * Eén plek voor: regels per toepassingsjaar, standaardtarieven, terugleverkosten,
   * waardering met en zonder saldering en het verschuiven van stroom met een thuisbatterij.
   *
   * Wijzig je een waarde, pas dan ook VERSIE en GECONTROLEERD aan. Beide calculators tonen
   * de gebruikte waarden in hun uitkomst.
   */
  const VERSIE = 'NL-ENERGIE-2026-11-03b';
  const GECONTROLEERD = '2026-11-03';

  // Wettelijke regels per toepassingsjaar (bron: Rijksoverheid, salderingsregeling, bijgewerkt 11 augustus 2026).
  const REGELS = Object.freeze({
    'nl-2026': Object.freeze({
      id: 'nl-2026',
      vanafJaar: 2026,
      totEnMetJaar: 2026,
      label: '2026 — met saldering',
      saldering: true,
      terugleverkostenToegestaan: true,
      minimumTerugleververgoeding: null,
      uitleg: 'Teruggeleverde stroom wordt tot je eigen jaarverbruik verrekend tegen je leveringstarief. Wat je daarboven teruglevert, krijgt de terugleververgoeding.'
    }),
    'nl-2027': Object.freeze({
      id: 'nl-2027',
      vanafJaar: 2027,
      totEnMetJaar: null,
      label: '2027+ — zonder saldering',
      saldering: false,
      terugleverkostenToegestaan: true,
      minimumTerugleververgoeding: Object.freeze({ aandeelVanKaalLeveringstarief: 0.5, totJaar: 2030 }),
      uitleg: 'Geen saldering meer. Eigen gebruik bespaart je leveringstarief; teruglevering krijgt de vergoeding uit je contract, tot 2030 minimaal 50% van het kale leveringstarief (zonder belastingen). Leveranciers mogen kosten rekenen voor het verwerken van teruglevering.'
    })
  });

  function regelsVoorJaar(jaar) {
    if (!Number.isInteger(jaar)) throw new RangeError('Jaar moet een geheel getal zijn.');
    return jaar >= REGELS['nl-2027'].vanafJaar ? REGELS['nl-2027'] : REGELS['nl-2026'];
  }

  // Indicatieve standaardwaarden voor invoervelden. Dit zijn geen wettelijke regels; gebruikers
  // passen ze aan hun eigen contract aan. Stroomprijs: gemiddeld all-in tarief rond €0,34/kWh
  // op 2 november 2026 (energievergelijk.nl); afgerond op de bestaande standaardwaarde €0,35.
  const STANDAARD_TARIEVEN = Object.freeze({
    stroomprijsPerKwh: 0.35,
    terugleververgoedingPerKwh: 0.10,
    terugleverkostenPerJaar: 0,
    terugleverkostenPerKwh: 0
  });

  // Warmtepomp: indicatieve all-in standaardtarieven (incl. energiebelasting en btw) per 3 november 2026.
  // Gas: gemiddeld €1,875/m³ bij leveranciers op 3 november 2026 (energievergelijk.nl). Dit zijn wijzigbare
  // standaardwaarden; het eigen contracttarief van de gebruiker gaat altijd voor.
  // Let op: zonnepanelen en thuisbatterij gebruiken STANDAARD_TARIEVEN.stroomprijsPerKwh (€0,35).
  const WARMTEPOMP_TARIEVEN = Object.freeze({
    stroomprijsPerKwh: 0.34,
    gasprijsPerM3: 1.87,
    peildatum: '2026-11-03'
  });

  // Aannames thuisbatterij. cycliPerJaar is een buitengrens; het werkelijke aantal cycli volgt uit
  // de begrenzing per maand en per dag in berekenBatterijverschuiving.
  const BATTERIJ_AANNAMES = Object.freeze({
    cycliPerJaar: 270,
    rendement: 0.90,
    beoordelingsperiodeJaren: 10
  });

  // Verdeling van de jaaropbrengst van zonnepanelen over de maanden (januari t/m december).
  // Seizoenstotalen volgens Milieu Centraal/Siderea: winter 10%, lente 33%, zomer 37%, herfst 20%.
  // De verdeling binnen een seizoen is indicatief.
  const MAANDPROFIEL_ZONNESTROOM = Object.freeze([0.030, 0.045, 0.080, 0.115, 0.135, 0.128, 0.127, 0.115, 0.095, 0.067, 0.038, 0.025]);
  const DAGEN_PER_MAAND = Object.freeze([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);

  function controleer(naam, waarde, minimum = 0) {
    if (!Number.isFinite(waarde) || waarde < minimum) {
      throw new RangeError(`${naam} moet een getal van minimaal ${minimum} zijn.`);
    }
    return waarde;
  }

  function begrens(waarde, minimum, maximum) {
    return Math.min(Math.max(waarde, minimum), maximum);
  }

  /*
   * Zelfconsumptie. Twee benoemde definities, zodat elke calculator zijn eigen invoer houdt
   * maar dezelfde uitkomstvelden oplevert (directZelfGebruikt, teruggeleverd).
   */
  // Zonnepanelen: profielgrens als deel van het jaarverbruik, begrensd door het direct bruikbare deel van de opwek.
  function splitsOpProfiel({ opbrengst, verbruik, zelfconsumptieFractie, directMaxFractie }) {
    controleer('Opbrengst', opbrengst);
    controleer('Jaarverbruik', verbruik);
    const profielgrens = begrens(zelfconsumptieFractie, 0, 1);
    const directeOpwekgrens = begrens(directMaxFractie, 0, 1);
    const directZelfGebruikt = Math.min(opbrengst * directeOpwekgrens, verbruik * profielgrens);
    const teruggeleverd = Math.max(opbrengst - directZelfGebruikt, 0);
    return {
      directZelfGebruikt,
      teruggeleverd,
      zelfconsumptieFractieWerkelijk: opbrengst > 0 ? directZelfGebruikt / opbrengst : 0,
      zelfvoorzieningsgraad: verbruik > 0 ? directZelfGebruikt / verbruik : 0
    };
  }

  // Thuisbatterij: direct eigen verbruik als deel van de opwek, nooit meer dan het jaarverbruik.
  function splitsOpAandeelOpwek({ opbrengst, verbruik, aandeelVanOpwek }) {
    controleer('Opbrengst', opbrengst);
    controleer('Jaarverbruik', verbruik);
    const directZelfGebruikt = Math.min(opbrengst * begrens(aandeelVanOpwek, 0, 1), verbruik);
    const teruggeleverd = Math.max(opbrengst - directZelfGebruikt, 0);
    return {
      directZelfGebruikt,
      teruggeleverd,
      zelfconsumptieFractieWerkelijk: opbrengst > 0 ? directZelfGebruikt / opbrengst : 0,
      zelfvoorzieningsgraad: verbruik > 0 ? directZelfGebruikt / verbruik : 0
    };
  }

  // Terugleverkosten gelden in beide jaren, alleen als er werkelijk wordt teruggeleverd.
  function berekenTerugleverkosten(teruggeleverd, vasteKosten, kostenPerKwh) {
    controleer('Teruglevering', teruggeleverd);
    controleer('Vaste terugleverkosten', vasteKosten);
    controleer('Terugleverkosten per kWh', kostenPerKwh);
    return teruggeleverd > 0 ? vasteKosten + teruggeleverd * kostenPerKwh : 0;
  }

  // 2026: met saldering.
  function waardeerMetSaldering({
    directZelfGebruikt,
    teruggeleverd,
    verbruik,
    stroomprijs,
    terugleververgoeding,
    terugleverkostenVast = 0,
    terugleverkostenPerKwh = 0
  }) {
    controleer('Direct eigen gebruik', directZelfGebruikt);
    controleer('Teruglevering', teruggeleverd);
    controleer('Jaarverbruik', verbruik);
    controleer('Stroomprijs', stroomprijs);
    if (!Number.isFinite(terugleververgoeding)) throw new RangeError('Terugleververgoeding moet een getal zijn.');
    const resterendVerbruik = Math.max(verbruik - directZelfGebruikt, 0);
    const gesaldeerdeTeruglevering = Math.min(teruggeleverd, resterendVerbruik);
    const nettoOverschot = Math.max(teruggeleverd - gesaldeerdeTeruglevering, 0);
    const waardeDirectZelfgebruik = directZelfGebruikt * stroomprijs;
    const waardeSaldering = gesaldeerdeTeruglevering * stroomprijs;
    const waardeTeruglevering = nettoOverschot * terugleververgoeding;
    const terugleverkosten = berekenTerugleverkosten(teruggeleverd, terugleverkostenVast, terugleverkostenPerKwh);
    return {
      regels: REGELS['nl-2026'].id,
      gesaldeerdeTeruglevering,
      nettoOverschot,
      waardeDirectZelfgebruik,
      waardeSaldering,
      waardeTeruglevering,
      terugleverkosten,
      nettoJaarbesparing: waardeDirectZelfgebruik + waardeSaldering + waardeTeruglevering - terugleverkosten
    };
  }

  // 2027+: zonder saldering. eigenGebruik = direct gebruik plus eventueel later gebruik via een batterij.
  function waardeerZonderSaldering({
    eigenGebruik,
    teruggeleverd,
    stroomprijs,
    terugleververgoeding,
    terugleverkostenVast = 0,
    terugleverkostenPerKwh = 0
  }) {
    controleer('Eigen gebruik', eigenGebruik);
    controleer('Teruglevering', teruggeleverd);
    controleer('Stroomprijs', stroomprijs);
    if (!Number.isFinite(terugleververgoeding)) throw new RangeError('Terugleververgoeding moet een getal zijn.');
    const waardeZelfgebruik = eigenGebruik * stroomprijs;
    const waardeTeruglevering = teruggeleverd * terugleververgoeding;
    const terugleverkosten = berekenTerugleverkosten(teruggeleverd, terugleverkostenVast, terugleverkostenPerKwh);
    return {
      regels: REGELS['nl-2027'].id,
      waardeZelfgebruik,
      waardeTeruglevering,
      terugleverkosten,
      nettoJaarbesparing: waardeZelfgebruik + waardeTeruglevering - terugleverkosten
    };
  }

  /*
   * Thuisbatterij: slaat stroom op die anders zou worden teruggeleverd en levert die later
   * (na rendementsverlies) aan eigen verbruik. Een batterij wekt zelf geen stroom op.
   *
   * Begrenzing per maand, met een gemiddelde dag per maand:
   *   - zonneoverschot: alleen wat die dag overblijft na direct eigen gebruik (seizoensprofiel);
   *   - bruikbare capaciteit: hoogstens één volle lading per dag;
   *   - resterend verbruik: per dag hoogstens het verbruik dat niet direct door zonnestroom is gedekt;
   *   - rendement: ontladen = opgeslagen × rendement.
   * Daarnaast gelden over het jaar: hoogstens capaciteit × maximaal aantal cycli, de totale teruglevering
   * en het totale resterende verbruik. Zomeroverschot kan zo nooit winterverbruik dekken.
   * Een gemiddelde dag kent geen bewolkte en zonnige dagen; de uitkomst is daarom een bovengrens.
   */
  function berekenBatterijverschuiving({ directZelfGebruikt, teruggeleverd, verbruik, capaciteitKwh, cycliPerJaar, rendement }) {
    controleer('Direct eigen gebruik', directZelfGebruikt);
    controleer('Teruglevering', teruggeleverd);
    controleer('Jaarverbruik', verbruik);
    controleer('Batterijcapaciteit', capaciteitKwh);
    controleer('Cycli per jaar', cycliPerJaar);
    if (!Number.isFinite(rendement) || rendement <= 0 || rendement > 1) {
      throw new RangeError('Rendement batterij moet groter dan 0% en maximaal 100% zijn.');
    }
    const opwek = directZelfGebruikt + teruggeleverd;
    const resterendVerbruik = Math.max(verbruik - directZelfGebruikt, 0);
    const directPerDag = directZelfGebruikt / 365;
    const laadgrensVerbruikPerDag = resterendVerbruik / 365 / rendement;

    // Overschot per maand na direct eigen gebruik, geschaald naar de jaarteruglevering van de calculator.
    const ruw = MAANDPROFIEL_ZONNESTROOM.map((aandeel, maand) => Math.max(opwek * aandeel - directPerDag * DAGEN_PER_MAAND[maand], 0));
    const somRuw = ruw.reduce((som, waarde) => som + waarde, 0);
    const schaal = somRuw > 0 ? Math.min(1, teruggeleverd / somRuw) : 0;
    const perMaand = ruw.map((overschot, maand) => {
      const dagen = DAGEN_PER_MAAND[maand];
      return dagen * Math.min(capaciteitKwh, (overschot * schaal) / dagen, laadgrensVerbruikPerDag);
    });
    const somMaanden = perMaand.reduce((som, waarde) => som + waarde, 0);

    const opgeslagen = Math.max(0, Math.min(somMaanden, capaciteitKwh * cycliPerJaar, teruggeleverd, resterendVerbruik / rendement));
    const ontladen = opgeslagen * rendement;
    return {
      opgeslagen,
      ontladen,
      verlies: opgeslagen - ontladen,
      eigenGebruik: directZelfGebruikt + ontladen,
      teruggeleverd: Math.max(teruggeleverd - opgeslagen, 0),
      effectieveCycli: capaciteitKwh > 0 ? opgeslagen / capaciteitKwh : 0,
      cycliGrensBereikt: capaciteitKwh > 0 && somMaanden >= capaciteitKwh * cycliPerJaar
    };
  }

  function berekenTerugverdientijd(investering, jaarlijkseBesparing) {
    controleer('Investering', investering);
    if (!Number.isFinite(jaarlijkseBesparing) || jaarlijkseBesparing <= 0) return null;
    return investering / jaarlijkseBesparing;
  }

  return Object.freeze({
    VERSIE,
    GECONTROLEERD,
    REGELS,
    STANDAARD_TARIEVEN,
    WARMTEPOMP_TARIEVEN,
    BATTERIJ_AANNAMES,
    MAANDPROFIEL_ZONNESTROOM,
    regelsVoorJaar,
    splitsOpProfiel,
    splitsOpAandeelOpwek,
    berekenTerugleverkosten,
    waardeerMetSaldering,
    waardeerZonderSaldering,
    berekenBatterijverschuiving,
    berekenTerugverdientijd
  });
});
