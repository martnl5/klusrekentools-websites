(function () {
  'use strict';

  const offers = {
    zonnepanelen: ['11364','Zonnepanelen'],
    verf: ['11996','Schilderwerk'],
    thuisbatterij: ['100053','Thuisbatterij']
  };
  for (const slot of document.querySelectorAll('[data-bobex-offerte]')) {
    const key = slot.dataset.bobexOfferte;
    if (!Object.prototype.hasOwnProperty.call(offers,key)) continue;
    const [code,label] = offers[key];
    const offerUrl = 'https://www.renovatiegids.nl/bobex-form/typeid/NL'+code+'?aff=110556&utm_source=klusrekentools.nl-'+key+'-berekenen&multistep=true';
    const button = slot.querySelector('[data-bobex-open]');
    const panel = slot.querySelector('[data-bobex-panel]');
    const link = slot.querySelector('[data-bobex-link]');
    const status = slot.querySelector('[data-bobex-status]');
    if (!button || !panel || !link || !status || link.href !== offerUrl) continue;

    let frame = null;
    const metrics = {lead_type:key,calculator_id:key,lead_variant:'neutraal',lead_partner:'bobex'};
    let viewed = false;
    const entrances=[button,link,...document.querySelectorAll('[data-offerte-shortcut],[data-kosten-knop]')];
    const track=name=>{viewed=!!window.KlusAnalytics?.track(name,metrics)};
    const visible=el=>{
      if(!el?.isConnected||document.hidden||el.closest('[hidden],[inert]'))return false;
      const style=getComputedStyle(el),r=el.getBoundingClientRect();
      if(style.visibility!=='visible'||style.opacity==='0'||!r.width||!r.height)return false;
      const x1=Math.max(0,r.left),x2=Math.min(innerWidth,r.right),y1=Math.max(0,r.top),y2=Math.min(innerHeight,r.bottom);
      if(x2<=x1||y2<=y1)return false;
      const top=document.elementFromPoint((x1+x2)/2,(y1+y2)/2);
      return top&&el.contains(top);
    };
    const view=()=>{if(!viewed&&entrances.some(visible))track('lead_cta_view')};
    if('IntersectionObserver' in window){
      const views=new IntersectionObserver(view,{threshold:[0,.1,.5,1]});
      entrances.forEach(el=>views.observe(el));
    }
    let viewFrame;
    const schedule=()=>{if(!viewFrame)viewFrame=requestAnimationFrame(()=>{viewFrame=0;view()})};
    for(const ev of ['load','resize','scroll','klusrekentools:consent'])window.addEventListener(ev,schedule,{passive:true});
    document.addEventListener('visibilitychange',schedule);
    schedule();
    function trackClick() {
      window.KlusAnalytics?.track('lead_cta_click',metrics);
    }
    link.addEventListener('click', trackClick);
    button.hidden = false;
    button.addEventListener('click', function () {
      trackClick();
      if (frame) {
        frame.focus();
        return;
      }

      frame = document.createElement('iframe');
      frame.className = 'bobex-frame';
      frame.title = 'Offerte voor '+label+' via Bobex';
      frame.referrerPolicy = 'no-referrer';
      frame.setAttribute('scrolling', 'yes');
      frame.setAttribute('tabindex', '0');
      status.textContent = 'Het formulier van Bobex wordt geladen. Je berekening wordt niet meegestuurd.';
      const slowLoad = window.setTimeout(function () {
        status.textContent = 'Zie je het formulier niet? Gebruik de link om het rechtstreeks bij Bobex te openen.';
      }, 15000);
      frame.addEventListener('load', function () {
        window.clearTimeout(slowLoad);
        status.textContent = 'Vul je aanvraag rechtstreeks in bij Bobex. Het openen van dit formulier verstuurt geen offerteaanvraag.';
      });
      frame.addEventListener('error', function () {
        window.clearTimeout(slowLoad);
        status.textContent = 'Het formulier kon niet worden geladen. Gebruik de directe link naar Bobex.';
      });

      // Maak pas na deze bewuste klik een externe verbinding. Geen postMessage- of inzendtracking.
      frame.src = offerUrl;
      panel.appendChild(frame);
      panel.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      button.textContent = 'Ga naar het geopende formulier';
    });
  }
})();
