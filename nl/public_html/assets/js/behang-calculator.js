(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.BehangCalculator = api;
})(typeof globalThis === 'object' ? globalThis : null, function () {
  'use strict';

  /*
   * Behangbehoefte per baan (nauwkeuriger dan alleen oppervlakte):
   *   Banen            = wandbreedte / rolbreedte, naar boven afgerond
   *   Baanlengte       = kamerhoogte + toeslag; bij patroonbehang naar boven afgerond op een veelvoud van het rapport.
   *                      Verspringend: (kamerhoogte + toeslag + half rapport) / rapport, naar boven afgerond, maal rapport.
   *   Banen per rol    = rollengte / baanlengte, naar beneden afgerond
   *   Rollen           = banen / banen per rol, naar boven afgerond (+ optionele reserve)
   */
  const MODEL_VERSION = 'BEHANG-NL-2026-12-12';
  const AANSLUITING = Object.freeze(['zonder', 'recht', 'verspringend']);

  function parseNumber(value) {
    if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
    const text = String(value == null ? '' : value).trim().replace(/\s/g, '').replace(',', '.');
    return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text) ? Number(text) : NaN;
  }

  function calculate(input) {
    const wandbreedteM = parseNumber(input.wandbreedteM);
    const kamerhoogteM = parseNumber(input.kamerhoogteM);
    const rolbreedteM = parseNumber(input.rolbreedteM);
    const rollengteM = parseNumber(input.rollengteM);
    const toeslagCm = parseNumber(input.toeslagCm);
    const aansluiting = AANSLUITING.includes(input.aansluiting) ? input.aansluiting : null;
    const rapportCm = aansluiting === 'zonder' ? 0 : parseNumber(input.rapportCm);
    const reserveRollen = parseNumber(input.reserveRollen == null || input.reserveRollen === '' ? 0 : input.reserveRollen);
    const errors = {};

    if (!(wandbreedteM > 0)) errors.wandbreedteM = 'Vul een wandbreedte groter dan 0 m in.';
    else if (wandbreedteM > 1000) errors.wandbreedteM = 'Vul een wandbreedte van hooguit 1.000 m in.';
    if (!(kamerhoogteM > 0)) errors.kamerhoogteM = 'Vul een kamerhoogte groter dan 0 m in.';
    else if (kamerhoogteM > 20) errors.kamerhoogteM = 'Vul een kamerhoogte van hooguit 20 m in.';
    if (!(rolbreedteM > 0)) errors.rolbreedteM = 'Vul een rolbreedte groter dan 0 m in.';
    else if (rolbreedteM > 5) errors.rolbreedteM = 'Vul een rolbreedte van hooguit 5 m in.';
    if (!(rollengteM > 0)) errors.rollengteM = 'Vul een rollengte groter dan 0 m in.';
    else if (rollengteM > 200) errors.rollengteM = 'Vul een rollengte van hooguit 200 m in.';
    if (!(toeslagCm >= 0 && toeslagCm <= 50)) errors.toeslagCm = 'Vul een toeslag tussen 0 en 50 cm in.';
    if (!aansluiting) errors.aansluiting = 'Kies het soort aansluiting.';
    else if (aansluiting !== 'zonder' && !(rapportCm > 0 && rapportCm <= 200)) errors.rapportCm = 'Vul het rapport van het etiket in (groter dan 0, hooguit 200 cm).';
    if (!(reserveRollen >= 0 && reserveRollen <= 20 && Number.isInteger(reserveRollen))) errors.reserveRollen = 'Vul een geheel getal van 0 tot 20 in.';
    if (Object.keys(errors).length) return { valid: false, errors };

    const banen = Math.ceil(wandbreedteM / rolbreedteM - 1e-9);
    const grondlengteM = kamerhoogteM + toeslagCm / 100;
    let baanlengteM = grondlengteM;
    if (rapportCm > 0) {
      const rapportM = rapportCm / 100;
      const versprongM = aansluiting === 'verspringend' ? rapportM / 2 : 0;
      baanlengteM = Math.ceil((grondlengteM + versprongM) / rapportM - 1e-9) * rapportM;
    }
    const banenPerRol = Math.floor(rollengteM / baanlengteM + 1e-9);
    if (banenPerRol < 1) {
      return { valid: false, errors: { rollengteM: 'De rol is korter dan één baan. Controleer kamerhoogte, rapport en rollengte.' } };
    }
    const rollenZonderReserve = Math.ceil(banen / banenPerRol);
    const rollen = rollenZonderReserve + reserveRollen;
    return {
      valid: true, errors: {},
      wandbreedteM, kamerhoogteM, rolbreedteM, rollengteM, toeslagCm, rapportCm, aansluiting, reserveRollen,
      banen, baanlengteM, banenPerRol, rollenZonderReserve, rollen,
      wandoppervlakteM2: wandbreedteM * kamerhoogteM,
      restbanen: rollenZonderReserve * banenPerRol - banen
    };
  }

  return Object.freeze({ MODEL_VERSION, AANSLUITING, parseNumber, calculate });
});
