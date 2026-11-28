(() => {
  const offer = document.getElementById('fachfirmen');
  const tracking = offer.querySelector('.aroundhome-tracking');
  const consent = tracking.querySelector('input');
  const destinations = Array.from(offer.querySelectorAll('[data-awin-href]'), (link) => ({ link, directUrl: link.href }));

  function syncOfferLink() {
    for (const { link, directUrl } of destinations) {
      link.href = consent.checked ? link.dataset.awinHref : directUrl;
    }
  }

  function resetOfferChoice() {
    consent.checked = false;
    syncOfferLink();
  }

  consent.addEventListener('change', syncOfferLink);
  window.addEventListener('pageshow', resetOfferChoice);
  resetOfferChoice();
  tracking.hidden = false;
})();
