'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const aff = require(path.resolve(__dirname, '../nl/public_html/assets/js/affiliate-providers.js'));

const base = { name: 'Partner X', slug: 'partner-x', market: 'nl', categories: ['laminaat'], campaignId: 'camp1', campaignParam: 'campaign', trackingParam: 'cat', active: true };

test('affiliate: query-parameters komen vóór het fragment (URL/searchParams)', () => {
  const root = { KRT_AFFILIATE_CONFIG: { market: 'nl', partners: [{ ...base, url: 'https://partner.example/nl/?ref=abc#section' }] } };
  const link = aff.linkFor(root, 'nl', 'laminaat');
  assert.ok(link);
  const u = new URL(link.url);
  assert.equal(u.searchParams.get('ref'), 'abc', 'bestaande query behouden');
  assert.equal(u.searchParams.get('campaign'), 'camp1');
  assert.equal(u.searchParams.get('cat'), 'laminaat');
  assert.equal(u.hash, '#section', 'fragment behouden');
  assert.ok(link.url.indexOf('?') < link.url.indexOf('#'), 'query vóór fragment');
  assert.equal(u.searchParams.get('campaign'), 'camp1', 'campagne als query, niet achter fragment');
});

test('affiliate: HTTP geweigerd (HTTPS-only)', () => {
  const root = { KRT_AFFILIATE_CONFIG: { market: 'nl', partners: [{ ...base, url: 'http://partner.example/nl/' }] } };
  assert.equal(aff.linkFor(root, 'nl', 'laminaat'), null);
});

test('affiliate: verkeerde markt en uitgeschakelde partner geven geen link', () => {
  const root = { KRT_AFFILIATE_CONFIG: { market: 'nl', partners: [{ ...base, url: 'https://partner.example/nl/' }] } };
  assert.equal(aff.linkFor(root, 'be', 'laminaat'), null, 'verkeerde markt');
  assert.equal(aff.linkFor(root, 'nl', 'tegels'), null, 'verkeerde categorie');
  const off = { KRT_AFFILIATE_CONFIG: { market: 'nl', partners: [{ ...base, url: 'https://partner.example/nl/', active: false }] } };
  assert.equal(aff.linkFor(off, 'nl', 'laminaat'), null, 'uitgeschakeld');
  assert.equal(aff.linkFor({ KRT_AFFILIATE_CONFIG: { market: 'nl', partners: [] } }, 'nl', 'laminaat'), null, 'geen partner');
});

test('affiliate: echte per-partner parameternaam (trackingParam)', () => {
  const root = { KRT_AFFILIATE_CONFIG: { market: 'nl', partners: [{ ...base, url: 'https://partner.example/nl/', trackingParam: 'subid', campaignParam: 'aff_id' }] } };
  const u = new URL(aff.linkFor(root, 'nl', 'laminaat').url);
  assert.equal(u.searchParams.get('subid'), 'laminaat');
  assert.equal(u.searchParams.get('aff_id'), 'camp1');
});