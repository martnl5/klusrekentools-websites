(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.EnergySavingCalculator = api;
})(globalThis, function () {
  'use strict';

  const MODEL_VERSION = 'ENERGYSAVING-BE-2026-11-07';

  function calculate(input) {
    if (!Number.isFinite(input.floorAreaSquareMeters) || !(input.floorAreaSquareMeters > 0)) throw new RangeError('floorAreaSquareMeters');
    if (!Number.isInteger(input.householdSize) || input.householdSize <= 0) throw new RangeError('householdSize');
    if (!Number.isFinite(input.annualHeatingFuelKwh) || !(input.annualHeatingFuelKwh >= 0)) throw new RangeError('annualHeatingFuelKwh');
    if (!Number.isFinite(input.annualElectricityUseKwh) || !(input.annualElectricityUseKwh >= 0)) throw new RangeError('annualElectricityUseKwh');

    const recommendations = [];
    const add = (id, priority, title, explanation, target) => recommendations.push({
      id,
      priority,
      title,
      explanation,
      target,
    });

    if (!input.hasRoofInsulation) add('roof-insulation', 1, 'Controleer dakisolatie', 'Een ontbrekende gebouwschilmaatregel komt vóór een nieuwe installatie.', 'insulation');
    if (!input.hasWallInsulation) add('wall-insulation', 1, 'Onderzoek muur- of spouwisolatie', 'Laat eerst vaststellen welke muuropbouw en maatregel geschikt zijn.', 'insulation');
    if (!input.hasFloorInsulation) add('floor-insulation', 1, 'Bekijk vloerisolatie', 'Vloerisolatie kan comfort verbeteren en de warmtevraag verlagen.', 'insulation');
    if (!input.hasEfficientGlass) add('efficient-glass', 1, 'Controleer ramen en glas', 'Vergelijk hoogrendementsglas (Ug 1,0 of beter) en driedubbel glas, en kijk of het bestaande schrijnwerk behouden kan blijven.', 'insulation');
    if (!input.hasSolarPanels && input.annualElectricityUseKwh > 0) add('solar-panels', 2, 'Bereken passende zonnepanelen', 'Stem opwek af op je verbruik, dak en direct eigen gebruik.', 'solar');

    const insulatedMeasures = [input.hasRoofInsulation, input.hasWallInsulation, input.hasFloorInsulation, input.hasEfficientGlass].filter(Boolean).length;
    if (!input.hasHeatPump && insulatedMeasures >= 3 && input.annualHeatingFuelKwh > 0) add('heat-pump', 2, 'Verken een warmtepomp', 'De gebouwschil lijkt een goede basis; laat het definitieve vermogen berekenen.', 'heatPump');
    if (input.hasSolarPanels && !input.hasHomeBattery) add('home-battery', 3, 'Vergelijk een thuisbatterij', 'Gebruik je echte opwek, eigen verbruik en contracttarieven voor de businesscase.', 'homeBattery');
    if (recommendations.length === 0) add('monitor-usage', 3, 'Monitor je energiegebruik', 'Je belangrijkste maatregelen zijn aanwezig. Vergelijk verbruik per seizoen en voorkom onnodig gebruik.', null);

    recommendations.sort((left, right) => left.priority - right.priority);
    return {
      heatingFuelPerSquareMeter: input.annualHeatingFuelKwh / input.floorAreaSquareMeters,
      electricityUsePerPerson: input.annualElectricityUseKwh / input.householdSize,
      recommendations,
      combinedEstimatedSavings: null,
    };
  }

  return { MODEL_VERSION, calculate };
});
