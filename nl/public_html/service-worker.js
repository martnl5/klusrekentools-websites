const CACHE_PREFIX = 'klusrekentools-';
const CACHE_NAME = 'klusrekentools-20261218-nl2app-wd20b13-voet1-apptekst1-tuin7-tuinlink1-tuinofferte1-tuinbobex1-menu1-strook1-huis39-hamerschep40-geentuinbobex-sp271226c-release1-cookie1-etsy1-vloer2812-rv281226a-wp4nl2812-home-h35nl1-seo2812-nl2812r2-ux3012h-tuinhuis1-prijzen1a';
const APP_SHELL = [
  '/assets/css/start-keuze.css?v=ux3012e',
  '/subsidies/check.css?v=skdb80459b5092',
  '/3d-vloerplanner/kamer.webp',
  '/huis/ingang.js?v=h35nl1',
  '/huis/keuze.js?v=h35nl1',
  '/assets/js/subsidie-home.js?v=ux3012h',
  '/assets/js/analytics.js?v=h35nl1',
  '/warmtepomp-plaatsen/',
  '/warmtepomp-plaatsen/huis.jpg',
  '/warmtepomp-plaatsen/plaats.js?v=wp4nl2812',
  '/warmtepomp-plaatsen/plaats.css?v=wp4nl2812',
  '/warmtepomp-plaatsen/product.js?v=wp4nl2812',
  '/warmtepomp-plaatsen/kaart.css?v=wp4nl2812',
  '/warmtepomp-plaatsen/meenemen.js?v=wp4nl2812',
  '/assets/js/analytics.js?v=wp4nl2812',
  '/assets/js/slimster-warmtepomp.js?v=nl2812r2',
  '/3d-vloerplanner/',
  '/3d-vloerplanner/stijl.css?v=prijzen1',
  '/3d-vloerplanner/koppeling.js?v=prijzen1',
  '/3d-vloerplanner/koppeling.js?v=ux3012e',
  '/assets/js/analytics.js?v=vloer-nl2-2812',
  '/assets/js/slimster-offertes.js?v=nl2812r2',
  '/subsidies/investering.js?v=sp271226c',
  '/subsidies/check.css?v=rv281226a',
  '/subsidies/app.js?v=nl2812r2',
  '/subsidies/bronnen.js?v=sp271226c',
  '/subsidies/kern.js?v=skdb80459b5092',
  '/subsidies/later.js?v=nl2812r2',
  '/subsidies/plaats.js?v=sp271226c',
  '/subsidies/regels.js?v=skdb80459b5092',
  '/subsidies/zoek.js?v=rv281226a',
  '/subsidies/',
  '/subsidies/plaatsen.json',
  '/assets/css/rekenstand.css?v=nl2812r2',
  '/assets/css/woonstijl.css?v=nl2812r2',
  '/assets/huisiconen.9c875355362b.css',
  '/subsidies/atlas.webp',
  '/subsidies/maatregelen.webp',
  '/favicon-huis39-16.png',
  '/favicon-huis39-32.png',
  '/favicon-huis39-48.png',
  '/apple-touch-icon.png',
  '/favicon.ico',
  '/assets/js/analytics.js?v=20261219-tuin2',
  '/assets/css/tuin-offerte-191226.css?v=2',
  '/assets/js/analytics.js?v=20261219-tuin1',
  '/assets/js/tuin-offerte-191226.js',
  '/assets/css/tuin-offerte-191226.css',
  '/assets/images/bomen-v3.webp',
  '/assets/images/tuindetails-v3.webp',
  '/assets/js/tuin-191226-v7.js',
  '/assets/js/tuin-191226-v7.js?v=strook1',
  '/assets/css/tuin-191226-v7.css',
  '/tuinaanleg/',
  '/ophoogzand-berekenen/',
  '/graszoden-berekenen/',
  '/schutting-berekenen/',
  '/tuinhuis-berekenen/',
  '/assets/js/tuinhuis-offerte-h1.js',
  '/assets/kit-apps-1712.css',
  '/assets/css/appbeelden.css?v=wd20b13',
  '/voor-makelaars/',
  '/assets/wd20-nl-nl/01-360.webp',
  '/assets/wd20-nl-nl/02-360.webp',
  '/assets/wd20-nl-nl/04-360.webp',
  '/assets/wd20-nl-nl/05-360.webp',
  '/assets/wd20-nl-nl/screens-13.css',
  '/assets/js/rekenstand.js?v=nl2812r2',
  '/assets/css/woonhuis.css?v=20261218-voet1',
  '/assets/js/woonhuis.js?v=20261219-tuinmenu',
  '/assets/js/klusofferte.js?v=20261218-nl2app',
  '/assets/css/sleutel.css?v=20261218-s1',
  '/assets/images/app-nl2/dak-360.webp',
  '/assets/images/app-nl2/energie-360.webp',
  '/assets/images/app-nl2/rekenen-360.webp',
  '/assets/images/app-nl2/start-360.webp',
  '/assets/images/app-nl2/waterpas-360.webp',
  '/assets/images/gereedschap-a1.webp',
  '/assets/images/woning-a1.webp',
  '/assets/images/woning-klein-a1.webp',
  '/voor-makelaars/sleuteloverdracht-660.webp',
  '/woningdossier/onderhoudsmap-660.webp',
  '/assets/js/offerte-shortcut.js?v=20261217-bob2',
  '/assets/js/bobex-offertes.js?v=nl2812r2',
  '/assets/js/klusofferte.js?v=20261217-bob2',
  '/assets/js/analytics.js?v=20261217-off1',
  '/assets/js/klusofferte.js?v=20261217-off1',
  '/assets/css/klusofferte.css?v=20261217-off1',
  '/radiator-vermogen-berekenen/',
  '/vierkante-meter-berekenen/',
  '/m3-berekenen/',
  '/egaline-berekenen/',
  '/grind-berekenen/',
  '/hellingshoek-berekenen/',
  '/dakoppervlak-berekenen/',
  '/woningdossier/',
  '/assets/css/klusmaat.css?v=20261215-nl7a',
  '/assets/js/klusmaat.js?v=nl2812r2',
  '/assets/js/analytics.js?v=20261216-m2',
  '/assets/js/analytics.js?v=20261215-nl7a',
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
  '/behang-berekenen/',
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
  '/huis39-192.png',
  '/huis39-512.png',
  '/huis39-maskable-512.png',
  '/assets/css/appbeelden.css?v=nl2app',
  '/assets/images/google-play-badge-nl.png',
  '/airco-berekenen/',
  '/energiebesparing-berekenen/',
  '/laadpaal-berekenen/',
  '/js/klinker-calculator.js?v=20261130-rc-6',
  '/assets/css/app-material-list.css?v=20261130-rc-6',
  '/assets/css/app-promo.css?v=20261130-rc-6',
  '/assets/css/bobex-offertes.css?v=20261130-rc-6',
  '/assets/css/calculator.css?v=20261130-rc-6',
  '/assets/css/consent.css?v=ux3012e',
  '/assets/css/home-mockups.css?v=20261130-rc-6',
  '/assets/css/insulation-glass-expert.css?v=20261130-rc-6',
  '/assets/css/kosten-kort.css?v=20261130-rc-6',
  '/assets/css/inter.css?v=20261130-rc-6',
  '/assets/css/lead-module.css?v=20261130-rc-6',
  '/assets/css/materiaal-overdracht.css?v=20261130-rc-6',
  '/assets/css/mijn-klussen.css?v=20261130-rc-6',
  '/assets/css/offerte-shortcut.css?v=20261130-rc-6',
  '/assets/css/site.css?v=20261130-rc-6',
  '/assets/css/slimster-offertes.css?v=20261130-rc-6',
  '/assets/css/ux-laag.css?v=20261130-rc-6',
  '/assets/js/affiliate-config.js?v=20261130-rc-6',
  '/assets/js/affiliate-providers.js?v=20261130-rc-6',
  '/assets/js/airco-calculator.js?v=20261130-rc-6',
  '/assets/js/analytics.js?v=20261130-rc-6',
  '/assets/js/calc-inline.js?v=20261130-rc-6',
  '/assets/js/consent.js?v=nl2812r2',
  '/assets/js/digital-level.js?v=20261130-rc-6',
  '/assets/js/energy-rules.js?v=20261130-rc-6',
  '/assets/js/energy-saving-calculator.js?v=20261130-rc-6',
  '/assets/js/ev-charger-calculator.js?v=20261130-rc-6',
  '/assets/js/excel-export.js?v=20261130-rc-6',
  '/assets/js/behang-calculator.js?v=20261130-rc-6',
  '/assets/js/heat-pump-calculator.js?v=20261130-rc-6',
  '/assets/js/heat-pump-expert.js?v=skdb80459b5092',
  '/assets/js/insulation-glass-calculator.js?v=nl2812r2',
  '/assets/js/insulation-glass-expert.js?v=nl2812r2',
  '/assets/js/lead-module.js?v=20261130-rc-6',
  '/assets/js/materiaal-overdracht.js?v=20261130-rc-6',
  '/assets/js/mijn-klussen.js?v=20261215-nl7a',
  '/assets/js/offerte-shortcut.js?v=20261130-rc-6',
  '/assets/js/result-placeholder.js?v=20261130-rc-6',
  '/assets/js/season-links.js?v=20261130-rc-6',
  '/assets/js/site-shell.js?v=20261130-rc-6',
  '/assets/js/solar-comparison.js?v=20261130-rc-6',
  '/assets/js/ux-laag.js?v=20261130-rc-6',
  '/assets/js/webapp.js?v=20261130-rc-6',
  '/assets/js/tuinplanner-offerte-20261223.js?v=nl2812r2',
  '/assets/js/waterpas-mobiel-231226.js?v=1',
  '/assets/css/waterpas-mobiel-231226.css',
  '/assets/js/tuinplanner-20261223.d9dd29c2408c.js'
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
  if (url.origin !== self.location.origin || url.pathname.startsWith('/m/') || url.searchParams.has('utm_content') || url.pathname.startsWith('/api/') || url.pathname.endsWith('.php')) return;

  if (url.pathname==='/subsidies/controle.json') return;
  if (url.pathname.startsWith('/subsidies/')) {
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE_NAME);
      try {
        const response=await fetch(request,{cache:'no-cache'});
        if(response.ok)await cache.put(request,response.clone()).catch(()=>{});
        return response;
      } catch(err){
        const previous=await cache.match(request,{ignoreVary:true});
        if(previous)return previous;
        throw err;
      }
    })());
    return;
  }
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
