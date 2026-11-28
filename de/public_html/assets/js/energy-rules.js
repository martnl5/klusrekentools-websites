(function attachEnergyRules(root, factory) {
  const data = (root && root.KlusLanddaten)
    || (typeof require === 'function' ? require('./landdaten-de.js') : null);
  const api = factory(data);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.KlusEnergyRules = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function energyRulesFactory(data) {
  'use strict';

  /*
   * Deutsche Energieregeln für die Rechner Photovoltaik, Stromspeicher, Wärmepumpe und Wallbox.
   *
   * Modell: Zweirichtungszähler mit Überschusseinspeisung (Teileinspeisung). Es gibt keine
   * Verrechnung (kein Net-Metering): Selbst verbrauchter Solarstrom spart den Arbeitspreis je kWh,
   * eingespeister Strom bringt die EEG-Einspeisevergütung (bzw. einen selbst eingetragenen Erlös).
   * Grundpreis und Messentgelte ändern sich durch die Anlage nicht und zählen deshalb nicht mit.
   * Ein leistungsabhängiges Netzentgelt für Haushalte gibt es in diesem Modell nicht.
   *
   * Alle Werte kommen aus /assets/js/landdaten-de.js (Wert, Quelle, Prüfdatum).
   */
  if (!data) throw new Error('KlusLanddaten (landdaten-de.js) muss vor energy-rules.js geladen sein.');

  const VERSIE = `DE-ENERGIE-${data.VERSIE}`;
  const GECONTROLEERD = data.GECONTROLEERD;
  const E = data.ENERGIE;

  const REGELS = Object.freeze({
    'de-ueberschusseinspeisung': Object.freeze({
      id: 'de-ueberschusseinspeisung',
      label: 'Deutschland — Überschusseinspeisung nach EEG',
      uitleg: 'Keine Verrechnung von Bezug und Einspeisung: Eigenverbrauch spart deinen Arbeitspreis je kWh, eingespeister Überschuss bringt die EEG-Einspeisevergütung, die bei Inbetriebnahme festgelegt wird. Bei neueren Anlagen entfällt die Vergütung in Zeiten negativer Börsenpreise (§ 51 EEG), sobald ein intelligentes Messsystem eingebaut ist.'
    })
  });

  function regelsVoorJaar() {
    return REGELS['de-ueberschusseinspeisung'];
  }

  // Indikative Standardwerte für Eingabefelder; Nutzer passen sie an ihren eigenen Vertrag an.
  const STANDAARD_TARIEVEN = Object.freeze({
    afnameprijsPerKwh: E.afnameprijsPerKwh.waarde,
    injectievergoedingPerKwh: E.injectievergoedingPerKwh.waarde,
    injectiekostenPerJaar: 0,
    injectiekostenPerKwh: E.injectiekostenPerKwh.waarde
  });

  const WARMTEPOMP_TARIEVEN = Object.freeze({
    stroomprijsPerKwh: E.afnameprijsPerKwh.waarde,
    gasprijsPerKwh: E.gasprijsPerKwh.waarde,
    stookolieprijsPerLiter: E.stookolieprijsPerLiter.waarde,
    stookolieKwhPerLiter: E.stookolieKwhPerLiter.waarde,
    peildatum: GECONTROLEERD
  });

  // Annahmen Stromspeicher. cycliPerJaar ist eine Obergrenze; die tatsächlichen Zyklen ergeben sich aus
  // der Begrenzung je Monat und Tag in berekenBatterijverschuiving.
  const BATTERIJ_AANNAMES = Object.freeze({
    cycliPerJaar: 270,
    rendement: 0.90,
    beoordelingsperiodeJaren: 10
  });

  // Monatsverteilung des PV-Jahresertrags (Januar bis Dezember), normiert aus PVGIS für einen
  // mitteldeutschen Standort (siehe landdaten-de.js). Indikativ; jedes Dach weicht ab.
  const MAANDPROFIEL_ZONNESTROOM = data.ZON.maandprofiel;
  const DAGEN_PER_MAAND = Object.freeze([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);

  function controleer(naam, waarde, minimum = 0) {
    if (!Number.isFinite(waarde) || waarde < minimum) {
      throw new RangeError(`${naam} muss eine Zahl von mindestens ${minimum} sein.`);
    }
    return waarde;
  }

  function begrens(waarde, minimum, maximum) {
    if (!Number.isFinite(waarde)) throw new RangeError('Ein Anteil muss eine endliche Zahl sein.');
    return Math.min(Math.max(waarde, minimum), maximum);
  }

  // Photovoltaik: Profilgrenze als Anteil am Jahresverbrauch, begrenzt durch den direkt nutzbaren Teil der Erzeugung.
  function splitsOpProfiel({ opbrengst, verbruik, zelfconsumptieFractie, directMaxFractie }) {
    controleer('Ertrag', opbrengst);
    controleer('Jahresverbrauch', verbruik);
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

  // Stromspeicher: direkter Eigenverbrauch als Anteil der Erzeugung, nie mehr als der Jahresverbrauch.
  function splitsOpAandeelOpwek({ opbrengst, verbruik, aandeelVanOpwek }) {
    controleer('Ertrag', opbrengst);
    controleer('Jahresverbrauch', verbruik);
    const directZelfGebruikt = Math.min(opbrengst * begrens(aandeelVanOpwek, 0, 1), verbruik);
    const geinjecteerd = Math.max(opbrengst - directZelfGebruikt, 0);
    return {
      directZelfGebruikt,
      geinjecteerd,
      zelfconsumptieFractieWerkelijk: opbrengst > 0 ? directZelfGebruikt / opbrengst : 0,
      zelfvoorzieningsgraad: verbruik > 0 ? directZelfGebruikt / verbruik : 0
    };
  }

  // Sonstige Einspeisekosten (z. B. Direktvermarkter), nur wenn tatsächlich eingespeist wird.
  function berekenInjectiekosten(geinjecteerd, vasteKosten, kostenPerKwh) {
    controleer('Einspeisung', geinjecteerd);
    controleer('Feste Einspeisekosten', vasteKosten);
    controleer('Einspeisekosten je kWh', kostenPerKwh);
    return geinjecteerd > 0 ? vasteKosten + geinjecteerd * kostenPerKwh : 0;
  }

  // Zweirichtungszähler: eigenGebruik = direkter Verbrauch plus ggf. späterer Verbrauch über einen Speicher.
  function waardeerDigitaleMeter({
    eigenGebruik,
    geinjecteerd,
    afnameprijs,
    injectievergoeding,
    injectiekostenVast = 0,
    injectiekostenPerKwh = 0
  }) {
    controleer('Eigenverbrauch', eigenGebruik);
    controleer('Einspeisung', geinjecteerd);
    controleer('Arbeitspreis', afnameprijs);
    if (!Number.isFinite(injectievergoeding)) throw new RangeError('Einspeisevergütung muss eine Zahl sein.');
    const waardeZelfgebruik = eigenGebruik * afnameprijs;
    const waardeInjectie = geinjecteerd * injectievergoeding;
    const injectiekosten = berekenInjectiekosten(geinjecteerd, injectiekostenVast, injectiekostenPerKwh);
    return {
      regels: REGELS['de-ueberschusseinspeisung'].id,
      waardeZelfgebruik,
      waardeInjectie,
      injectiekosten,
      nettoJaarbesparing: waardeZelfgebruik + waardeInjectie - injectiekosten
    };
  }

  /*
   * Stromspeicher: speichert Strom, der sonst eingespeist würde, und gibt ihn später (nach
   * Wirkungsgradverlust) an den Eigenverbrauch ab. Ein Speicher erzeugt selbst keinen Strom.
   *
   * Begrenzung je Monat, mit einem durchschnittlichen Tag pro Monat:
   *   - Solarüberschuss: nur, was an dem Tag nach direktem Eigenverbrauch übrig bleibt (Saisonprofil);
   *   - nutzbare Kapazität: höchstens eine volle Ladung pro Tag;
   *   - Restverbrauch: pro Tag höchstens der Verbrauch, der nicht direkt durch Solarstrom gedeckt ist;
   *   - Wirkungsgrad: entladen = gespeichert × Wirkungsgrad.
   * Über das Jahr gelten zusätzlich: höchstens Kapazität × maximale Zyklen, die gesamte Einspeisung
   * und der gesamte Restverbrauch. Sommerüberschuss kann so nie Winterverbrauch decken.
   * Ein Durchschnittstag kennt keine trüben und sonnigen Tage; das Ergebnis ist daher eine Obergrenze.
   */
  function berekenBatterijverschuiving({ directZelfGebruikt, geinjecteerd, verbruik, capaciteitKwh, cycliPerJaar, rendement }) {
    controleer('Direkter Eigenverbrauch', directZelfGebruikt);
    controleer('Einspeisung', geinjecteerd);
    controleer('Jahresverbrauch', verbruik);
    controleer('Speicherkapazität', capaciteitKwh);
    controleer('Zyklen pro Jahr', cycliPerJaar);
    if (!Number.isFinite(rendement) || rendement <= 0 || rendement > 1) {
      throw new RangeError('Der Speicherwirkungsgrad muss größer als 0 % und höchstens 100 % sein.');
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

  function berekenTerugverdientijd(investering, jaarlijkseBesparing) {
    controleer('Investition', investering);
    if (!Number.isFinite(jaarlijkseBesparing) || jaarlijkseBesparing <= 0) return null;
    return investering / jaarlijkseBesparing;
  }

  // Zwei aufeinanderfolgende Preisphasen. Der Betrachtungszeitraum bestimmt den Gesamtbetrag,
  // nicht den Zeitpunkt der ersten Amortisation. Konstante jährliche Mengen, keine Abzinsung.
  function berekenGefaseerdeKasstromen({ investering, eersteJaarbesparing, latereJaarbesparing, eersteJaren, termijn }) {
    for (const value of [investering, eersteJaarbesparing, latereJaarbesparing, eersteJaren, termijn]) {
      if (!Number.isFinite(value)) throw new RangeError('Die Zahlungsströme benötigen endliche Zahlen.');
    }
    if (investering < 0 || eersteJaren < 0 || termijn <= 0 || termijn > 100) {
      throw new RangeError('Investition und Übergangszeit dürfen nicht negativ sein; Betrachtungszeitraum: über 0 bis 100 Jahre.');
    }
    let terugverdientijd = null;
    if (investering === 0) terugverdientijd = 0;
    else if (eersteJaarbesparing > 0 && investering / eersteJaarbesparing <= eersteJaren) {
      terugverdientijd = investering / eersteJaarbesparing;
    } else if (latereJaarbesparing > 0) {
      terugverdientijd = eersteJaren + (investering - eersteJaren * eersteJaarbesparing) / latereJaarbesparing;
    }
    const jaren = [];
    let cumulatief = -investering;
    for (let jaar = 1; jaar <= Math.ceil(termijn); jaar++) {
      const einde = Math.min(jaar, termijn), begin = jaar - 1;
      const eersteDuur = Math.max(0, Math.min(einde, eersteJaren) - Math.min(begin, eersteJaren));
      const besparing = eersteDuur * eersteJaarbesparing + (einde - begin - eersteDuur) * latereJaarbesparing;
      cumulatief += besparing;
      jaren.push({ jaar, duur: einde - begin, besparing, cumulatief });
    }
    const totaleBesparing = eersteJaarbesparing * Math.min(eersteJaren, termijn)
      + latereJaarbesparing * Math.max(0, termijn - eersteJaren);
    return { eersteJaarbesparing, latereJaarbesparing, eersteJaren, termijn, totaleBesparing,
      gemiddeldeJaarbesparing: totaleBesparing / termijn, terugverdientijd, jaren };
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
    berekenTerugverdientijd,
    berekenGefaseerdeKasstromen,
    eegVerguetungGewichtet: data.eegVerguetungGewichtet
  });
});
