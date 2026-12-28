(() => {
  'use strict';

  const engine = globalThis.InsulationGlassCalculator;
  const form = document.getElementById('insulationGlassForm');
  if (!engine || !form) return;

  const byId = (id) => document.getElementById(id);
  const scenarioLabels = Object.freeze({
    roof: 'Dakisolatie',
    floor: 'Vloerisolatie',
    cavity: 'Spouwmuurisolatie',
    facade: 'Gevelisolatie',
    glazing: 'Isolatieglas',
  });
  const subsidyLabels = Object.freeze({
    notAssessed: 'Niet beoordeeld',
    likelyEligible: 'Waarschijnlijk technisch geschikt',
    needsReview: 'Controle nodig',
    ineligible: 'Niet geschikt op bekende voorwaarde',
  });
  const reasonLabels = Object.freeze({
    missing_current_u: 'Geen bestaande bouwdeel-U ingevuld',
    unsupported_ground_boundary: 'Geen energieraming voor grond of kruipruimte',
    unsupported_thermal_boundary: 'Thermische begrenzing vraagt nadere beoordeling',
    no_thermal_improvement: 'Nieuwe U-waarde is niet lager dan de huidige',
    not_owner_occupant: 'Niet bevestigd als eigenaar en hoofdbewoner',
    not_existing_home: 'Geen bestaande woning volgens de gekozen antwoorden',
    not_existing_surface: 'Geen bestaand oppervlak dat wordt verbeterd',
    not_installed_by_company: 'Niet volledig door een bedrijf uitgevoerd',
    missing_product_evidence: 'Productbewijs of meldcode ontbreekt',
    outside_application_term: 'Buiten de ingevoerde aanvraagtermijn',
    not_exterior_facade: 'Geen buitengevel in de thermische schil',
    execution_year_needs_review: 'Kies een geldige uitvoeringsdatum in 2025, 2026 of 2027 voor de ISDE-indicatie',
    transition_missing: 'Controleer de aankoopdatum van glas met kozijnen en het bewijs voor het overgangstarief bij RVO',
    policy_expired: 'Controleer de actuele regeling en het tarief bij RVO',
    non_regular_isde_route: 'Reguliere landelijke route niet bevestigd',
    snn_route_review: 'SNN-route moet apart worden gecontroleerd',
    monument_review: 'Monumentenroute moet apart worden gecontroleerd',
    prior_subsidy_review: 'Eerdere subsidie moet apart worden gecontroleerd',
    uf_foam_transition_review: 'UF-schuim of overgangsrecht moet apart worden gecontroleerd',
    unsupported_subsidy_scenario: 'Geen passende ISDE-regel voor deze keuze',
    subsidy_area_below_minimum: 'Subsidieoppervlak onder het minimum',
    insulation_performance_below_minimum: 'Toegevoegde Rd onder de ISDE-grens',
    glass_performance_above_maximum: 'Ug boven de ISDE-grens',
    policy_answer_unknown: 'Een gewone voorwaarde staat nog op onbekend',
    subsidy_area_capped: 'Subsidieoppervlak is begrensd op het maximum',
  });

  const numericError = 'Gebruik één getal met een komma of punt, zonder duizendtallen.';

  function selectedValue(name) {
    return form.querySelector(`input[name="${name}"]:checked`)?.value || '';
  }

  function parseField(id, localErrors, optional = false) {
    const control = byId(id);
    const raw = control.value.trim();
    if (raw === '') {
      if (!optional) localErrors[id] = 'Dit veld is verplicht.';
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
      localErrors.scenario = 'Kies één maatregel.';
    }

    let netAreaM2;
    if (areaMode === 'dimensions') {
      const length = parseField('areaLengthM', localErrors);
      const width = parseField('areaWidthM', localErrors);
      if (length === null) localErrors.areaLengthM ||= 'Dit veld is verplicht.';
      if (width === null) localErrors.areaWidthM ||= 'Dit veld is verplicht.';
      if (length !== null && (length <= 0 || length > 10000)) {
        localErrors.areaLengthM = 'Voer een lengte groter dan 0 en maximaal 10.000 in.';
      }
      if (width !== null && (width <= 0 || width > 10000)) {
        localErrors.areaWidthM = 'Voer een breedte groter dan 0 en maximaal 10.000 in.';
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
        : 'Handmatige productspecificatie';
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
        subsidyAreaM2: parseField('subsidyAreaM2', localErrors),
        ownerOccupant: byId('ownerOccupant').value,
        existingHome: byId('existingHome').value,
        executionDate: byId('executionDate').value,
        purchaseDate: byId('purchaseGroup').hidden?'':byId('purchaseDate').value,
        glassProof: !byId('proofGroup').hidden&&byId('glassProof').checked,
        existingReplacementSurface: byId('existingReplacementSurface').value,
        installedByCompany: byId('installedByCompany').value,
        productEvidence: byId('productEvidence').value,
        within24Months: byId('within24Months').value,
        regularNationalRoute: byId('regularNationalRoute').value,
        exteriorFacade:
          scenario === 'facade' ? byId('exteriorFacade').value : 'unknown',
        monument: byId('monument').value,
        snnRoute: byId('snnRoute').value,
        priorSubsidy: byId('priorSubsidy').value,
        ufFoam: byId('ufFoam').value,
        biobasedBonusEligible: byId('biobasedBonusEligible').checked,
        secondMeasureConfirmed: byId('secondMeasureConfirmed').checked,
      });
    }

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
    return new Intl.NumberFormat('nl-NL', {
      minimumFractionDigits: 0,
      maximumFractionDigits,
    }).format(value);
  }

  function formatMoney(value) {
    return new Intl.NumberFormat('nl-NL', {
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
    return value === null ? 'Niet ingevuld of niet te bepalen' : formatMoney(value);
  }

  function resultRange(low, high, unit, digits = 0) {
    if (low === null || high === null) return 'Niet berekend';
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
        label: 'Jaarlijkse besparing',
        value: `${formatMoney(result.annualSavingLowEuro)}–${formatMoney(result.annualSavingHighEuro)}`,
        note: `Modelwaarde ${formatMoney(result.annualSavingEuro)} per jaar`,
      };
    }
    if (result.addedRd !== null) {
      return {
        key: 'addedRd',
        label: 'Toegevoegde Rd',
        value: `${formatNumber(result.addedRd)} m²K/W`,
        note: 'De energieraming blijft leeg; techniek en materiaal zijn wel berekend.',
      };
    }
    if (result.currentUValue !== null && result.newUValue !== null) {
      return {
        key: 'uImprovement',
        label: 'U/Ug-verbetering',
        value: `${formatNumber(result.currentUValue)} → ${formatNumber(result.newUValue)} W/m²K`,
        note: 'Lagere U betekent minder transmissieverlies.',
      };
    }
    return {
      key: 'summary',
      label: 'Technische invoer',
      value: scenarioLabels[input.scenario],
      note: 'Niet alle waarden voor een verder hoofdresultaat zijn beschikbaar.',
    };
  }

  function renderResult(input, result) {
    document.dispatchEvent(new CustomEvent('plan-ready',{detail:{input,result}}));
    const primary = primaryResult(input, result);
    byId('primaryResultLabel').textContent = primary.label;
    byId('primaryResult').textContent = primary.value;
    byId('primaryResultNote').textContent = primary.note;

    const status = byId('resultStatus');
    if (result.subsidyStatus === 'needsReview') {
      status.textContent = 'Berekend · controle nodig';
      status.dataset.state = 'review';
    } else if (result.subsidyStatus === 'ineligible') {
      status.textContent = 'Berekend · niet geschikt';
      status.dataset.state = 'blocked';
    } else {
      status.textContent = 'Berekend';
      status.dataset.state = 'ready';
    }

    const techniqueRows = [
      ['Maatregel', scenarioLabels[input.scenario]],
      ...(result.addedRd !== null && primary.key !== 'addedRd'
        ? [['Toegevoegde Rd', `${formatNumber(result.addedRd)} m²K/W`]]
        : []),
      ...(result.thicknessMm !== null
        ? [[
            'Benodigde dikte',
            `${formatNumber(result.thicknessMm, 1)} mm (praktisch ${Math.ceil(result.thicknessMm)} mm)`,
          ]]
        : []),
      ...(result.currentUValue !== null && primary.key !== 'uImprovement'
        ? [['Huidige U/Ug', `${formatNumber(result.currentUValue)} W/m²K`]]
        : []),
      ...(primary.key !== 'uImprovement'
        ? [[
            'Nieuwe U/Ug',
            result.newUValue === null
              ? 'Niet berekend voor deze thermische begrenzing'
              : `${formatNumber(result.newUValue)} W/m²K`,
          ]]
        : []),
      [
        'Bbl, Rc en Uw',
        'Niet automatisch getoetst; Rd of Ug is geen volledige Rc- of Uw-berekening.',
      ],
    ];

    const product =
      input.scenario === 'glazing'
        ? `${byId('newGlassType').selectedOptions[0].text} (Ug ${formatNumber(input.newGlassUValue)})`
        : input.materialName;
    const materialRows = [
      ['Netto oppervlak', `${formatNumber(input.netAreaM2)} m²`],
      ['Inkoopreserve', `${formatNumber(input.reservePercent)}%`],
      ['Benodigd oppervlak', `${formatNumber(result.purchaseAreaM2)} m²`],
      ['Productbasis', product],
    ];

    const subsidyAmount =
      result.indicativeSubsidy !== null
        ? formatMoney(result.indicativeSubsidy)
        : result.subsidyStatus === 'notAssessed'
          ? 'Niet beoordeeld'
          : 'Geen bedrag; controle nodig';
    const financialRows = [
      ['Materiaal', moneyOrMissing(result.materialCost)],
      ['Arbeid', moneyOrMissing(input.laborCost)],
      ['Overig', moneyOrMissing(input.otherCost)],
      ['Bruto investering', moneyOrMissing(result.grossInvestment)],
      ['ISDE-status', subsidyLabels[result.subsidyStatus]],
      ['Indicatieve ISDE', subsidyAmount],
      ['Netto investering', moneyOrMissing(result.netInvestment)],
      [
        'Warmtebesparing',
        resultRange(result.heatSavingLowKWh, result.heatSavingHighKWh, 'kWh/jaar'),
      ],
      [
        'Geleverde energie',
        result.deliveredEnergyUnit === null
          ? 'Niet berekend'
          : resultRange(
              result.deliveredEnergyLow,
              result.deliveredEnergyHigh,
              `${result.deliveredEnergyUnit === 'm3' ? 'm³' : result.deliveredEnergyUnit}/jaar`,
            ),
      ],
      ...(primary.key !== 'annualSavingEuro'
        ? [[
            'Jaarlijkse besparing',
            result.annualSavingEuro === null
              ? 'Niet berekend'
              : `${formatMoney(result.annualSavingLowEuro)}–${formatMoney(result.annualSavingHighEuro)}`,
          ]]
        : []),
      [
        'Terugverdientijd',
        result.paybackYears === null
          ? 'Niet te bepalen'
          : `${formatNumber(result.paybackYears, 1)} jaar`,
      ],
    ];

    const priceBasis =
      input.heatingSystem === 'gasBoiler'
        ? `${formatNumber(engine.SOURCE_DATA.gasEnergyContentKwhPerM3, 3)} kWh bovenwaarde per m³; ${formatMoney(input.energyPrice)}/m³`
        : `${formatMoney(input.energyPrice)}/kWh`;
    const contextRows = [
      ['Energie- en prijsbasis', priceBasis],
      ['Graaddagen', `${formatNumber(input.degreeDays, 0)} per jaar; aanname op 18 °C-basis`],
      ['Scenario-band', '80–120%; scenario-aanname, geen betrouwbaarheidsinterval'],
      ['Modelversie', result.modelVersion],
      ['Policyversie', result.policyVersion],
      ['Broncontrole', engine.SOURCE_DATA.lastVerifiedDate],
      [
        'Redencodes',
        result.reasonCodes.length === 0
          ? 'geen'
          : result.reasonCodes.map((code) => reasonLabels[code] || code).join('; '),
      ],
      [
        'Beperkingen',
        'Geen NTA 8800; ventilatie, koudebruggen, kierdichting, zon- en interne winsten, deelverwarming en rebound zijn niet gemodelleerd.',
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
    byId('exteriorFacadeField').hidden = scenario !== 'facade';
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
    const usesGas = system === 'gasBoiler';
    byId('energyPriceLabel').textContent = usesGas
      ? 'Marginale gasprijs'
      : 'Marginale stroomprijs';
    byId('energyPriceUnit').textContent = usesGas ? '€/m³' : '€/kWh';
    byId('energyPrice').value = usesGas
      ? String(engine.SOURCE_DATA.defaultGasPriceEuroPerM3).replace('.', ',')
      : String(engine.SOURCE_DATA.defaultElectricityPriceEuroPerKwh).replace('.', ',');
    clearErrors();
  }

  function dateFields(){
    const d=byId('executionDate').value, b=byId('purchaseDate');
    const transition=d.startsWith('2027-') && selectedValue('scenario')==='glazing' &&
      ['vacuum','triple'].includes(byId('newGlassType').value) && byId('hasNewFrames').checked;
    byId('purchaseGroup').hidden=!transition;
    b.disabled=!transition;
    b.max=d;
    byId('proofGroup').hidden=!(transition && b.value.startsWith('2026-'));
    if(byId('proofGroup').hidden)byId('glassProof').checked=false;
    const opening=byId('isdeOpening');
    opening.textContent=Date.now()<Date.parse('2027-01-05T11:00:00Z')?'Het budget van 2026 is op. RVO opent weer op 5 januari 2027 om 12.00 uur.':'Controleer het beschikbare budget bij RVO.';
  }
  form.addEventListener('input',e=>{
    if(e.target.id==='purchaseDate')byId('glassProof').checked=false;
    if(e.target.id==='purchaseDate'||e.target.id==='executionDate')dateFields();
  });
  form.addEventListener('change',e=>{
    if(e.target.id==='purchaseDate'||e.target.id==='newGlassType'||e.target.name==='scenario')byId('glassProof').checked=false;
    dateFields();
  });
  form.addEventListener('reset',()=>setTimeout(dateFields));
  dateFields();
  function updateSubsidy() {
    const enabled = byId('assessSubsidy').checked;
    byId('subsidyFields').hidden = !enabled;
    if (enabled && byId('subsidyAreaM2').value.trim() === '') {
      const area = currentAreaSuggestion();
      if (area !== null) byId('subsidyAreaM2').value = editNumber(area);
    }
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
      return;
    }
    const errors = engine.validateInput(input);
    if (Object.keys(errors).length > 0) {
      showErrors(errors, input.scenario);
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
