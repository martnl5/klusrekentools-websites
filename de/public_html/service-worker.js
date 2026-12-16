const CACHE_PREFIX = 'heimwerkrechner-';
const CACHE_NAME = 'heimwerkrechner-de-v2026-11-28-rc-3-k1213-nav1215-plan1-wd11-dach1-bad1-pdf1';
const APP_SHELL = [
  '/badsanierung-kosten-rechner/',
  '/dachsanierung-kosten-rechner/',
  '/gefaelle-berechnen/',
  '/quadratmeter-berechnen/',
  '/hauskosten-berechnen/',
  '/dachflaeche-berechnen/',
  '/kubikmeter-berechnen/',
  '/assets/css/planung.css?v=20261216-bad1',
  '/assets/js/planung.js?v=20261216-bad1',
  '/assets/js/analytics.js?v=20261216-bad1',

  '/',
  '/app/',
  '/beton-berechnen/',
  '/daemmung-berechnen/',
  '/datenschutz/',
  '/digitale-wasserwaage/',
  '/energie-sparen-berechnen/',
  '/fliesen-berechnen/',
  '/heimwerker-rechner/',
  '/impressum/',
  '/informationen/',
  '/klimaanlage-berechnen/',
  '/kontakt/',
  '/laminat-berechnen/',
  '/mauerwerk-berechnen/',
  '/meine-projekte/',
  '/nachhaltig-wohnen/',
  '/offline/',
  '/pflastersteine-berechnen/',
  '/photovoltaik-berechnen/',
  '/stromspeicher-berechnen/',
  '/tapete-berechnen/',
  '/waermepumpe-berechnen/',
  '/wallbox-berechnen/',
  '/wandfarbe-berechnen/',
  '/webapp/',
  '/assets/icons/icon-192.png',
  '/assets/icons/icon-512.png',
  '/assets/icons/icon-maskable-512.png',
  '/assets/images/heimwerkrechner/wasserwaage-648.webp',
  '/assets/images/heimwerkrechner/wasserwaage-appkarte.webp',
  '/manifest.webmanifest',
  '/assets/css/app-material-list.css?v=20261128-rc-3',
  '/assets/css/app-promo.css?v=20261128-rc-3',
  '/assets/css/aroundhome.css?v=20261128-rc-3',
  '/assets/css/kosten-kort.css?v=20261128-rc-3',
  '/assets/css/calculator.css?v=20261128-rc-3',
  '/assets/css/consent.css?v=20261128-rc-3',
  '/assets/css/home-mockups.css?v=20261128-rc-3',
  '/assets/css/insulation-glass-expert.css?v=20261128-rc-3',
  '/assets/css/inter.css?v=20261128-rc-3',
  '/assets/css/mijn-klussen.css?v=20261128-rc-3',
  '/assets/css/site.css?v=20261128-rc-3',
  '/assets/css/ux-laag.css?v=20261128-rc-3',
  '/assets/js/affiliate-config.js?v=20261128-rc-3',
  '/assets/js/affiliate-providers.js?v=20261128-rc-3',
  '/assets/js/airco-calculator.js?v=20261128-rc-3',

  '/assets/js/calc-inline.js?v=20261128-rc-3',
  '/assets/js/consent.js?v=20261128-rc-3',
  '/assets/js/digital-level.js?v=20261128-rc-3',
  '/assets/js/energy-rules.js?v=20261128-rc-3',
  '/assets/js/energy-saving-calculator.js?v=20261128-rc-3',
  '/assets/js/ev-charger-calculator.js?v=20261128-rc-3',
  '/assets/js/excel-export.js?v=20261128-rc-3',
  '/assets/js/heat-pump-calculator.js?v=20261128-rc-3',
  '/assets/js/heat-pump-expert.js?v=20261128-rc-3',
  '/assets/js/insulation-glass-calculator.js?v=20261128-rc-3',
  '/assets/js/insulation-glass-expert.js?v=20261128-rc-3',
  '/assets/js/landdaten-de.js?v=20261128-rc-3',
  '/assets/js/landdaten-ui.js?v=20261128-rc-3',
  '/assets/js/mijn-klussen.js?v=20261128-rc-3',
  '/assets/js/result-placeholder.js?v=20261128-rc-3',
  '/assets/js/season-links.js?v=20261128-rc-3',
  '/assets/js/site-shell.js?v=20261128-rc-3-nav1215',
  '/assets/js/solar-comparison.js?v=20261128-rc-3',
  '/assets/js/tapeten-calculator.js?v=20261128-tapete-1',
  '/assets/js/ux-laag.js?v=20261128-rc-3',
  '/assets/js/webapp.js?v=20261128-rc-3',
  '/js/klinker-calculator.js?v=20261128-rc-3'
];
// Große App-Bilder und die Excel-Bibliothek stehen bewusst nicht im verpflichtenden Vorab-Cache:
// Sie werden erst geladen (und danach gespeichert), wenn eine Seite sie wirklich braucht.

self.addEventListener('install', (event) => {
  // cache: 'reload' holt die Dateien frisch vom Server statt aus dem HTTP-Cache des Browsers.
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL.map((url) => new Request(url, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  // Nur alte Caches von HeimwerkRechner aufräumen.
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/') || url.pathname.endsWith('.php')) return;

  // Match only this worker's release. Requests already in flight under the old
  // worker can otherwise put an older version back into Cache Storage.
  const cacheReady = caches.open(CACHE_NAME);
  const network = cacheReady.then(cache => fetch(request, request.mode === 'navigate' ? { cache: 'no-cache' } : {}).then(response => {
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(cache.put(request, copy).catch(() => undefined));
    }
    return response;
  }));
  event.waitUntil(network.catch(() => undefined));

  if (request.mode === 'navigate') {
    event.respondWith(network.catch(async () => {
      const cache = await cacheReady;
      return (await cache.match(request, { ignoreVary: true })) || cache.match('/offline/', { ignoreVary: true });
    }));
    return;
  }

  event.respondWith(cacheReady.then(async cache => (await cache.match(request, { ignoreVary: true })) || network));
});
