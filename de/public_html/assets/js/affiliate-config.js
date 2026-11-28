/* Affiliate-config markt DE. Alleen actieve partners met gecontroleerde HTTPS-URL,
   campagne-ID en parameter leveren een kooplink (query vóór fragment, via URL/searchParams).
   Zonder actieve partner: alleen hoeveelheden, geen koopknop, geen lege placeholder.
   Voorbeeld: { name, slug, market:'de', categories:[...], url:'https://...', campaignId:'',
   campaignParam:'campaign', trackingParam:'cat', active:false } */
window.KRT_AFFILIATE_CONFIG = { market: 'de', partners: [] };
