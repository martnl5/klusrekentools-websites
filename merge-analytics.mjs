import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const K = path.resolve(import.meta.dirname);
const targets = ['nl', 'be', 'de'].map((m) => path.join(K, m, 'public_html/assets/js/analytics.js'));

const NEW_EVENTS = `calculator_start: new Set(['calculator_id', 'market', 'debug_mode']),
    calculator_result: new Set(['calculator_id', 'market', 'debug_mode']),
    advanced_open: new Set(['calculator_id', 'market', 'debug_mode']),
    materials_view: new Set(['calculator_id', 'market', 'debug_mode']),
    material_category_click: new Set(['calculator_id', 'market', 'material_category', 'debug_mode']),
    affiliate_click: new Set(['calculator_id', 'market', 'material_category', 'affiliate_partner', 'debug_mode']),`;

const reps = [
  [`const PLATFORMS = new Set(['ios', 'android', 'desktop']);`,
    `const PLATFORMS = new Set(['ios', 'android', 'desktop']);\n  const MARKETS = new Set(['nl', 'be', 'de', 'fr']);\n  const CATEGORY_SLUG = /^[a-z0-9][a-z0-9-]{0,39}$/;`],
  [`calculator_save_to_project: new Set(['calculator_id', 'action_source', 'debug_mode']),`,
    `calculator_save_to_project: new Set(['calculator_id', 'action_source', 'debug_mode']),\n    ${NEW_EVENTS}`],
  [`else if (key === 'platform' && PLATFORMS.has(value)) clean[key] = value;`,
    `else if (key === 'platform' && PLATFORMS.has(value)) clean[key] = value;\n      else if (key === 'market' && MARKETS.has(value)) clean[key] = value;\n      else if ((key === 'material_category' || key === 'affiliate_partner') && typeof value === 'string' && CATEGORY_SLUG.test(value)) clean[key] = value;`],
  [`if (name.startsWith('calculator_') && !clean.calculator_id) return null;`,
    `if (name.startsWith('calculator_') && !clean.calculator_id) return null;\n    if (['advanced_open', 'materials_view', 'material_category_click', 'affiliate_click'].includes(name) && !clean.calculator_id) return null;\n    if (['calculator_start', 'calculator_result', 'advanced_open', 'materials_view', 'material_category_click', 'affiliate_click'].includes(name) && !clean.market) return null;\n    if (name === 'material_category_click' && !clean.material_category) return null;\n    if (name === 'affiliate_click' && (!clean.material_category || !clean.affiliate_partner)) return null;`]
];

for (const file of targets) {
  let s = readFileSync(file, 'utf8');
  if (s.includes('material_category_click')) { console.log('skip (al gemerged): ' + file); continue; }
  for (const [from, to] of reps) {
    if (!s.includes(from)) throw new Error('anchor niet gevonden in ' + file + ': ' + from.slice(0, 60));
    s = s.replace(from, to);
  }
  if (s.includes('LEAD_EVENTS,\n    PLATFORMS,')) s = s.replace('LEAD_EVENTS,\n    PLATFORMS,', 'LEAD_EVENTS,\n    PLATFORMS,\n    MARKETS,');
  else if (s.includes('PLATFORMS,\n    ACTION_SOURCES,')) s = s.replace('PLATFORMS,\n    ACTION_SOURCES,', 'PLATFORMS,\n    MARKETS,\n    ACTION_SOURCES,');
  writeFileSync(file, s);
  console.log('gemerged: ' + file);
}