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
   * Vergelijking met de Vlaamse digitale meter: huidige installatie, extra zonnepanelen of thuisbatterij.
   * Gebruikt het bestaande zonnepanelenmodel (opbrengstfactor, splitsing, waardering, investering)
   * en de gedeelde energieregels.
   */

  const ORIENTATIE_NAMEN = Object.freeze({ 0: 'Zuid', 45: 'Zuidwest', 90: 'West', 135: 'Noordwest', 180: 'Noord', '-180': 'Noord', '-135': 'Noordoost', '-90': 'Oost', '-45': 'Zuidoost' });

  function orientatieNaam(graden) {
    return ORIENTATIE_NAMEN[String(graden)] || `${graden}° van zuid`;
  }

  function eis(voorwaarde, melding) {
    if (!voorwaarde) throw new RangeError(melding);
  }

  function valideerUitbreiding(uitbreiding) {
    const u = uitbreiding || {};
    eis(Number.isInteger(u.bestaandePanelen) && u.bestaandePanelen >= 1 && u.bestaandePanelen <= 200,
      'Vul het aantal bestaande panelen in (1 tot 200). Heb je nog geen zonnepanelen? Gebruik dan de calculator hierboven.');
    eis(Number.isFinite(u.bestaandVermogenWp) && u.bestaandVermogenWp >= 50 && u.bestaandVermogenWp <= 1000,
      'Vul het vermogen per bestaand paneel in (50 tot 1.000 Wp). Je vindt dit op de factuur of het typeplaatje.');
    eis(Number.isFinite(u.extraOppervlak) && u.extraOppervlak >= 0 && u.extraOppervlak <= 1000,
      'Vul het extra beschikbare dakoppervlak in (0 als er geen ruimte is).');
    eis(u.extraOrientatie === null || (Number.isFinite(u.extraOrientatie) && u.extraOrientatie >= -180 && u.extraOrientatie <= 180),
      'Kies de richting van het extra dakvlak.');
    eis(u.extraOfferte === null || (Number.isFinite(u.extraOfferte) && u.extraOfferte > 0),
      'Het offertebedrag voor extra panelen moet groter dan 0 zijn, of laat het veld leeg.');
    eis(Number.isFinite(u.batterijCapaciteit) && u.batterijCapaciteit >= 0 && u.batterijCapaciteit <= 100,
      'Vul de batterijcapaciteit in (0 als je geen batterij wilt vergelijken).');
    eis(u.batterijCapaciteit === 0 || (Number.isFinite(u.batterijPrijs) && u.batterijPrijs > 0),
      'Vul de prijs van de thuisbatterij inclusief installatie in.');
    return u;
  }

  function beoordeel(optie) {
    const { verschil, investering, terugverdientijd, beoordelingsperiode } = optie;
    if (!(verschil > 0) || terugverdientijd === null) {
      return { oordeel: 'onvoldoende', reden: 'De jaarlijkse besparing wordt niet hoger dan bij je huidige installatie.' };
    }
    if (terugverdientijd > beoordelingsperiode) {
      return { oordeel: 'onvoldoende', reden: `De terugverdientijd is langer dan de beoordelingsperiode van ${beoordelingsperiode} jaar.` };
    }
    return { oordeel: 'gunstig', reden: null, nettoResultaatPeriode: verschil * beoordelingsperiode - investering };
  }

  function vergelijkUitbreiding(basis, uitbreiding, afhankelijkheden = {}) {
    const model = afhankelijkheden.model || (root && root.ZonnepanelenModel);
    const regels = afhankelijkheden.regels || (root && root.KlusEnergyRules);
    eis(model && regels, 'Het rekenmodel kon niet worden geladen. Ververs de pagina.');
    const u = valideerUitbreiding(uitbreiding);
    const batterijAannames = afhankelijkheden.batterijAannames || regels.BATTERIJ_AANNAMES;
    eis(Number.isFinite(basis.afschrijfTermijn) && basis.afschrijfTermijn > 0,
      'Vul een positieve beoordelingsperiode in.');
    const beoordelingsperiode = u.batterijCapaciteit > 0
      ? Math.min(basis.afschrijfTermijn, batterijAannames.beoordelingsperiodeJaren)
      : basis.afschrijfTermijn;
    const tarieven = {
      stroomprijs: basis.stroomprijs,
      terugleververgoeding: basis.terugleververgoeding,
      terugleverkostenVast: basis.terugleverkostenVast,
      terugleverkostenPerKwh: basis.terugleverkostenPerKwh
    };
    const profiel = { zelfconsumptieFractie: basis.zelfconsumptieFractie, directMaxFractie: basis.directMaxFractie };

    // Huidige situatie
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

    // Extra zonnepanelen: zoveel als op het opgegeven dakoppervlak past
    const extraAantal = Math.floor(u.extraOppervlak / basis.paneelOppervlak + 1e-9);
    let extra;
    if (extraAantal < 1) {
      extra = {
        id: 'extra', beschikbaar: false, oordeel: 'niet-beschikbaar',
        reden: u.extraOppervlak > 0
          ? `Op ${String(u.extraOppervlak).replace('.', ',')} m² past geen extra paneel van ${String(basis.paneelOppervlak).replace('.', ',')} m².`
          : 'Geen extra dakoppervlak opgegeven.'
      };
    } else {
      const extraOrientatie = u.extraOrientatie === null ? basis.orientatie : u.extraOrientatie;
      const factorExtra = model.berekenOpbrengstfactor(extraOrientatie, basis.hellingshoek);
      const extraKwp = extraAantal * basis.vermogenWp / 1000;
      const opwekExtra = extraKwp * basis.specifiekeOpbrengst * factorExtra;
      const samen = model.berekenScenario({ opbrengst: opwekBestaand + opwekExtra, verbruik: basis.verbruik, ...profiel, ...tarieven });
      const investering = u.extraOfferte !== null
        ? u.extraOfferte
        : model.berekenInvestering({
          aantalPanelen: extraAantal,
          paneelPrijs: basis.paneelPrijs,
          vasteInstallatiekosten: basis.vasteInstallatiekosten,
          installatiePerPaneel: basis.installatiePerPaneel,
          meterkastkosten: basis.meterkastkosten
        });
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
        terugverdientijd: regels.berekenTerugverdientijd(investering, verschil),
        beoordelingsperiode
      };
      Object.assign(extra, beoordeel(extra));
    }

    // Thuisbatterij: zelfde opwek als nu
    let batterij;
    if (u.batterijCapaciteit <= 0) {
      batterij = { id: 'batterij', beschikbaar: false, oordeel: 'niet-beschikbaar', reden: 'Geen batterijcapaciteit opgegeven.' };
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
      batterijAannames,
      beoordelingsperiode,
      huidig,
      extra,
      batterij,
      conclusie: { beste: gunstig.length ? gunstig[0].id : 'huidig', gunstig: gunstig.map((optie) => optie.id) }
    };
  }

  // ---------------------------------------------------------------- pagina

  const getal = new Intl.NumberFormat('nl-BE', { maximumFractionDigits: 0 });
  const decimaal = new Intl.NumberFormat('nl-BE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const geld = new Intl.NumberFormat('nl-BE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  const tarief = new Intl.NumberFormat('nl-BE', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 3 });
  const kwh = (waarde) => `${getal.format(Math.round(waarde))} kWh`;
  const procent = (fractie) => `${getal.format(Math.round(fractie * 100))}%`;
  const NAMEN = Object.freeze({ huidig: 'Huidige situatie', extra: 'Extra zonnepanelen', batterij: 'Thuisbatterij' });

  function leesVeld(document, id, label, { optioneel = false, geheel = false } = {}) {
    const ruw = String(document.getElementById(id).value || '').trim().replace(',', '.');
    if (ruw === '' && optioneel) return null;
    const waarde = Number(ruw);
    if (ruw === '' || !Number.isFinite(waarde)) throw new RangeError(`Vul bij "${label}" een getal in.`);
    if (geheel && !Number.isInteger(waarde)) throw new RangeError(`Vul bij "${label}" een heel getal in.`);
    return waarde;
  }

  function leesUitbreiding(document) {
    const richting = document.getElementById('vgExtraOrientatie').value;
    const batterijCapaciteit = leesVeld(document, 'vgBatterijCapaciteit', 'Batterijcapaciteit');
    return {
      bestaandePanelen: leesVeld(document, 'vgBestaandePanelen', 'Aantal bestaande panelen', { geheel: true }),
      bestaandVermogenWp: leesVeld(document, 'vgBestaandVermogen', 'Vermogen per bestaand paneel'),
      extraOppervlak: leesVeld(document, 'vgExtraOppervlak', 'Extra beschikbaar dakoppervlak'),
      extraOrientatie: richting === '' ? null : Number(richting),
      extraOfferte: leesVeld(document, 'vgExtraOfferte', 'Offertebedrag extra panelen', { optioneel: true }),
      batterijCapaciteit,
      batterijPrijs: batterijCapaciteit > 0 ? leesVeld(document, 'vgBatterijPrijs', 'Prijs thuisbatterij') : null
    };
  }

  function element(document, tag, className, tekst) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (tekst !== undefined) node.textContent = tekst;
    return node;
  }

  function oordeelTekst(optie) {
    if (optie.oordeel === 'uitgangspunt') return 'Uitgangspunt: wat je bestaande panelen nu opleveren met de digitale meter.';
    if (optie.oordeel === 'niet-beschikbaar') return optie.reden;
    if (optie.oordeel === 'gunstig') {
      return `Verdient zich binnen deze aannames terug in circa ${decimaal.format(optie.terugverdientijd)} jaar (beoordeeld over ${optie.beoordelingsperiode} jaar).`;
    }
    return `Binnen deze aannames levert deze investering onvoldoende financieel voordeel op. ${optie.reden}`;
  }

  function rijen(optie) {
    if (!optie.beschikbaar) return [];
    const lijst = [
      ['Investering', optie.id === 'huidig' ? 'Geen (bestaande installatie)' : `${geld.format(optie.investering)}${optie.investeringBron === 'schatting' ? ' (schatting)' : ''}`],
      ['Jaarlijkse opwek', optie.id === 'batterij' ? `${kwh(optie.opwek)} (gelijk, batterij wekt niets op)` : kwh(optie.opwek)],
      ['Direct eigen gebruik', kwh(optie.directEigenGebruik)]
    ];
    if (optie.id === 'batterij') lijst.push(['Later zelf gebruikt via batterij', kwh(optie.viaBatterij)]);
    lijst.push(
      ['Injectie', kwh(optie.teruglevering)],
      ['Waarde eigen gebruik', geld.format(optie.waardeEigenGebruik)],
      ['Injectievergoeding', geld.format(optie.terugleveropbrengst)],
      ['Injectiekosten', `− ${geld.format(optie.terugleverkosten)}`],
      ['Netto jaarlijkse besparing', geld.format(optie.nettoJaarbesparing)]
    );
    if (optie.id !== 'huidig') {
      lijst.push(
        ['Verschil met huidige situatie', `${optie.verschil >= 0 ? '+' : '−'} ${geld.format(Math.abs(optie.verschil))} per jaar`],
        ['Terugverdientijd', optie.terugverdientijd === null ? 'Niet terugverdiend' : `${decimaal.format(optie.terugverdientijd)} jaar`]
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
      kaart.appendChild(element(document, 'p', 'solar-option-sub', `${optie.aantal} extra panelen, ${decimaal.format(optie.kwp)} kWp, richting ${orientatieNaam(optie.orientatie).toLowerCase()}`));
    }
    if (optie.id === 'batterij' && optie.beschikbaar) {
      kaart.appendChild(element(document, 'p', 'solar-option-sub', `${decimaal.format(optie.capaciteit)} kWh bij je huidige panelen, ca. ${getal.format(Math.round(optie.effectieveCycli))} cycli per jaar`));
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
        kop: 'Financieel gunstigst binnen deze aannames: je huidige installatie houden.',
        tekst: 'Geen van de doorgerekende uitbreidingen verdient zich binnen de beoordelingsperiode terug. Controleer vooral de prijzen en tarieven: met een goedkopere offerte of een ander energiecontract kan de uitkomst veranderen.'
      };
    }
    const beste = uitkomst[conclusie.beste];
    const anderId = conclusie.gunstig.find((id) => id !== conclusie.beste);
    const ander = anderId ? uitkomst[anderId] : null;
    return {
      kop: `Financieel gunstigst binnen deze aannames: ${NAMEN[beste.id].toLowerCase()}.`,
      tekst: `Netto circa ${geld.format(beste.nettoResultaatPeriode)} over ${beste.beoordelingsperiode} jaar (extra besparing maal jaren, min de investering; zonder rente, prijsveranderingen of slijtage).`
        + (ander ? ` ${NAMEN[ander.id]} verdient zich ook terug, maar levert minder op: circa ${geld.format(ander.nettoResultaatPeriode)} over ${ander.beoordelingsperiode} jaar.` : '')
    };
  }

  function aannames(uitkomst, basis) {
    const { huidig, extra, batterij, batterijAannames, regels } = uitkomst;
    const lijst = [
      `${regels.label}: ${regels.uitleg}`,
      `Tarieven uit je rekenbasis: afnameprijs ${tarief.format(basis.stroomprijs)}/kWh, injectievergoeding ${tarief.format(basis.terugleververgoeding)}/kWh, injectiekosten ${geld.format(basis.terugleverkostenVast)} per jaar plus ${tarief.format(basis.terugleverkostenPerKwh)}/kWh.`,
      `Opwek: ${getal.format(basis.specifiekeOpbrengst)} kWh per kWp per jaar maal een factor voor richting en helling (bestaande panelen ${procent(huidig.factor)}${extra.beschikbaar ? `, extra panelen ${procent(extra.factor)}` : ''}).`,
      `Direct eigen gebruik: hoogstens ${procent(basis.zelfconsumptieFractie)} van je jaarverbruik (${basis.verbruiksprofiel.toLowerCase()}) en hoogstens ${procent(basis.directMaxFractie)} van de opwek. Extra opwek daarboven wordt geïnjecteerd.`
    ];
    if (extra.beschikbaar) {
      lijst.push(extra.investeringBron === 'offerte'
        ? `Extra panelen: ${extra.aantal} × ${basis.vermogenWp} Wp; investering uit je offerte (${geld.format(extra.investering)}).`
        : `Extra panelen: ${extra.aantal} × ${basis.vermogenWp} Wp; investering geschat als ${geld.format(basis.vasteInstallatiekosten)} vast + ${geld.format(basis.meterkastkosten)} elektrische installatie + ${geld.format(basis.paneelPrijs + basis.installatiePerPaneel)} per paneel. Beoordeeld over ${uitkomst.beoordelingsperiode} jaar.`);
    }
    lijst.push(
      `Thuisbatterij (indicatief): laadt alleen met zonneoverschot en levert per dag hoogstens één volle lading en je resterende verbruik, gerekend per maand met een gemiddelde dag, ${procent(batterijAannames.rendement)} rendement en maximaal ${getal.format(batterijAannames.cycliPerJaar)} cycli per jaar${batterij.beschikbaar ? ` (hier ca. ${getal.format(Math.round(batterij.effectieveCycli))})` : ''}. Bewolkte dagen kunnen de opbrengst verder verlagen, dus dit is een bovengrens. De opties worden over dezelfde ${uitkomst.beoordelingsperiode} jaar vergeleken, zonder restwaarde. De batterijtermijn van ${batterijAannames.beoordelingsperiodeJaren} jaar is een modelaanname. Andere waarden doorrekenen kan met de thuisbatterijcalculator.`,
      'Niet meegerekend: rente, prijsveranderingen, slijtage van panelen of batterij, onderhoud, vervanging van de omvormer, handel met een dynamisch contract en een eventueel lager capaciteitstarief door slim gebruik van de batterij.'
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
        eis(root.ZonnepanelenInvoer && root.ZonnepanelenModel && root.KlusEnergyRules, 'Het rekenmodel kon niet worden geladen. Ververs de pagina.');
        basis = root.ZonnepanelenInvoer.leesGedeeldeInvoer();
        uitbreiding = leesUitbreiding(document);
        uitkomst = vergelijkUitbreiding(basis, uitbreiding);
      } catch (caught) {
        fout.textContent = caught && caught.message ? caught.message : 'De vergelijking kon niet worden berekend.';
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
