(() => {
  'use strict';

  const engine = globalThis.HeatPumpCalculator;
  const form = document.getElementById('heatPumpForm');
  if (!engine || !form) return;

  const byId = (id) => document.getElementById(id);
  const formatNumber = (value, decimals = 0) => new Intl.NumberFormat('de-DE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
  const formatEuro = (value) => new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
  const number = (id, optional = false) => {
    const raw = byId(id).value.trim();
    if (raw === '' && optional) return null;
    const value = engine.parseDutchNumber(raw);
    if (value === null) throw new engine.HeatPumpValidationError({ [id]: 'Gib eine gültige Zahl mit Komma oder Punkt ein.' });
    return value;
  };

  const NOTE_TEXT = {
    owner_unknown: 'Klima- und Einkommens-Bonus nur für selbstnutzende Eigentümer; hier nicht berücksichtigt',
    income_unknown: 'Einkommens-Bonus nicht berücksichtigt (Einkommen nicht angegeben)',
    hybrid_no_climate: 'kein Klima-Bonus, weil bei einer Gas-Hybridheizung weiter mit Gas geheizt wird; förderfähig ist nur der Wärmepumpenteil',
  };

  function subsidyText(subsidy) {
    if (subsidy.status === 'unknown') return 'Für das heutige Datum sind keine geprüften Fördersätze hinterlegt';
    const rate = `${formatNumber(subsidy.rate * 100)} %`;
    const notes = (subsidy.notes || []).map((note) => NOTE_TEXT[note]).filter(Boolean);
    if (todayIso() >= '2027-01-01') notes.push('Schätzung mit 30 % Grundförderung als Rechenannahme. Prüfe den Satz für dein Gerät bei der KfW.');
    const suffix = notes.length ? `; ${notes.join('; ')}` : '';
    return subsidy.amount === null
      ? `Bis ${formatEuro(subsidy.maximum)} (${rate} von höchstens ${formatEuro(subsidy.cap)} förderfähigen Kosten)${suffix}`
      : `${formatEuro(subsidy.amount)} (${rate} von ${formatEuro(subsidy.eligibleCost)} förderfähigen Kosten, Höchstgrenze ${formatEuro(subsidy.cap)})${suffix}`;
  }

  function renderResult(result, subsidy, input) {
    const unit = result.fuel.unit;
    const formatRate = (value) => '€ ' + formatNumber(value, 2);
    const rows = [
      ['Leistungsbandbreite', `${formatNumber(result.powerLowKw, 1)}–${formatNumber(result.powerHighKw, 1)} kW`],
      ['Unterschied Betriebskosten pro Jahr', formatEuro(result.yearlyCostDifference)],
      ['Heutige verbrauchsabhängige Kosten', formatEuro(result.currentEnergyCost)],
      ['Neue verbrauchsabhängige Kosten', formatEuro(result.futureEnergyCost)],
      ['Grundlage Wärmebedarf', result.usedFuelInput ? `Berechnet aus dem ${result.fuel.label}verbrauch` : 'Geschätzt aus Wohnfläche und Baujahr'],
      ['Nutzwärme pro Jahr', `${formatNumber(result.sourceHeatDemandKwh)} kWh`],
      ['Stromverbrauch Wärmepumpe', `${formatNumber(result.electricityUseKwh)} kWh/Jahr`],
      [`Weniger ${result.fuel.label}`, `${formatNumber(result.fuelSaved)} ${unit}/Jahr`],
      [`Restverbrauch ${result.fuel.label}`, `${formatNumber(result.remainingFuel)} ${unit}/Jahr`],
      ['Indikative KfW-Heizungsförderung (458)', subsidyText(subsidy)],
      ['Verwendete Energiepreise', formatRate(input.electricityPricePerKwh) + '/kWh Strom · ' + formatRate(input.fuelPricePerUnit) + '/' + unit],
    ];
    const list = byId('heatPumpResult');
    list.replaceChildren();
    for (const [label, value] of rows) {
      const term = document.createElement('dt');
      const description = document.createElement('dd');
      term.textContent = label;
      description.textContent = value;
      list.append(term, description);
    }
  }

  function readInput() {
    const period = byId('buildingPeriod');
    const emission = byId('emissionSystem');
    const tariffs = globalThis.KlusEnergyRules && globalThis.KlusEnergyRules.WARMTEPOMP_TARIEVEN;
    const fuelType = byId('fuelType').value;
    const allElectric = form.elements.heatPumpType.value === 'allElectric';
    return {
      floorAreaSquareMeters: number('floorArea'),
      fuelType,
      fuelKwhPerUnit: fuelType === 'oil' && tariffs ? tariffs.stookolieKwhPerLiter : null,
      annualFuelUse: number('fuelUse', true),
      fallbackHeatDemandKwhPerSquareMeter: Number(period.selectedOptions[0].dataset.fallback),
      hotWaterSharePercentage: number('hotWaterShare'),
      boilerEfficiencyPercentage: number('boilerEfficiency'),
      fullLoadHours: number('fullLoadHours'),
      spaceHeatingScop: Number(emission.selectedOptions[0].dataset.scop),
      hotWaterCop: allElectric ? number('hotWaterCop') : null,
      hybridSpaceHeatingSharePercentage: allElectric ? null : number('hybridShare'),
      allElectric,
      electricityPricePerKwh: number('electricityPrice'),
      fuelPricePerUnit: number('fuelPrice'),
    };
  }

  function todayIso() {
    const now = new Date();
    const pad = (value) => String(value).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }

  function readSubsidy() {
    const data = globalThis.KlusLanddaten;
    return engine.estimateSubsidy({
      foerderTabel: data && data.FOERDERUNG.heizung,
      ownerOccupied: byId('subsidyOwner').value,
      climateBonus: byId('subsidyClimate').checked,
      incomeBand: byId('subsidyIncome').value,
      hasChild: byId('subsidyChild').checked,
      eligibleCost: number('subsidyCost', true),
      applicationDate: todayIso(),
      hybrid: form.elements.heatPumpType.value === 'hybrid',
    });
  }

  // Nur die erste erfolgreiche Berechnung durch den Nutzer an das (ggf. aktive) Analytics melden.
  const INPUT_SETTLE_MS = 900;
  let userCalculated = false;
  let calculateReported = false;
  let settleTimer = null;
  let latest = { input: null, result: null };

  function announce() {
    userCalculated = true;
    const { result } = latest;
    if (result && !calculateReported) {
      calculateReported = true;
      window.dispatchEvent(new CustomEvent('klusrekentools:calculator-action', { detail: { action: 'calculate' } }));
    }
  }

  function publish(source, input, result) {
    latest = { input, result };
    if (source === 'init' && !userCalculated) return;
    clearTimeout(settleTimer);
    if (source === 'input') settleTimer = setTimeout(announce, INPUT_SETTLE_MS);
    else announce();
  }

  function calculate(source = 'init') {
    const error = byId('heatPumpError');
    try {
      const input = readInput();
      const result = engine.calculate(input);
      error.textContent = '';
      const subsidy = readSubsidy();
      byId('subsidyCostCap').textContent = subsidy.cap === undefined
        ? 'Maßgeblich ist die Höchstgrenze am Tag der Antragstellung.'
        : 'Höchstgrenze für die erste Wohneinheit am heutigen Datum: ' + formatEuro(subsidy.cap) + '.';
      renderResult(result, subsidy, input);
      publish(source, input, result);
    } catch (caught) {
      byId('heatPumpResult').replaceChildren();
      error.textContent = caught instanceof engine.HeatPumpValidationError
        ? 'Prüfe die eingegebenen Zahlen; alle Pflichtwerte müssen gültig sein.'
        : 'Die Berechnung konnte nicht durchgeführt werden.';
      publish(source, null, null);
    }
  }

  function updateHybridField() {
    const hybrid = form.elements.heatPumpType.value === 'hybrid';
    byId('hybridShareField').hidden = !hybrid;
  }

  // Einheit und Standardpreis folgen dem gewählten Brennstoff (Erdgas in kWh, Heizöl in Litern).
  function updateFuel(applyDefault) {
    const tariffs = globalThis.KlusEnergyRules && globalThis.KlusEnergyRules.WARMTEPOMP_TARIEVEN;
    const oil = byId('fuelType').value === 'oil';
    byId('fuelUseLabel').textContent = oil ? 'Heizölverbrauch pro Jahr' : 'Gasverbrauch pro Jahr (laut Abrechnung)';
    byId('fuelUseUnit').textContent = oil ? 'Liter' : 'kWh';
    byId('fuelPriceLabel').textContent = oil ? 'Heizölpreis' : 'Arbeitspreis Erdgas';
    byId('fuelPriceUnit').textContent = oil ? '€/Liter' : '€/kWh';
    if (applyDefault && tariffs) {
      byId('fuelPrice').value = String(oil ? tariffs.stookolieprijsPerLiter : tariffs.gasprijsPerKwh).replace('.', ',');
      byId('fuelUse').value = oil ? '1700' : '17000';
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    calculate('submit');
  });
  form.addEventListener('change', (event) => {
    if (event.target && event.target.id === 'fuelType') updateFuel(true);
    updateHybridField();
    calculate('change');
  });
  form.addEventListener('input', (event) => {
    if (event.target.matches('input')) calculate('input');
  });

  // Standardpreise aus der zentralen Konfiguration; vom Browser wiederhergestellte oder eingegebene Werte bleiben stehen.
  function applyDefaultTariffs() {
    const rules = globalThis.KlusEnergyRules;
    const tariffs = rules && rules.WARMTEPOMP_TARIEVEN;
    if (!tariffs) return;
    const apply = (id, value) => {
      const field = byId(id);
      if (!field || field.value !== field.defaultValue) return;
      const text = String(value).replace('.', ',');
      field.defaultValue = text;
      field.value = text;
    };
    apply('electricityPrice', tariffs.stroomprijsPerKwh);
    apply('fuelPrice', byId('fuelType').value === 'oil' ? tariffs.stookolieprijsPerLiter : tariffs.gasprijsPerKwh);
  }

  updateFuel(false);
  applyDefaultTariffs();
  updateHybridField();
  calculate('init');
})();
