(function (root, factory) {
  'use strict';

  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HeatPumpCalculator = api;
})(typeof globalThis === 'object' ? globalThis : null, function () {
  'use strict';

  const MODEL_VERSION = 'HEATPUMP-2026-09-08';
  const NATURAL_GAS_ENERGY_KWH_PER_M3 = 9.77;

  class HeatPumpValidationError extends Error {
    constructor(errors) {
      super('Ongeldige invoer voor de warmtepompcalculator.');
      this.name = 'HeatPumpValidationError';
      this.errors = errors;
    }
  }

  function parseDutchNumber(value) {
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    if (typeof value !== 'string') return null;
    const normalized = value.trim().replace(',', '.');
    return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(normalized)
      ? Number(normalized)
      : null;
  }

  function validateInput(input) {
    const errors = {};
    const positive = [
      'floorAreaSquareMeters',
      'fallbackHeatDemandKwhPerSquareMeter',
      'fullLoadHours',
      'spaceHeatingScop',
      'hotWaterCop',
    ];
    for (const key of positive) {
      if (!Number.isFinite(input[key]) || input[key] <= 0) errors[key] = 'Gebruik een waarde groter dan 0.';
    }
    for (const key of ['hotWaterSharePercentage', 'boilerEfficiencyPercentage', 'hybridSpaceHeatingSharePercentage']) {
      if (!Number.isFinite(input[key]) || input[key] < 0 || input[key] > 100 || (key === 'boilerEfficiencyPercentage' && input[key] === 0)) {
        errors[key] = 'Gebruik een percentage binnen de toegestane grens.';
      }
    }
    for (const key of ['electricityPricePerKwh', 'gasPricePerCubicMeter']) {
      if (!Number.isFinite(input[key]) || input[key] < 0) errors[key] = 'Gebruik een waarde van 0 of hoger.';
    }
    if (input.annualGasUseCubicMeters !== null && input.annualGasUseCubicMeters !== undefined && (!Number.isFinite(input.annualGasUseCubicMeters) || input.annualGasUseCubicMeters < 0)) {
      errors.annualGasUseCubicMeters = 'Gebruik een waarde van 0 of hoger.';
    }
    if (typeof input.allElectric !== 'boolean') errors.allElectric = 'Kies hybride of volledig elektrisch.';
    return errors;
  }

  function calculate(input) {
    const errors = validateInput(input);
    if (Object.keys(errors).length) throw new HeatPumpValidationError(errors);

    const boilerEfficiency = input.boilerEfficiencyPercentage / 100;
    const usedGasInput = input.annualGasUseCubicMeters !== null
      && input.annualGasUseCubicMeters !== undefined
      && input.annualGasUseCubicMeters > 0;
    const sourceHeatDemandKwh = usedGasInput
      ? input.annualGasUseCubicMeters * NATURAL_GAS_ENERGY_KWH_PER_M3 * boilerEfficiency
      : input.floorAreaSquareMeters * input.fallbackHeatDemandKwhPerSquareMeter;
    const hotWaterKwh = sourceHeatDemandKwh * input.hotWaterSharePercentage / 100;
    const spaceHeatingKwh = sourceHeatDemandKwh - hotWaterKwh;
    const baselineGas = usedGasInput
      ? input.annualGasUseCubicMeters
      : sourceHeatDemandKwh / (NATURAL_GAS_ENERGY_KWH_PER_M3 * boilerEfficiency);
    const electrifiedSpace = spaceHeatingKwh * (input.allElectric ? 1 : input.hybridSpaceHeatingSharePercentage / 100);
    const electrifiedHotWater = input.allElectric ? hotWaterKwh : 0;
    const electricityUseKwh = electrifiedSpace / input.spaceHeatingScop + electrifiedHotWater / input.hotWaterCop;
    const remainingUsefulGasHeat = sourceHeatDemandKwh - electrifiedSpace - electrifiedHotWater;
    const remainingGasCubicMeters = remainingUsefulGasHeat <= 0
      ? 0
      : remainingUsefulGasHeat / (NATURAL_GAS_ENERGY_KWH_PER_M3 * boilerEfficiency);
    const gasSavedCubicMeters = Math.max(0, baselineGas - remainingGasCubicMeters);
    const currentEnergyCost = baselineGas * input.gasPricePerCubicMeter;
    const futureEnergyCost = remainingGasCubicMeters * input.gasPricePerCubicMeter + electricityUseKwh * input.electricityPricePerKwh;
    const requiredThermalPowerKw = spaceHeatingKwh / input.fullLoadHours;

    return {
      usedGasInput,
      sourceHeatDemandKwh,
      spaceHeatingKwh,
      hotWaterKwh,
      requiredThermalPowerKw,
      powerLowKw: requiredThermalPowerKw * 0.8,
      powerHighKw: requiredThermalPowerKw * 1.2,
      electricityUseKwh,
      remainingGasCubicMeters,
      gasSavedCubicMeters,
      currentEnergyCost,
      futureEnergyCost,
      yearlyCostDifference: currentEnergyCost - futureEnergyCost,
    };
  }

  return Object.freeze({
    MODEL_VERSION,
    NATURAL_GAS_ENERGY_KWH_PER_M3,
    HeatPumpValidationError,
    parseDutchNumber,
    validateInput,
    calculate,
  });
});
