(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.AircoCalculator = api;
})(globalThis, function () {
  'use strict';
  const MODEL_VERSION = 'KLIMA-DE-2026-11-07';
  function calculate(input) {
    for (const key of ['lengthMeters', 'widthMeters', 'heightMeters', 'baseLoadWattsPerCubicMeter', 'roomTypeFactor', 'solarGainFactor', 'seasonalEfficiency']) {
      if (!Number.isFinite(input[key]) || input[key] <= 0) throw new RangeError(key);
    }
    for (const key of ['occupants', 'extraHeatWatts', 'usageHoursPerYear', 'electricityPricePerKwh']) {
      if (!Number.isFinite(input[key]) || input[key] < 0) throw new RangeError(key);
    }
    const volumeCubicMeters = input.lengthMeters * input.widthMeters * input.heightMeters;
    const baseCoolingLoadWatts = volumeCubicMeters * input.baseLoadWattsPerCubicMeter;
    const occupantHeatWatts = Math.max(0, input.occupants - 1) * 100;
    const totalCoolingLoadWatts = baseCoolingLoadWatts * input.roomTypeFactor * input.solarGainFactor + occupantHeatWatts + input.extraHeatWatts;
    const requiredCoolingKw = totalCoolingLoadWatts / 1000;
    const recommendedCapacityKw = [2.5, 3.5, 5, 7].find(value => value >= requiredCoolingKw) || null;
    const electricityUseKwh = requiredCoolingKw / input.seasonalEfficiency * input.usageHoursPerYear;
    return {
      volumeCubicMeters, baseCoolingLoadWatts, occupantHeatWatts, totalCoolingLoadWatts, requiredCoolingKw,
      requiredCoolingLowKw: requiredCoolingKw * 0.85,
      requiredCoolingHighKw: requiredCoolingKw * 1.15,
      btuPerHour: requiredCoolingKw * 3412,
      recommendedCapacityKw,
      capacityRecommendation: recommendedCapacityKw === null ? 'Individuelle Planung über 7,0 kW' : recommendedCapacityKw.toFixed(1).replace('.', ',') + '-kW-Klasse',
      electricityUseKwh,
      yearlyElectricityCost: electricityUseKwh * input.electricityPricePerKwh,
    };
  }
  return { MODEL_VERSION, calculate };
});
