(() => {
  'use strict';
  const card = document.querySelector('#uitkomst .tuin-offerte');
  const dialog = document.getElementById('tuin-gesprek');
  if (!card || !dialog || !window.KlusOfferteForm) return;

  // De rekenhulp toont #uitkomst alleen voor geldige maten.
  const button = card.querySelector('button');
  const host = dialog.querySelector('.ko-body section');
  const retry = host.querySelector('[data-offerte-open]');
  const {bron, dienst, keuze} = card.dataset;
  const sent = new Set();
  let openedByVisitor = false;
  function track(name) {
    if ((!openedByVisitor && name!=='lead_cta_view') || window.KlusConsent?.getState() !== 'granted' || sent.has(name)) return;
    const ok = window.KlusAnalytics?.track(name, {
      calculator_id: bron, lead_type: dienst, lead_partner: 'slimster', lead_variant: 'neutraal'
    });
    if (ok === true && name !== 'lead_cta_click') sent.add(name);
  }
  dialog.querySelector('.ko-header button').addEventListener('click', () => dialog.close());
  // Het bestaande Hovenier-formulier heet in de Nederlandse API 'klinkers'.
  // Gebruik de geverifieerde werkzaamheid en stop als het aanbod verandert.
  host.dataset.slimsterOfferte = 'klinkers';
  const check = new MutationObserver(() => {
    const form = host.querySelector('form');
    if (!form) return;
    check.disconnect();
    const input = form.querySelector('input[name="activities"]:checked');
    const label = input?.labels[0]?.textContent.trim();
    if (input?.value !== keuze || label + ' via Slimster' !== dialog.querySelector('h2').textContent) {
      host.textContent = 'Deze werkzaamheid is nu niet beschikbaar via Slimster. Er is niets verstuurd.';
    }
  });
  check.observe(host, {childList:true, subtree:true});
  window.KlusOfferteForm(window, document, {
    host, field:'activities', choice:keuze,
    track(name) {
      // De interne laadknop is geen nieuwe offerteklik.
      if (['lead_form_start','lead_form_step2','lead_submit'].includes(name)) track(name);
    }
  });
  function open(event) {
    if (dialog.open) return;
    openedByVisitor = event.isTrusted;
    track('lead_cta_click');
    dialog.showModal();
    if (!retry.hidden && !retry.disabled && retry.isConnected) retry.click();
  }
  button.addEventListener('click', open);
  document.getElementById('header-offertes')?.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || card.hidden || card.closest('[hidden]')) return;
    event.preventDefault();
    open(event);
  });
  card.hidden = false;
  const entrances=[button];
  const visible=el=>{
      if(!el?.isConnected||document.hidden||el.closest('[hidden],[inert]'))return false;
      const style=getComputedStyle(el),r=el.getBoundingClientRect();
      if(style.visibility!=='visible'||style.opacity==='0'||!r.width||!r.height)return false;
      const x1=Math.max(0,r.left),x2=Math.min(innerWidth,r.right),y1=Math.max(0,r.top),y2=Math.min(innerHeight,r.bottom);
      if(x2<=x1||y2<=y1)return false;
      const top=document.elementFromPoint((x1+x2)/2,(y1+y2)/2);
      return top&&el.contains(top);
    };
    const view=()=>{if(!sent.has('lead_cta_view')&&entrances.some(visible))track('lead_cta_view')};
    if('IntersectionObserver' in window){
      const views=new IntersectionObserver(view,{threshold:[0,.1,.5,1]});
      entrances.forEach(el=>views.observe(el));
    }
    let viewFrame;
    const schedule=()=>{if(!viewFrame)viewFrame=requestAnimationFrame(()=>{viewFrame=0;view()})};
    for(const ev of ['load','resize','scroll','klusrekentools:consent'])window.addEventListener(ev,schedule,{passive:true});
    document.addEventListener('visibilitychange',schedule);
    schedule();
})();
