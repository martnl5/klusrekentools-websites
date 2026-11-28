import { measureOrientation, smoothOrientation, bubbleTranslation, slope } from '../calc/level.js';
import t from '../i18n/fr.js';

const root = document.getElementById('niveau');
const $ = sel => root.querySelector(sel);
const visual = $('[data-level-visual]'), bubble = $('[data-bubble]');
const startBtn = $('[data-level-start]'), calBtn = $('[data-level-calibrate]'), demoBtn = $('[data-level-demo]'), stopBtn = $('[data-level-stop]');
const tolSelect = $('[data-level-tolerance]');
const tolerance = () => Number(tolSelect.value) || 0.5;
const msg = $('[data-level-message]'), badge = $('[data-demo-badge]');
const fmt = v => `${v < 0 ? '−' : ''}${Math.abs(v).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}°`;

let calibration = { x: 0, y: 0 };
let latest = null, smoothed = null, last = null, listening = false, timer = null, noDataTimer = null, demo = false;

function paint(reading) {
  last = reading;
  root.dataset.levelStatus = reading.status;
  const tr = bubbleTranslation(reading);
  bubble.style.transform = `translate(calc(-50% + ${tr.x}px), calc(-50% + ${tr.y}px))`;
  $('[data-level-label]').textContent = t.level[reading.status];
  $('[data-level-x]').textContent = fmt(reading.x);
  $('[data-level-y]').textContent = fmt(reading.y);
  const s = slope(reading.deviation);
  $('[data-level-slope]').textContent = s ? `${s.percent.toLocaleString('fr-FR')} % · ${s.mmPerM} mm/m` : '—';
  visual.setAttribute('aria-label', `${demo ? 'Démonstration. ' : ''}Niveau : ${t.level[reading.status]}. Angle X ${fmt(reading.x)}, angle Y ${fmt(reading.y)}.`);
}

function frame() {
  timer = null;
  const next = smoothOrientation(latest, smoothed);
  if (!next) return;
  smoothed = next;
  const reading = measureOrientation(smoothed, calibration, last?.status || 'unknown', tolerance());
  if (!reading) return;
  clearTimeout(noDataTimer);
  const changed = reading.status !== last?.status;
  paint(reading);
  calBtn.hidden = false;
  if (changed) msg.textContent = `${t.level[reading.status]}.`;
}

function onOrientation(e) {
  latest = { beta: e.beta, gamma: e.gamma };
  if (!timer) timer = setTimeout(frame, 66);
}

async function start() {
  stopDemo();
  if (!('DeviceOrientationEvent' in window) || !window.isSecureContext) { msg.textContent = t.level.unsupported; return; }
  try {
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      const p = await DeviceOrientationEvent.requestPermission();
      if (p !== 'granted') { msg.textContent = t.level.denied; return; }
    }
  } catch { msg.textContent = t.level.denied; return; }
  calibration = { x: 0, y: 0 }; smoothed = null; last = null;
  if (!listening) { window.addEventListener('deviceorientation', onOrientation); listening = true; }
  stopBtn.hidden = false; startBtn.hidden = true;
  msg.textContent = 'Mesure en cours… En attente des données du capteur.';
  noDataTimer = setTimeout(() => { if (!last) msg.textContent = t.level.noData; }, 2500);
}

function stop() {
  if (listening) { window.removeEventListener('deviceorientation', onOrientation); listening = false; }
  clearTimeout(noDataTimer);
  stopBtn.hidden = true; startBtn.hidden = false; calBtn.hidden = true;
  last = null; smoothed = null; latest = null;
  root.dataset.levelStatus = 'unknown';
  $('[data-level-label]').textContent = t.level.unknown;
  for (const k of ['x', 'y', 'slope']) $(`[data-level-${k}]`).textContent = '—';
  msg.textContent = 'Mesure arrêtée.';
  startBtn.focus();
}

function calibrate() {
  if (!smoothed) return;
  calibration = { x: smoothed.gamma, y: smoothed.beta };
  last = null;
  msg.textContent = t.level.calibrated;
}

/* ---------- Demo: geen meting, uitdrukkelijk gelabeld ---------- */
let demoAngle = { x: 1.2, y: 0 };
function demoPaint() { paint(measureOrientation({ gamma: demoAngle.x, beta: demoAngle.y }, { x: 0, y: 0 }, last?.status || 'unknown', tolerance())); }
function startDemo() {
  if (listening) { window.removeEventListener('deviceorientation', onOrientation); listening = false; clearTimeout(noDataTimer); stopBtn.hidden = true; startBtn.hidden = false; }
  demo = true; badge.hidden = false; calBtn.hidden = true;
  bubble.tabIndex = 0;
  visual.setAttribute('role', 'group'); // geen interactief element binnen role=img
  bubble.setAttribute('role', 'slider');
  bubble.setAttribute('aria-label', 'Bulle de démonstration (flèches gauche/droite)');
  bubble.setAttribute('aria-valuemin', '-8'); bubble.setAttribute('aria-valuemax', '8');
  bubble.setAttribute('aria-valuenow', String(demoAngle.x));
  msg.textContent = t.level.demo;
  demoPaint();
  bubble.focus();
}
function stopDemo() {
  if (!demo) return;
  demo = false; badge.hidden = true; visual.setAttribute('role', 'img'); bubble.removeAttribute('tabindex'); for (const a of ['role', 'aria-label', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-valuetext']) bubble.removeAttribute(a);
}
function setDemoX(x) {
  demoAngle.x = Math.max(-8, Math.min(8, Math.round(x * 10) / 10));
  bubble.setAttribute('aria-valuenow', String(demoAngle.x));
  bubble.setAttribute('aria-valuetext', `${fmt(demoAngle.x)} (démonstration)`);
  demoPaint();
}
bubble.addEventListener('keydown', e => {
  if (!demo) return;
  const step = e.shiftKey ? 1 : 0.1;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { setDemoX(demoAngle.x + step); e.preventDefault(); }
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { setDemoX(demoAngle.x - step); e.preventDefault(); }
  if (e.key === 'Home') { setDemoX(0); e.preventDefault(); }
});
let dragging = false, startX = 0, startAngle = 0;
bubble.addEventListener('pointerdown', e => { if (!demo) return; dragging = true; startX = e.clientX; startAngle = demoAngle.x; bubble.setPointerCapture(e.pointerId); });
bubble.addEventListener('pointermove', e => { if (dragging) setDemoX(startAngle - (e.clientX - startX) / 12); });
bubble.addEventListener('pointerup', () => { dragging = false; });
bubble.addEventListener('pointercancel', () => { dragging = false; });

startBtn.addEventListener('click', start);
stopBtn.addEventListener('click', stop);
tolSelect.addEventListener('change', () => { last = null; if (demo) demoPaint(); });
calBtn.addEventListener('click', calibrate);
demoBtn.addEventListener('click', startDemo);
