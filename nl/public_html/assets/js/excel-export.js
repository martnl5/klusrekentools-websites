/*
 * Laadt de Excel-bibliotheek (SheetJS 0.20.1, lokaal gehost) pas wanneer iemand op "Download Excel" klikt.
 * De bestaande downloadExcel()-functie van de pagina blijft ongewijzigd; deze lader zet er alleen de laadstap vóór.
 * - Eén download van de bibliotheek per pagina; tijdens het laden telt een extra klik niet als tweede export.
 * - Mislukt het laden, dan verschijnt een melding en kan een volgende klik het opnieuw proberen.
 * - Er gaat niets naar een externe dienst: de bibliotheek staat op dit domein en het bestand wordt in de browser gemaakt.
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
      script.onload = () => (isReady() ? resolve() : reject(new Error('Excel-bibliotheek onvolledig')));
      script.onerror = () => reject(new Error('Excel-bibliotheek niet geladen'));
      document.head.appendChild(script);
    }).catch((error) => {
      // Volgende klik mag het opnieuw proberen.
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
    show(status, 'Excel-bestand wordt voorbereid…');

    return loadLibrary().then(() => {
      show(status, '');
      return original.apply(this, args);
    }, () => {
      show(status, 'De Excel-download kon niet worden geladen. Controleer je verbinding en probeer het opnieuw.');
    }).finally(() => {
      busy = false;
      if (button) button.removeAttribute('aria-busy');
    });
  };
})();
