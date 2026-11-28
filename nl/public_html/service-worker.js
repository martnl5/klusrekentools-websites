const CACHE_PREFIX = 'klusrekentools-';
const CACHE_NAME = 'klusrekentools-v2026-11-28-rc-3';
const APP_SHELL = [
  '/',
  '/app/',
  '/webapp/',
  '/mijn-klussen/',
  '/informatie/',
  '/offline/',
  '/digitale-klusgereedschappen/',
  '/digitale-waterpas/',
  '/duurzaam-wonen/',
  '/klinkers-per-m2-berekenen/',
  '/tegels-berekenen/',
  '/laminaat-berekenen/',
  '/verf-berekenen/',
  '/beton-berekenen/',
  '/metselwerk-berekenen/',
  '/zonnepanelen-berekenen/',
  '/thuisbatterij-berekenen/',
  '/isolatie-berekenen/',
  '/warmtepomp-berekenen/',
  '/salderen-stopt/',
  '/contact/',
  '/privacybeleid/',
  '/manifest.webmanifest',
  '/assets/icons/icon-192.png',
  '/assets/icons/icon-512.png',
  '/assets/icons/icon-maskable-512.png',
  '/assets/images/app/waterpas.webp',
  '/assets/images/google-play-badge-nl.png',
  '/airco-berekenen/',
  '/energiebesparing-berekenen/',
  '/laadpaal-berekenen/',
  '/js/klinker-calculator.js?v=20261128-rc-3',
  '/assets/css/app-material-list.css?v=20261128-rc-3',
  '/assets/css/app-promo.css?v=20261128-rc-3',
  '/assets/css/bobex-offertes.css?v=20261128-rc-3',
  '/assets/css/calculator.css?v=20261128-rc-3',
  '/assets/css/consent.css?v=20261128-rc-3',
  '/assets/css/home-mockups.css?v=20261128-rc-3',
  '/assets/css/insulation-glass-expert.css?v=20261128-rc-3',
  '/assets/css/inter.css?v=20261128-rc-3',
  '/assets/css/lead-module.css?v=20261128-rc-3',
  '/assets/css/materiaal-overdracht.css?v=20261128-rc-3',
  '/assets/css/mijn-klussen.css?v=20261128-rc-3',
  '/assets/css/offerte-shortcut.css?v=20261128-rc-3',
  '/assets/css/site.css?v=20261128-rc-3',
  '/assets/css/slimster-offertes.css?v=20261128-rc-3',
  '/assets/css/ux-laag.css?v=20261128-rc-3',
  '/assets/js/affiliate-config.js?v=20261128-rc-3',
  '/assets/js/affiliate-providers.js?v=20261128-rc-3',
  '/assets/js/airco-calculator.js?v=20261128-rc-3',
  '/assets/js/analytics.js?v=20261128-rc-3',
  '/assets/js/bobex-offertes.js?v=20261128-rc-3',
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
  '/assets/js/lead-module.js?v=20261128-rc-3',
  '/assets/js/materiaal-overdracht.js?v=20261128-rc-3',
  '/assets/js/mijn-klussen.js?v=20261128-rc-3',
  '/assets/js/offerte-shortcut.js?v=20261128-rc-3',
  '/assets/js/result-placeholder.js?v=20261128-rc-3',
  '/assets/js/season-links.js?v=20261128-rc-3',
  '/assets/js/site-shell.js?v=20261128-rc-3',
  '/assets/js/slimster-offertes.js?v=20261128-rc-3',
  '/assets/js/slimster-warmtepomp.js?v=20261128-rc-3',
  '/assets/js/solar-comparison.js?v=20261128-rc-3',
  '/assets/js/ux-laag.js?v=20261128-rc-3',
  '/assets/js/webapp.js?v=20261128-rc-3'
];
// Grote app-promotiebeelden en de Excel-bibliotheek staan bewust niet in de verplichte precache:
// ze worden pas opgehaald (en daarna bewaard) wanneer een pagina ze echt gebruikt.

self.addEventListener('install', (event) => {
  // cache: 'reload' haalt de bestanden vers van de server in plaats van uit de HTTP-cache van de browser.
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL.map((url) => new Request(url, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  // Alleen oude caches van Klusrekentools opruimen.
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
