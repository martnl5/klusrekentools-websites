(() => {
  'use strict';

  /*
   * Zeigt zentrale Deutschland-Werte aus landdaten-de.js auf der Seite an.
   *
   *   <span data-ld-waarde="ENERGIE.afnameprijsPerKwh"></span>        → „0,35 €/kWh“
   *   <span data-ld-euro="FOERDERUNG.heizung.hoechstgrenzeErsteWohneinheit.0.euro"></span> → „28.000 €“
   *   <span data-ld-prozent="FOERDERUNG.gebaeudehuelle.foerdersatz"></span>     → „15 %“
   *   <ul data-ld-overzicht="ENERGIE.afnameprijsPerKwh,ZON.specifiekeOpbrengstKwhPerKwp"></ul>
   *                                                                    → Liste mit Wert, Bedeutung, Quelle und Datum
   */
  const data = globalThis.KlusLanddaten;
  if (!data) return;

  const datum = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });

  function zoek(pad) {
    return pad.split('.').reduce((node, key) => (node && node[key] !== undefined ? node[key] : null), data);
  }

  function formatWaarde(item) {
    const decimalen = Number.isInteger(item.waarde) ? 0 : (String(item.waarde).split('.')[1] || '').length;
    const getal = new Intl.NumberFormat('de-DE', { minimumFractionDigits: Math.max(decimalen, item.eenheid.startsWith('€') ? 2 : 0), maximumFractionDigits: 4 }).format(item.waarde);
    return `${getal} ${item.eenheid}`;
  }

  function formatDatum(iso) {
    const [jaar, maand, dag] = iso.split('-').map(Number);
    return datum.format(new Date(jaar, maand - 1, dag));
  }

  document.querySelectorAll('[data-ld-waarde]').forEach((node) => {
    const item = zoek(node.dataset.ldWaarde);
    if (item && item.waarde !== undefined) node.textContent = formatWaarde(item);
  });

  // Standardwerte in Eingabefeldern: <input data-ld-standaard="ENERGIE.afnameprijsPerKwh">
  // Ein vom Nutzer oder Browser bereits geänderter Wert bleibt stehen.
  document.querySelectorAll('input[data-ld-standaard]').forEach((veld) => {
    const item = zoek(veld.dataset.ldStandaard);
    if (!item || item.waarde === undefined || veld.value !== veld.defaultValue) return;
    const tekst = veld.type === 'number' ? String(item.waarde) : String(item.waarde).replace('.', ',');
    veld.defaultValue = tekst;
    veld.value = tekst;
  });

  const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  document.querySelectorAll('[data-ld-euro]').forEach((node) => {
    const bedrag = zoek(node.dataset.ldEuro);
    if (typeof bedrag === 'number') node.textContent = euro.format(bedrag);
  });

  const prozent = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
  document.querySelectorAll('[data-ld-prozent]').forEach((node) => {
    const anteil = zoek(node.dataset.ldProzent);
    if (typeof anteil === 'number') node.textContent = `${prozent.format(anteil * 100)} %`;
  });

  document.querySelectorAll('[data-ld-overzicht]').forEach((lijst) => {
    const items = lijst.dataset.ldOverzicht.split(',').map((pad) => zoek(pad.trim())).filter(Boolean);
    lijst.replaceChildren(...items.map((item) => {
      const li = document.createElement('li');
      const kop = document.createElement('strong');
      kop.textContent = `${item.label}: ${formatWaarde(item)}`;
      li.append(kop, document.createTextNode(` — ${item.status === 'aanname' ? 'Rechenannahme. ' : ''}${item.betekenis}`));
      if (item.geldig) li.append(document.createTextNode(` Gilt für Inbetriebnahme vom ${formatDatum(item.geldig.van)} bis ${formatDatum(item.geldig.tot)}.`));
      if (item.afleiding) li.append(document.createTextNode(` ${item.afleiding}`));
      const bronnen = (item.bronnen || []).map((id) => data.bron(id)).filter(Boolean);
      if (bronnen.length) {
        li.append(document.createTextNode(item.status === 'aanname' ? ' Hintergrund (bestätigt diesen Beispielwert nicht): ' : ' Quelle: '));
        bronnen.forEach((bron, index) => {
          const a = document.createElement('a');
          a.href = bron.url;
          a.target = '_blank';
          a.rel = 'noopener';
          a.textContent = bron.naam;
          li.append(a);
          if (index < bronnen.length - 1) li.append(document.createTextNode('; '));
        });
        li.append(document.createTextNode('.'));
      }
      li.append(document.createTextNode(` ${item.status === 'aanname' ? 'Beispiel festgelegt' : 'Geprüft'} am ${formatDatum(item.gecontroleerd)}.`));
      return li;
    }));
  });

})();
