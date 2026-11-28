(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.TapetenCalculator = api;
})(typeof globalThis === 'object' ? globalThis : null, function () {
  'use strict';

  /*
   * Tapetenbedarf nach Bahnen (genauer als die reine Flächenrechnung):
   *   Bahnen          = Wandbreite ÷ Rollenbreite, aufgerundet
   *   Zuschnittlänge  = Raumhöhe + Zugabe; bei Mustertapete auf ein Vielfaches des Rapports aufgerundet.
   *                     Versetzter Ansatz nach gängiger Praxis: (Raumhöhe + Zugabe + halber Rapport) ÷ Rapport,
   *                     aufgerundet, mal Rapport (sanier.de, tapetenmax.de, rechnerportal.net).
   *   Bahnen je Rolle = Rollenlänge ÷ Zuschnittlänge, abgerundet
   *   Rollen          = Bahnen ÷ Bahnen je Rolle, aufgerundet (+ optionale Reserve)
   */
  const MODEL_VERSION = 'TAPETE-DE-2026-11-28';
  const ANSATZ = Object.freeze(['ansatzfrei', 'gerade', 'versetzt']);

  function parseNumber(value) {
    if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
    const text = String(value == null ? '' : value).trim().replace(/\s/g, '').replace(',', '.');
    return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text) ? Number(text) : NaN;
  }

  function calculate(input) {
    const wandbreiteM = parseNumber(input.wandbreiteM);
    const raumhoeheM = parseNumber(input.raumhoeheM);
    const rollenbreiteM = parseNumber(input.rollenbreiteM);
    const rollenlaengeM = parseNumber(input.rollenlaengeM);
    const zugabeCm = parseNumber(input.zugabeCm);
    const ansatz = ANSATZ.includes(input.ansatz) ? input.ansatz : null;
    const rapportCm = ansatz === 'ansatzfrei' ? 0 : parseNumber(input.rapportCm);
    const reserveRollen = parseNumber(input.reserveRollen == null || input.reserveRollen === '' ? 0 : input.reserveRollen);
    const errors = {};

    if (!(wandbreiteM > 0)) errors.wandbreiteM = 'Gib eine Wandbreite größer als 0 m ein.';
    else if (wandbreiteM > 1000) errors.wandbreiteM = 'Gib eine Wandbreite von höchstens 1.000 m ein.';
    if (!(raumhoeheM > 0)) errors.raumhoeheM = 'Gib eine Raumhöhe größer als 0 m ein.';
    else if (raumhoeheM > 20) errors.raumhoeheM = 'Gib eine Raumhöhe von höchstens 20 m ein.';
    if (!(rollenbreiteM > 0)) errors.rollenbreiteM = 'Gib eine Rollenbreite größer als 0 m ein.';
    else if (rollenbreiteM > 5) errors.rollenbreiteM = 'Gib eine Rollenbreite von höchstens 5 m ein.';
    if (!(rollenlaengeM > 0)) errors.rollenlaengeM = 'Gib eine Rollenlänge größer als 0 m ein.';
    else if (rollenlaengeM > 200) errors.rollenlaengeM = 'Gib eine Rollenlänge von höchstens 200 m ein.';
    if (!(zugabeCm >= 0 && zugabeCm <= 50)) errors.zugabeCm = 'Gib eine Zugabe zwischen 0 und 50 cm ein.';
    if (!ansatz) errors.ansatz = 'Wähle die Art des Ansatzes.';
    else if (ansatz !== 'ansatzfrei' && !(rapportCm > 0 && rapportCm <= 200)) errors.rapportCm = 'Gib den Rapport laut Etikett ein (größer als 0, höchstens 200 cm).';
    if (!(reserveRollen >= 0 && reserveRollen <= 20 && Number.isInteger(reserveRollen))) errors.reserveRollen = 'Gib eine ganze Zahl von 0 bis 20 ein.';
    if (Object.keys(errors).length) return { valid: false, errors };

    const bahnen = Math.ceil(wandbreiteM / rollenbreiteM - 1e-9);
    const grundlaengeM = raumhoeheM + zugabeCm / 100;
    let zuschnittM = grundlaengeM;
    if (rapportCm > 0) {
      const rapportM = rapportCm / 100;
      const versatzM = ansatz === 'versetzt' ? rapportM / 2 : 0;
      zuschnittM = Math.ceil((grundlaengeM + versatzM) / rapportM - 1e-9) * rapportM;
    }
    const bahnenJeRolle = Math.floor(rollenlaengeM / zuschnittM + 1e-9);
    if (bahnenJeRolle < 1) {
      return { valid: false, errors: { rollenlaengeM: 'Die Rolle ist kürzer als eine Bahn. Prüfe Raumhöhe, Rapport und Rollenlänge.' } };
    }
    const rollenOhneReserve = Math.ceil(bahnen / bahnenJeRolle);
    const rollen = rollenOhneReserve + reserveRollen;
    return {
      valid: true, errors: {},
      wandbreiteM, raumhoeheM, rollenbreiteM, rollenlaengeM, zugabeCm, rapportCm, ansatz, reserveRollen,
      bahnen, zuschnittM, bahnenJeRolle, rollenOhneReserve, rollen,
      wandflaecheM2: wandbreiteM * raumhoeheM,
      restbahnen: rollenOhneReserve * bahnenJeRolle - bahnen
    };
  }

  return Object.freeze({ MODEL_VERSION, ANSATZ, parseNumber, calculate });
});
