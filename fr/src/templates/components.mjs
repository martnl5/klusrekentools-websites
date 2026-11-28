// Kleine HTML-bouwstenen voor formulieren en inhoud. Alle tekst is Frans.
export const esc = s => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const attrs = obj => Object.entries(obj)
  .filter(([, v]) => v !== undefined && v !== null && v !== false)
  .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`)).join('');

/** Numeriek tekstveld met eenheid, hint en foutmelding. */
export function field({ name, label, unit = '', value = '', hint = '', required = true, inputmode = 'decimal', placeholder, wide = false }) {
  const hintId = hint ? `${name}-hint` : null;
  const describedby = [hintId, `${name}-error`].filter(Boolean).join(' ');
  return `<div class="field${wide ? ' field--wide' : ''}">
  <label for="${esc(name)}">${label}${required ? '' : ' <span class="optional">(facultatif)</span>'}</label>
  <div class="input-unit">
    <input${attrs({ id: name, name, type: 'text', inputmode, autocomplete: 'off', value, placeholder, 'aria-describedby': describedby, required: required || undefined })}>
    ${unit ? `<span class="unit" aria-hidden="true">${unit}</span>` : ''}
  </div>
  ${hint ? `<p class="hint" id="${esc(hintId)}">${hint}</p>` : ''}
  <p class="field-error" id="${esc(name)}-error" aria-live="polite"></p>
</div>`;
}

export function select({ name, label, options, value, hint = '', wide = false }) {
  const hintId = hint ? `${name}-hint` : null;
  return `<div class="field${wide ? ' field--wide' : ''}">
  <label for="${esc(name)}">${label}</label>
  <select${attrs({ id: name, name, 'aria-describedby': [hintId, `${name}-error`].filter(Boolean).join(' ') })}>
    ${options.map(o => `<option${attrs({ value: o.value, selected: String(o.value) === String(value) })}>${o.label}</option>`).join('')}
  </select>
  ${hint ? `<p class="hint" id="${esc(hintId)}">${hint}</p>` : ''}
  <p class="field-error" id="${esc(name)}-error" aria-live="polite"></p>
</div>`;
}

export function radios({ name, legend, options, value, toggle = false, hint = '' }) {
  return `<fieldset class="field field--wide choice"${toggle ? ` data-toggle="${esc(name)}"` : ''}>
  <legend>${legend}</legend>
  <div class="choice-row">
    ${options.map((o, i) => `<label class="chip"><input${attrs({ type: 'radio', name, value: o.value, checked: String(o.value) === String(value) })}><span>${o.label}</span></label>`).join('')}
  </div>
  ${hint ? `<p class="hint">${hint}</p>` : ''}
  <p class="field-error" id="${esc(name)}-error" aria-live="polite"></p>
</fieldset>`;
}

export function checkbox({ name, label, checked = false, hint = '' }) {
  return `<div class="field field--wide check">
  <label class="check-label"><input${attrs({ type: 'checkbox', name, id: name, checked })}> <span>${label}</span></label>
  ${hint ? `<p class="hint">${hint}</p>` : ''}
  <p class="field-error" id="${esc(name)}-error" aria-live="polite"></p>
</div>`;
}

/** Groep velden die alleen zichtbaar is bij een bepaalde waarde van een keuzeveld. */
/** `current` = standaardwaarde van het keuzeveld: blokken die daar niet bij horen, staan al verborgen in de HTML (geen layoutverschuiving). */
export const when = (name, values, inner, current) =>
  `<div class="when" data-when="${esc(name)}" data-is="${esc(values)}"${current !== undefined && !String(values).split(' ').includes(String(current)) ? ' hidden' : ''}>${inner}</div>`;

export const group = (title, inner, note = '') =>
  `<fieldset class="group"><legend>${title}</legend>${note ? `<p class="group-note">${note}</p>` : ''}<div class="grid">${inner}</div></fieldset>`;

/** Resultaatregel. */
export const row = (label, key, hint = '') =>
  `<div class="result-row"><dt>${label}${hint ? `<span class="row-hint">${hint}</span>` : ''}</dt><dd data-out="${esc(key)}">—</dd></div>`;

export function resultPanel({ headline, headlineKey, sub = '', rows = '', extra = '' }) {
  return `<section class="result" id="resultat" tabindex="-1" aria-labelledby="result-title" data-state="idle">
  <h2 id="result-title" class="result-title">Résultat</h2>
  <p class="result-status" data-status aria-live="polite">Saisissez vos valeurs</p>
  <div class="result-main"><span class="result-label">${headline}</span><strong class="result-value" data-out="${esc(headlineKey)}">—</strong>${sub ? `<span class="result-sub" data-out="${esc(sub)}"></span>` : ''}</div>
  <dl class="result-list">${rows}</dl>
  ${extra}
  <p class="result-actions"><button type="button" class="btn btn-ghost btn-small" data-print>Imprimer le résultat</button></p>
  <a class="result-jump" href="#resultat" data-result-jump><span>Résultat</span><strong data-out="${esc(headlineKey)}">—</strong></a>
</section>`;
}

const BADGES = { official: 'Officiel', secondary: 'Non confirmé officiellement', announcement: 'Annonce', assumption: 'Hypothèse', reference: 'Référence' };

export function sourcesBlock(sources, { checked, note } = {}) {
  if (!sources?.length) return '';
  return `<aside class="sources" aria-label="Sources">
  <h3>Sources</h3>
  <ul>${sources.map(s => `<li>${s.badge ? `<span class="badge badge--${esc(s.badge)}">${BADGES[s.badge]}</span> ` : ''}<a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.title)}</a></li>`).join('')}</ul>
  ${checked ? `<p class="sources-date">Données vérifiées le ${esc(checked)}.</p>` : ''}
  ${note ? `<p class="sources-note">${note}</p>` : ''}
</aside>`;
}

export function faqBlock(faq) {
  if (!faq?.length) return '';
  return `<section class="faq" aria-labelledby="faq-title"><h2 id="faq-title">Questions fréquentes</h2>
  ${faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('\n  ')}
</section>`;
}

/** Herhaalbare rij (bv. één wand). `fields` krijgt de index en geeft veldmarkup terug. */
export function repeatRow(i, n, fields, noun = 'Mur') {
  return `<fieldset class="row-item" data-row>
  <legend>${noun} <span data-row-number>${n}</span></legend>
  <div class="grid">${fields(i)}</div>
  <button type="button" class="btn-link" data-row-remove aria-label="Supprimer le ${noun.toLowerCase()} ${n}">Supprimer</button>
</fieldset>`;
}

/** Lijst herhaalbare rijen met sjabloon, toevoegknop en statusregel. */
export function repeatList({ count, fields, addLabel, noun = 'Mur', note = '' }) {
  const rows = Array.from({ length: count }, (_, i) => repeatRow(i, i + 1, fields, noun)).join('');
  return `<div class="rows" data-rows>${rows}</div>
<template data-row-template>${repeatRow('__i__', '', fields, noun)}</template>
<div class="rows-actions"><button type="button" class="btn btn-ghost" data-row-add>${addLabel}</button><p class="hint" data-row-status role="status" aria-live="polite">${note}</p></div>`;
}
