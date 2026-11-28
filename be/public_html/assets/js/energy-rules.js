(function attachEnergyRules(root, factory) {
  const data = (root && root.KlusVlaanderen)
    || (typeof require === 'function' ? require('./vlaanderen-data.js') : null);
  const api = factory(data);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.KlusEnergyRules = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function energyRulesFactory(data) {
  'use strict';

  /*
   * Vlaamse energieregels voor de zonnepanelen-, thuisbatterij-, warmtepomp- en laadpaalcalculator.
   *
   * Dit model geldt voor een Vlaamse digitale meter die afname en injectie apart registreert.
   * Er is in dit model geen saldering: zelf verbruikte zonnestroom bespaart de variabele
   * afnameprijs, geïnjecteerde stroom levert de injectievergoeding van je leverancier op.
   * Daarnaast betaal je een capaciteitstarief op je gemiddelde maandpiek.
   *
   * Alle tarieven komen uit /assets/js/vlaanderen-data.js (waarde, bron en controledatum).
   */
  if (!data) throw new Error('KlusVlaanderen (vlaanderen-data.js) moet vóór energy-rules.js geladen zijn.');

  const VERSIE = `BE-VL-ENERGIE-${data.VERSIE}`;
  const GECONTROLEERD = data.GECONTROLEERD;
  const E = data.ENERGIE;

  const REGELS = Object.freeze({
    'vl-digitale-meter': Object.freeze({
      id: 'vl-digitale-meter',
      label: 'Vlaanderen — digitale meter',
      uitleg: 'Geen terugdraaiende teller en geen saldering: zelfverbruik bespaart je variabele afnameprijs, injectie levert de injectievergoeding uit je contract op. Fluvius rekent geen nettarief op injectie van installaties tot 10 kVA; sommige leveranciers rekenen wel injectiekosten.'
    })
  });

  function regelsVoorJaar() {
    return REGELS['vl-digitale-meter'];
  }

  // Indicatieve standaardwaarden voor invoervelden; de gebruiker past ze aan aan zijn eigen contract.
  const STANDAARD_TARIEVEN = Object.freeze({
    afnameprijsPerKwh: E.afnameprijsPerKwh.waarde,
    injectievergoedingPerKwh: E.injectievergoedingPerKwh.waarde,
    injectiekostenPerJaar: 0,
    injectiekostenPerKwh: E.injectiekostenPerKwh.waarde,
    capaciteitstariefPerKwJaar: E.capaciteitstariefPerKwJaar.waarde,
    capaciteitMinimumKw: E.capaciteitMinimumKw.waarde
  });

  const WARMTEPOMP_TARIEVEN = Object.freeze({
    stroomprijsPerKwh: E.afnameprijsPerKwh.waarde,
    gasprijsPerKwh: E.gasprijsPerKwh.waarde,
    stookolieprijsPerLiter: E.stookolieprijsPerLiter.waarde,
    stookolieKwhPerLiter: E.stookolieKwhPerLiter.waarde,
    peildatum: GECONTROLEERD
  });

  // Aannames thuisbatterij. cycliPerJaar is een buitengrens; het werkelijke aantal cycli volgt uit
  // de begrenzing per maand en per dag in berekenBatterijverschuiving.
  const BATTERIJ_AANNAMES = Object.freeze({
    cycliPerJaar: 270,
    rendement: 0.90,
    beoordelingsperiodeJaren: 10
  });

  // Indicatieve verdeling van de jaaropbrengst van zonnepanelen over de maanden (januari t/m december)
  // voor het klimaat van de Lage Landen: winter ± 10%, lente ± 33%, zomer ± 37%, herfst ± 20%.
  const MAANDPROFIEL_ZONNESTROOM = Object.freeze([0.030, 0.045, 0.080, 0.115, 0.135, 0.128, 0.127, 0.115, 0.095, 0.067, 0.038, 0.025]);
  const DAGEN_PER_MAAND = Object.freeze([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);

  function controleer(naam, waarde, minimum = 0) {
    if (!Number.isFinite(waarde) || waarde < minimum) {
      throw new RangeError(`${naam} moet een getal van minimaal ${minimum} zijn.`);
    }
    return waarde;
  }

  function begrens(waarde, minimum, maximum) {
    if (!Number.isFinite(waarde)) throw new RangeError('Een fractie moet een eindig getal zijn.');
    return Math.min(Math.max(waarde, minimum), maximum);
  }

  // Zonnepanelen: profielgrens als deel van het jaarverbruik, begrensd door het direct bruikbare deel van de opwek.
  function splitsOpProfiel({ opbrengst, verbruik, zelfconsumptieFractie, directMaxFractie }) {
    controleer('Opbrengst', opbrengst);
    controleer('Jaarverbruik', verbruik);
    const profielgrens = begrens(zelfconsumptieFractie, 0, 1);
    const directeOpwekgrens = begrens(directMaxFractie, 0, 1);
    const directZelfGebruikt = Math.min(opbrengst * directeOpwekgrens, verbruik * profielgrens);
    const geinjecteerd = Math.max(opbrengst - directZelfGebruikt, 0);
    return {
      directZelfGebruikt,
      geinjecteerd,
      zelfconsumptieFractieWerkelijk: opbrengst > 0 ? directZelfGebruikt / opbrengst : 0,
      zelfvoorzieningsgraad: verbruik > 0 ? directZelfGebruikt / verbruik : 0
    };
  }

  // Thuisbatterij: direct eigen verbruik als deel van de opwek, nooit meer dan het jaarverbruik.
  function splitsOpAandeelOpwek({ opbrengst, verbruik, aandeelVanOpwek }) {
    controleer('Opbrengst', opbrengst);
    controleer('Jaarverbruik', verbruik);
    const directZelfGebruikt = Math.min(opbrengst * begrens(aandeelVanOpwek, 0, 1), verbruik);
    const geinjecteerd = Math.max(opbrengst - directZelfGebruikt, 0);
    return {
      directZelfGebruikt,
      geinjecteerd,
      zelfconsumptieFractieWerkelijk: opbrengst > 0 ? directZelfGebruikt / opbrengst : 0,
      zelfvoorzieningsgraad: verbruik > 0 ? directZelfGebruikt / verbruik : 0
    };
  }

  // Injectiekosten van de leverancier, alleen als er werkelijk wordt geïnjecteerd.
  function berekenInjectiekosten(geinjecteerd, vasteKosten, kostenPerKwh) {
    controleer('Injectie', geinjecteerd);
    controleer('Vaste injectiekosten', vasteKosten);
    controleer('Injectiekosten per kWh', kostenPerKwh);
    return geinjecteerd > 0 ? vasteKosten + geinjecteerd * kostenPerKwh : 0;
  }

  // Digitale meter: eigenGebruik = direct verbruik plus eventueel later gebruik via een batterij.
  function waardeerDigitaleMeter({
    eigenGebruik,
    geinjecteerd,
    afnameprijs,
    injectievergoeding,
    injectiekostenVast = 0,
    injectiekostenPerKwh = 0
  }) {
    controleer('Eigen gebruik', eigenGebruik);
    controleer('Injectie', geinjecteerd);
    controleer('Afnameprijs', afnameprijs);
    if (!Number.isFinite(injectievergoeding)) throw new RangeError('Injectievergoeding moet een getal zijn.');
    const waardeZelfgebruik = eigenGebruik * afnameprijs;
    const waardeInjectie = geinjecteerd * injectievergoeding;
    const injectiekosten = berekenInjectiekosten(geinjecteerd, injectiekostenVast, injectiekostenPerKwh);
    return {
      regels: REGELS['vl-digitale-meter'].id,
      waardeZelfgebruik,
      waardeInjectie,
      injectiekosten,
      nettoJaarbesparing: waardeZelfgebruik + waardeInjectie - injectiekosten
    };
  }

  /*
   * Thuisbatterij: slaat stroom op die anders geïnjecteerd zou worden en levert die later
   * (na rendementsverlies) aan eigen verbruik. Een batterij wekt zelf geen stroom op.
   *
   * Begrenzing per maand, met een gemiddelde dag per maand:
   *   - zonneoverschot: alleen wat die dag overblijft na direct eigen gebruik (seizoensprofiel);
   *   - bruikbare capaciteit: hoogstens één volle lading per dag;
   *   - resterend verbruik: per dag hoogstens het verbruik dat niet direct door zonnestroom is gedekt;
   *   - rendement: ontladen = opgeslagen × rendement.
   * Daarnaast gelden over het jaar: hoogstens capaciteit × maximaal aantal cycli, de totale injectie
   * en het totale resterende verbruik. Zomeroverschot kan zo nooit winterverbruik dekken.
   * Een gemiddelde dag kent geen bewolkte en zonnige dagen; de uitkomst is daarom een bovengrens.
   */
  function berekenBatterijverschuiving({ directZelfGebruikt, geinjecteerd, verbruik, capaciteitKwh, cycliPerJaar, rendement }) {
    controleer('Direct eigen gebruik', directZelfGebruikt);
    controleer('Injectie', geinjecteerd);
    controleer('Jaarverbruik', verbruik);
    controleer('Batterijcapaciteit', capaciteitKwh);
    controleer('Cycli per jaar', cycliPerJaar);
    if (!Number.isFinite(rendement) || rendement <= 0 || rendement > 1) {
      throw new RangeError('Rendement batterij moet groter dan 0% en maximaal 100% zijn.');
    }
    const opwek = directZelfGebruikt + geinjecteerd;
    const resterendVerbruik = Math.max(verbruik - directZelfGebruikt, 0);
    const directPerDag = directZelfGebruikt / 365;
    const laadgrensVerbruikPerDag = resterendVerbruik / 365 / rendement;

    const ruw = MAANDPROFIEL_ZONNESTROOM.map((aandeel, maand) => Math.max(opwek * aandeel - directPerDag * DAGEN_PER_MAAND[maand], 0));
    const somRuw = ruw.reduce((som, waarde) => som + waarde, 0);
    const schaal = somRuw > 0 ? Math.min(1, geinjecteerd / somRuw) : 0;
    const perMaand = ruw.map((overschot, maand) => {
      const dagen = DAGEN_PER_MAAND[maand];
      return dagen * Math.min(capaciteitKwh, (overschot * schaal) / dagen, laadgrensVerbruikPerDag);
    });
    const somMaanden = perMaand.reduce((som, waarde) => som + waarde, 0);

    const opgeslagen = Math.max(0, Math.min(somMaanden, capaciteitKwh * cycliPerJaar, geinjecteerd, resterendVerbruik / rendement));
    const ontladen = opgeslagen * rendement;
    return {
      opgeslagen,
      ontladen,
      verlies: opgeslagen - ontladen,
      eigenGebruik: directZelfGebruikt + ontladen,
      geinjecteerd: Math.max(geinjecteerd - opgeslagen, 0),
      effectieveCycli: capaciteitKwh > 0 ? opgeslagen / capaciteitKwh : 0,
      cycliGrensBereikt: capaciteitKwh > 0 && somMaanden >= capaciteitKwh * cycliPerJaar
    };
  }

  // Absolute jaarlijkse capaciteitstariefkost voor een digitale meter, exclusief sociaal tarief.
  function berekenCapaciteitskost(piekKw, tariefPerKwJaar) {
    controleer('Maandpiek', piekKw);
    controleer('Capaciteitstarief', tariefPerKwJaar);
    return Math.max(piekKw, STANDAARD_TARIEVEN.capaciteitMinimumKw) * tariefPerKwJaar;
  }

  // Verschil tussen twee gemiddelde maandpieken. De minimumbijdrage is nooit bespaarbaar.
  function berekenCapaciteitsverschil(piekVoorKw, piekNaKw, tariefPerKwJaar) {
    return berekenCapaciteitskost(piekVoorKw, tariefPerKwJaar)
      - berekenCapaciteitskost(piekNaKw, tariefPerKwJaar);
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
    berekenInjectiekosten,
    waardeerDigitaleMeter,
    berekenBatterijverschuiving,
    berekenCapaciteitskost,
    berekenCapaciteitsverschil,
    berekenTerugverdientijd
  });
});
