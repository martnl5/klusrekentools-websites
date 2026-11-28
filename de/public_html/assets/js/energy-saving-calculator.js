(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.EnergySavingCalculator = api;
})(globalThis, function () {
  'use strict';

  const MODEL_VERSION = 'ENERGYSAVING-DE-2026-11-07';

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

    if (!input.hasRoofInsulation) add('roof-insulation', 1, 'Dachdämmung prüfen', 'Eine fehlende Maßnahme an der Gebäudehülle kommt vor einer neuen Heizungsanlage.', 'insulation');
    if (!input.hasWallInsulation) add('wall-insulation', 1, 'Fassaden- oder Kerndämmung untersuchen', 'Lass zuerst klären, welcher Wandaufbau vorliegt und welche Maßnahme geeignet ist.', 'insulation');
    if (!input.hasFloorInsulation) add('floor-insulation', 1, 'Kellerdecken- oder Bodendämmung ansehen', 'Eine gedämmte Kellerdecke kann den Komfort verbessern und den Wärmebedarf senken.', 'insulation');
    if (!input.hasEfficientGlass) add('efficient-glass', 1, 'Fenster und Verglasung prüfen', 'Vergleiche Wärmeschutzverglasung (Ug 1,0 oder besser) und Dreifachverglasung und prüfe, ob die vorhandenen Rahmen erhalten bleiben können.', 'insulation');
    if (!input.hasSolarPanels && input.annualElectricityUseKwh > 0) add('solar-panels', 2, 'Passende PV-Anlage berechnen', 'Stimme die Erzeugung auf deinen Verbrauch, dein Dach und den direkten Eigenverbrauch ab.', 'solar');

    const insulatedMeasures = [input.hasRoofInsulation, input.hasWallInsulation, input.hasFloorInsulation, input.hasEfficientGlass].filter(Boolean).length;
    if (!input.hasHeatPump && insulatedMeasures >= 3 && input.annualHeatingFuelKwh > 0) add('heat-pump', 2, 'Wärmepumpe prüfen', 'Die Gebäudehülle scheint eine gute Grundlage zu sein; lass die endgültige Leistung per Heizlastberechnung bestimmen.', 'heatPump');
    if (input.hasSolarPanels && !input.hasHomeBattery) add('home-battery', 3, 'Stromspeicher vergleichen', 'Nutze deine echte Erzeugung, deinen Eigenverbrauch und deine Vertragspreise für die Wirtschaftlichkeit.', 'homeBattery');
    if (recommendations.length === 0) add('monitor-usage', 3, 'Energieverbrauch beobachten', 'Deine wichtigsten Maßnahmen sind vorhanden. Vergleiche den Verbrauch je Saison und vermeide unnötigen Verbrauch.', null);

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
