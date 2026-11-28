(function attachLanddaten(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.KlusLanddaten = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function landdatenFactory() {
  'use strict';

  /*
   * Zentrale Deutschland-Daten für heimwerkrechner.de.
   *
   * Alle veränderlichen Werte (Einspeisevergütung, Förderquoten, Höchstgrenzen, U-Wert-Anforderungen,
   * Beispielpreise) stehen nur hier. Rechner und Seiten lesen sie aus dieser Datei.
   *
   * Pro Wert: waarde (Wert), eenheid (Einheit), label, betekenis (Bedeutung), bronnen (Quellen-IDs),
   * gecontroleerd (Prüfdatum), geldig (Geltungszeitraum, falls amtlich) und status:
   *   'officieel' = direkt aus einer amtlichen Primärquelle;
   *   'afgeleid'  = aus amtlichen Angaben berechnet;
   *   'aanname'   = einstellbare Rechenannahme bzw. Beispielwert (kein amtlicher Wert, kein Marktpreis).
   * Die internen Schlüsselnamen sind aus der Code-Basis übernommen und nicht für Nutzer sichtbar.
   *
   * Änderung: Wert, Quelle, Prüfdatum und Geltungszeitraum anpassen, VERSIE erhöhen und sichtbare
   * Seitentexte (inkl. FAQ-JSON-LD) mitprüfen.
   */
  const VERSIE = 'DE-2026-11-27';
  const GECONTROLEERD = '2026-11-07';

  const BRONNEN = Object.freeze({
    bnetzaEeg: { naam: 'Bundesnetzagentur — EEG-Förderung und -Fördersätze', url: 'https://www.bundesnetzagentur.de/DE/Fachthemen/ElektrizitaetundGas/ErneuerbareEnergien/EEG_Foerderung/start.html' },
    eeg51: { naam: '§ 51 EEG 2023 — Verringerung des Zahlungsanspruchs bei negativen Preisen', url: 'https://www.gesetze-im-internet.de/eeg_2014/__51.html' },
    eeg9: { naam: '§ 9 EEG 2023 — technische Vorgaben (u. a. 60-%-Einspeisebegrenzung)', url: 'https://www.gesetze-im-internet.de/eeg_2014/__9.html' },
    eeg2027Stand: { naam: 'pv magazine — Bericht über den Verhandlungsstand zum EEG 2027, 16.11.2026 (keine beschlossene Regelung)', url: 'https://www.pv-magazine.de/2026/11/16/diese-aenderungen-am-eeg-entwurf-koennten-noch-kommen/' },
    eeg2027Entwurf: { naam: 'Deutscher Bundestag — Drucksache 21/7867 (Regierungsentwurf EEG-Novelle, 07.09.2026)', url: 'https://dserver.bundestag.de/btd/21/078/2107867.pdf' },
    ustg12: { naam: '§ 12 Abs. 3 UStG — Nullsteuersatz für Photovoltaikanlagen und Stromspeicher', url: 'https://www.gesetze-im-internet.de/ustg_1980/__12.html' },
    bnetzaRechnung: { naam: 'Bundesnetzagentur — Rechnungen für Strom und Gas (Umrechnung m³ in kWh)', url: 'https://www.bundesnetzagentur.de/DE/Vportal/Energie/RechnungenSperrungen/Rechnungen-table.html' },
    smardPreise: { naam: 'SMARD (Bundesnetzagentur) — Einzelhandelsdaten Strom und Gas', url: 'https://www.smard.de/page/home/topic-article/444/221452/einzelhandelsdaten-strom-und-gas' },
    pvgis: { naam: 'Europäische Kommission, JRC — PVGIS (Photovoltaic Geographical Information System)', url: 'https://re.jrc.ec.europa.eu/pvg_tools/de/' },
    begEm: { naam: 'BMWE — Förderrichtlinie BEG Einzelmaßnahmen vom 17. August 2026 (mit Technischen Mindestanforderungen)', url: 'https://www.bundesanzeiger.de/pub/publication/jLXvW09kHTQoDINAdoC/content/jLXvW09kHTQoDINAdoC/BAnz%20AT%2027.08.2026%20B1.pdf' },
    begFaq: { naam: 'BMWE — FAQ Bundesförderung für effiziente Gebäude (iSFP-Bonus seit 21.07.2026)', url: 'https://www.energiewechsel.de/KAENEF/Redaktion/DE/FAQ/FAQ-Uebersicht/BEG/faq-bundesfoerderung-fuer-effiziente-gebaeude.html' },
    kfw458: { naam: 'KfW — Heizungsförderung für Privatpersonen, Wohngebäude (458)', url: 'https://www.kfw.de/inlandsfoerderung/Privatpersonen/Bestehende-Immobilie/F%C3%B6rderprodukte/Heizungsf%C3%B6rderung-f%C3%BCr-Privatpersonen-Wohngeb%C3%A4ude-%28458%29/' },
    kfwAnpassungen: { naam: 'KfW — Anpassungen der BEG 2026', url: 'https://www.kfw.de/inlandsfoerderung/Bundesf%C3%B6rderung-f%C3%BCr-effiziente-Geb%C3%A4ude/Anpassungen-2026/' },
    gmodgAnlage7: { naam: 'Gebäudemodernisierungsgesetz (GModG), Anlage 7 — Höchstwerte der U-Werte bei Änderung bestehender Gebäude', url: 'https://www.gesetze-im-internet.de/geg/anlage_7.html' },
    gmodg: { naam: 'Gebäudemodernisierungsgesetz (GModG) — Gesetzestext', url: 'https://www.gesetze-im-internet.de/geg/BJNR172810020.html' },
    bafaEbw: { naam: 'BAFA — Bundesförderung der Energieberatung für Wohngebäude', url: 'https://www.bafa.de/DE/Energie/Energieberatung/Energieberatung_Wohngebaeude/energieberatung_wohngebaeude_node.html' },
    bnetza14a: { naam: 'Bundesnetzagentur — § 14a EnWG: steuerbare Verbrauchseinrichtungen', url: 'https://www.bundesnetzagentur.de/DE/Vportal/Energie/SteuerbareVBE/artikel.html' }
  });

  function waarde(definitie) {
    return Object.freeze({ gecontroleerd: GECONTROLEERD, ...definitie });
  }

  /* ---------------------------------------------------------------- Energie */
  const ENERGIE = Object.freeze({
    afnameprijsPerKwh: waarde({
      waarde: 0.35,
      eenheid: '€/kWh',
      label: 'Arbeitspreis Strom (je bezogene kWh)',
      betekenis: 'Einstellbare Rechenannahme, kein amtlicher Wert und kein aktueller Marktpreis. Trage den Arbeitspreis je kWh aus deinem Stromvertrag ein (brutto, inkl. MwSt.). Der Grundpreis zählt hier nicht mit, weil er durch die Maßnahme nicht sinkt. Die SMARD-Durchschnittswerte der Bundesnetzagentur dienen nur zur Einordnung.',
      status: 'aanname',
      bronnen: ['smardPreise'],
      toepassing: ['photovoltaik', 'stromspeicher', 'waermepumpe', 'wallbox', 'klimaanlage', 'daemmung']
    }),
    injectievergoedingPerKwh: waarde({
      waarde: 0.077,
      eenheid: '€/kWh',
      label: 'EEG-Einspeisevergütung (Teileinspeisung, bis 10 kWp)',
      betekenis: 'Einspeisevergütung für Solaranlagen auf Gebäuden bis 10 kW mit Teileinspeisung (Überschusseinspeisung) bei Inbetriebnahme vom 1. August bis 31. Dezember 2026. Er gilt grundsätzlich 20 Jahre zuzüglich des Inbetriebnahmejahres. Für größere Anlagen wird anteilig gerechnet.',
      status: 'officieel',
      geldig: { van: '2026-08-01', tot: '2026-12-31' },
      bronnen: ['bnetzaEeg'],
      toepassing: ['photovoltaik', 'stromspeicher']
    }),
    injectiekostenPerKwh: waarde({
      waarde: 0,
      eenheid: '€/kWh',
      label: 'Sonstige Einspeisekosten',
      betekenis: 'Für die EEG-Einspeisevergütung fallen in Deutschland in der Regel keine Einspeiseentgelte an. Der Wert bleibt 0; Kosten eines Direktvermarkters oder Messstellenbetreibers trägst du bei Bedarf selbst ein.',
      status: 'aanname',
      bronnen: [],
      toepassing: []
    }),
    gasprijsPerKwh: waarde({
      waarde: 0.11,
      eenheid: '€/kWh',
      label: 'Arbeitspreis Erdgas (je kWh laut Abrechnung)',
      betekenis: 'Einstellbare Rechenannahme, kein amtlicher Wert. Gas wird in Deutschland in kWh abgerechnet: Zählerstand in m³ × Brennwert × Zustandszahl. Trage den Arbeitspreis je kWh aus deiner Gasrechnung ein (brutto). Der Grundpreis zählt nicht mit.',
      status: 'aanname',
      bronnen: ['bnetzaRechnung', 'smardPreise'],
      toepassing: ['waermepumpe', 'daemmung']
    }),
    stookolieprijsPerLiter: waarde({
      waarde: 1.10,
      eenheid: '€/Liter',
      label: 'Heizölpreis (Heizöl EL)',
      betekenis: 'Einstellbare Rechenannahme, kein amtlicher Wert und kein aktueller Marktpreis. Trage deinen eigenen Lieferpreis je Liter inkl. MwSt. ein.',
      status: 'aanname',
      bronnen: [],
      toepassing: ['waermepumpe', 'daemmung']
    }),
    stookolieKwhPerLiter: waarde({
      waarde: 10.0,
      eenheid: 'kWh/Liter',
      label: 'Energiegehalt Heizöl',
      betekenis: 'Gerundeter Heizwert von Heizöl EL (etwa 36 MJ je Liter).',
      status: 'aanname',
      bronnen: [],
      toepassing: ['waermepumpe', 'daemmung', 'energie-sparen']
    })
  });

  /* ---------------------------------------------------------------- Photovoltaik */
  const ZON = Object.freeze({
    specifiekeOpbrengstKwhPerKwp: waarde({
      waarde: 1000,
      eenheid: 'kWh/kWp/Jahr',
      label: 'Spezifischer Ertrag (Süd, etwa 35°)',
      betekenis: 'Einstellbare Rechenannahme für ein günstig ausgerichtetes Dach in Deutschland, keine Prognose für eine Adresse. PVGIS (Süd, 35°, 14 % Systemverluste) ergibt zum Beispiel für Hamburg rund 990, Kassel rund 1.010 und München rund 1.140 kWh je kWp und Jahr.',
      status: 'aanname',
      bronnen: ['pvgis'],
      toepassing: ['photovoltaik']
    }),
    // Monatsverteilung des Jahresertrags (Januar bis Dezember), normiert aus PVGIS (Kassel, Süd 35°).
    maandprofiel: Object.freeze([0.031, 0.050, 0.090, 0.116, 0.124, 0.124, 0.123, 0.115, 0.098, 0.067, 0.035, 0.027])
  });

  /* ---------------------------------------------------------------- EEG-Einspeisevergütung */
  // Anzulegende Werte in €/kWh für Solaranlagen auf, an oder in Gebäuden (§ 48 Abs. 2, 2a EEG 2023),
  // Inbetriebnahme 1. August bis 31. Dezember 2026, laut Bundesnetzagentur (geprüft 7.11.2026).
  const EEG = Object.freeze({
    gecontroleerd: GECONTROLEERD,
    bronnen: ['bnetzaEeg', 'eeg51', 'eeg9', 'eeg2027Entwurf'],
    geldig: Object.freeze({ van: '2026-08-01', tot: '2026-12-31' }),
    maxKwp: 100,
    teileinspeisung: Object.freeze([
      Object.freeze({ totKwp: 10, euroPerKwh: 0.0770 }),
      Object.freeze({ totKwp: 40, euroPerKwh: 0.0666 }),
      Object.freeze({ totKwp: 100, euroPerKwh: 0.0544 })
    ]),
    volleinspeisung: Object.freeze([
      Object.freeze({ totKwp: 10, euroPerKwh: 0.1222 }),
      Object.freeze({ totKwp: 40, euroPerKwh: 0.1024 }),
      Object.freeze({ totKwp: 100, euroPerKwh: 0.1024 })
    ]),
    politiekeStand: Object.freeze({ gecontroleerd: '2026-11-17', status: 'verhandlung-nicht-beschlossen', bronnen: ['bnetzaEeg', 'eeg2027Stand'], hinweis: 'Nach Berichten über die Verhandlungen soll die feste Einspeisevergütung für neue Anlagen bis 25 kW erhalten bleiben. Die endgültige Regelung und die konkreten Tarife für 2027 sind noch offen.' }),
    oudeOntwerp: Object.freeze({ status: 'ontwerp-niet-besloten', datum: '2026-09-07', bronnen: ['eeg2027Entwurf'], euroPerKwh: 0.052, maanden: 36, onderKw: 50 }),
    hinweis: 'Stand 17.11.2026: Die Nachfolgeregelung für Inbetriebnahmen ab 2027 ist noch in parlamentarischer Beratung. Die gemeldete Verständigung zum Erhalt der Vergütung bis 25 kW ist noch keine beschlossene Regelung. Für 2027 einen eigenen Szenariowert eintragen; zusätzlich lässt sich der frühere Regierungsentwurf vom 7.9.2026 als ausdrücklich nicht beschlossenes Szenario rechnen. Die amtlichen Tarife oben gelten für Inbetriebnahme 1.8.–31.12.2026.'
  });

  // Anteilig gewichtete Vergütung (wie bei der Leistungsstaffel des EEG): jedes Leistungssegment
  // bekommt seinen eigenen Satz. Gibt null zurück, wenn die Anlage außerhalb des Tabellenbereichs liegt.
  function eegVerguetungGewichtet(kwp, modus = 'teileinspeisung') {
    const staffel = EEG[modus];
    if (!staffel || !Number.isFinite(kwp) || kwp <= 0 || kwp > EEG.maxKwp) return null;
    let rest = kwp;
    let ondergrens = 0;
    let som = 0;
    for (const trede of staffel) {
      const deel = Math.min(rest, trede.totKwp - ondergrens);
      if (deel > 0) {
        som += deel * trede.euroPerKwh;
        rest -= deel;
      }
      ondergrens = trede.totKwp;
      if (rest <= 0) break;
    }
    return som / kwp;
  }

  /* ---------------------------------------------------------------- Förderung (BEG EM, Richtlinie vom 17.08.2026) */
  const FOERDERUNG = Object.freeze({
    gecontroleerd: GECONTROLEERD,
    richtlinieGecontroleerd: '2026-11-21',
    // BEG EM — Einzelmaßnahmen an der Gebäudehülle (BAFA), Nr. 5.1, 8.3.1 und 8.4 der Richtlinie.
    gebaeudehuelle: Object.freeze({
      bronnen: ['begEm', 'begFaq'],
      geldigAb: '2026-07-21',
      foerdersatz: 0.15,
      isfpBonus: 0.05,
      isfpMindestinvestition: 30000,
      hoechstgrenzeErsteWohneinheit: 30000,
      hoechstgrenzeMitIsfp: 60000,
      mindestinvestition: 300,
      // Technische Mindestanforderungen (TMA) für Wohngebäude: Höchstwerte in W/(m²K) bzw. λ in W/(mK).
      tma: Object.freeze({
        aussenwand: Object.freeze({ label: 'Außenwand', uMax: 0.20 }),
        kerndaemmung: Object.freeze({ label: 'Kerndämmung bei zweischaligem Mauerwerk', lambdaMax: 0.035 }),
        dach: Object.freeze({ label: 'Schrägdach, oberste Geschossdecke oder Flachdach', uMax: 0.14 }),
        boden: Object.freeze({ label: 'Kellerdecke, Decke gegen unbeheizte Räume oder Boden gegen Erdreich', uMax: 0.25 }),
        fensterNeu: Object.freeze({ label: 'Neue Fenster, Balkon- und Terrassentüren (Uw)', uMax: 0.95 }),
        fensterErtuechtigung: Object.freeze({ label: 'Ertüchtigung bestehender Fenster (Uw)', uMax: 1.3 })
      }),
      voorwaarden: 'Antrag beim BAFA vor Vorhabenbeginn, mit einem Liefer- oder Leistungsvertrag unter Förderbedingung. Bestandsgebäude: Bauantrag oder Bauanzeige mindestens fünf Jahre vor Antragstellung. Einbindung einer Energieeffizienz-Expertin oder eines Energieeffizienz-Experten bzw. Fachunternehmererklärung nach Richtlinie. Mindestens 300 € förderfähige Ausgaben. Kein Rechtsanspruch; Förderung nur im Rahmen verfügbarer Haushaltsmittel.'
    }),
    // BEG EM — Heizung (Wärmepumpe) über KfW-Programm 458, Nr. 8.3.1, 8.4.1 und 8.4.4 bis 8.4.6.
    heizung: Object.freeze({
      bronnen: ['begEm', 'kfw458', 'kfwAnpassungen'],
      geldigAb: '2026-07-21',
      grundfoerderung: 0.30,
      grundfoerderungHinweis: 'Für das erste Quartal 2027 sind 15 % Grundförderung und ein Wertschöpfungs-Bonus von 15 Prozentpunkten bei förderfähigem Ursprung vorgesehen. Die KfW nennt die EU und assoziierte Märkte. Das genaue Startdatum und die Nachweisdetails waren am 21.11.2026 noch offen.',
      klimabonus: Object.freeze([
        Object.freeze({ van: '2026-07-21', tot: '2027-01-31', satz: 0.16 }),
        Object.freeze({ van: '2027-02-01', tot: '2027-07-31', satz: 0.12 }),
        Object.freeze({ van: '2027-08-01', tot: '2028-01-31', satz: 0.08 }),
        Object.freeze({ van: '2028-02-01', tot: '2028-07-31', satz: 0.04 })
      ]),
      einkommensbonus: Object.freeze([
        Object.freeze({ bisZve: 30000, satz: 0.40 }),
        Object.freeze({ bisZve: 40000, satz: 0.30 }),
        Object.freeze({ bisZve: 50000, satz: 0.10 })
      ]),
      kinderAbzugZve: 10000,
      hoechstsatz: 0.70,
      hoechstsatzNiedrigesEinkommen: 0.80,
      niedrigesEinkommenBisZve: 30000,
      hoechstgrenzeErsteWohneinheit: Object.freeze([
        Object.freeze({ van: '2026-07-21', tot: '2027-01-31', euro: 28000 }),
        Object.freeze({ van: '2027-02-01', tot: '2027-07-31', euro: 27250 }),
        Object.freeze({ van: '2027-08-01', tot: '2028-01-31', euro: 26500 }),
        Object.freeze({ van: '2028-02-01', tot: '2028-07-31', euro: 25750 }),
        Object.freeze({ van: '2028-08-01', tot: '2029-01-31', euro: 25000 }),
        Object.freeze({ van: '2029-02-01', tot: '2029-07-31', euro: 24250 }),
        Object.freeze({ van: '2029-08-01', tot: '2030-01-31', euro: 23500 }),
        Object.freeze({ van: '2030-02-01', tot: '2030-07-31', euro: 22750 }),
        Object.freeze({ van: '2030-08-01', tot: '2030-12-31', euro: 22000 })
      ]),
      voorwaarden: 'Antrag bei der KfW vor Vorhabenbeginn, mit Liefer- oder Leistungsvertrag unter Förderbedingung und Bestätigung zum Antrag (BzA). Bestandsgebäude (Bauantrag mindestens fünf Jahre alt). Hydraulischer Abgleich bzw. Optimierung der Heizungsverteilung, Jahresarbeitszahl mindestens 3,0, Luft-Wasser-Außengerät mindestens 10 dB leiser als der Ökodesign-Grenzwert; ab 1. Januar 2028 nur noch natürliche Kältemittel. Klima- und Einkommens-Bonus nur für selbstnutzende Eigentümer. Kein Rechtsanspruch; Förderung nur im Rahmen verfügbarer Haushaltsmittel.'
    }),
    energieberatung: Object.freeze({
      bronnen: ['bafaEbw'],
      foerdersatz: 0.50,
      maxEinZweifamilienhaus: 650,
      maxMehrfamilienhaus: 850
    })
  });

  /* ---------------------------------------------------------------- Gesetzliche Mindestanforderungen bei Sanierung */
  // GModG (bis 28.07.2026: GEG), Anlage 7 — Höchstwerte der U-Werte für Wohngebäude bei Erneuerung/Ersatz.
  const GMODG_ANLAGE7 = Object.freeze({
    bronnen: ['gmodgAnlage7'],
    gecontroleerd: GECONTROLEERD,
    aussenwand: 0.24,
    fenster: 1.3,
    dachflaechenfenster: 1.4,
    verglasung: 1.1,
    aussentuer: 1.8,
    steildachOderObersteGeschossdecke: 0.24,
    flachdach: 0.20,
    kellerdeckeOderErdreich: 0.30
  });

  /* ---------------------------------------------------------------- § 14a EnWG */
  const NETZ_14A = Object.freeze({
    bronnen: ['bnetza14a'],
    gecontroleerd: GECONTROLEERD,
    schwelleKw: 4.2,
    mindestleistungKw: 4.2,
    modul1: 'Pauschale Reduzierung des Netzentgelts, je nach Netzgebiet (laut Bundesnetzagentur etwa 110 bis 190 € pro Jahr, Stand 2023).',
    modul2: 'Arbeitspreis des Netzentgelts für die Einrichtung um 60 % reduziert; separater Zähler erforderlich.',
    modul3: 'Zeitvariable Netzentgelte seit April 2025, nur zusammen mit Modul 1 und mit intelligentem Messsystem.'
  });

  function bron(id) {
    return BRONNEN[id] || null;
  }

  return Object.freeze({ VERSIE, GECONTROLEERD, BRONNEN, ENERGIE, ZON, EEG, FOERDERUNG, GMODG_ANLAGE7, NETZ_14A, eegVerguetungGewichtet, bron });
});
