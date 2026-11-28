(() => {
  'use strict';

  const engine = globalThis.InsulationGlassCalculator;
  const form = document.getElementById('insulationGlassForm');
  if (!engine || !form) return;

  const byId = (id) => document.getElementById(id);
  const scenarioLabels = Object.freeze({
    roof: 'Dachdämmung',
    floor: 'Dämmung Kellerdecke oder Boden',
    cavity: 'Kerndämmung (zweischaliges Mauerwerk)',
    facade: 'Fassaden- bzw. Außenwanddämmung',
    glazing: 'Fenster und Verglasung',
  });
  const subsidyLabels = Object.freeze({
    notAssessed: 'Nicht geprüft',
    likelyEligible: 'Bekannte Voraussetzungen scheinen erfüllt',
    needsReview: 'Prüfung nötig',
    ineligible: 'Nach bekannter Voraussetzung nicht förderfähig',
  });
  const reasonLabels = Object.freeze({
    missing_current_u: 'Kein bestehender U-Wert des Bauteils eingetragen',
    unsupported_ground_boundary: 'Keine Energieabschätzung gegen Erdreich, Keller oder Kriechkeller',
    unsupported_thermal_boundary: 'Die thermische Begrenzung erfordert eine genauere Bewertung',
    no_thermal_improvement: 'Neuer U-Wert ist nicht niedriger als der heutige',
    started_before_application: 'Auftrag vor Antragstellung vergeben (Vorhabenbeginn vor Antrag)',
    building_too_recent: 'Bauantrag liegt keine fünf Jahre zurück',
    no_expert: 'Weder Energieeffizienz-Experte noch Fachunternehmererklärung vorgesehen',
    glass_performance_above_maximum: 'Schon der Ug-Wert liegt über dem BEG-Höchstwert für Uw (neue Fenster 0,95, Ertüchtigung 1,3 W/(m²K))',
    glass_uw_check: 'Die BEG-Grenze gilt für den Uw-Wert des ganzen Fensters; Uw aus dem Angebot prüfen',
    lambda_above_maximum: 'Wärmeleitfähigkeit über 0,035 W/(mK) (BEG-Anforderung Kerndämmung)',
    cavity_review: 'Kerndämmung: vollständige Verfüllung des Hohlraums und Eignung des Mauerwerks fachlich prüfen lassen',
    insulation_performance_below_minimum: 'Neuer U-Wert des Bauteils über dem BEG-Höchstwert',
    tma_needs_u: 'Für die BEG-Prüfung fehlt der heutige U-Wert des Bauteils',
    policy_answer_unknown: 'Eine Voraussetzung steht noch auf „unbekannt“',
    isfp_unknown: 'iSFP unbekannt; ohne iSFP-Bonus gerechnet',
    premium_needs_invoice: 'Für einen Betrag Kosten (Material, Arbeit oder Sonstiges) eintragen',
    invoice_below_minimum: 'Förderfähige Ausgaben unter 300 € (Mindestinvestition)',
  });

  const numericError = 'Verwende eine Zahl mit Komma oder Punkt, ohne Tausenderpunkte.';

  function selectedValue(name) {
    return form.querySelector(`input[name="${name}"]:checked`)?.value || '';
  }

  function parseField(id, localErrors, optional = false) {
    const control = byId(id);
    const raw = control.value.trim();
    if (raw === '') {
      if (!optional) localErrors[id] = 'Dieses Feld ist erforderlich.';
      return null;
    }
    const value = engine.parseDutchNumber(raw);
    if (value === null) localErrors[id] = numericError;
    return value;
  }

  function currentAreaSuggestion() {
    if (selectedValue('areaMode') === 'dimensions') {
      const length = engine.parseDutchNumber(byId('areaLengthM').value);
      const width = engine.parseDutchNumber(byId('areaWidthM').value);
      return length !== null && width !== null && length > 0 && width > 0
        ? length * width
        : null;
    }
    return engine.parseDutchNumber(byId('netAreaM2').value);
  }

  function readInput() {
    const localErrors = {};
    const scenario = selectedValue('scenario');
    const areaMode = selectedValue('areaMode');
    const activeScenarioPanels = form.querySelectorAll(
      '[data-scenario-panel]:not([hidden])',
    );
    if (activeScenarioPanels.length !== 1) {
      localErrors.scenario = 'Wähle eine Maßnahme.';
    }

    let netAreaM2;
    if (areaMode === 'dimensions') {
      const length = parseField('areaLengthM', localErrors);
      const width = parseField('areaWidthM', localErrors);
      if (length === null) localErrors.areaLengthM ||= 'Dieses Feld ist erforderlich.';
      if (width === null) localErrors.areaWidthM ||= 'Dieses Feld ist erforderlich.';
      if (length !== null && (length <= 0 || length > 10000)) {
        localErrors.areaLengthM = 'Gib eine Länge größer als 0 und höchstens 10.000 ein.';
      }
      if (width !== null && (width <= 0 || width > 10000)) {
        localErrors.areaWidthM = 'Gib eine Breite größer als 0 und höchstens 10.000 ein.';
      }
      netAreaM2 = length !== null && width !== null ? length * width : null;
    } else {
      netAreaM2 = parseField('netAreaM2', localErrors);
    }

    const input = {
      scenario,
      netAreaM2,
      reservePercent: parseField('reservePercent', localErrors),
      degreeDays: parseField('degreeDays', localErrors),
      heatingSystem: byId('heatingSystem').value,
      energyPrice: parseField('energyPrice', localErrors),
      materialPricePerM2: parseField('materialPricePerM2', localErrors, true),
      laborCost: parseField('laborCost', localErrors, true),
      otherCost: parseField('otherCost', localErrors, true),
      assessSubsidy: byId('assessSubsidy').checked,
    };

    if (input.heatingSystem === 'heatPump') {
      input.heatPumpScop = parseField('heatPumpScop', localErrors);
    } else {
      input.heatingEfficiencyPercent = parseField(
        'heatingEfficiencyPercent',
        localErrors,
      );
    }

    if (scenario === 'glazing') {
      input.currentGlassType = byId('currentGlassType').value;
      input.newGlassType = byId('newGlassType').value;
      input.currentUValue = parseField('glassCurrentUValue', localErrors);
      input.newGlassUValue = parseField('newGlassUValue', localErrors);
      input.hasNewFrames = byId('hasNewFrames').checked;
    } else {
      const material = engine.MATERIAL_PRESETS.find(
        (item) => item.id === byId('materialPreset').value,
      );
      input.materialName = material
        ? material.label
        : 'Eigene Produktangabe';
      input.lambdaWmk = parseField('lambdaWmk', localErrors);
      input.entryMode = selectedValue('entryMode');
      input.thermalBoundary =
        scenario === 'floor' ? byId('thermalBoundary').value : 'outsideAir';
      if (input.entryMode === 'thickness') {
        input.thicknessMm = parseField('thicknessMm', localErrors);
      } else {
        input.targetRd = parseField('targetRd', localErrors);
      }
      input.currentUValue = parseField(
        'currentBuildingUValue',
        localErrors,
        true,
      );
    }

    if (input.assessSubsidy) {
      Object.assign(input, {
        isfp: byId('isfp').value,
        beforeStart: byId('beforeStart').value,
        buildingAge5: byId('buildingAge5').value,
        expertInvolved: byId('expertInvolved').value,
      });
    }
    if (scenario === 'facade') input.wallSide = byId('wallSide').value;

    return { input, localErrors };
  }

  function controlIdForError(field, scenario) {
    if (field === 'currentUValue') {
      return scenario === 'glazing'
        ? 'glassCurrentUValue'
        : 'currentBuildingUValue';
    }
    if (field === 'netAreaM2' && selectedValue('areaMode') === 'dimensions') {
      return 'areaLengthM';
    }
    if (field === 'newGlassUValue') return 'newGlassUValue';
    return field;
  }

  function clearErrors() {
    form.querySelectorAll('[aria-invalid="true"]').forEach((control) => {
      control.removeAttribute('aria-invalid');
    });
    form.querySelectorAll('.igx-error').forEach((node) => {
      node.textContent = '';
    });
  }

  function showErrors(errors, scenario) {
    for (const [field, message] of Object.entries(errors)) {
      const id = controlIdForError(field, scenario);
      const control = byId(id);
      const error = byId(`${id}Error`);
      if (!control || !error) continue;
      control.setAttribute('aria-invalid', 'true');
      error.textContent = message;
    }
    const firstInvalid = form.querySelector('[aria-invalid="true"]');
    if (firstInvalid) firstInvalid.focus();
  }

  function formatNumber(value, maximumFractionDigits = 2) {
    return new Intl.NumberFormat('de-DE', {
      minimumFractionDigits: 0,
      maximumFractionDigits,
    }).format(value);
  }

  function formatMoney(value) {
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  }

  function editNumber(value) {
    return String(Number(value.toFixed(4))).replace('.', ',');
  }

  function moneyOrMissing(value) {
    return value === null ? 'Nicht eingetragen oder nicht bestimmbar' : formatMoney(value);
  }

  function resultRange(low, high, unit, digits = 0) {
    if (low === null || high === null) return 'Nicht berechnet';
    return `${formatNumber(low, digits)}–${formatNumber(high, digits)} ${unit}`;
  }

  function renderRows(targetId, rows) {
    const target = byId(targetId);
    const fragment = document.createDocumentFragment();
    for (const [label, value] of rows) {
      const row = document.createElement('div');
      row.className = 'igx-result-row';
      const term = document.createElement('dt');
      const description = document.createElement('dd');
      term.textContent = label;
      description.textContent = value;
      row.append(term, description);
      fragment.appendChild(row);
    }
    target.replaceChildren(fragment);
  }

  function primaryResult(input, result) {
    if (result.annualSavingEuro !== null) {
      return {
        key: 'annualSavingEuro',
        label: 'Jährliche Einsparung',
        value: `${formatMoney(result.annualSavingLowEuro)}–${formatMoney(result.annualSavingHighEuro)}`,
        note: `Modellwert ${formatMoney(result.annualSavingEuro)} pro Jahr`,
      };
    }
    if (result.addedRd !== null) {
      return {
        key: 'addedRd',
        label: 'Zusätzlicher Wärmedurchlasswiderstand R',
        value: `${formatNumber(result.addedRd)} m²K/W`,
        note: 'Die Energieabschätzung bleibt leer; Technik und Material sind berechnet.',
      };
    }
    if (result.currentUValue !== null && result.newUValue !== null) {
      return {
        key: 'uImprovement',
        label: 'Verbesserung des U-Werts',
        value: `${formatNumber(result.currentUValue)} → ${formatNumber(result.newUValue)} W/(m²K)`,
        note: 'Ein niedrigerer U-Wert bedeutet weniger Transmissionswärmeverlust.',
      };
    }
    return {
      key: 'summary',
      label: 'Technische Eingabe',
      value: scenarioLabels[input.scenario],
      note: 'Nicht alle Werte für ein weiteres Hauptergebnis sind vorhanden.',
    };
  }

  // Bei ungültiger Eingabe kein altes Ergebnis neben der Fehlermeldung stehen lassen.
  function resetResult() {
    byId('primaryResultLabel').textContent = 'Dein Hauptergebnis erscheint hier';
    byId('primaryResult').textContent = '—';
    byId('primaryResultNote').textContent = 'Korrigiere die markierten Felder und berechne erneut.';
    const status = byId('resultStatus');
    status.textContent = 'Noch nicht berechnet';
    delete status.dataset.state;
    ['techniqueResult', 'materialResult', 'financialResult', 'contextResult'].forEach((id) => byId(id).replaceChildren());
  }

  function renderResult(input, result) {
    const primary = primaryResult(input, result);
    byId('primaryResultLabel').textContent = primary.label;
    byId('primaryResult').textContent = primary.value;
    byId('primaryResultNote').textContent = primary.note;

    const status = byId('resultStatus');
    if (result.subsidyStatus === 'needsReview') {
      status.textContent = 'Berechnet · Prüfung nötig';
      status.dataset.state = 'review';
    } else if (result.subsidyStatus === 'ineligible') {
      status.textContent = 'Berechnet · nicht förderfähig';
      status.dataset.state = 'blocked';
    } else {
      status.textContent = 'Berechnet';
      status.dataset.state = 'ready';
    }

    const techniqueRows = [
      ['Maßnahme', scenarioLabels[input.scenario]],
      ...(result.addedRd !== null && primary.key !== 'addedRd'
        ? [['Zusätzlicher R-Wert', `${formatNumber(result.addedRd)} m²K/W`]]
        : []),
      ...(result.thicknessMm !== null
        ? [[
            'Benötigte Dämmstärke',
            `${formatNumber(result.thicknessMm, 1)} mm (praktisch ${Math.ceil(result.thicknessMm)} mm)`,
          ]]
        : []),
      ...(result.currentUValue !== null && primary.key !== 'uImprovement'
        ? [['Heutiger U-Wert', `${formatNumber(result.currentUValue)} W/(m²K)`]]
        : []),
      ...(primary.key !== 'uImprovement'
        ? [[
            'Neuer U-Wert',
            result.newUValue === null
              ? 'Für diese thermische Begrenzung nicht berechnet'
              : `${formatNumber(result.newUValue)} W/(m²K)`,
          ]]
        : []),
      [
        'Gesetzliche Anforderung (GModG Anlage 7)',
        'Nicht automatisch geprüft; R bzw. Ug ersetzt keine vollständige U- oder Uw-Berechnung von Wand oder Fenster.',
      ],
    ];

    const product =
      input.scenario === 'glazing'
        ? `${byId('newGlassType').selectedOptions[0].text} (Ug ${formatNumber(input.newGlassUValue)})`
        : input.materialName;
    const materialRows = [
      ['Nettofläche', `${formatNumber(input.netAreaM2)} m²`],
      ['Einkaufsreserve', `${formatNumber(input.reservePercent)} %`],
      ['Benötigte Fläche', `${formatNumber(result.purchaseAreaM2)} m²`],
      ['Produktbasis', product],
    ];

    const subsidyAmount =
      result.indicativeSubsidy !== null
        ? formatMoney(result.indicativeSubsidy)
        : result.subsidyStatus === 'notAssessed'
          ? 'Nicht geprüft'
          : result.subsidyMaximum
            ? `Höchstens ${formatMoney(result.subsidyMaximum)}; Prüfung nötig`
            : 'Kein Betrag; Prüfung nötig';
    const financialRows = [
      ['Material', moneyOrMissing(result.materialCost)],
      ['Arbeit', moneyOrMissing(input.laborCost)],
      ['Sonstiges', moneyOrMissing(input.otherCost)],
      ['Bruttoinvestition', moneyOrMissing(result.grossInvestment)],
      ['Förderstatus', subsidyLabels[result.subsidyStatus]],
      ['Indikativer BEG-Zuschuss (BAFA)', subsidyAmount],
      ['Nettoinvestition', moneyOrMissing(result.netInvestment)],
      [
        'Wärmeeinsparung',
        resultRange(result.heatSavingLowKWh, result.heatSavingHighKWh, 'kWh/Jahr'),
      ],
      [
        'Eingesparte Endenergie',
        result.deliveredEnergyUnit === null
          ? 'Nicht berechnet'
          : resultRange(
              result.deliveredEnergyLow,
              result.deliveredEnergyHigh,
              `${result.deliveredEnergyUnit === 'm3' ? 'm³' : result.deliveredEnergyUnit}/Jahr`,
            ),
      ],
      ...(primary.key !== 'annualSavingEuro'
        ? [[
            'Jährliche Einsparung',
            result.annualSavingEuro === null
              ? 'Nicht berechnet'
              : `${formatMoney(result.annualSavingLowEuro)}–${formatMoney(result.annualSavingHighEuro)}`,
          ]]
        : []),
      [
        'Amortisationszeit',
        result.paybackYears === null
          ? 'Nicht bestimmbar'
          : `${formatNumber(result.paybackYears, 1)} Jahre`,
      ],
    ];

    const priceBasis =
      input.heatingSystem === 'oilBoiler'
        ? `${formatNumber(engine.SOURCE_DATA.oilEnergyContentKwhPerLiter, 1)} kWh je Liter Heizöl; ${formatMoney(input.energyPrice)}/Liter`
        : `${formatMoney(input.energyPrice)}/kWh`;
    const contextRows = [
      ['Energie- und Preisbasis', priceBasis],
      ['Gradtage', `${formatNumber(input.degreeDays, 0)} pro Jahr; Annahme auf 18-°C-Basis`],
      ['Szenarioband', '80–120 %; Szenarioannahme, kein Konfidenzintervall'],
      ['Modellversion', result.modelVersion],
      ['Förderstand', result.policyVersion],
      ['Quellenprüfung', engine.SOURCE_DATA.lastVerifiedDate],
      [
        'Hinweise',
        result.reasonCodes.length === 0
          ? 'keine'
          : result.reasonCodes.map((code) => reasonLabels[code] || code).join('; '),
      ],
      [
        'Grenzen',
        'Keine Energiebedarfsberechnung nach DIN V 18599 und kein Energieausweis; Lüftung, Wärmebrücken, Luftdichtheit, solare und interne Gewinne, Teilbeheizung und Rebound-Effekte sind nicht modelliert.',
      ],
    ];

    renderRows('techniqueResult', techniqueRows);
    renderRows('materialResult', materialRows);
    renderRows('financialResult', financialRows);
    renderRows('contextResult', contextRows);

    if (window.matchMedia('(max-width: 900px)').matches) {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      byId('expertResult').scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  }

  function updateScenario() {
    const scenario = selectedValue('scenario');
    const isGlass = scenario === 'glazing';
    byId('insulationFields').hidden = isGlass;
    byId('glassFields').hidden = !isGlass;
    byId('currentBuildingUField').hidden = isGlass;
    byId('floorBoundaryField').hidden = scenario !== 'floor';
    byId('wallSideField').hidden = scenario !== 'facade';
    updateSubsidyFields();
    if (scenario === 'floor' && byId('thermalBoundary').value === 'outsideAir') {
      byId('thermalBoundary').value = 'unknown';
    }
    clearErrors();
  }

  function updateAreaMode() {
    const usesDimensions = selectedValue('areaMode') === 'dimensions';
    byId('directAreaFields').hidden = usesDimensions;
    byId('dimensionAreaFields').hidden = !usesDimensions;
    clearErrors();
  }

  function updateEntryMode() {
    const usesThickness = selectedValue('entryMode') === 'thickness';
    byId('thicknessField').hidden = !usesThickness;
    byId('targetRdField').hidden = usesThickness;
    clearErrors();
  }

  function updateHeatingSystem() {
    const system = byId('heatingSystem').value;
    const heatPump = system === 'heatPump';
    byId('efficiencyField').hidden = heatPump;
    byId('scopField').hidden = !heatPump;
    const labels = {
      gasBoiler: ['Arbeitspreis Erdgas', '€/kWh', engine.SOURCE_DATA.defaultGasPriceEuroPerKwh],
      oilBoiler: ['Heizölpreis', '€/Liter', engine.SOURCE_DATA.defaultOilPriceEuroPerLiter],
      heatPump: ['Arbeitspreis Strom', '€/kWh', engine.SOURCE_DATA.defaultElectricityPriceEuroPerKwh],
      directElectric: ['Arbeitspreis Strom', '€/kWh', engine.SOURCE_DATA.defaultElectricityPriceEuroPerKwh],
    }[system];
    byId('energyPriceLabel').textContent = labels[0];
    byId('energyPriceUnit').textContent = labels[1];
    byId('energyPrice').value = String(labels[2]).replace('.', ',');
    clearErrors();
  }

  function updateSubsidyFields() {
    // Alle BEG-Fragen gelten für jede Maßnahme; keine maßnahmenabhängigen Zusatzfelder.
  }

  function updateSubsidy() {
    const enabled = byId('assessSubsidy').checked;
    byId('subsidyFields').hidden = !enabled;
    updateSubsidyFields();
    clearErrors();
  }

  function updateMaterialPreset() {
    const preset = engine.MATERIAL_PRESETS.find(
      (item) => item.id === byId('materialPreset').value,
    );
    if (preset) {
      byId('lambdaWmk').value = String(preset.lambdaWmk).replace('.', ',');
    }
  }

  function updateGlassPreset(selectId, inputId) {
    const preset = engine.GLASS_PRESETS.find(
      (item) => item.id === byId(selectId).value,
    );
    if (preset) byId(inputId).value = String(preset.ugValue).replace('.', ',');
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearErrors();
    const { input, localErrors } = readInput();
    if (Object.keys(localErrors).length > 0) {
      showErrors(localErrors, input.scenario);
      resetResult();
      return;
    }
    const errors = engine.validateInput(input);
    if (Object.keys(errors).length > 0) {
      showErrors(errors, input.scenario);
      resetResult();
      return;
    }
    renderResult(input, engine.calculate(input));
  });

  form.addEventListener('input', (event) => {
    const control = event.target;
    if (!(control instanceof HTMLElement) || !control.id) return;
    control.removeAttribute('aria-invalid');
    const error = byId(`${control.id}Error`);
    if (error) error.textContent = '';
  });

  form.querySelectorAll('input[name="scenario"]').forEach((control) => {
    control.addEventListener('change', updateScenario);
  });
  form.querySelectorAll('input[name="areaMode"]').forEach((control) => {
    control.addEventListener('change', updateAreaMode);
  });
  form.querySelectorAll('input[name="entryMode"]').forEach((control) => {
    control.addEventListener('change', updateEntryMode);
  });
  byId('heatingSystem').addEventListener('change', updateHeatingSystem);
  byId('hasNewFrames').addEventListener('change', updateSubsidyFields);
  byId('assessSubsidy').addEventListener('change', updateSubsidy);
  byId('materialPreset').addEventListener('change', updateMaterialPreset);
  byId('currentGlassType').addEventListener('change', () => {
    updateGlassPreset('currentGlassType', 'glassCurrentUValue');
  });
  byId('newGlassType').addEventListener('change', () => {
    updateGlassPreset('newGlassType', 'newGlassUValue');
  });

  updateScenario();
  updateAreaMode();
  updateEntryMode();
})();
