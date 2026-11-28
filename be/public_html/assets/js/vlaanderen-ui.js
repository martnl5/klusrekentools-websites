(() => {
  'use strict';

  /*
   * Toont centrale Vlaamse waarden uit vlaanderen-data.js op de pagina.
   *
   *   <span data-vl-waarde="ENERGIE.afnameprijsPerKwh"></span>    → "0,35 €/kWh"
   *   <span data-vl-euro="MIJN_VERBOUWPREMIE.isolatie.dak.maximum.3"></span> → "€ 4.025"
 *   <ul data-vl-overzicht="ENERGIE.afnameprijsPerKwh,ZON.specifiekeOpbrengstKwhPerKwp"></ul>
   *                                                                → lijst met waarde, betekenis, bron en datum
   */
  const data = globalThis.KlusVlaanderen;
  if (!data) return;

  const datum = new Intl.DateTimeFormat('nl-BE', { day: 'numeric', month: 'long', year: 'numeric' });

  function zoek(pad) {
    return pad.split('.').reduce((node, key) => (node && node[key] !== undefined ? node[key] : null), data);
  }

  function formatWaarde(item) {
    const decimalen = Number.isInteger(item.waarde) ? 0 : (String(item.waarde).split('.')[1] || '').length;
    const getal = new Intl.NumberFormat('nl-BE', { minimumFractionDigits: Math.max(decimalen, item.eenheid.startsWith('€') ? 2 : 0), maximumFractionDigits: 3 }).format(item.waarde);
    return item.eenheid.startsWith('€') ? `${getal} ${item.eenheid}` : `${getal} ${item.eenheid}`;
  }

  function formatDatum(iso) {
    const [jaar, maand, dag] = iso.split('-').map(Number);
    return datum.format(new Date(jaar, maand - 1, dag));
  }

  document.querySelectorAll('[data-vl-waarde]').forEach((node) => {
    const item = zoek(node.dataset.vlWaarde);
    if (item && item.waarde !== undefined) node.textContent = formatWaarde(item);
  });

  // Standaardwaarden in invoervelden: <input data-vl-standaard="ENERGIE.afnameprijsPerKwh">
  // Een door de gebruiker of browser al gewijzigde waarde blijft staan.
  document.querySelectorAll('input[data-vl-standaard]').forEach((veld) => {
    const item = zoek(veld.dataset.vlStandaard);
    if (!item || item.waarde === undefined || veld.value !== veld.defaultValue) return;
    const tekst = veld.type === 'number' ? String(item.waarde) : String(item.waarde).replace('.', ',');
    veld.defaultValue = tekst;
    veld.value = tekst;
  });

  // Premiebedragen: <span data-vl-euro="MIJN_VERBOUWPREMIE.isolatie.dak.maximum.3">€ 4.025</span>
  const euro = new Intl.NumberFormat('nl-BE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  document.querySelectorAll('[data-vl-euro]').forEach((node) => {
    const bedrag = zoek(node.dataset.vlEuro);
    if (typeof bedrag === 'number') node.textContent = euro.format(bedrag);
  });

  document.querySelectorAll('[data-vl-overzicht]').forEach((lijst) => {
    const items = lijst.dataset.vlOverzicht.split(',').map((pad) => zoek(pad.trim())).filter(Boolean);
    lijst.replaceChildren(...items.map((item) => {
      const li = document.createElement('li');
      const kop = document.createElement('strong');
      kop.textContent = `${item.label}: ${formatWaarde(item)}`;
      li.append(kop, document.createTextNode(` — ${item.status === 'aanname' ? 'Rekenaanname. ' : ''}${item.betekenis}`));
      if (item.afleiding) li.append(document.createTextNode(` ${item.afleiding}`));
      const bronnen = (item.bronnen || []).map((id) => data.bron(id)).filter(Boolean);
      if (bronnen.length) {
        li.append(document.createTextNode(item.status === 'aanname' ? ' Uitleg bij het systeem (bevestigt deze voorbeeldwaarde niet): ' : ' Bron: '));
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
      li.append(document.createTextNode(` ${item.status === 'aanname' ? 'Voorbeeld vastgelegd' : 'Gecontroleerd'} op ${formatDatum(item.gecontroleerd)}.`));
      return li;
    }));
  });

})();
