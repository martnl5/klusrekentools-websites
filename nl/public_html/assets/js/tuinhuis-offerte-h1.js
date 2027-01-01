(() => {
  'use strict';
  const card = document.getElementById('huis-offerte');
  const dialog = document.getElementById('huis-gesprek');
  if (!card || !dialog?.showModal || !window.KlusOfferteForm) return;
  const start = card.querySelector('button');
  const host = dialog.querySelector('section');
  const retry = host.querySelector('[data-offerte-open]');
  const seen = new Set();
  function track(name) {
    if (seen.has(name)) return;
    if (window.KlusAnalytics?.track(name, {calculator_id:'tuinhuis', lead_type:'tuinhuis',
        lead_partner:'slimster', lead_variant:'neutraal'}) === true) seen.add(name);
  }
  function view() {
    if (document.hidden || seen.has('lead_cta_view')) return;
    const r = start.getBoundingClientRect();
    const y = (Math.max(0,r.top) + Math.min(innerHeight,r.bottom))/2;
    if (r.height && y > 0 && y < innerHeight && document.elementFromPoint(r.left+r.width/2,y) === start)
      track('lead_cta_view');
  }
  host.dataset.slimsterOfferte = 'tuinhuis';
  window.KlusOfferteForm(window, document, {host, track(name) {
    if (['lead_form_start','lead_form_step2','lead_submit'].includes(name)) track(name);
  }});
  // Alleen hele centimeters uit de actuele buitenmaat. Geen luifel of tuinoppervlak.
  let copied;
  function showSizes() {
    const form = host.querySelector('form');
    if (!form) return;
    const {width, depth, comments} = form.elements;
    comments.maxLength = 4960;
    const copy = form.querySelector('.huis-maten') || document.createElement('button');
    copy.type = 'button';
    copy.className = 'huis-maten';
    if (!copy.isConnected) width.closest('.lead-form-field').before(copy);
    const cm = id => Number(document.getElementById(id).value.trim().replace(',','.')) * 100;
    const sizes = [cm('breed'), cm('diep')];
    const valid = sizes.every(n => n >= 1 && n <= 10000 && Math.abs(n-Math.round(n)) < 1e-7);
    const [w,h] = sizes.map(Math.round);
    if (copied && (!valid || w !== copied[0] || h !== copied[1])) {
      if (width.value === String(copied[0]) && depth.value === String(copied[1])) {
        width.value = depth.value = '';
      }
      copied = null;
    }
    copy.hidden = !valid || !!width.value || !!depth.value;
    copy.textContent = 'Neem ' + w + ' × ' + h + ' cm over';
    copy.onclick = () => {
      if (width.value || depth.value || !valid) return;
      copied = [w,h];
      width.value = w;
      depth.value = h;
      copy.hidden = true;
      width.focus();
    };
  }
  const ready = new MutationObserver(() => {
    if (!host.querySelector('form')) return;
    ready.disconnect();
    showSizes();
    host.addEventListener('input', e => {
      if (['width','depth'].includes(e.target.name)) showSizes();
    });
  });
  ready.observe(host,{childList:true,subtree:true});
  dialog.addEventListener('close', () => { if (!dialog.open) start.focus({preventScroll:true}); });
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  start.addEventListener('click', () => {
    view();
    track('lead_cta_click');
    showSizes();
    dialog.showModal();
    if (retry.isConnected && !retry.hidden && !retry.disabled) retry.click();
  });
  card.hidden = false;
  if ('IntersectionObserver' in window) new IntersectionObserver(view).observe(start);
  else window.addEventListener('scroll',view,{passive:true});
  document.addEventListener('visibilitychange',view);
  window.addEventListener('klusrekentools:consent',view);
})();
