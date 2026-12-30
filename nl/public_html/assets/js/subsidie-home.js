(()=>{"use strict";let e=e=>document.getElementById(e),t=e(`modal`),n=e(`panel`),r=[`Verf`,`Tegels`,`Klinkers`,`Zonnepanelen`,`Dakoppervlak`,`Isolatie en glas`,`Warmtepomp`,`Metselwerk`,`Grind`,`Woningdossier`,`Laminaat`,`Beton`,`Behang`,`Thuisbatterij`,`Laadpaal`,`Airco`,`Radiatorvermogen`,`Vierkante meter`,`Kubieke meter`,`Egaline`,`Hellingshoek`,`Energiebesparing`,`Digitale waterpas`,`Materiaallijst`],i=`verf tegels klinkers-per-m2 zonnepanelen dakoppervlak isolatie warmtepomp metselwerk grind woningdossier laminaat beton behang thuisbatterij laadpaal airco radiator-vermogen vierkante-meter m3 egaline hellingshoek energiebesparing digitale-waterpas mijn-klussen`.split(` `),a=[`Schilderwerk`,`Tegelwerk`,`Bestrating`,`Zonnepanelen`,`Isolatie en glas`,`Warmtepomp`,`Metselwerk`,`Laminaat leggen`,`Betonwerk`,`Thuisbatterij`,`Laadpaal`,`Airco`,`Energieadvies`],o=[0,1,2,3,5,6,7,10,11,13,14,15,21,12,19,8,4,16,17,18,20];a.push(`Behangen`,`Vloer egaliseren`,`Tuinaanleg`,`Dakbedekking`,`Radiator plaatsen`,`Oppervlakte: klus kiezen`,`Grond- of betonwerk`,`Hellingshoek: klus kiezen`);let s=(e,t)=>`<button data-act="`+e+`">`+t+` →</button>`,c=(e,t,n=``)=>`<a href="/`+i[e]+([9,22,23].includes(e)?``:`-berekenen`)+`/`+n+`">`+t+`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12h17m-7-7 7 7-7 7"/></svg></a>`,l=e=>c(e,a[o.indexOf(e)]+` · offerte`,o.indexOf(e)<13?`#offerte-aanvraag`:`#offerte-keuze`),u=e=>e===0?s(`paint`,`Verf berekenen`):c(e,r[e]+([9,22,23].includes(e)?``:` berekenen`)),d=`<a href="/warmtepomp-plaatsen/">Warmtepomp plaatsen in 3D<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12h17m-7-7 7 7-7 7"/></svg></a>`,f=e=>`<div class="links">`+e.map(u).join(``)+`</div>`,p=[[`Dak en zonnepanelen`,66,30],[`Gevel en ramen`,27,58],[`Binnen en woningdossier`,49,65],[`Warmtepomp`,78,72],[`Oprit`,80,88]],m=[`<svg class="huisicoon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12 12 4l10 8M6 12l6-5 6 5M5 13v6h14v-6"/></svg>`,`<svg class="huisicoon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="16" rx="2"/><path d="M12 4v16M5 12h14"/></svg>`,`<svg class="huisicoon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6"/></svg>`,`<svg class="huisicoon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 20c-5-4 5-6 0-10m5 10c-6-5 6-9 0-15m5 15c-5-4 5-6 0-10"/></svg>`,`<svg class="huisicoon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3 3 21m14-18 4 18M12 4v3m0 3v3m0 3v4"/></svg>`];e(`house`).insertAdjacentHTML(`beforeend`,p.map(([e,t,n],r)=>`<button class="pin" aria-label="`+e+`" data-act="area`+r+`" style="--x:`+t+`%;--y:`+n+`%"><b aria-hidden="true">`+m[r]+`</b><span>`+e+`</span></button>`).join(``));let h=e(`house`).querySelector(`[data-act="area4"]`);function g(r,i){e(`heading`).textContent=r,n.innerHTML=i,t.open||t.showModal(),t.scrollTop=0,e(`close`).focus()}h.classList.add(`erf`),h.insertAdjacentHTML(`afterbegin`,`<svg aria-hidden="true" focusable="false" viewBox="0 0 1080 720" style="position:absolute;left:50%;top:50%;width:100cqw;height:auto;transform:translate(calc(0% - var(--x)),calc(0% - var(--y)));pointer-events:none"><path d="M475 684 L500 655 513 615 506 591 572 591 578 634 597 671 748 622 746 585 708 573 710 558 1057 558 944 679 815 692 596 691 Z" fill="transparent" pointer-events="fill"/></svg>`),e(`cards`).innerHTML=[`Liter en lagen`,`Stuks en dozen`,`Stenen per m²`,`Kosten en opbrengst`].map((e,t)=>`<button class="card" data-act="tool`+t+`"><span class="art" style="background-position:`+t%2*100+`% `+(t>1?100:0)+`%"></span><strong>`+r[t]+`<small>`+e+`</small></strong><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12h17m-7-7 7 7-7 7"/></svg></button>`).join(``),e(`close`).onclick=()=>t.close();let _=(e,t)=>`<div class="switch" aria-label="Rekenstand"><button aria-pressed="`+!t+`" data-act="`+e+`">Simpel</button><button aria-pressed="`+t+`" data-act="`+e+`Adv">Geavanceerd</button></div>`,v=e=>e.toLocaleString(`nl-NL`,{maximumFractionDigits:8}),y=[30,2,10,0,0];function b(t){function r(){let t=[...n.querySelectorAll(`input`)],[r,i=2,a=10,o=0,s=0]=t.map(e=>e.valueAsNumber);t.some(e=>!e.validity.valid)||r<=o+s||a<=0?e(`liters`).textContent=`Controleer je maten en de dekking.`:(t.forEach((e,t)=>y[t]=e.valueAsNumber),e(`liters`).textContent=v(Math.ceil((r-o-s)*i/a*100-1e-10)/100)+` liter verf`)}g(`Verf berekenen`,_(`paint`,t)+`<div class="fields">`+[`Muur (m²)`,`Lagen`,`Dekking (m²/l)`,`Ramen (m²)`,`Deuren (m²)`].slice(0,t?5:1).map((e,t)=>`<label>`+e+`<input type="number" step="`+(t===1?1:`any`)+`" min="`+ +(t===1)+`" required value="`+y[t]+`"></label>`).join(``)+`</div><p class="muted">`+(t?`Vul de totale muuroppervlakte in. Ramen en deuren trekken we eraf.`:`Vul het te schilderen oppervlak in. We rekenen met 2 lagen en 10 m² per liter.`)+`</p><output id="liters"></output><div class="links">`+c(0,`Volledige verfcalculator`)+l(0)+`</div><p class="muted">Je invoer blijft hier en gaat niet mee naar het offerteformulier.</p>`),n.querySelectorAll(`input`).forEach(e=>e.oninput=r),r()}let x=`0`,S=null,C=``,w=!1;function T(){e(`screen`).textContent=(C?v(S)+` `+C+` `:``)+x.replace(`.`,`,`)}function E(e){let t=Number(x);e===`C`||!Number.isFinite(t)?(S=null,C=``,x=`0`,w=!1,/^[0-9]$/.test(e)&&(x=e)):/^[0-9,]$/.test(e)?(w&&=(x=`0`,!1),e===`,`?x.includes(`.`)||(x+=`.`):x.length<16&&(x=x===`0`?e:x+e)):e===`⌫`?((x=w?`0`:x.slice(0,-1)||`0`)===`-`&&(x=`0`),w=!1):[`+`,`−`,`×`,`÷`,`=`].includes(e)?(C&&!w&&(t={"+":S+t,"−":S-t,"×":S*t,"÷":S/t}[C],x=String(+t.toPrecision(13))),e===`=`?(C=``,S=null):(S=t,C=e),w=!0):(x=String(+{"√":Math.sqrt(t),"x²":t*t,"1/x":1/t,"±":-t,"%":t/100}[e].toPrecision(13)),w=!C),Number.isFinite(+x)||(x=`Niet mogelijk`,C=``,w=!0),T()}document.addEventListener(`keydown`,r=>{if(!t.open||!e(`screen`)||r.ctrlKey||r.altKey||r.metaKey)return;let i={"*":`×`,"/":`÷`,"-":`−`,".":`,`,Backspace:`⌫`,Delete:`C`,Enter:`=`}[r.key]||r.key;(r.key!==`Enter`||document.activeElement.tagName!==`BUTTON`)&&(/^[0-9.,+*/%-]$/.test(r.key)&&e(`screen`).focus(),[...n.querySelectorAll(`[data-key]`)].some(e=>e.dataset.key===i)&&(r.preventDefault(),E(i)))});function D(t){g(`Zoek een rekentool`,`<input class="query" maxlength="160" id="query" aria-label="Zoekterm" placeholder="Bijvoorbeeld verf of m²"><div id="found"></div>`);let n=e(`query`);function a(){
  // Match uitsluitend vaste bestemmingen. De invoer komt nooit in HTML of URL's.
  const terms = value => value.toLocaleLowerCase('nl-NL').normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'').replace(/²/g,'2').replace(/³/g,'3')
     .replace(/3d|3[\s-]+d\b/g,' 3d ') .replace(/planners\b/g,'planner').replace(/(planner|plannen|ontwerpen)\b/g,' $1')
    .split(/[^a-z0-9]+/).filter(Boolean);
  const stop = new Set(terms('berekenen bereken berekening kosten prijs hoeveel wat kost calculator rekentool heb ik nodig voor van een mijn de het aan in met bekijk gratis online maken maak en of hoe kan moet je jij wij onze ons me wil is graag om te laten er bij op als dit dat welke heeft zijn gebruik nieuw nieuwe'));
  // Alleen hele woordvormen normaliseren. Geen deelmatches in bv. schuurmachine.
  const vormen=new Map();
  for(const groep of [
    'schilderen schilder geschilderd verven geverfd sauzen sausen saus gesausd gesausde',
    'vloertegel vloertegels vloertegeltje vloertegeltjes', 'wandtegel wandtegels wandtegeltje wandtegeltjes',
    'tegelvloer tegelvloeren', 'grind grindpad grindpaden grindoprit grindlaag',
    'warmtepomp warmtepompen',
    'isolatie isoleer geisoleerd isoleren dakisolatie gevelisolatie vloerisolatie muurisolatie spouwmuurisolatie glasisolatie',
    'tegelen betegel betegelen betegeld getegeld', 'behangen behangt',
    'metselen metsel metselt gemetseld opmetselen inmetselen', 'metselwerk gemetselde',
    'baksteen bakstenen metselsteen metselstenen gevelsteen gevelstenen',
    'egaliseren egaliseer egaliseert geegaliseerd uitvlakken egalisatie egalisatiemortel',
    'bestraten bestraat bestraatte straten herbestraten',
    'bestrating tuinbestrating terrasbestrating sierbestrating', 'klinkers straatsteen straatstenen straatklinkers straatklinker',
    'pad paden tuinpad tuinpaden wandelpad tuinpaadje paadje', 'oprit opritten',
    'beton betonvloer betonvloeren betonplaat betonplaten betonnen', 'storten stort gestort gestorte',
    'graszoden gras graszode grasmat grasmatten grasrol grasrollen gazon gazons',
    'zand zandbed ophoogzand straatzand bestratingszand',
    'accu stroomopslag energieopslag elektriciteitsopslag accus thuisaccu thuisaccus zonneaccu zonneaccus batterij batterijen thuisbatterijen',
    'energierekening energierekeningen energiekosten stroomrekening stroomkosten gasrekening',
    'besparen bespaar bespaart besparing energiebesparen',
    'schuur schuurtje schuurtjes', 'hek hekken', 'plafond plafonds', 'badkamer badkamers',
    'gevel gevels', 'plaatsen plaats', 'leggen leg gelegd'
  ]){
    const [basis,...varianten]=groep.split(' ');
    for(const vorm of varianten)vormen.set(vorm,basis);
  }
  const invoer=terms(n.value.slice(0,160));
  const heeft=(...vormen)=>vormen.some(w=>invoer.includes(w));
  if(heeft('dak','daken','dakvlak','zonne','zon')){
    vormen.set('paneel','zonnepanelen');
    vormen.set('panelen','zonnepanelen');
  }
  const words=[...new Set(invoer.filter(w=>!stop.has(w)).map(w=>vormen.get(w)||w))];
  // Alleen in de context van de klus. 'Gelijk' en 'opslaan' zijn op zichzelf geen rekenvragen.
  if(invoer.some(w=>/^(?:tegel|beton|dek|onder|keuken|badkamer)?vloer(?:en)?$/.test(w)) &&
     heeft('gelijk','gelijkmaken','ongelijk','ongelijke','egale','egaal','vlak','vlakmaken'))words.push('egaliseren');
  const stroom=heeft('stroom','elektriciteit','zonnestroom','energie');
  if((stroom || heeft('zonnepanelen')) && (heeft('opslaan','opslag','bewaar','bewaren') || (heeft('sla','slaat','slaan') && heeft('op'))))words.push('accu');
  if((stroom || heeft('gas','aardgas','gasverbruik','stroomverbruik','energieverbruik')) &&
     heeft('minder','verlaag','verlagen','verminderen','verminder','terugdringen'))words.push('besparen');
  if(words.includes('kopen')&&words.some(w=>['airco','airconditioning'].includes(w)))words.splice(words.indexOf('kopen'),1);
  const spatial = words.some(w => ['3d','planner','plannen','ontwerpen'].includes(w));
  let query = spatial ? words.filter(w => !['3d','planner','plannen','ontwerpen'].includes(w)) : words;
  // De vraag bepaalt de ingang. Een bedrag of vermogen hoort bij de snelle
  // berekening, een plek bij de planner. Laat expliciete 3D- en subsidievragen intact.
  if(!spatial && words.includes('warmtepomp') && !heeft('subsidie','subsidies','isde')){
    const bedragOfVermogen=heeft('prijs','prijzen','kost','kosten','vermogen','kw','kilowatt','capaciteit','besparing');
    const plek=heeft('plek','locatie','plaatsing','plaatsen','neerzetten','kwijt','opstelling','buitenunit','binnenunit','monteren') ||
      (heeft('waar') && heeft('plaats','zet','monteer','installeer')) ||
      (heeft('waar','tuin','balkon','zolder','dak','garage') && heeft('past','passen','staan','zetten','mag'));
    if(bedragOfVermogen)query=['warmtepomp','verwarming'];
    else if(plek)query=['warmtepomp','plaatsen'];
  }
  const matches = text => {
    const list=terms(text);
    if(!words.length)return !n.value.trim();
    return query.every(w=>list.some(x=>x===w ||
      (query.length===1 && w.length>=4 && x.startsWith(w))));
  };
  const keywords=['schilderwerk schilderen muur muren verven muurverf','tegel tegelen vloer badkamer vloertegel wandtegel tegelvloer','oprit bestrating klinker bestraten','energie zon zonnepaneel','dak dakpan dakpannen','ramen glas isoleren gevel','verwarming','stenen metselen baksteen','tuin','onderhoud huis','vloer','betonwerk storten','behangen','accu','auto','koelen airconditioning','verwarming','oppervlakte m² m2','inhoud kuub m³ m3','vloer egaliseren','helling','energie besparen energierekening','waterpas','mijn klussen'];
  const planners=[
    ['3d-vloerplanner','3D-vloerplanner','vloeren vloer laminaat legplan legpatroon visgraat hongaarse punt diagonaal leggen kamer'],
    ['tuinaanleg','Tuin, terras en oprit in 3D','tuin pad tuinaanleg aanleggen tuinontwerp indelen terras terrassen terrastegels tuintegels tegel tegels oprit bestrating schutting schuttingen tuinafscheiding'+(spatial?' bestraten graszoden klinkers':'')],
    ['warmtepomp-plaatsen','Warmtepomp plaatsen in 3D','warmtepomp hybride plaatsen plaatsing geluid buitenunit binnenunit afstand erfgrens'],
    ['dakoppervlak-berekenen','Dak in 3D','dak daken dakoppervlak dakoppervlakte dakvorm'],
    ['zonnepanelen-berekenen','Zonnepanelen in 3D','zon zonnepanelen zonnepaneel panelen leggen'],
    ['airco-berekenen','Airco in 3D','airco airconditioning koelen'],
    ['isolatie-berekenen','Isolatie en glas in 3D','isolatie isoleren ramen glas woningisolatie gevel'],
    ['thuisbatterij-berekenen','Thuisbatterij in 3D','batterij thuisbatterij accu thuisaccu thuis batterijplek']
  ];
  const extras=[
    ['contact','Contact opnemen','contact contactgegevens mail e-mail vraag stellen fout melden'],
    ['schutting-berekenen','Schutting berekenen','schutting schuttingen tuinafscheiding hek hekwerk tuinhek'],
    ['tuinhuis-berekenen',query.includes('schuur')?'Tuinhuis als schuur · ruimte en deur':'Tuinhuis berekenen','tuinhuis tuinhuisje schuur berging'],
    ['graszoden-berekenen','Graszoden berekenen','graszoden grasmat gazon'],
    ['ophoogzand-berekenen','Ophoogzand berekenen','ophoogzand zand ophogen'],
    ['subsidies','Subsidie berekenen (ISDE)','subsidie subsidies subsidiecheck subsidiechecker isde aanvragen verduurzamen']
  ];
  // Een volledige overeenkomst gaat voor. Alleen bestaande acties en links tonen.
  const tools=spatial ? [] : r.map((_,idx)=>idx);
  const options=spatial ? planners : extras.concat(planners);
  const tags=idx=>r[idx]+' '+i[idx]+' '+(keywords[idx]||'');
  let found=tools.filter(idx=>matches(tags(idx)));
  let related=options.filter(([, ,text])=>matches(text));

  // Een volledige overeenkomst blijft leidend. Zet bij dubbelzinnige
  // voorvoegsels de eigen toolnaam vóór extra trefwoorden (tuinhuis, tuinhek).
  if(query.length===1 && related.length>1 && !related.some(([, ,text])=>terms(text).includes(query[0]))){
    const eigen=([path])=>Number(path.startsWith(query[0]));
    related.sort((a,b)=>eigen(b)-eigen(a));
  }
  if(!found.length&&!related.length&&query.length){
    // Vrije vragen: de bewerking weegt zwaarder dan het materiaal.
    // Een plek op zich verklaart het werk niet (muur boren, tuin snoeien).
    const actie=new Set(terms('metselen egaliseren bestraten schilderen verf behang behangen tegelen isolatie storten subsidie isde besparen'));
    const vakterm=new Set(terms('baksteen metselwerk egaline beton grind klinkers bestrating graszoden zand accu thuisbatterij energierekening'));
    const omgeving=new Set(terms('plaatsen leggen aanleggen aanvragen opnemen melden stellen per klus klussen huis woning meter liter muur muren gevel tuin vloer vloeren'));
    const materiaal=query.find(w=>vakterm.has(w));
    const score=text=>{
      const vocabulary=new Set(terms(text));
      let punten=0;
      for(const token of query){
        if(!vocabulary.has(token)||omgeving.has(token))continue;
        if(token==='graszoden'&&query.some(w=>['maaien','maai','zaaien','bemesten'].includes(w)))continue;
        if(token==='accu'&&query.some(w=>['auto','fiets','telefoon','laptop'].includes(w)))continue;
        punten+=actie.has(token)?16:vakterm.has(token)?4:1;
        if(token===materiaal)punten++;
        if(token==='zonnepanelen' && heeft('paneel','panelen') && heeft('dak','daken','dakvlak'))punten++;
      }
      return punten;
    };
    const toolScores=tools.map(idx=>score(tags(idx)));
    const linkScores=options.map(([, ,text])=>score(text));
    const best=Math.max(0,...toolScores,...linkScores);
    if(best){
      found=tools.filter((_,idx)=>toolScores[idx]===best);
      related=options.filter((_,idx)=>linkScores[idx]===best);
    }
  }
  if(words.length===1 && words[0]==='m2')found.sort((a,b)=>(b===17)-(a===17));
  const shown=new Set(found.map(idx=>i[idx]+'-berekenen'));
  const links=related.filter(([path])=>!shown.has(path))
    .map(([path,title])=>'<a class="garden-nav" href="/'+path+'/">'+title+'</a>').join('');
  e('found').innerHTML=(found.length?f(found):'')+(links?'<div class="links">'+links+'</div>':'') || '<p>Geen resultaat. Probeer bijvoorbeeld ‘verf’ of ‘dak’.</p><div class="links">'+s('list','Alle rekentools')+'</div>';
}
n.value=t;n.oninput=a;
  const panel=e('panel');
  panel.onkeydown=ev=>{
    if(!n.isConnected||ev.altKey||ev.ctrlKey||ev.metaKey||!['ArrowDown','ArrowUp'].includes(ev.key))return;
    const entries=[n,...e('found').querySelectorAll('a,button')];
    const current=entries.indexOf(ev.target);
    if(current<0)return;
    const next=entries[current+(ev.key==='ArrowDown'?1:-1)];
    if(next){ev.preventDefault();next.focus()}
  };
  a();n.focus()}let O=e(`cards`);for(let[e,t,n,r]of[[10,`Laminaat`,`Planken en pakken`,`left`],[6,`Warmtepomp`,`Vermogen en kosten`,`right`]]){let i=O.firstElementChild.cloneNode(!0);i.dataset.act=`tool`+e,i.querySelector(`strong`).innerHTML=t+`<small>`+n+`</small>`,i.querySelector(`.art`).style.cssText=`background:url(/subsidies/atlas.webp) `+r+` top/200% 200%;aspect-ratio:1.5`,O.insertBefore(i,O.lastElementChild)}e(`search`).onsubmit=t=>{t.preventDefault(),D(e(`q`).value)},document.addEventListener(`click`,e=>{e.target.closest(`[data-all]`)&&t.close();let n=e.target.closest(`button`);if(!n)return;if(n.dataset.key)return E(n.dataset.key);let i=n.dataset.act;if(i){if(i.startsWith(`after`)){let e=Number(i.slice(5));g(r[e]+` · offerte`,`<p>Vul je maten in en kies Bereken. Onder de uitkomst vind je de offerteknop voor je klus.</p>`+(e===19?`<p>Houd het verbruik per millimeter van de verpakking bij de hand.</p>`:``)+`<div class="links">`+u(e)+`</div>`)}else{if(i.startsWith(`area`))return A(+i.slice(4));if(i.startsWith(`tool`)){let e=+i.slice(4);if(!e)return b(!1);g(r[e],`<div class="links">`+u(e)+(e===10?`<a href="/3d-vloerplanner/">Bekijk je vloer in 3D<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12h17m-7-7 7 7-7 7"/></svg></a>`:e===6?d:``)+l(e)+`</div>`)}i===`list`&&D(``),i===`green`&&g(`Verduurzamen`,`<a class="btn" href="/subsidies/">Subsidie berekenen</a>`+f([3,5,6,13,14,15,21])),i===`menu`&&g(`Menu`,`<div class="links">`+s(`list`,`Alle rekentools`)+`<a class="garden-nav " href="/tuinaanleg/">Tuinaanleg</a>`+s(`calc`,`Rekenmachine`)+s(`green`,`Verduurzamen`)+u(9)+u(23)+s(`quote`,`Offertes`)+`</div>`),i===`quote`&&g(`Offertes voor je klus`,`<p>Kies je klus. Je gaat naar het offerteblok op Klusrekentools.nl.</p><div class="links">`+o.map(l).join(``)+`<a href="#offertes" data-all>Alle klussen bekijken →</a></div>`),i.startsWith(`paint`)&&b(i.endsWith(`Adv`)),i.startsWith(`calc`)&&function(e){g(`Rekenmachine`,_(`calc`,e)+`<output id="screen" tabindex="-1"></output><div class="keys">`+((e?`√ x² 1/x ± `:``)+`C ⌫ % ÷ 7 8 9 × 4 5 6 − 1 2 3 + 0 , =`).split(` `).map(e=>`<button class="`+(e===`=`?`eq`:isNaN(+e)&&e!==`,`?`op`:``)+`" `+(e===`=`?`style="grid-column:span 2"`:``)+` data-key="`+e+`">`+e+`</button>`).join(``)+`</div><p class="muted">Rekent stap voor stap. % deelt de getoonde waarde door 100.</p>`),T()}(i.endsWith(`Adv`))}}}),window.huisMeet=(e,t,n,r)=>{if(window.KlusConsent?.getState()!==`granted`)return;let i={house_mode:t};n&&(i.house_part=n),r&&(i.house_target=r),window.KlusAnalytics?.track(`house_`+e,i)};let k=0;function A(t){let n=[[`dak`,`zon`],[`muur`,`glas`],[`deur`],[`pomp`],[`erf`,`garage`],[`tuin`]][t];window.huisKeuze(n,n[0],()=>{},`image`,e(`house`).querySelector(t===5?`a.erf`:`[data-act=area`+t+`]`))}window.huisKeuze=async(e,n,r,i,a)=>{let o=++k;try{let{menu:s}=await import(`/huis/keuze.js?v=h35nl1`);if(o!==k||t.open||!a.isConnected||a.closest(`[inert]`))return;s(e,n,r,i,a)}catch{o===k&&!t.open&&g(`Kies je klus`,f([4,3,5,7,10,6,2])+`<a href="/warmtepomp-plaatsen/">Warmtepomp plaatsen in 3D<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12h17m-7-7 7 7-7 7"/></svg></a><a href="/3d-vloerplanner/">Bekijk je vloer in 3D<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12h17m-7-7 7 7-7 7"/></svg></a><a href="/tuinaanleg/">Tuin indelen</a>`)}},e(`house`).querySelector(`a.erf`).addEventListener(`click`,e=>{e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.button||(e.preventDefault(),A(5))})
// Houd de paginageschiedenis buiten het 3D-model. De bestaande bediening
// verzorgt vergroten, verkleinen, focus en het hertekenen van de woning.
;(()=>{
  const root=document.querySelector('#startpagina .hero .scene');
  if(!root)return;
  const key='krtHuisGroot', wide=()=>root.classList.contains('hh-wide'),
    active=()=>root.classList.contains('hh-live'),
    toggle=()=>root.querySelector('.hh-tools button:last-child');
  const landscape=matchMedia('(min-width:520px) and (orientation:landscape) and (max-height:500px) and (max-width:1000px)');
  let last=false,turning=landscape.matches,returning=false,restoring=false;
  function size(want){
    if(!active()||!toggle())return;
    if(!want)++k; // annuleer uitsluitend de al gestarte import van het onderdeelmenu
    if(wide()!==want)toggle().click();
    last=wide();
    toggle()?.focus({preventScroll:true});
  }
  function sync(){
    const rotated=turning!==landscape.matches;
    turning=landscape.matches;
    if(!active()&&root.hasAttribute('aria-busy'))return;
    if(restoring&&active()){
      restoring=false;size(true);return;
    }
    if(rotated&&!turning&&last&&history.state?.[key]&&active()&&!wide()){
      size(true);return;
    }
    const now=wide()&&active();
    if(now===last)return;
    last=now;
    if(now){
      if(!history.state?.[key])history.pushState({...history.state,[key]:true},'');
    }else if(history.state?.[key]&&!returning){
      ++k;
      returning=true;
      history.back();
    }
  }
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});
  addEventListener('popstate',()=>{
    returning=false;
    const want=!!history.state?.[key];
    restoring=false;
    if(want&&!active()){
      restoring=true;
      document.querySelector('#hh-open:not(:disabled)')?.click();
    }else if(want||last){
      if(!want)document.querySelector('#modal[open]')?.close();
      size(want);
    }
  });
  // Een reeds vergrote woning blijft na rotatie vergroot. De basisbediening
  // vervangt de klasse ook bij het terugdraaien van een telefoon.
  landscape.addEventListener('change',()=>requestAnimationFrame(sync));
})();

})();