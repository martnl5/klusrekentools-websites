(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root&&root.document)api.bootstrap(root);
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const pages=Object.freeze({
    '/zonnepanelen-berekenen/':{id:'11364',label:'zonnepanelen'},
    '/warmtepomp-berekenen/':{id:'11428',label:'een warmtepomp'},
    '/thuisbatterij-berekenen/':{id:'100053',label:'een thuisbatterij'},
    '/laadpaal-berekenen/':{id:'100061',label:'een laadpaal'},
    '/airco-berekenen/':{id:'11386',label:'airco'},
    '/klinkers-per-m2-berekenen/':{id:'100032',label:'je terras of oprit'},
    '/tegels-berekenen/':{id:'30171',label:'tegelwerken'},
    '/verf-berekenen/':{id:'11996',label:'schilderwerken'},
    '/metselwerk-berekenen/':{id:'100043',label:'metselwerken'},
    '/isolatie-berekenen/':{id:'11427',label:'isolatie',choices:['11427','30002','30003','30004','30056','11452']},
    '/energiebesparing-berekenen/':{id:'11427',label:'je renovatie',choices:['11427','30002','30003','30004','30056','11452','11364','11428','100041','100053','100061','11386','11453','30007','11974','11962']},
    '/duurzaam-wonen/':{id:'11364',label:'je woning',choices:['11364','11428','100053','11427','30002','30003','30004','30056','11452','100061','11386','11962','11996','11995','11453','30007','11974','100041','100032','30171','100043']}
  });
  const services=Object.freeze({
    '11364':'zonnepanelen','11386':'airco','11427':'isolatie','11428':'een warmtepomp',
    '11452':'ramen, deuren of beglazing','11453':'ventilatie','11962':'dakwerken',
    '11974':'een EPC','11995':'badkamerrenovatie','11996':'schilderwerk',
    '30002':'dakisolatie','30003':'spouwmuurisolatie','30004':'vloerisolatie',
    '30007':'een verwarmingsketel','30056':'buitenmuurisolatie','30171':'tegelwerken',
    '100032':'je terras of oprit','100041':'een warmtepompboiler','100043':'metselwerk',
    '100053':'een thuisbatterij','100061':'een laadpaal'
  });
  function validUrl(value,id){
    if(typeof value!=='string'||!value)return null;
    try{
      const url=new URL(value);
      if(url.origin!=='https://www.renovatie-gids.be'||url.username||url.password||url.hash)return null;
      if(url.pathname!=='/bobex-form/typeid/'+id)return null;
      const aff=url.searchParams.getAll('aff');
      if(aff.length!==1||aff[0]!=='110733')return null;
      const allowed=['aff','utm_source','multistep'];
      if([...url.searchParams.keys()].some(key=>!allowed.includes(key)))return null;
      return url.href;
    }catch(_){return null;}
  }
  function bootstrap(win){
    const doc=win.document,route=win.location.pathname.replace(/index\.html$/,''),page=pages[route];
    if(!page||!win.KlusBobexUrls)return {mounted:0};
    const config=win.KlusBobexUrls;
    const leadTypes={"11364":"zonnepanelen","11386":"airco","11427":"isolatie","11428":"warmtepomp","11452":"beglazing","11453":"ventilatie","11962":"dakwerken","11974":"epc","11995":"badkamerrenovatie","11996":"verf","30002":"dakisolatie","30003":"spouwmuurisolatie","30004":"vloerisolatie","30007":"verwarmingsketel","30056":"buitenmuurisolatie","30171":"tegels","100032":"klinkers","100041":"warmtepompboiler","100043":"metselwerk","100053":"thuisbatterij","100061":"laadpaal"};
    const ids=(page.choices||[page.id]).filter(id=>validUrl(config[id]?.url,id)&&typeof config[id].label==='string');
    if(!ids.length)return {mounted:0};
    const section=doc.querySelector('[data-bobex-offertes]');
    if(!section||section.dataset.ready==='true')return {mounted:0};
    section.dataset.ready='true';
    // The outer calc section also contains long explanations. Keep the offer after the result grid.
    if(route!=='/duurzaam-wonen/'){
      const result=doc.querySelector('#resultPanel, #expertResult, #heatPumpResult, #result');
      const grid=result&&result.closest('.calc-grid, .calc-container');
      if(grid)grid.insertAdjacentElement('afterend',section);
    }
    const element=(tag,text,className)=>{const n=doc.createElement(tag);if(text)n.textContent=text;if(className)n.className=className;return n;};
    const card=element('div',null,'wrap bobex-card');
    card.append(element('p','Offertes via Bobex','bobex-eyebrow'));
    const heading=element('h2','Vergelijk offertes voor '+page.label);heading.id='bobex-offerte-title';card.append(heading);
    card.append(element('p','Wil je de werken laten uitvoeren? Vraag gratis en vrijblijvend offertes aan bij vakbedrijven uit je regio. Bobex behandelt je aanvraag; vakbedrijven kunnen je telefonisch of per e-mail contacteren. De beschikbaarheid verschilt per regio.'));
    let selected=ids.includes(page.id)?page.id:ids[0],select;
    if(ids.length>1){
      const label=element('label','Voor welke werken wil je offertes?');label.htmlFor='bobex-category';card.append(label);
      select=element('select');select.id='bobex-category';
      for(const id of ids){const option=element('option',config[id].label);option.value=id;select.append(option);}
      select.value=selected;card.append(select);
    }
    const offerText=()=> 'Offerte voor '+services[selected]+' aanvragen';
    const button=element('button',offerText(),'btn btn-primary bobex-open');button.type='button';button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','bobex-form-panel');card.append(button);
    const panel=element('div',null,'bobex-form-panel');panel.id='bobex-form-panel';panel.hidden=true;card.append(panel);
    const fallback=element('a','Open het formulier in een nieuw tabblad');fallback.target='_blank';fallback.rel='sponsored noopener';fallback.className='bobex-fallback';fallback.hidden=true;card.append(fallback);
    const disclosure=element('p',null,'bobex-disclosure');
    disclosure.append(doc.createTextNode('Bij het openen laad je een extern formulier van Bobex, dat technische gegevens zoals je IP-adres ontvangt. Klusrekentools kan een vergoeding ontvangen voor een aanvaarde aanvraag. Je berekeningsgegevens worden niet automatisch doorgestuurd. Lees ons '));
    const privacy=element('a','privacybeleid');privacy.href='/privacybeleid/#bobex';disclosure.append(privacy,doc.createTextNode('.'));card.append(disclosure);
    const status=element('p',null,'bobex-status');status.setAttribute('role','status');card.append(status);
    const intro=doc.querySelector('[data-bobex-intro]');
    const compact=intro&&intro.querySelector('[data-bobex-open]');
    let iframe=null,loaded=false;
    function reveal(target,focus){
      target.scrollIntoView({behavior:win.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
      if(focus)target.focus({preventScroll:true});
    }
    function expanded(value){
      button.setAttribute('aria-expanded',String(value));
      if(compact)compact.setAttribute('aria-expanded',String(value));
    }
    function trackClick(){
      const parameters={lead_type:leadTypes[selected],lead_partner:'bobex',lead_variant:'neutraal'};
      const calculator=route.split('/')[1].replace(/-berekenen$/,'').replace('klinkers-per-m2','klinkers');
      if(route!=='/duurzaam-wonen/')parameters.calculator_id=calculator;
      if(parameters.lead_type&&win.KlusAnalytics)win.KlusAnalytics.track('lead_cta_click',parameters);
    }
    fallback.addEventListener('click',trackClick);
    if(select)select.addEventListener('change',()=>{
      if(iframe&&!win.confirm('Je opent een ander offerteformulier. Eventuele invoer in het huidige formulier gaat verloren.')){select.value=selected;return;}
      selected=select.value;
      button.textContent=offerText();
      if(iframe){iframe.remove();iframe=null;loaded=false;panel.hidden=true;fallback.hidden=true;expanded(false);}
      status.textContent='';
    });
    function openForm(){
      trackClick();
      if(iframe){reveal(iframe,loaded);return;}
      const url=new URL(validUrl(config[selected].url,selected));
      url.searchParams.set('utm_source','klusrekentools.be-'+route.split('/')[1]);
      iframe=element('iframe');iframe.title='Offertes voor '+config[selected].label+' via Bobex';
      iframe.width='100%';iframe.height='1100';iframe.className='bobex-frame';
      iframe.referrerPolicy='strict-origin-when-cross-origin';
      const currentFrame=iframe;
      iframe.addEventListener('load',()=>{
        if(iframe!==currentFrame)return;
        loaded=true;
        status.textContent='Het formulier van Bobex is geopend. Je vult je gegevens rechtstreeks bij Bobex in.';
        reveal(iframe,true);
      },{once:true});
      iframe.addEventListener('error',()=>{status.textContent='Het formulier kon niet worden geladen. Gebruik de link om het in een nieuw tabblad te openen.';});
      iframe.src=url.href;panel.append(iframe);panel.hidden=false;fallback.href=url.href;fallback.hidden=false;
      expanded(true);reveal(panel,false);
      status.textContent='Het formulier van Bobex wordt geladen.';
    }
    button.addEventListener('click',openForm);
    if(compact){
      compact.setAttribute('aria-controls','bobex-form-panel');
      compact.setAttribute('aria-expanded','false');
      compact.addEventListener('click',()=>{
        if(select&&!iframe){trackClick();reveal(select,true);return;}
        openForm();
      });
      intro.hidden=false;
    }
    section.append(card);section.hidden=false;
    return {mounted:1};
  }
  return {validUrl,pages,bootstrap};
});
