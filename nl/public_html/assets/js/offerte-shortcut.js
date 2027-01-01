(function () {
  'use strict';

  const shortcut = document.querySelector('[data-offerte-shortcut]');
  const slot = document.getElementById('offerte-aanvraag');
  if (!shortcut || !slot) return;

  // Bij de eenvoudige materiaalcalculators staat de offerteknop direct bij de uitkomst:
  // wie alleen snel rekent, is vaak iemand die het werk laat uitvoeren. De knop zelf, de
  // bestemming en de meting (lead_cta_click via de bestaande partnerknop) blijven gelijk.
  const IN_RESULT = {
    klinkers: 'Liever laten leggen?',
    tegels: 'Liever laten zetten?',
    laminaat: 'Liever laten leggen?',
    verf: 'Liever laten schilderen?',
    beton: 'Liever laten storten?',
    metselwerk: 'Liever laten metselen?'
  };
  const wrap = shortcut.closest('.offerte-shortcut');
  const panel = document.getElementById('resultPanel');
  const question = IN_RESULT[slot.dataset.slimsterOfferte || slot.dataset.bobexOfferte];
  if (wrap && panel && question) {
    const lead = document.createElement('span');
    lead.className = 'offerte-shortcut-lead';
    lead.textContent = question;
    wrap.insertBefore(lead, wrap.firstChild);
    wrap.classList.add('offerte-shortcut--result');
    panel.insertBefore(wrap, panel.firstChild);
  }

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
