(function attachVlaanderenData(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.KlusVlaanderen = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function vlaanderenDataFactory() {
  'use strict';

  /*
   * Centrale Vlaamse gegevens voor klusrekentools.be.
   *
   * Alle veranderlijke waarden (energieprijzen, nettarieven, premiebedragen, inkomensgrenzen)
   * staan alleen hier. Calculators en pagina's lezen ze uit dit bestand; zet ze nergens anders hard.
   *
   * Per waarde: waarde, eenheid, betekenis, bron (naam + url), gecontroleerd (datum) en toepassing
   * (welke calculators de waarde gebruiken). Status 'officieel' = rechtstreeks uit een officiële bron;
   * 'afgeleid' = berekend uit officiële gegevens; 'aanname' = instelbare modelwaarde.
   *
   * Wijzig je iets: pas waarde, bron en gecontroleerd aan en verhoog VERSIE.
   */
  const VERSIE = 'VL-2026-11-07';
  const GECONTROLEERD = '2026-11-07';

  const BRONNEN = Object.freeze({
    vregTarieven: { naam: 'Vlaamse Nutsregulator — distributienettarieven 2026', url: 'https://www.vlaamsenutsregulator.be/nl/elektriciteit-en-aardgas/nettarieven/hoeveel-bedragen-de-distributienettarieven' },
    vregCapaciteit: { naam: 'Vlaamse Nutsregulator — capaciteitstarief 2026', url: 'https://www.vlaamsenutsregulator.be/elektriciteit-en-aardgas/nettarieven/capaciteitstarief' },
    vregFluviusAntwerpen: { naam: 'Vlaamse Nutsregulator — tarieflijst Fluvius Antwerpen elektriciteit 2026', url: 'https://assets.vlaamsenutsregulator.be/2025-11/FA%20-%202026%20-%20ELEK.pdf?VersionId=YY4DDKt6Egvr35pgFTPR_.n99M304GNJ' },
    injectie: { naam: 'Vlaamse Nutsregulator — terugleveringsvergoedingen', url: 'https://www.vlaamsenutsregulator.be/cijfers/dashboard-terugleveringsvergoedingen-vooruitblik' },
    terugdraaiendeTeller: { naam: 'Fluvius — zonnepanelen vóór 2021 en de digitale meter', url: 'https://www.fluvius.be/nl/meters-en-meterstanden/zonnepanelen/geplaatst-voor-2021' },
    zonnepanelen: { naam: 'Vlaanderen.be — zonnepanelen en Zonnekaart', url: 'https://www.vlaanderen.be/bouwen-wonen-en-energie/groene-energie/zonnepanelen' },
    energieBtw: { naam: 'CREG — opbouw van de energieprijs en 6% btw', url: 'https://www.creg.be/nl/consumenten/energiemarkt/hoe-de-energieprijs-opgebouwd' },
    gasEenheid: { naam: 'CREG — aardgas factureren in kWh', url: 'https://www.creg.be/nl/a-z-index/omzetting-m3-gas-naar-kwh' },
    stookolie: { naam: 'FOD Economie — officiële maximumprijzen petroleumproducten', url: 'https://economie.fgov.be/en/themes/energy/energy-prices/maximum-prices-petroleum/official-rate-petroleum' },
    mvpWijzigingen: { naam: 'Vlaanderen.be — wijzigingen Mijn VerbouwPremie vanaf 2026', url: 'https://www.vlaanderen.be/bouwen-wonen-en-energie/bouwen-en-verbouwen/premies-voor-renovatie/mijn-verbouwpremie/wijzigingen-mijn-verbouwpremie-vanaf-2026' },
    mvpEigenaarBewoner: { naam: 'Vlaanderen.be — Mijn VerbouwPremie voor eigenaar-bewoners (inkomenscategorieën)', url: 'https://www.vlaanderen.be/bouwen-wonen-en-energie/bouwen-en-verbouwen/premies-voor-renovatie/mijn-verbouwpremie/wie-in-aanmerking-komt-voor-mijn-verbouwpremie/mijn-verbouwpremie-voor-eigenaar-bewoner' },
    mvpDak: { naam: 'Vlaanderen.be — Mijn VerbouwPremie voor dak', url: 'https://www.vlaanderen.be/bouwen-wonen-en-energie/bouwen-en-verbouwen/premies-voor-renovatie/mijn-verbouwpremie/mijn-verbouwpremie-voor-dak' },
    mvpBuitenmuur: { naam: 'Vlaanderen.be — Mijn VerbouwPremie voor buitenmuur', url: 'https://www.vlaanderen.be/bouwen-wonen-en-energie/bouwen-en-verbouwen/premies-voor-renovatie/mijn-verbouwpremie/mijn-verbouwpremie-voor-buitenmuur' },
    mvpVloer: { naam: 'Vlaanderen.be — Mijn VerbouwPremie voor vloer', url: 'https://www.vlaanderen.be/bouwen-wonen-en-energie/bouwen-en-verbouwen/premies-voor-renovatie/mijn-verbouwpremie/mijn-verbouwpremie-voor-vloer' },
    mvpRamen: { naam: 'Vlaanderen.be — Mijn VerbouwPremie voor ramen en deuren', url: 'https://www.vlaanderen.be/bouwen-wonen-en-energie/bouwen-en-verbouwen/premies-voor-renovatie/mijn-verbouwpremie/mijn-verbouwpremie-voor-ramen-en-deuren' },
    mvpWarmtepomp: { naam: 'Vlaanderen.be — Mijn VerbouwPremie voor warmtepomp', url: 'https://www.vlaanderen.be/bouwen-wonen-en-energie/bouwen-en-verbouwen/premies-voor-renovatie/mijn-verbouwpremie/mijn-verbouwpremie-voor-warmtepomp' },
    mvpWarmtepompboiler: { naam: 'Vlaanderen.be — Mijn VerbouwPremie voor warmtepompboiler', url: 'https://www.vlaanderen.be/bouwen-wonen-en-energie/bouwen-en-verbouwen/premies-voor-renovatie/mijn-verbouwpremie/mijn-verbouwpremie-voor-warmtepompboiler' },
    batterijpremieGestopt: { naam: 'Vlaanderen.be — premie voor een thuisbatterij stopgezet', url: 'https://www.vlaanderen.be/bouwen-wonen-en-energie/groene-energie/zonnepanelen/thuisbatterij/premie-voor-de-aankoop-of-leasing-van-een-thuisbatterij-voor-zelf-opgewekte-energie-stopgezet' },
    fgassen: { naam: 'Vlaanderen.be (VEKA) — F-gassen en erkende koeltechnici', url: 'https://www.vlaanderen.be/veka/energie-en-klimaatbeleid/energie-en-klimaatbeleid-voor-ondernemingen/f-gassen' },
    koeltechniek: { naam: 'Vlaanderen.be — erkend koeltechnicus en koeltechnisch bedrijf', url: 'https://www.vlaanderen.be/natuur-milieu-en-klimaat/erkenning-als-technicus-deskundige-opleidingscentrum-of-labo/informatie-voor-een-koeltechnisch-bedrijf' },
    energiehuizen: { naam: 'Vlaanderen.be — energiehuizen', url: 'https://www.vlaanderen.be/bouwen-wonen-en-energie/bouwen-en-verbouwen/een-huis-verbouwen/energiehuizen' },
    verbouwbegeleiding: { naam: 'Vlaanderen.be — Mijn VerbouwBegeleiding voor eigenaars', url: 'https://www.vlaanderen.be/bouwen-wonen-en-energie/bouwen-en-verbouwen/een-huis-verbouwen/mijn-verbouwbegeleiding/mijn-verbouwbegeleiding-voor-eigenaars' },
    renovatieverplichting: { naam: 'Vlaanderen.be — renovatieverplichting voor residentiële gebouwen', url: 'https://www.vlaanderen.be/bouwen-wonen-en-energie/kopen-en-verkopen/een-huis-of-appartement-kopen/renovatieverplichting-voor-residentiele-gebouwen' },
    kmiUkkel: { naam: 'KMI — klimaatstatistieken Ukkel 1991–2020', url: 'https://opendata.meteo.be/ftp/climate/climate_statistics/climate_INS21016_9120_nl.pdf' }
  });

  function waarde(definitie) {
    return Object.freeze({ gecontroleerd: GECONTROLEERD, ...definitie });
  }

  /* ---------------------------------------------------------------- energie */
  const ENERGIE = Object.freeze({
    afnameprijsPerKwh: waarde({
      waarde: 0.35,
      eenheid: '€/kWh',
      label: 'Variabele elektriciteitsprijs (afname)',
      betekenis: 'Instelbare modelaanname, geen vastgesteld Vlaams gemiddelde. Vul de prijs van één extra afgenomen kWh uit je contract in: energie, nettarief per kWh, heffingen en btw. Vaste kosten en capaciteitstarief tellen hier niet mee.',
      status: 'aanname',
      bronnen: [],
      toepassing: ['zonnepanelen', 'thuisbatterij', 'warmtepomp', 'laadpaal', 'airco', 'isolatie']
    }),
    injectievergoedingPerKwh: waarde({
      waarde: 0.03,
      eenheid: '€/kWh',
      label: 'Injectievergoeding',
      betekenis: 'Instelbare modelaanname. Neem je vergoeding per geïnjecteerde kWh uit je eigen contract; deze kan ook nul of negatief zijn. De officiële bron beschrijft het systeem, niet deze voorbeeldprijs.',
      status: 'aanname',
      bronnen: ['injectie'],
      toepassing: ['zonnepanelen', 'thuisbatterij']
    }),
    injectiekostenPerKwh: waarde({
      waarde: 0,
      eenheid: '€/kWh',
      label: 'Injectiekosten leverancier',
      betekenis: 'Instelbare modelaanname voor eventuele afzonderlijke contractkosten van de leverancier. Controleer je tariefkaart; tel kosten die al in je netto-injectievergoeding zitten niet dubbel.',
      status: 'aanname',
      bronnen: [],
      toepassing: ['zonnepanelen', 'thuisbatterij']
    }),
    capaciteitstariefPerKwJaar: waarde({
      waarde: 56.59,
      eenheid: '€/kW/jaar',
      label: 'Capaciteitstarief (gemiddelde Fluvius 2026)',
      betekenis: 'De Vlaamse Nutsregulator vermeldt voor 2026 gemiddeld 53,39 €/kW/jaar excl. btw. Met 6% btw afgerond 56,59 €/kW/jaar. Je eigen netgebied kan afwijken; niet toepasbaar op sociaal tarief. De aangerekende piek is minstens 2,5 kW.',
      status: 'afgeleid',
      afleiding: '53,39 × 1,06 = 56,5934 €/kW/jaar, afgerond op eurocenten.',
      bronnen: ['vregCapaciteit', 'energieBtw'],
      toepassing: ['laadpaal', 'thuisbatterij']
    }),
    capaciteitMinimumKw: waarde({
      waarde: 2.5,
      eenheid: 'kW',
      label: 'Minimum aangerekende maandpiek',
      betekenis: 'Ook wie minder piekt, betaalt capaciteitstarief op minstens 2,5 kW.',
      status: 'officieel',
      bronnen: ['vregCapaciteit'],
      toepassing: ['laadpaal', 'thuisbatterij']
    }),
    gasprijsPerKwh: waarde({
      waarde: 0.12,
      eenheid: '€/kWh',
      label: 'Variabele aardgasprijs',
      betekenis: 'Instelbare modelaanname, geen vastgesteld Vlaams gemiddelde. Vul de variabele aardgasprijs per kWh inclusief btw uit je eigen contract in. Vaste kosten tellen niet mee.',
      status: 'aanname',
      bronnen: [],
      toepassing: ['warmtepomp', 'isolatie']
    }),
    stookolieprijsPerLiter: waarde({
      waarde: 1.40,
      eenheid: '€/liter',
      label: 'Stookolie (gasolie verwarming)',
      betekenis: 'Instelbare modelaanname, geen actuele officiële maximumprijs. Vul je eigen leveringsprijs inclusief btw in. Raadpleeg de FOD Economie voor de actuele maximumprijs bij jouw leveringsvolume; de bron onderbouwt deze voorbeeldprijs niet.',
      status: 'aanname',
      bronnen: ['stookolie'],
      toepassing: ['warmtepomp', 'isolatie']
    }),
    stookolieKwhPerLiter: waarde({
      waarde: 10.0,
      eenheid: 'kWh/liter',
      label: 'Energie-inhoud stookolie',
      betekenis: 'Afgeronde onderste verbrandingswaarde van gasolie verwarming (± 36 MJ per liter).',
      status: 'aanname',
      bronnen: [],
      toepassing: ['warmtepomp', 'isolatie', 'energiebesparing']
    })
  });

  /* ---------------------------------------------------------------- zonnepanelen */
  const ZON = Object.freeze({
    specifiekeOpbrengstKwhPerKwp: waarde({
      waarde: 900,
      eenheid: 'kWh/kWp/jaar',
      label: 'Specifieke opbrengst (zuid, ± 35°)',
      betekenis: 'Instelbare Belgische referentiewaarde voor een gunstig georiënteerd dak; geen voorspelling voor een adres.',
      status: 'aanname',
      bronnen: [],
      toepassing: ['zonnepanelen']
    })
  });

  /* ---------------------------------------------------------------- premies */
  // Mijn VerbouwPremie voor eigenaar-bewoners, aanvragen vanaf 1 maart 2026.
  // Categorie 1 en 2: geen premie meer voor isolatie en glas; wel (lagere) warmtepomppremies tot en met 31/12/2027.
  const MIJN_VERBOUWPREMIE = Object.freeze({
    geldigVoorAanvragenVanaf: '2026-03-01',
    gecontroleerd: GECONTROLEERD,
    bronnen: ['mvpWijzigingen', 'mvpEigenaarBewoner'],
    minimumFactuurExclBtw: 1000,
    percentage: Object.freeze({ 1: 0, 2: 0, 3: 0.35, 4: 0.50 }),
    isolatie: Object.freeze({
      dak: Object.freeze({
        label: 'Dak of zoldervloer', bron: 'mvpDak', minimumRd: 4.5, maxFactuurExclBtw: 11500,
        maximum: Object.freeze({ 3: 4025, 4: 5750 }),
        voorwaarden: 'Nieuwe isolatie met Rd ≥ 4,5 m²K/W, geplaatst door een aannemer. Zoldervloer enkel als de zolder onverwarmd is. Bij een hellend dak is een dampscherm aan de binnenzijde vereist.'
      }),
      spouwmuur: Object.freeze({
        label: 'Buitenmuur — spouwmuurisolatie', bron: 'mvpBuitenmuur', maximumLambda: 0.065, minimumSpouwMm: 50, maxFactuurExclBtw: 10000,
        maximum: Object.freeze({ 3: 3500, 4: 5000 }),
        voorwaarden: 'Spouw volledig gevuld, minstens 50 mm breed, isolatiemateriaal met λ ≤ 0,065 W/m·K, uitgevoerd door een aannemer met STS 71-1-erkenning.'
      }),
      buitenmuurBuitenkant: Object.freeze({
        label: 'Buitenmuur — isolatie langs de buitenkant', bron: 'mvpBuitenmuur', minimumRd: 3, maxFactuurExclBtw: 10000,
        maximum: Object.freeze({ 3: 3500, 4: 5000 }),
        voorwaarden: 'Nieuwe isolatie met Rd ≥ 3 m²K/W; bestaande lagen tellen niet mee.'
      }),
      buitenmuurBinnenkant: Object.freeze({
        label: 'Buitenmuur — isolatie langs de binnenkant', bron: 'mvpBuitenmuur', minimumRd: 2, maxFactuurExclBtw: 10000,
        maximum: Object.freeze({ 3: 3500, 4: 5000 }),
        voorwaarden: 'Nieuwe isolatie met Rd ≥ 2 m²K/W, geplaatst door een aannemer met certificaat van bekwaamheid of onder begeleiding van een architect.'
      }),
      vloer: Object.freeze({
        label: 'Vloer of kelderplafond', bron: 'mvpVloer', minimumRd: 2, maxFactuurExclBtw: 3000,
        maximum: Object.freeze({ 3: 1050, 4: 1500 }),
        voorwaarden: 'Isolatie met Rd ≥ 2 m²K/W, geplaatst door een aannemer. Enkel vloer op volle grond of kelderplafond onder een verwarmde ruimte; geen tussenvloer.'
      }),
      glas: Object.freeze({
        label: 'Ramen en deuren met hoogrendementsglas', bron: 'mvpRamen', maximumUg: 1.0, maxFactuurExclBtw: 10500,
        forfaitEnkelGlasPerM2: 64,
        maximum: Object.freeze({ 3: 3675, 4: 5250 }),
        voorwaarden: 'Ug ≤ 1,0 W/m²K, in (in)direct verwarmde ruimtes. Bij nieuw schrijnwerk gelden ventilatievoorwaarden; enkel glas vervangen in bestaand schrijnwerk is daarvan vrijgesteld. Elektriciteitsaansluiting of eerste ingebruikname vóór 1 januari 2006. Alleen het glas vervangen: forfait van 64 €/m². Facturen samen minstens 1.000 euro excl. btw.'
      })
    }),
    // Vaste bedragen in euro; maximum als deel van de factuur excl. btw.
    warmtepomp: Object.freeze({
      bron: 'mvpWarmtepomp',
      maximumAandeelFactuur: Object.freeze({ 1: 0.20, 2: 0.25, 3: 0.35, 4: 0.50 }),
      bedragen: Object.freeze({
        geothermisch: Object.freeze({ label: 'Geothermische warmtepomp (bodem of grondwater)', 1: 4000, 2: 4000, 3: 6000, 4: 8000 }),
        luchtWater: Object.freeze({ label: 'Lucht/waterwarmtepomp', 1: 1500, 2: 1500, 3: 4500, 4: 6000 }),
        hybride: Object.freeze({ label: 'Hybride lucht/waterwarmtepomp', 1: 800, 2: 800, 3: 3000, 4: 4000 }),
        luchtLucht: Object.freeze({ label: 'Lucht/luchtwarmtepomp', 1: 300, 2: 300, 3: 450, 4: 600 })
      }),
      warmtepompboiler: Object.freeze({ label: 'Warmtepompboiler', bron: 'mvpWarmtepompboiler', 1: 450, 2: 450, 3: 1050, 4: 1200 }),
      verhoging: 'Categorie 3 en 4: +50% in een gebied zonder aardgasnet (niet voor hybride) of bij vervanging van elektrische weerstandverwarming met actief uitsluitend nachttarief. Voor categorie 1 en 2 geldt die verhoging niet meer.',
      voorwaarden: 'Nieuw toestel, geplaatst door een aannemer en geïnstalleerd of gevalideerd door een Rescert-installateur; afgifte maximaal 55 °C. Netverbinding vóór 1 januari 2014 of de alternatieve ouderdoms- en EPB-voorwaarden. Lucht/water is de enige centrale verwarming. Actief koelende lucht/lucht: enige centrale verwarming en volledig fossielvrije woning. Product- of pakketlabel moet voldoen. Categorie 1 en 2 tot en met 31 december 2027.'
    }),
    // Inkomensgrenzen voor aanvragen in 2026 (belastbaar inkomen volgens het meest recente aanslagbiljet).
    inkomensgrenzen2026: Object.freeze({
      alleenstaande: Object.freeze({ 4: 24750, 3: 43240, 2: 55020 }),
      koppelOfMetPersoonTenLaste: Object.freeze({ 4: 37110, 3: 60520, 2: 78610 }),
      verhogingPerPersoonTenLaste: 4420
    })
  });

  function bron(id) {
    return BRONNEN[id] || null;
  }

  return Object.freeze({ VERSIE, GECONTROLEERD, BRONNEN, ENERGIE, ZON, MIJN_VERBOUWPREMIE, bron });
});
