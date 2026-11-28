/*
 * Lädt die Excel-Bibliothek (SheetJS 0.20.1, lokal gehostet) erst, wenn jemand auf „Excel herunterladen“ klickt.
 * Die bestehende downloadExcel()-Funktion der Seite bleibt unverändert; dieser Lader setzt nur den Ladeschritt davor.
 * - Ein Download der Bibliothek pro Seite; während des Ladens zählt ein weiterer Klick nicht als zweiter Export.
 * - Schlägt das Laden fehl, erscheint ein Hinweis und ein weiterer Klick kann es erneut versuchen.
 * - Nichts geht an einen externen Dienst: Die Bibliothek liegt auf dieser Domain, die Datei entsteht im Browser.
 */
(() => {
  const LIBRARY_URL = '/assets/vendor/sheetjs/0.20.1/xlsx.full.min.js';
  const original = window.downloadExcel;
  if (typeof original !== 'function') return;

  let loading = null;
  let busy = false;

  const isReady = () => typeof window.XLSX !== 'undefined' && window.XLSX && window.XLSX.utils;

  function loadLibrary() {
    if (isReady()) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = LIBRARY_URL;
      script.async = true;
      script.dataset.excelLibrary = '';
      script.onload = () => (isReady() ? resolve() : reject(new Error('Excel-Bibliothek unvollständig')));
      script.onerror = () => reject(new Error('Excel-Bibliothek nicht geladen'));
      document.head.appendChild(script);
    }).catch((error) => {
      // Der nächste Klick darf es erneut versuchen.
      document.querySelectorAll('script[data-excel-library]').forEach((node) => node.remove());
      loading = null;
      throw error;
    });
    return loading;
  }

  function statusFor(button) {
    if (!button) return null;
    let status = button.nextElementSibling;
    if (!status || !status.classList.contains('excel-export-status')) {
      status = document.createElement('p');
      status.className = 'excel-export-status';
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      status.style.margin = '8px 0 0';
      status.style.fontSize = '14px';
      status.style.lineHeight = '1.4';
      status.hidden = true;
      button.insertAdjacentElement('afterend', status);
    }
    return status;
  }

  function show(status, text) {
    if (!status) return;
    status.textContent = text;
    status.hidden = !text;
  }

  window.downloadExcel = function downloadExcelWithLibrary(...args) {
    const event = window.event;
    const clicked = event && event.target && event.target.closest ? event.target.closest('[onclick*="downloadExcel"]') : null;
    const button = clicked || document.querySelector('[onclick*="downloadExcel"]');
    const status = statusFor(button);

    if (isReady()) {
      show(status, '');
      return original.apply(this, args);
    }
    if (busy) return undefined;
    busy = true;
    if (button) button.setAttribute('aria-busy', 'true');
    show(status, 'Excel-Datei wird vorbereitet …');

    return loadLibrary().then(() => {
      show(status, '');
      return original.apply(this, args);
    }, () => {
      show(status, 'Der Excel-Download konnte nicht geladen werden. Prüfe deine Verbindung und versuche es erneut.');
    }).finally(() => {
      busy = false;
      if (button) button.removeAttribute('aria-busy');
    });
  };
})();
