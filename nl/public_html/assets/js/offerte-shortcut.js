(function () {
  'use strict';

  const shortcut = document.querySelector('[data-offerte-shortcut]');
  const slot = document.getElementById('offerte-aanvraag');
  if (!shortcut || !slot) return;

  shortcut.addEventListener('click', function (event) {
    const open = slot.querySelector('.lead-cta-button');
    if (!open) return;
    event.preventDefault();
    slot.hidden = false;

    // De bestaande partnerknop verzorgt openen en de toestemmingsgebonden Analytics-klik.
    if (!open.hidden && !open.disabled && open.getAttribute('aria-expanded') !== 'true') open.click();

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    slot.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' });
    slot.focus({ preventScroll: true });

    function focusForm() {
      const field = Array.from(slot.querySelectorAll('input:not([type="hidden"]), select, textarea, iframe'))
        .find(function (element) { return !element.disabled && element.getClientRects().length > 0; });
      if (!field) return false;
      field.focus({ preventScroll: true });
      return true;
    }
    if (focusForm()) return;
    const observer = new MutationObserver(function () {
      if (focusForm()) observer.disconnect();
    });
    observer.observe(slot, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    window.setTimeout(function () { observer.disconnect(); }, 15000);
  });
})();
