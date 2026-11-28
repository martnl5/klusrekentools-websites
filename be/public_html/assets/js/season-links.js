(function attachSeasonLinks(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && root.document) api.bootstrapBrowser(root, root.document);
})(typeof globalThis !== 'undefined' ? globalThis : this, function seasonLinksFactory() {
  'use strict';

  /*
   * Seizoensgerichte interne links ("Verder met je klus?").
   * Pas alleen deze configuratie aan. Op de pagina staat de huidige seizoensset ook als gewone
   * HTML (voor zoekmachines en zonder JavaScript); dit script vervangt die alleen als het
   * seizoen anders is. Link-id's zijn de calculator-id's uit analytics.js.
   */
  const LINKS = Object.freeze({
    isolatie: { href: '/isolatie-berekenen/', title: 'Isolatie berekenen', text: 'Isolatiedikte, Rd-waarde, materiaal en besparing met zichtbare aannames.' },
    warmtepomp: { href: '/warmtepomp-berekenen/', title: 'Warmtepomp berekenen', text: 'Hybride of volledig elektrisch: vermogen, verbruik en gebruikskosten.' },
    zonnepanelen: { href: '/zonnepanelen-berekenen/', title: 'Zonnepanelen en energie berekenen', text: 'Opbrengst met digitale meter, zelfverbruik en terugverdientijd.' },
    thuisbatterij: { href: '/thuisbatterij-berekenen/', title: 'Thuisbatterij berekenen', text: 'Wat opslag van zonnestroom oplevert tegenover injectie.' },
    klinkers: { href: '/klinkers-per-m2-berekenen/', title: 'Klinkers per m² berekenen', text: 'Aantal klinkers voor terras, oprit of tuinpad, met snijverlies.' },
    tegels: { href: '/tegels-berekenen/', title: 'Tegels berekenen', text: 'Tegels, dozen en snijverlies voor vloer of wand.' },
    beton: { href: '/beton-berekenen/', title: 'Beton berekenen', text: 'Volume, cement, zand en grind voor vloer of fundering.' },
    verf: { href: '/verf-berekenen/', title: 'Verf berekenen', text: 'Liters verf voor muren of plafonds, inclusief lagen.' },
    laminaat: { href: '/laminaat-berekenen/', title: 'Laminaat berekenen', text: 'Vierkante meters, pakken en snijverlies.' },
    metselwerk: { href: '/metselwerk-berekenen/', title: 'Stenen berekenen', text: 'Stenen en specie voor een muur.' }
  });

  // Maanden 1–12. Maximaal drie links per seizoen.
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
