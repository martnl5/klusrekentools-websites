import frFR from './fr-FR.js';
import frBE from './fr-BE.js';

export const REGIONS = Object.freeze({ 'fr-FR': frFR, 'fr-BE': frBE });
export const DEFAULT_REGION = 'fr-FR';

/** Geeft de gevraagde regio als die actief is, anders de standaardregio. */
export function getRegion(id = DEFAULT_REGION, { allowInactive = false } = {}) {
  const region = REGIONS[id];
  if (region && (region.active || allowInactive)) return region;
  return REGIONS[DEFAULT_REGION];
}

/** Dataset of null wanneer de regio die (nog) niet heeft. Calculators tonen dan een uitleg i.p.v. een bedrag. */
export function dataset(region, key) {
  return region?.datasets?.[key] ?? null;
}
