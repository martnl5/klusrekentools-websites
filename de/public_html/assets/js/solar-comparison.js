(function attachSolarComparison(root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) {
    root.ZonnepanelenVergelijker = api;
    api.bootstrapBrowser(root, root.document);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function solarComparisonFactory(root) {
  'use strict';

  /*
   * Vergleich nach deutschem Modell (Überschusseinspeisung nach EEG): heutige Anlage, zusätzliche
   * PV-Module oder Stromspeicher. Nutzt das bestehende PV-Modell (Ertragsfaktor, Aufteilung,
   * Bewertung, Investition) und die gemeinsamen Energieregeln.
   * Deutsche Besonderheit: Die Einspeisevergütung wird bei Inbetriebnahme festgelegt. Die bestehende
   * Anlage behält ihren Satz; nur der zusätzliche Überschuss einer Erweiterung erhält den Satz der Erweiterung.
   */

  const ORIENTATIE_NAMEN = Object.freeze({ 0: 'Süd', 45: 'Südwest', 90: 'West', 135: 'Nordwest', 180: 'Nord', '-180': 'Nord', '-135': 'Nordost', '-90': 'Ost', '-45': 'Südost' });

  function orientatieNaam(graden) {
    return ORIENTATIE_NAMEN[String(graden)] || `${graden}° von Süd`;
  }

  function eis(voorwaarde, melding) {
    if (!voorwaarde) throw new RangeError(melding);
  }

  function valideerUitbreiding(uitbreiding) {
    const u = uitbreiding || {};
    eis(Number.isInteger(u.bestaandePanelen) && u.bestaandePanelen >= 1 && u.bestaandePanelen <= 200,
      'Gib die Anzahl vorhandener Module ein (1 bis 200). Noch keine PV-Anlage? Dann nutze den Rechner oben.');
    eis(Number.isFinite(u.bestaandVermogenWp) && u.bestaandVermogenWp >= 50 && u.bestaandVermogenWp <= 1000,
      'Gib die Leistung je vorhandenem Modul ein (50 bis 1.000 Wp). Sie steht auf der Rechnung oder dem Typenschild.');
    eis(Number.isFinite(u.extraOppervlak) && u.extraOppervlak >= 0 && u.extraOppervlak <= 1000,
      'Gib die zusätzlich verfügbare Dachfläche ein (0, wenn kein Platz ist).');
    eis(u.extraOrientatie === null || (Number.isFinite(u.extraOrientatie) && u.extraOrientatie >= -180 && u.extraOrientatie <= 180),
      'Wähle die Ausrichtung der zusätzlichen Dachfläche.');
    eis(u.extraOfferte === null || (Number.isFinite(u.extraOfferte) && u.extraOfferte > 0),
      'Der Angebotsbetrag für zusätzliche Module muss größer als 0 sein, oder lass das Feld leer.');
    eis(u.bestandVerguetung === null || u.bestandVerguetung === undefined || (Number.isFinite(u.bestandVerguetung) && u.bestandVerguetung >= 0 && u.bestandVerguetung <= 1),
      'Die Einspeisevergütung der bestehenden Anlage muss zwischen 0 und 1 €/kWh liegen, oder lass das Feld leer.');
    eis(u.extraVerguetung === null || u.extraVerguetung === undefined || (Number.isFinite(u.extraVerguetung) && u.extraVerguetung >= 0 && u.extraVerguetung <= 1),
      'Die Einspeisevergütung der Erweiterung muss zwischen 0 und 1 €/kWh liegen, oder lass das Feld leer.');
    eis(Number.isFinite(u.batterijCapaciteit) && u.batterijCapaciteit >= 0 && u.batterijCapaciteit <= 100,
      'Gib die Speicherkapazität ein (0, wenn du keinen Speicher vergleichen möchtest).');
    eis(u.batterijCapaciteit === 0 || (Number.isFinite(u.batterijPrijs) && u.batterijPrijs > 0),
      'Gib den Preis des Stromspeichers inklusive Installation ein.');
    return u;
  }

  function beoordeel(optie) {
    const { verschil, investering, terugverdientijd, beoordelingsperiode } = optie;
    if (!(verschil > 0) || terugverdientijd === null) {
      return { oordeel: 'onvoldoende', reden: 'Die jährliche Einsparung wird nicht höher als mit deiner heutigen Anlage.' };
    }
    if (terugverdientijd > beoordelingsperiode) {
      return { oordeel: 'onvoldoende', reden: `Die Amortisationszeit ist länger als der Betrachtungszeitraum von ${beoordelingsperiode} Jahren.` };
    }
    if (verschil * beoordelingsperiode < investering) {
      return { oordeel: 'onvoldoende', reden: 'Am Ende des Betrachtungszeitraums ist die Investition durch die gesamten Mehreinsparungen nicht gedeckt.' };
    }
    return { oordeel: 'gunstig', reden: null, nettoResultaatPeriode: verschil * beoordelingsperiode - investering };
  }

  function vergelijkUitbreiding(basis, uitbreiding, afhankelijkheden = {}) {
    const model = afhankelijkheden.model || (root && root.ZonnepanelenModel);
    const regels = afhankelijkheden.regels || (root && root.KlusEnergyRules);
    eis(model && regels, 'Das Rechenmodell konnte nicht geladen werden. Bitte lade die Seite neu.');
    const u = valideerUitbreiding(uitbreiding);
    const batterijAannames = afhankelijkheden.batterijAannames || regels.BATTERIJ_AANNAMES;
    eis(Number.isFinite(basis.afschrijfTermijn) && basis.afschrijfTermijn > 0,
      'Gib einen positiven Betrachtungszeitraum ein.');
    const beoordelingsperiode = u.batterijCapaciteit > 0
      ? Math.min(basis.afschrijfTermijn, batterijAannames.beoordelingsperiodeJaren)
      : basis.afschrijfTermijn;
    if (basis.eegEntwurf) eis(u.bestandVerguetung !== null && u.bestandVerguetung !== undefined,
      'Trage die Vertragsvergütung deiner bestehenden Anlage ein. Der Wert nach 36 Monaten aus dem alten Entwurf ist kein Bestandstarif.');
    const bestandVerguetung = u.bestandVerguetung === null || u.bestandVerguetung === undefined ? basis.terugleververgoeding : u.bestandVerguetung;
    let extraVerguetung = u.extraVerguetung === null || u.extraVerguetung === undefined ? basis.terugleververgoeding : u.extraVerguetung;
    const tarieven = {
      stroomprijs: basis.stroomprijs,
      terugleververgoeding: bestandVerguetung,
      terugleverkostenVast: basis.terugleverkostenVast,
      terugleverkostenPerKwh: basis.terugleverkostenPerKwh
    };
    const profiel = { zelfconsumptieFractie: basis.zelfconsumptieFractie, directMaxFractie: basis.directMaxFractie };

    // Heutige Situation
    const bestaandKwp = u.bestaandePanelen * u.bestaandVermogenWp / 1000;
    const factorBestaand = model.berekenOpbrengstfactor(basis.orientatie, basis.hellingshoek);
    const opwekBestaand = bestaandKwp * basis.specifiekeOpbrengst * factorBestaand;
    const nu = model.berekenScenario({ opbrengst: opwekBestaand, verbruik: basis.verbruik, ...profiel, ...tarieven });
    const huidig = {
      id: 'huidig',
      beschikbaar: true,
      investering: 0,
      opwek: opwekBestaand,
      directEigenGebruik: nu.directZelfGebruikt,
      viaBatterij: 0,
      teruglevering: nu.geinjecteerd,
      waardeEigenGebruik: nu.waardeZelfgebruik,
      terugleveropbrengst: nu.waardeInjectie,
      terugleverkosten: nu.injectiekosten,
      nettoJaarbesparing: nu.nettoJaarbesparing,
      verschil: 0,
      terugverdientijd: null,
      beoordelingsperiode: null,
      oordeel: 'uitgangspunt',
      kwp: bestaandKwp,
      factor: factorBestaand
    };

    // Zusätzliche PV-Module: so viele, wie auf die angegebene Dachfläche passen
    const extraAantal = Math.floor(u.extraOppervlak / basis.paneelOppervlak + 1e-9);
    let extra;
    if (extraAantal < 1) {
      extra = {
        id: 'extra', beschikbaar: false, oordeel: 'niet-beschikbaar',
        reden: u.extraOppervlak > 0
          ? `Auf ${String(u.extraOppervlak).replace('.', ',')} m² passt kein zusätzliches Modul mit ${String(basis.paneelOppervlak).replace('.', ',')} m².`
          : 'Keine zusätzliche Dachfläche angegeben.'
      };
    } else {
      const extraOrientatie = u.extraOrientatie === null ? basis.orientatie : u.extraOrientatie;
      const factorExtra = model.berekenOpbrengstfactor(extraOrientatie, basis.hellingshoek);
      const extraKwp = extraAantal * basis.vermogenWp / 1000;
      const opwekExtra = extraKwp * basis.specifiekeOpbrengst * factorExtra;
      const samenRuw = model.berekenScenario({ opbrengst: opwekBestaand + opwekExtra, verbruik: basis.verbruik, ...profiel, ...tarieven });
      // Zusätzlicher Überschuss erhält den Satz der Erweiterung; der bisherige Überschuss behält den alten Satz.
      const extraEinspeisung = Math.max(0, samenRuw.geinjecteerd - nu.geinjecteerd);
      const korrektur = extraEinspeisung * (extraVerguetung - bestandVerguetung);
      let samen = { ...samenRuw, waardeInjectie: samenRuw.waardeInjectie + korrektur, nettoJaarbesparing: samenRuw.nettoJaarbesparing + korrektur };
      const investering = u.extraOfferte !== null
        ? u.extraOfferte
        : model.berekenInvestering({
          aantalPanelen: extraAantal,
          paneelPrijs: basis.paneelPrijs,
          vasteInstallatiekosten: basis.vasteInstallatiekosten,
          installatiePerPaneel: basis.installatiePerPaneel,
          meterkastkosten: basis.meterkastkosten
        });
      let kasstromen = null;
      if (basis.eegEntwurf && (u.extraVerguetung === null || u.extraVerguetung === undefined)) {
        const oud = root.KlusLanddaten.EEG.oudeOntwerp;
        const eersteJaren = extraKwp < oud.onderKw ? oud.maanden / 12 : 0;
        const later = samen.nettoJaarbesparing - nu.nettoJaarbesparing;
        const eerste = later + extraEinspeisung * (oud.euroPerKwh - extraVerguetung);
        kasstromen = regels.berekenGefaseerdeKasstromen({ investering, eersteJaarbesparing: eerste,
          latereJaarbesparing: later, eersteJaren, termijn: beoordelingsperiode });
        extraVerguetung = (Math.min(eersteJaren, beoordelingsperiode) * oud.euroPerKwh
          + Math.max(0, beoordelingsperiode - eersteJaren) * extraVerguetung) / beoordelingsperiode;
        const gemiddeldeCorrectie = kasstromen.gemiddeldeJaarbesparing - later;
        samen = { ...samen, waardeInjectie: samen.waardeInjectie + gemiddeldeCorrectie,
          nettoJaarbesparing: samen.nettoJaarbesparing + gemiddeldeCorrectie };
      }
      const verschil = samen.nettoJaarbesparing - nu.nettoJaarbesparing;
      extra = {
        id: 'extra',
        beschikbaar: true,
        aantal: extraAantal,
        kwp: extraKwp,
        orientatie: extraOrientatie,
        factor: factorExtra,
        opwekExtra,
        investeringBron: u.extraOfferte !== null ? 'offerte' : 'schatting',
        investering,
        opwek: opwekBestaand + opwekExtra,
        directEigenGebruik: samen.directZelfGebruikt,
        viaBatterij: 0,
        teruglevering: samen.geinjecteerd,
        waardeEigenGebruik: samen.waardeZelfgebruik,
        terugleveropbrengst: samen.waardeInjectie,
        terugleverkosten: samen.injectiekosten,
        nettoJaarbesparing: samen.nettoJaarbesparing,
        verschil,
        terugverdientijd: kasstromen ? kasstromen.terugverdientijd : regels.berekenTerugverdientijd(investering, verschil),
        kasstromen,
        beoordelingsperiode
      };
      Object.assign(extra, beoordeel(extra));
    }

    // Stromspeicher: gleiche Erzeugung wie heute
    let batterij;
    if (u.batterijCapaciteit <= 0) {
      batterij = { id: 'batterij', beschikbaar: false, oordeel: 'niet-beschikbaar', reden: 'Keine Speicherkapazität angegeben.' };
    } else {
      const verschuiving = regels.berekenBatterijverschuiving({
        directZelfGebruikt: nu.directZelfGebruikt,
        geinjecteerd: nu.geinjecteerd,
        verbruik: basis.verbruik,
        capaciteitKwh: u.batterijCapaciteit,
        cycliPerJaar: batterijAannames.cycliPerJaar,
        rendement: batterijAannames.rendement
      });
      const waarde = regels.waardeerDigitaleMeter({ eigenGebruik: verschuiving.eigenGebruik, geinjecteerd: verschuiving.geinjecteerd, afnameprijs: tarieven.stroomprijs, injectievergoeding: tarieven.terugleververgoeding, injectiekostenVast: tarieven.terugleverkostenVast, injectiekostenPerKwh: tarieven.terugleverkostenPerKwh });
      const verschil = waarde.nettoJaarbesparing - nu.nettoJaarbesparing;
      batterij = {
        id: 'batterij',
        beschikbaar: true,
        capaciteit: u.batterijCapaciteit,
        investering: u.batterijPrijs,
        opwek: opwekBestaand,
        directEigenGebruik: nu.directZelfGebruikt,
        viaBatterij: verschuiving.ontladen,
        opgeslagen: verschuiving.opgeslagen,
        effectieveCycli: verschuiving.effectieveCycli,
        teruglevering: verschuiving.geinjecteerd,
        waardeEigenGebruik: waarde.waardeZelfgebruik,
        terugleveropbrengst: waarde.waardeInjectie,
        terugleverkosten: waarde.injectiekosten,
        nettoJaarbesparing: waarde.nettoJaarbesparing,
        verschil,
        terugverdientijd: regels.berekenTerugverdientijd(u.batterijPrijs, verschil),
        beoordelingsperiode
      };
      Object.assign(batterij, beoordeel(batterij));
    }

    const gunstig = [extra, batterij].filter((optie) => optie.oordeel === 'gunstig')
      .sort((a, b) => b.nettoResultaatPeriode - a.nettoResultaatPeriode);
    return {
      regels: regels.regelsVoorJaar(),
      bestandVerguetung,
      extraVerguetung,
      batterijAannames,
      beoordelingsperiode,
      huidig,
      extra,
      batterij,
      conclusie: { beste: gunstig.length ? gunstig[0].id : 'huidig', gunstig: gunstig.map((optie) => optie.id) }
    };
  }

  // ---------------------------------------------------------------- Seite

  const getal = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
  const decimaal = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const geld = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  const tarief = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 4 });
  const kwh = (waarde) => `${getal.format(Math.round(waarde))} kWh`;
  const procent = (fractie) => `${getal.format(Math.round(fractie * 100))} %`;
  const NAMEN = Object.freeze({ huidig: 'Heutige Situation', extra: 'Zusätzliche PV-Module', batterij: 'Stromspeicher' });

  function leesVeld(document, id, label, { optioneel = false, geheel = false } = {}) {
    const ruw = String(document.getElementById(id).value || '').trim().replace(',', '.');
    if (ruw === '' && optioneel) return null;
    const waarde = Number(ruw);
    if (ruw === '' || !Number.isFinite(waarde)) throw new RangeError(`Gib bei „${label}“ eine Zahl ein.`);
    if (geheel && !Number.isInteger(waarde)) throw new RangeError(`Gib bei „${label}“ eine ganze Zahl ein.`);
    return waarde;
  }

  function leesUitbreiding(document) {
    const richting = document.getElementById('vgExtraOrientatie').value;
    const batterijCapaciteit = leesVeld(document, 'vgBatterijCapaciteit', 'Speicherkapazität');
    return {
      bestaandePanelen: leesVeld(document, 'vgBestaandePanelen', 'Anzahl vorhandener Module', { geheel: true }),
      bestaandVermogenWp: leesVeld(document, 'vgBestaandVermogen', 'Leistung je vorhandenem Modul'),
      bestandVerguetung: leesVeld(document, 'vgBestandVerguetung', 'Einspeisevergütung der bestehenden Anlage', { optioneel: true }),
      extraOppervlak: leesVeld(document, 'vgExtraOppervlak', 'Zusätzlich verfügbare Dachfläche'),
      extraOrientatie: richting === '' ? null : Number(richting),
      extraOfferte: leesVeld(document, 'vgExtraOfferte', 'Angebotsbetrag zusätzliche Module', { optioneel: true }),
      extraVerguetung: leesVeld(document, 'vgExtraVerguetung', 'Einspeisevergütung der Erweiterung', { optioneel: true }),
      batterijCapaciteit,
      batterijPrijs: batterijCapaciteit > 0 ? leesVeld(document, 'vgBatterijPrijs', 'Preis Stromspeicher') : null
    };
  }

  function element(document, tag, className, tekst) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (tekst !== undefined) node.textContent = tekst;
    return node;
  }

  function oordeelTekst(optie) {
    if (optie.oordeel === 'uitgangspunt') return 'Ausgangspunkt: was deine vorhandenen Module heute einbringen.';
    if (optie.oordeel === 'niet-beschikbaar') return optie.reden;
    if (optie.oordeel === 'gunstig') {
      return `Amortisiert sich unter diesen Annahmen in etwa ${decimaal.format(optie.terugverdientijd)} Jahren (betrachtet über ${optie.beoordelingsperiode} Jahre).`;
    }
    return `Unter diesen Annahmen bringt diese Investition keinen ausreichenden finanziellen Vorteil. ${optie.reden}`;
  }

  function rijen(optie) {
    if (!optie.beschikbaar) return [];
    const lijst = [
      ['Investition', optie.id === 'huidig' ? 'Keine (bestehende Anlage)' : `${geld.format(optie.investering)}${optie.investeringBron === 'schatting' ? ' (Schätzung)' : ''}`],
      ['Jährliche Erzeugung', optie.id === 'batterij' ? `${kwh(optie.opwek)} (gleich, ein Speicher erzeugt nichts)` : kwh(optie.opwek)],
      ['Direkter Eigenverbrauch', kwh(optie.directEigenGebruik)]
    ];
    if (optie.id === 'batterij') lijst.push(['Später selbst genutzt über den Speicher', kwh(optie.viaBatterij)]);
    lijst.push(
      ['Einspeisung', kwh(optie.teruglevering)],
      ['Wert des Eigenverbrauchs', geld.format(optie.waardeEigenGebruik)],
      [optie.kasstromen ? 'Einspeisevergütung (Durchschnitt/Jahr)' : 'Einspeisevergütung', geld.format(optie.terugleveropbrengst)]
    );
    if (optie.terugleverkosten > 0) lijst.push(['Sonstige Einspeisekosten', `− ${geld.format(optie.terugleverkosten)}`]);
    lijst.push([optie.kasstromen ? 'Nettovorteil (Durchschnitt/Jahr)' : 'Jährlicher Nettovorteil', geld.format(optie.nettoJaarbesparing)]);
    if (optie.kasstromen) {
      lijst.push([`Mehrersparnis in den ersten ${optie.kasstromen.eersteJaren} Jahren`, `${geld.format(optie.kasstromen.eersteJaarbesparing)}/Jahr`],
        ['Mehrersparnis danach', `${geld.format(optie.kasstromen.latereJaarbesparing)}/Jahr`]);
    }
    if (optie.id !== 'huidig') {
      lijst.push(
        [optie.kasstromen ? 'Unterschied (Durchschnitt/Jahr)' : 'Unterschied zur heutigen Situation', `${optie.verschil >= 0 ? '+' : '−'} ${geld.format(Math.abs(optie.verschil))} pro Jahr`],
        ['Amortisationszeit', optie.terugverdientijd === null ? 'Keine Amortisation' : `${decimaal.format(optie.terugverdientijd)} Jahre`]
      );
    }
    return lijst;
  }

  function renderKaart(document, optie) {
    const kaart = element(document, 'article', 'solar-option');
    kaart.dataset.option = optie.id;
    kaart.dataset.oordeel = optie.oordeel;
    kaart.appendChild(element(document, 'h3', '', NAMEN[optie.id]));
    if (optie.id === 'extra' && optie.beschikbaar) {
      kaart.appendChild(element(document, 'p', 'solar-option-sub', `${optie.aantal} zusätzliche Module, ${decimaal.format(optie.kwp)} kWp, Ausrichtung ${orientatieNaam(optie.orientatie)}`));
    }
    if (optie.id === 'batterij' && optie.beschikbaar) {
      kaart.appendChild(element(document, 'p', 'solar-option-sub', `${decimaal.format(optie.capaciteit)} kWh zu deinen vorhandenen Modulen, ca. ${getal.format(Math.round(optie.effectieveCycli))} Zyklen pro Jahr`));
    }
    const lijst = rijen(optie);
    if (lijst.length) {
      const dl = element(document, 'dl', 'solar-option-list');
      for (const [label, waarde] of lijst) {
        const rij = element(document, 'div', 'solar-option-row');
        rij.append(element(document, 'dt', '', label), element(document, 'dd', '', waarde));
        dl.appendChild(rij);
      }
      kaart.appendChild(dl);
    }
    const oordeel = element(document, 'p', 'solar-option-verdict', oordeelTekst(optie));
    oordeel.dataset.oordeel = optie.oordeel;
    kaart.appendChild(oordeel);
    return kaart;
  }

  function conclusieTekst(uitkomst) {
    const { conclusie } = uitkomst;
    if (conclusie.beste === 'huidig') {
      return {
        kop: 'Finanziell am günstigsten unter diesen Annahmen: die heutige Anlage behalten.',
        tekst: 'Keine der berechneten Erweiterungen amortisiert sich im Betrachtungszeitraum. Prüfe vor allem Preise und Tarife: Mit einem günstigeren Angebot oder einem anderen Stromvertrag kann sich das Ergebnis ändern.'
      };
    }
    const beste = uitkomst[conclusie.beste];
    const anderId = conclusie.gunstig.find((id) => id !== conclusie.beste);
    const ander = anderId ? uitkomst[anderId] : null;
    return {
      kop: `Finanziell am günstigsten unter diesen Annahmen: ${NAMEN[beste.id]}.`,
      tekst: `Netto etwa ${geld.format(beste.nettoResultaatPeriode)} über ${beste.beoordelingsperiode} Jahre (Mehreinsparung mal Jahre, abzüglich der Investition; ohne Zinsen, Preisänderungen oder Alterung).`
        + (ander ? ` ${NAMEN[ander.id]} amortisiert sich ebenfalls, bringt aber weniger: etwa ${geld.format(ander.nettoResultaatPeriode)} über ${ander.beoordelingsperiode} Jahre.` : '')
    };
  }

  function aannames(uitkomst, basis) {
    const { huidig, extra, batterij, batterijAannames, regels } = uitkomst;
    const lijst = [
      `${regels.label}: ${regels.uitleg}`,
      `Preise: Arbeitspreis ${tarief.format(basis.stroomprijs)}/kWh, Einspeisevergütung der bestehenden Anlage ${tarief.format(uitkomst.bestandVerguetung)}/kWh${extra.beschikbaar ? `, der Erweiterung ${tarief.format(uitkomst.extraVerguetung)}/kWh (nur für den zusätzlichen Überschuss)` : ''}${basis.terugleverkostenVast > 0 || basis.terugleverkostenPerKwh > 0 ? `, sonstige Einspeisekosten ${geld.format(basis.terugleverkostenVast)} pro Jahr plus ${tarief.format(basis.terugleverkostenPerKwh)}/kWh` : ''}.`,
      `Erzeugung: ${getal.format(basis.specifiekeOpbrengst)} kWh je kWp und Jahr mal einem Faktor für Ausrichtung und Neigung (vorhandene Module ${procent(huidig.factor)}${extra.beschikbaar ? `, zusätzliche Module ${procent(extra.factor)}` : ''}).`,
      `Direkter Eigenverbrauch: höchstens ${procent(basis.zelfconsumptieFractie)} deines Jahresverbrauchs (${basis.verbruiksprofiel}) und höchstens ${procent(basis.directMaxFractie)} der Erzeugung. Mehr Erzeugung wird eingespeist.`
    ];
    if (extra.beschikbaar) {
      if (extra.kasstromen) lijst.push('Erweiterung: Szenario des früheren Regierungsentwurfs vom 7.9.2026, nicht beschlossen. Die angezeigte Einspeisevergütung und der jährliche Vorteil sind Durchschnittswerte; die Amortisationszeit folgt den tatsächlichen aufeinanderfolgenden Zahlungsphasen. Der Vertragssatz der bestehenden Anlage bleibt erhalten.');
      lijst.push(extra.investeringBron === 'offerte'
        ? `Zusätzliche Module: ${extra.aantal} × ${basis.vermogenWp} Wp; Investition aus deinem Angebot (${geld.format(extra.investering)}).`
        : `Zusätzliche Module: ${extra.aantal} × ${basis.vermogenWp} Wp; Investition geschätzt als ${geld.format(basis.vasteInstallatiekosten)} fest + ${geld.format(basis.meterkastkosten)} Elektroinstallation + ${geld.format(basis.paneelPrijs + basis.installatiePerPaneel)} je Modul. Betrachtet über ${uitkomst.beoordelingsperiode} Jahre.`);
    }
    lijst.push(
      `Stromspeicher (indikativ): lädt nur mit Solarüberschuss und liefert pro Tag höchstens eine volle Ladung und deinen Restverbrauch, gerechnet je Monat mit einem Durchschnittstag, ${procent(batterijAannames.rendement)} Wirkungsgrad und höchstens ${getal.format(batterijAannames.cycliPerJaar)} Zyklen pro Jahr${batterij.beschikbaar ? ` (hier ca. ${getal.format(Math.round(batterij.effectieveCycli))})` : ''}. Trübe Tage können den Nutzen weiter senken; das Ergebnis ist eine Obergrenze. Die Optionen werden über dieselben ${uitkomst.beoordelingsperiode} Jahre verglichen, ohne Restwert. Der Speicherzeitraum von ${batterijAannames.beoordelingsperiodeJaren} Jahren ist eine Modellannahme. Andere Werte kannst du im Stromspeicher-Rechner durchrechnen.`,
      'Nicht berücksichtigt: Zinsen, Preisänderungen, Alterung von Modulen oder Speicher, Wartung, Wechselrichtertausch, dynamische Stromtarife, entfallende Vergütung bei negativen Börsenpreisen (§ 51 EEG) und die 60-%-Einspeisebegrenzung ohne Smart Meter (§ 9 EEG).'
    );
    return lijst;
  }

  function bootstrapBrowser(root, document) {
    const form = document.getElementById('vergelijkForm');
    if (!form) return;
    const resultaat = document.getElementById('vergelijkResultaat');
    const fout = document.getElementById('vergelijkFout');

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      let basis = null;
      let uitbreiding = null;
      let uitkomst = null;
      try {
        eis(root.ZonnepanelenInvoer && root.ZonnepanelenModel && root.KlusEnergyRules, 'Das Rechenmodell konnte nicht geladen werden. Bitte lade die Seite neu.');
        basis = root.ZonnepanelenInvoer.leesGedeeldeInvoer();
        uitbreiding = leesUitbreiding(document);
        uitkomst = vergelijkUitbreiding(basis, uitbreiding);
      } catch (caught) {
        fout.textContent = caught && caught.message ? caught.message : 'Der Vergleich konnte nicht berechnet werden.';
        resultaat.hidden = true;
        return;
      }
      fout.textContent = '';
      const tekst = conclusieTekst(uitkomst);
      const conclusie = document.getElementById('vergelijkConclusie');
      conclusie.replaceChildren(element(document, 'strong', '', tekst.kop), element(document, 'p', '', tekst.tekst));
      conclusie.dataset.beste = uitkomst.conclusie.beste;
      document.getElementById('vergelijkKaarten').replaceChildren(
        renderKaart(document, uitkomst.huidig),
        renderKaart(document, uitkomst.extra),
        renderKaart(document, uitkomst.batterij)
      );
      document.getElementById('vergelijkAannames').replaceChildren(...aannames(uitkomst, basis).map((regel) => element(document, 'li', '', regel)));
      const wasHidden = resultaat.hidden;
      resultaat.hidden = false;
      if (wasHidden && typeof resultaat.scrollIntoView === 'function') resultaat.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  return Object.freeze({ vergelijkUitbreiding, valideerUitbreiding, orientatieNaam, bootstrapBrowser });
});
