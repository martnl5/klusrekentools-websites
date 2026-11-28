(function attachSeasonLinks(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) api.bootstrapBrowser(root, root.document);
})(typeof globalThis !== 'undefined' ? globalThis : this, function seasonLinksFactory() {
  'use strict';

  /*
   * Saisonale interne Links ("Weiter mit deinem Projekt?").
   * Nur diese Konfiguration anpassen. Die aktuelle Saison steht auch als normales HTML auf der
   * Seite (für Suchmaschinen und ohne JavaScript); dieses Skript ersetzt sie nur, wenn die
   * Saison eine andere ist. Link-IDs sind die Rechner-IDs aus analytics.js.
   */
  const LINKS = Object.freeze({
    isolatie: { href: '/daemmung-berechnen/', title: 'Dämmung berechnen', text: 'Dämmstärke, R- und U-Wert, Material und Einsparung mit sichtbaren Annahmen.' },
    warmtepomp: { href: '/waermepumpe-berechnen/', title: 'Wärmepumpe berechnen', text: 'Hybrid oder vollelektrisch: Leistung, Verbrauch und Betriebskosten.' },
    zonnepanelen: { href: '/photovoltaik-berechnen/', title: 'Photovoltaik berechnen', text: 'Ertrag, Eigenverbrauch, EEG-Einspeisevergütung und Amortisation.' },
    thuisbatterij: { href: '/stromspeicher-berechnen/', title: 'Stromspeicher berechnen', text: 'Was das Speichern von Solarstrom gegenüber der Einspeisung bringt.' },
    klinkers: { href: '/pflastersteine-berechnen/', title: 'Pflastersteine pro m² berechnen', text: 'Anzahl Pflastersteine für Terrasse, Einfahrt oder Gartenweg, mit Verschnitt.' },
    tegels: { href: '/fliesen-berechnen/', title: 'Fliesen berechnen', text: 'Fliesen, Pakete und Verschnitt für Boden oder Wand.' },
    beton: { href: '/beton-berechnen/', title: 'Beton berechnen', text: 'Volumen, Zement, Sand und Kies für Bodenplatte oder Fundament.' },
    verf: { href: '/wandfarbe-berechnen/', title: 'Wandfarbe berechnen', text: 'Liter Farbe für Wände oder Decken, inklusive Anstriche.' },
    laminaat: { href: '/laminat-berechnen/', title: 'Laminat berechnen', text: 'Quadratmeter, Pakete und Verschnitt.' },
    metselwerk: { href: '/mauerwerk-berechnen/', title: 'Mauerwerk berechnen', text: 'Steine und Mörtel für eine Mauer.' }
  });

  // Monate 1–12. Höchstens drei Links pro Saison.
  const SEASONS = Object.freeze([
    { id: 'winter', months: [11, 12, 1, 2], links: ['isolatie', 'warmtepomp', 'zonnepanelen'] },
    { id: 'voorjaar', months: [3, 4, 5], links: ['klinkers', 'tegels', 'beton'] },
    { id: 'zomer', months: [6, 7, 8], links: ['verf', 'klinkers', 'zonnepanelen'] },
    { id: 'najaar', months: [9, 10], links: ['isolatie', 'laminaat', 'warmtepomp'] }
  ]);

  function seasonForMonth(month) {
    return SEASONS.find((season) => season.months.includes(month)) || SEASONS[0];
  }

  function linksForDate(date) {
    const season = seasonForMonth(date.getMonth() + 1);
    return { season: season.id, links: season.links.slice(0, 3).filter((id) => LINKS[id]).map((id) => ({ id, ...LINKS[id] })) };
  }

  function render(document, list, links) {
    const items = links.map((link) => {
      const item = document.createElement('li');
      const anchor = document.createElement('a');
      anchor.href = link.href;
      anchor.dataset.analyticsCta = `next_step_${link.id}`;
      const title = document.createElement('strong');
      title.textContent = link.title;
      const text = document.createElement('span');
      text.textContent = link.text;
      anchor.append(title, text);
      item.appendChild(anchor);
      return item;
    });
    list.replaceChildren(...items);
  }

  function bootstrapBrowser(root, document) {
    document.querySelectorAll('[data-season-links]').forEach((block) => {
      const list = block.querySelector('ul');
      if (!list) return;
      const current = linksForDate(new Date());
      if (block.dataset.season === current.season) return;
      render(document, list, current.links);
      block.dataset.season = current.season;
    });
  }

  return Object.freeze({ LINKS, SEASONS, seasonForMonth, linksForDate, bootstrapBrowser });
});
