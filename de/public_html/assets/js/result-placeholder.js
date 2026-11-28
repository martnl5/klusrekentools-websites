(() => {
  'use strict';
  // Blendet einen Ergebnis-Platzhalter aus, sobald das zugehörige (zunächst verborgene) Ergebnis sichtbar wird.
  // Die Rechner selbst bleiben unverändert: Dieses Skript prüft nur die Sichtbarkeit des Ergebnisses.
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
