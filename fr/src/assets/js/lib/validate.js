import { parseFrNumber } from './number.js';

/**
 * Valideert ruwe invoer tegen een specificatie.
 * spec: { veld: { min, max, required = true, integer = false, default } }
 * Foutcodes (vertaald in i18n): required, nan, min, max, integer.
 * @returns {{ valid: boolean, values: Record<string, number|null>, errors: Record<string, {code:string, limit?:number}> }}
 */
export function validate(raw, spec) {
  const values = {};
  const errors = {};
  for (const [key, rule] of Object.entries(spec)) {
    const required = rule.required !== false;
    let v = parseFrNumber(raw?.[key]);
    if (v === null && rule.default !== undefined) v = rule.default;
    if (v === null) {
      if (required) errors[key] = { code: 'required' };
      values[key] = null;
      continue;
    }
    if (Number.isNaN(v)) { errors[key] = { code: 'nan' }; values[key] = null; continue; }
    if (rule.integer && !Number.isInteger(v)) { errors[key] = { code: 'integer' }; values[key] = null; continue; }
    if (rule.min !== undefined && (rule.minExclusive ? v <= rule.min : v < rule.min)) {
      errors[key] = { code: rule.minExclusive ? 'gt' : 'min', limit: rule.min }; values[key] = null; continue;
    }
    if (rule.max !== undefined && v > rule.max) { errors[key] = { code: 'max', limit: rule.max }; values[key] = null; continue; }
    values[key] = v;
  }
  return { valid: Object.keys(errors).length === 0, values, errors };
}

export function fail(errors) {
  return { valid: false, errors };
}
