(() => {
  'use strict';
  // Verbergt een resultaatplaceholder zodra het bijbehorende (eerst verborgen) resultaat zichtbaar wordt.
  // De calculators zelf blijven ongewijzigd: dit script kijkt alleen naar de zichtbaarheid van het resultaat.
  document.querySelectorAll('[data-result-placeholder]').forEach((placeholder) => {
    const target = document.getElementById(placeholder.dataset.resultPlaceholder);
    if (!target) return;
    const sync = () => {
      placeholder.hidden = window.getComputedStyle(target).display !== 'none';
    };
    sync();
    if (typeof MutationObserver === 'function') {
      new MutationObserver(sync).observe(target, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
    }
  });
})();
