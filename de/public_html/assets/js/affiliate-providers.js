/* Affiliate-providerlaag — markt-/providerarchitectuur voor de materialenlijst.
   Config-gestuurd: per markt (nl/be/de/fr) en materiaalcategorie kan een lokale
   partner worden gekoppeld. Alleen actieve partners met een geldige HTTPS-URL
   leveren een kooplink; anders geen knop en geen lege placeholder.
   Query-parameters worden met URL/searchParams vóór een eventueel fragment
   geplaatst. Kooplinks zijn zichtbaar als commercieel gemarkeerd. */
(function attachAffiliate(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.KlusAffiliate = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function affiliateFactory() {
  'use strict';

  const MARKETS = Object.freeze(['nl', 'be', 'de', 'fr']);
  const SLUG = /^[a-z0-9][a-z0-9-]{0,39}$/;

  function isMarket(value) {
    return MARKETS.includes(value);
  }

  function normalizePartner(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const market = String(raw.market || '').toLowerCase();
    const slug = String(raw.slug || raw.name || '').toLowerCase().replace(/\s+/g, '-');
    const categories = Array.isArray(raw.categories) ? raw.categories.map((c) => String(c).toLowerCase()) : [];
    const url = typeof raw.url === 'string' ? raw.url.trim() : '';
    if (!isMarket(market) || !SLUG.test(slug) || !categories.length) return null;
    let parsed;
    try { parsed = new URL(url); } catch (_) { return null; }
    if (parsed.protocol !== 'https:') return null;
    return {
      name: String(raw.name || slug),
      slug,
      market,
      categories,
      url: parsed.toString(),
      campaignId: raw.campaignId ? String(raw.campaignId) : '',
      campaignParam: raw.campaignParam ? String(raw.campaignParam) : 'campaign',
      trackingParam: raw.trackingParam ? String(raw.trackingParam) : '',
      active: raw.active === true
    };
  }

  function readConfig(root) {
    const config = (root && root.KRT_AFFILIATE_CONFIG) || {};
    const market = String(config.market || '').toLowerCase();
    const partners = Array.isArray(config.partners) ? config.partners.map(normalizePartner).filter(Boolean) : [];
    return { market: isMarket(market) ? market : null, partners };
  }

  function buildUrl(partner, category) {
    let u;
    try { u = new URL(partner.url); } catch (_) { return null; }
    if (u.protocol !== 'https:') return null;
    if (partner.campaignId) u.searchParams.set(partner.campaignParam || 'campaign', partner.campaignId);
    if (partner.trackingParam) u.searchParams.set(partner.trackingParam, category);
    return u.toString();
  }

  function linkFor(root, market, category) {
    const config = readConfig(root);
    const cat = String(category || '').toLowerCase();
    if (!isMarket(market) || !SLUG.test(cat)) return null;
    const partner = config.partners.find((p) => p.active && p.market === market && p.categories.includes(cat));
    if (!partner) return null;
    const url = buildUrl(partner, cat);
    if (!url) return null;
    return { partner: partner.slug, partnerName: partner.name, url, category: cat, market };
  }

  function activeCategories(root, market) {
    const config = readConfig(root);
    const set = new Set();
    for (const p of config.partners) {
      if (p.active && p.market === market) for (const c of p.categories) set.add(c);
    }
    return [...set];
  }

  return { MARKETS, isMarket, normalizePartner, readConfig, buildUrl, linkFor, activeCategories };
});