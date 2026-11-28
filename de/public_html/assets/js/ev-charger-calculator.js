(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.EvChargerCalculator = api;
}(typeof globalThis === 'undefined' ? this : globalThis, function () {
  'use strict';
  const MODEL_VERSION = 'EVCHARGER-2026-09-08';
  function positive(value, name) { if (!Number.isFinite(value) || !(value > 0)) throw new RangeError(name + ' must be positive'); }
  function percent(value, name) { if (!(value >= 0 && value <= 100)) throw new RangeError(name + ' must be 0-100'); }
  function calculate(input) {
    const i = input;
    positive(i.batteryCapacityKwh, 'batteryCapacityKwh'); positive(i.chargingPowerKw, 'chargingPowerKw');
    percent(i.startPercentage, 'startPercentage'); percent(i.endPercentage, 'endPercentage');
    percent(i.efficiencyPercentage, 'efficiencyPercentage'); if (!(i.efficiencyPercentage > 0)) throw new RangeError('efficiencyPercentage must be positive');
    if (!(i.endPercentage > i.startPercentage)) throw new RangeError('endPercentage must be higher than startPercentage');
    if (!Number.isFinite(i.electricityPricePerKwh) || !Number.isFinite(i.sessionsPerMonth) || i.electricityPricePerKwh < 0 || i.sessionsPerMonth < 0) throw new RangeError('price and sessions must be finite and nonnegative');
    const batteryEnergyKwh = i.batteryCapacityKwh * (i.endPercentage - i.startPercentage) / 100;
    const netEnergyKwh = batteryEnergyKwh / (i.efficiencyPercentage / 100);
    const hasComparison = i.comparisonPowerKw != null || i.comparisonPricePerKwh != null;
    if (i.comparisonPowerKw != null) positive(i.comparisonPowerKw, 'comparisonPowerKw');
    if (i.comparisonPricePerKwh != null && (!Number.isFinite(i.comparisonPricePerKwh) || i.comparisonPricePerKwh < 0)) throw new RangeError('comparisonPricePerKwh must be finite and nonnegative');
    const costPerSession = netEnergyKwh * i.electricityPricePerKwh;
    return { batteryEnergyKwh, netEnergyKwh, chargeTimeHours: netEnergyKwh / i.chargingPowerKw, costPerSession, monthlyCost: costPerSession * i.sessionsPerMonth, yearlyCost: costPerSession * i.sessionsPerMonth * 12, comparisonChargeTimeHours: hasComparison ? netEnergyKwh / (i.comparisonPowerKw == null ? i.chargingPowerKw : i.comparisonPowerKw) : null, comparisonCostPerSession: hasComparison ? netEnergyKwh * (i.comparisonPricePerKwh == null ? i.electricityPricePerKwh : i.comparisonPricePerKwh) : null };
  }
  return { MODEL_VERSION, calculate };
}));
