(() => {
  'use strict';

  const TOLERANCE = 0.5;
  const NEAR_FACTOR = 4;
  const HYSTERESIS_FACTOR = 0.1;
  const SMOOTHING_FACTOR = 0.2;
  const UPDATE_INTERVAL = 1000 / 15;

  const round = value => Math.round(value * 10) / 10;

  function classifyDeviation(deviation, previous = 'unknown', tolerance = TOLERANCE) {
    if (!Number.isFinite(deviation) || !Number.isFinite(tolerance) || tolerance <= 0) return 'unknown';
    const absolute = Math.abs(deviation);
    const nearLimit = tolerance * NEAR_FACTOR;
    const hysteresis = tolerance * HYSTERESIS_FACTOR;

    if (previous === 'unknown') {
      if (absolute <= tolerance) return 'within';
      if (absolute <= nearLimit) return 'near';
      return 'off';
    }
    if (previous === 'within') return absolute <= tolerance + hysteresis ? 'within' : absolute > nearLimit + hysteresis ? 'off' : 'near';
    if (previous === 'near') return absolute <= tolerance - hysteresis ? 'within' : absolute > nearLimit + hysteresis ? 'off' : 'near';
    return absolute > nearLimit - hysteresis ? 'off' : absolute <= tolerance - hysteresis ? 'within' : 'near';
  }

  function measureOrientation(orientation, calibration = { x: 0, y: 0 }, previous = 'unknown') {
    const beta = orientation?.beta;
    const gamma = orientation?.gamma;
    if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return null;
    const x = round(gamma - calibration.x);
    const y = round(beta - calibration.y);
    const deviation = round(Math.max(Math.abs(x), Math.abs(y)));
    return { x, y, deviation, status: classifyDeviation(deviation, previous) };
  }

  function smoothOrientation(orientation, previous = null, factor = SMOOTHING_FACTOR) {
    const beta = orientation?.beta;
    const gamma = orientation?.gamma;
    if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return null;
    if (!Number.isFinite(previous?.beta) || !Number.isFinite(previous?.gamma)) return { beta, gamma };
    return {
      beta: previous.beta + factor * (beta - previous.beta),
      gamma: previous.gamma + factor * (gamma - previous.gamma),
    };
  }

  function bubbleTranslation(reading) {
    return {
      x: Math.max(-96, Math.min(96, -reading.x * 12)),
      y: Math.max(-14, Math.min(14, reading.y * 2)),
    };
  }

  const api = { classifyDeviation, measureOrientation, smoothOrientation, bubbleTranslation };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  const root = document.getElementById('browser-waterpas');
  if (!root) return;

  const startButton = document.getElementById('start-waterpas');
  const calibrateButton = document.getElementById('kalibreer-waterpas');
  const statusNode = document.getElementById('waterpas-status');
  const visual = document.getElementById('waterpas-visual');
  const bubble = document.getElementById('waterpas-bel');
  const xNode = document.getElementById('waterpas-x');
  const yNode = document.getElementById('waterpas-y');
  const statusLabel = document.getElementById('waterpas-status-label');

  const labels = Object.freeze({
    unknown: 'Noch nicht gemessen',
    within: 'Waagerecht',
    near: 'Fast waagerecht',
    off: 'Abweichung',
  });
  let calibration = { x: 0, y: 0 };
  let latestOrientation = null;
  let smoothedOrientation = null;
  let lastReading = null;
  let listening = false;
  let pendingTimer = null;
  let firstReadingTimeout = null;
  let lastPaint = 0;

  const format = value => `${value < 0 ? '−' : ''}${Math.abs(value).toFixed(1).replace('.', ',')}°`;

  function setMessage(message) {
    statusNode.textContent = message;
  }

  function stopListening(message) {
    if (!listening) return;
    window.removeEventListener('deviceorientation', onOrientation);
    listening = false;
    if (pendingTimer) window.clearTimeout(pendingTimer);
    pendingTimer = null;
    if (firstReadingTimeout) window.clearTimeout(firstReadingTimeout);
    firstReadingTimeout = null;
    startButton.hidden = false;
    calibrateButton.hidden = true;
    if (message) setMessage(message);
  }

  function paint() {
    pendingTimer = null;
    lastPaint = performance.now();
    const nextOrientation = smoothOrientation(latestOrientation, smoothedOrientation);
    if (!nextOrientation) return;
    smoothedOrientation = nextOrientation;
    const reading = measureOrientation(smoothedOrientation, calibration, lastReading?.status || 'unknown');
    if (!reading) return;
    if (firstReadingTimeout) window.clearTimeout(firstReadingTimeout);
    firstReadingTimeout = null;
    const changedStatus = reading.status !== lastReading?.status;
    lastReading = reading;
    const translation = bubbleTranslation(reading);
    root.dataset.levelStatus = reading.status;
    bubble.style.transform = `translate3d(calc(-50% + ${translation.x}px), calc(-50% + ${translation.y}px), 0)`;
    xNode.textContent = format(reading.x);
    yNode.textContent = format(reading.y);
    statusLabel.textContent = labels[reading.status];
    visual.setAttribute('aria-label', `Wasserwaage: ${labels[reading.status]}. Winkel X ${format(reading.x)}, Winkel Y ${format(reading.y)}.`);
    calibrateButton.hidden = false;
    if (changedStatus) setMessage(`${labels[reading.status]}. Winkel X ${format(reading.x)}, Winkel Y ${format(reading.y)}.`);
  }

  function onOrientation(event) {
    // Browsers without a usable sensor can emit null angles; retain the last real reading.
    if (!Number.isFinite(event.beta) || !Number.isFinite(event.gamma)) return;
    latestOrientation = event;
    if (pendingTimer) return;
    const wait = Math.max(0, UPDATE_INTERVAL - (performance.now() - lastPaint));
    pendingTimer = window.setTimeout(paint, wait);
  }

  async function start() {
    if (!('DeviceOrientationEvent' in window)) {
      setMessage('Live-Messung funktioniert auf einem Smartphone mit Bewegungssensor. Öffne diese Seite auf deinem Smartphone.');
      return;
    }
    try {
      if (typeof window.DeviceOrientationEvent.requestPermission === 'function') {
        const permission = await window.DeviceOrientationEvent.requestPermission();
        if (permission !== 'granted') {
          setMessage('Der Zugriff auf die Bewegungssensoren ist nicht erlaubt. Erteile die Berechtigung, um die Wasserwaage zu nutzen.');
          return;
        }
      }
      calibration = { x: 0, y: 0 };
      smoothedOrientation = null;
      lastReading = null;
      window.addEventListener('deviceorientation', onOrientation, { passive: true });
      listening = true;
      startButton.hidden = true;
      setMessage('Bewege dein Smartphone, um die Wasserwaage zu starten.');
      firstReadingTimeout = window.setTimeout(() => {
        if (!lastReading) stopListening('Keine brauchbaren Sensordaten empfangen. Öffne diese Seite auf deinem Smartphone.');
      }, 2500);
    } catch (_) {
      setMessage('Der Bewegungssensor ist nicht verfügbar. Öffne diese Seite auf deinem Smartphone.');
    }
  }

  startButton.addEventListener('click', start);
  calibrateButton.addEventListener('click', () => {
    if (!latestOrientation || !lastReading) {
      setMessage('Warte zuerst auf einen Messwert, bevor du kalibrierst.');
      return;
    }
    const reference = smoothedOrientation || latestOrientation;
    calibration = { x: Number(reference.gamma), y: Number(reference.beta) };
    lastReading = null;
    paint();
    setMessage('Die aktuelle Lage ist für diese Sitzung als Nullpunkt festgelegt.');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopListening('Die Messung ist pausiert. Tippe auf „Wasserwaage starten“, um weiterzumessen.');
  });
})();
