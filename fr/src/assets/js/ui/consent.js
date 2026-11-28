// Basic consent mode: no Google connection before affirmative analytics consent.
const script = document.currentScript || document.querySelector('script[data-ga-id]');
const GA_ID = script?.dataset.gaId;
const KEY = 'calcubati-consent-v2';
const LIFETIME = 180 * 24 * 60 * 60 * 1000;
const ADS_DENIED = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
let granted = false;
let box;
function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (['granted', 'denied'].includes(saved?.value) && Number.isFinite(saved?.at)
        && saved.at <= Date.now() && Date.now() - saved.at < LIFETIME) return saved.value;
  } catch { /* No valid choice: ask again. */ }
  return null;
}
function write(value) {
  try { localStorage.setItem(KEY, JSON.stringify({ value, at: Date.now() })); } catch { /* This page only. */ }
}
function cleanUrl(value) {
  if (!value) return '';
  try { const url = new URL(value); return url.origin + url.pathname; } catch { return ''; }
}
// Only an in-memory queue. The Google library is not loaded yet.
window.dataLayer = window.dataLayer || [];
window.gtag = function gtag() { window.dataLayer.push(arguments); };
window.gtag('consent', 'default', { analytics_storage: 'denied', ...ADS_DENIED });

function loadGa() {
  if (!/^G-[A-Z0-9]{4,}$/.test(GA_ID || '') || window.__cfGa) return;
  granted = true;
  document.documentElement.dataset.analyticsConsent = 'granted';
  window.__cfGa = true;
  window[`ga-disable-${GA_ID}`] = false;
  window.gtag('consent', 'update', { analytics_storage: 'granted', ...ADS_DENIED });
  // Global values also apply to automatic events configured in the webstream.
  window.gtag('set', 'page_location', cleanUrl(location.href));
  window.gtag('set', 'page_referrer', cleanUrl(document.referrer));
  window.gtag('js', new Date());
  window.gtag('config', GA_ID, {
    page_location: cleanUrl(location.href), page_referrer: cleanUrl(document.referrer),
    allow_google_signals: false, allow_ad_personalization_signals: false,
    cookie_expires: LIFETIME / 1000, cookie_update: false,
  });
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(tag);
  // Signaal voor de UX-laag: na (late) toestemming worden hangende funnel-events alsnog verstuurd.
  document.dispatchEvent(new CustomEvent('calcubati:consent-granted'));
}
function clearCookies() {
  const labels = location.hostname.split('.');
  const domains = ['', ...labels.map((_, i) => labels.slice(i).join('.')).filter(d => d.includes('.'))];
  for (const item of document.cookie.split(';')) {
    const name = item.split('=')[0].trim();
    if (!/^_ga(?:_|$)/.test(name)) continue;
    for (const domain of domains) document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ''}; SameSite=Lax`;
  }
}
function banner(focus = false) {
  if (box) { if (focus) box.querySelector('button').focus(); return; }
  box = document.createElement('section');
  box.className = 'consent';
  box.setAttribute('aria-labelledby', 'consent-title');
  box.innerHTML = `<h2 id="consent-title" class="sr-only">Cookies de mesure d’audience</h2>
  <p>Autoriser Google Analytics (cookies) pour mesurer les visites ? <a href="/confidentialite/">En savoir plus</a></p>
  <div class="consent-actions"><button type="button" class="btn" data-c="refuse">Refuser</button><button type="button" class="btn" data-c="accept">Accepter</button></div>`;
  box.addEventListener('click', e => {
    const c = e.target.closest('[data-c]')?.dataset.c;
    if (!c) return;
    const wasGranted = granted;
    const restoreFocus = box.contains(document.activeElement);
    write(c === 'accept' ? 'granted' : 'denied');
    if (c === 'accept') loadGa();
    else {
      granted = false;
      document.documentElement.dataset.analyticsConsent = 'denied';
      window[`ga-disable-${GA_ID}`] = true;
      if (wasGranted) window.gtag('consent', 'update', { analytics_storage: 'denied', ...ADS_DENIED });
      clearCookies();
    }
    box.remove(); box = null;
    if (wasGranted && c === 'refuse') location.reload(); // Unload the previously accepted Google library.
    else if (restoreFocus) document.querySelector('[data-consent-reset]')?.focus();
  });
  document.body.appendChild(box);
  if (focus) box.querySelector('button').focus();
}
const choice = read();
if (choice === 'granted') loadGa();
else if (choice !== 'denied') banner();
document.addEventListener('click', e => {
  if (!e.target.closest('[data-consent-reset]')) return;
  e.preventDefault(); banner(true);
});
document.addEventListener('calcubati:measure', e => {
  if (!granted || !window.__cfGa || !['calculate', 'next_step', 'lead_cta_click', 'app_cta_click', 'calculator_start', 'calculator_result', 'advanced_open', 'materials_view', 'material_category_click', 'affiliate_click'].includes(e.detail?.name)) return;
  const params = { page_path: location.pathname, market: 'fr', calculator: location.pathname.split('/').filter(Boolean)[0] || 'home' };
  if (['calculator_start', 'calculator_result', 'advanced_open', 'materials_view', 'material_category_click', 'affiliate_click'].includes(e.detail.name)) params.calculator_id = params.calculator;
  if (e.detail.name === 'app_cta_click') {
    window.gtag('event', 'app_cta_click', { site: 'calcubati.fr', calculator: params.calculator });
    return;
  }
  if (e.detail.name === 'lead_cta_click') {
    const cat = String(e.detail.params?.quote_category || '');
    if (!/^\d{1,4}$/.test(cat)) return;
    params.quote_category = cat;
  }
  if (e.detail.name === 'next_step') {
    try {
      const next = new URL(e.detail.params?.link_path, location.origin);
      if (next.origin !== location.origin) return;
      params.link_path = next.pathname;
    } catch { return; }
  }
  if (e.detail.name === 'material_category_click' || e.detail.name === 'affiliate_click') {
    const cat = String(e.detail.params?.material_category || '');
    if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(cat)) return;
    params.material_category = cat;
  }
  if (e.detail.name === 'affiliate_click') {
    const partner = String(e.detail.params?.affiliate_partner || '');
    if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(partner)) return;
    params.affiliate_partner = partner;
  }
  window.gtag('event', e.detail.name, params);
});
