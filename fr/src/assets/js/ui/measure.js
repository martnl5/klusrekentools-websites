// Meetpunten zonder persoonsgegevens. Verstuurt NIETS zelf: dispatcht alleen een DOM-event.
// consent.js (alleen aanwezig met GA4-ID) stuurt het door naar GA4, en alleen na toestemming.
// Geen invoerwaarden, geen resultaten, geen URL-parameters. Hoogstens één "calculate" per paginaweergave.
let calculated = false;
export function measure(name, params = {}) {
  if (name === 'calculate') { if (calculated) return; calculated = true; }
  document.dispatchEvent(new CustomEvent('calcubati:measure', { detail: { name, params: { page_path: location.pathname, ...params } } }));
}

export function measureWithConsent(name, params) {
  if (document.documentElement.dataset.analyticsConsent !== 'granted') return false;
  measure(name, params);
  return true;
}
