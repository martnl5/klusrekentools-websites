// Getalnotatie voor teksten die tijdens de build worden berekend (uitgewerkte voorbeelden).
import { createFormatter } from '../assets/js/lib/number.js';

const f = createFormatter('fr-FR');
/** Frans getal met maximaal `d` decimalen (12,12 ; 1 028). */
export const n = (v, d = 2) => f.dec(v, d);
/** Frans getal met precies `d` decimalen (2,40). */
export const nf = (v, d = 2) => f.dec(v, d, d);
