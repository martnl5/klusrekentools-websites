(function () {
  'use strict';

  // Alleen de aangeleverde NL-startset-URL. Geen invoer, querystring of rekenuitkomst doorgeven.
  const offerUrl = 'https://www.renovatiegids.nl/bobex-form/typeid/NL11364?aff=110556&utm_source=klusrekentools.nl-zonnepanelen-berekenen&multistep=true';

  for (const slot of document.querySelectorAll('[data-bobex-offerte="zonnepanelen"]')) {
    const button = slot.querySelector('[data-bobex-open]');
    const panel = slot.querySelector('[data-bobex-panel]');
    const link = slot.querySelector('[data-bobex-link]');
    const status = slot.querySelector('[data-bobex-status]');
    if (!button || !panel || !link || !status || link.href !== offerUrl) continue;

    let frame = null;
    function trackClick() {
      if (window.KlusAnalytics) window.KlusAnalytics.track('lead_cta_click', {lead_type:'zonnepanelen',calculator_id:'zonnepanelen',lead_variant:'neutraal',lead_partner:'bobex'});
    }
    link.addEventListener('click', trackClick);
    button.hidden = false;
    button.addEventListener('click', function () {
      trackClick();
      if (frame) {
        frame.focus();
        return;
      }

      frame = document.createElement('iframe');
      frame.className = 'bobex-frame';
      frame.title = 'Zonnepanelenofferte aanvragen via Bobex';
      frame.referrerPolicy = 'no-referrer';
      frame.setAttribute('scrolling', 'yes');
      frame.setAttribute('tabindex', '0');
      status.textContent = 'Het formulier van Bobex wordt geladen. Je berekening wordt niet meegestuurd.';
      const slowLoad = window.setTimeout(function () {
        status.textContent = 'Zie je het formulier niet? Gebruik de link om het rechtstreeks bij Bobex te openen.';
      }, 15000);
      frame.addEventListener('load', function () {
        window.clearTimeout(slowLoad);
        status.textContent = 'Vul je aanvraag rechtstreeks in bij Bobex. Het openen van dit formulier verstuurt geen offerteaanvraag.';
      });
      frame.addEventListener('error', function () {
        window.clearTimeout(slowLoad);
        status.textContent = 'Het formulier kon niet worden geladen. Gebruik de directe link naar Bobex.';
      });

      // Maak pas na deze bewuste klik een externe verbinding. Geen postMessage- of inzendtracking.
      frame.src = offerUrl;
      panel.appendChild(frame);
      panel.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      button.textContent = 'Ga naar het geopende formulier';
    });
  }
})();
