// Alleen op verzoek gaat de bezoeker naar de winkel. Geen externe afbeeldingen of scripts.
(() => {
  'use strict';
  const winkel = {"datum":"2027-01-01","gras":{"url":"https://www.tuinplant.nl/plantjes?tt=8892_2041910_528045_&r=https%3A%2F%2Fwww.tuinplant.nl%2Fgraszoden-sier-en-speelgazon.html","prijzen":[[5,795],[76,783],[151,716]]},"zon":{"url":"https://www.tuinplant.nl/plantjes?tt=8892_2041910_528045_&r=https%3A%2F%2Fwww.tuinplant.nl%2Fborderpakket-onderhoudsvriendelijk-onderhoudsvriendelijke-vaste-planten-borderpakket.html","prijzen":[[1,1795],[4,1750],[7,1705],[11,1616]]},"schaduw":{"url":"https://www.tuinplant.nl/plantjes?tt=8892_2041910_528045_&r=https%3A%2F%2Fwww.tuinplant.nl%2Fschaduw-borderpakket-borderpakket-vaste-planten-schaduw-25185.html","prijzen":[[1,2195],[4,2140],[7,2085],[11,1976]]}};
  const haag = 'https://www.tuinplant.nl/plantjes?tt=8892_12_528045_&r=%2Fhaagplanten';
  const geld = new Intl.NumberFormat('nl-NL',{style:'currency',currency:'EUR'});
  const maat = new Intl.NumberFormat('nl-NL',{maximumFractionDigits:4});
  const datum = new Date(winkel.datum+'T00:00:00+01:00');
  const label = datum.toLocaleDateString('nl-NL',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/Amsterdam'});
  const einde=+datum+7*86400000;
  const recent = () => Date.now() >= +datum && Date.now() < einde;
  const aantal = (n,een,meer) => n+' '+(n===1?een:meer);
  const rollen = n => aantal(n,'rol','rollen');
  const blokken = new WeakMap();
  function link(tekst,url,categorie,bron) {
    const a=document.createElement('a');
    a.textContent=tekst+'\u00a0↗';
    a.href=url;
    a.target='_blank';
    a.rel='sponsored noopener noreferrer';
    a.addEventListener('click',()=>{
      if(window.KlusConsent?.getState()==='granted'){
        window.KlusAnalytics?.track?.('affiliate_click',{calculator_id:bron,market:'nl',
          material_category:categorie,affiliate_partner:'tuinplant'});
      }
    });
    return a;
  }
  function plaats(plek,type,n,bron='tuinaanleg',vakken=[],actief='alles'){
    if(!plek)return;
    const oud=blokken.get(plek);
    if(!(n>0&&Number.isFinite(n))||!['gras','planten'].includes(type)){
      oud?.blok.remove();blokken.delete(plek);return;
    }
    const gras=type==='gras';
    const sleutel=JSON.stringify([type,vakken,actief]);
    if(oud?.sleutel===sleutel){
      oud.werkBij(n);
      return;
    }
    oud?.blok.remove();
    const blok=document.createElement('details');
    blok.className='tp-keuze';
    blok.innerHTML='<summary><span></span></summary><section><label>Wat wil je planten?<select><option value="zon">Border in de zon</option><option value="schaduw">Border in de schaduw</option><option value="haag">Een haag</option></select></label><p class="tp-advies"></p><p class="tp-som"></p><p class="tp-info"></p><p class="tp-partner">Partnerlink · Bij aankoop kunnen we een vergoeding krijgen.</p></section>';
    const el=s=>blok.querySelector(s);
    const keuze=el('select');
    if(gras)el('label').remove();
    let vak;
    if(vakken.length>1){
      const labelVak=document.createElement('label');
      labelVak.textContent='Voor welk plantvak?';
      vak=document.createElement('select');
      vak.add(new Option('Alle vakken · '+maat.format(n)+' m²','alles'));
      for(const vlak of vakken)vak.add(new Option(vlak.naam+' · '+maat.format(vlak.m2)+' m²',vlak.id));
      if(vakken.some(v=>v.id===actief))vak.value=actief;
      vak.onchange=()=>werkBij(n);
      labelVak.append(vak);
      el('section').prepend(labelVak);
    }
    const advies=el('.tp-advies'),som=el('.tp-som'),info=el('.tp-info');
    function werkBij(waarde){
      n=waarde;
      const gekozen=vakken.find(v=>v.id===vak?.value);
      const volume=gekozen?.m2??n;
      const tonen=recent()&&volume<=10000;
      let titel='Planten kiezen voor '+maat.format(volume)+' m²';
      if(gras){
        titel=tonen?'Wat kosten '+rollen(n)+'?':'Graszoden bekijken bij Tuinplant';
        if(n<5)titel='Graszoden · minimaal 5 rollen';
      }
      el('summary span').textContent=titel;
      const soort=gras?'gras':keuze.value;
      const totaal=bron==='tuinaanleg'&&!gekozen?'Hele tuin · ':'';
      let knop;
      if(soort==='haag'){
        advies.textContent='Meet de lengte van je haag in meters. Het aantal planten per meter verschilt per soort.';
        som.textContent=info.textContent='';
        knop=link('Bekijk hagen bij Tuinplant',haag,'hagen',bron);
      }else{
        const {prijzen,url}=winkel[soort];
        const nodig=Math.ceil(volume),bestel=Math.max(nodig,prijzen[0][0]);
        const cent=prijzen.filter(([vanaf])=>bestel>=vanaf).at(-1)[1];
        const eenheden=gras?rollen(bestel):aantal(bestel,'pakket','pakketten');
        advies.textContent=gras
          ? totaal+rollen(nodig)+' van 40 × 250 cm.'+(nodig<bestel?' Tuinplant verkoopt vanaf 5 rollen.':'')
          : totaal+maat.format(volume)+' m² · 1 pakket per m².'+(soort==='zon'?' Ook geschikt voor lichte halfschaduw.':'')+(!tonen?' Reken op '+eenheden+'.':'');
        som.textContent=tonen?eenheden+' × '+geld.format(cent/100)+' = '+geld.format(bestel*cent/100):'';
        info.textContent=(tonen?'Prijs op '+label+' zonder bezorging. ':'')+
          (gras&&[11,0,1].includes(new Date().getMonth())?'Winterlevering in overleg. ':'')+
          'Vul het aantal zelf in bij Tuinplant.';
        knop=link(gras?'Graszoden bij Tuinplant':'Pakket bij Tuinplant',url,gras?'graszoden':'planten',bron);
      }
      if(gras&&plek.closest('#vrij-materialen')&&n>=5)advies.textContent='';
      el('a')?.remove();
      el('section').append(knop);
    }
    som.setAttribute('aria-live','polite');
    keuze.onchange=()=>werkBij(n);
    blok.ontoggle=()=>{if(blok.open&&!recent())werkBij(n)};
    werkBij(n);
    blokken.set(plek,{blok,sleutel,werkBij,vernieuw:()=>werkBij(n)});
    plek.append(blok);
  }
  function tuin(plek,type,g,extra){
    if(type!=='planten'||!g){
      plaats(plek,type,g?.leg?.n);
      return;
    }
    const vakken=[];
    if(g.c*g.band) vakken.push({id:'strook',naam:'Plantenstrook',m2:+(g.c*g.band).toFixed(10)});
    let teller=0;
    (g.eigen||[]).forEach(({type,rect},i)=>{
      if(type==='planten')vakken.push({id:String(i),naam:'Extra vak '+(++teller),m2:+(rect[2]*rect[3]).toFixed(10)});
    });
    const actief=extra!=null?String(extra):plek?.id==='tuin-winkel'?'strook':'alles';
    plaats(plek,type,+(g.c*g.band+g.totals.planten).toFixed(10),'tuinaanleg',vakken,actief);
  }
  function gras(g){
    plaats(document.getElementById('gras-winkel'),'gras',g?.B===40&&g.L===250?g.n:0,'graszoden');
  }
  function vernieuw(){
    for(const blok of document.querySelectorAll('details.tp-keuze')){
      blokken.get(blok.parentElement)?.vernieuw();
    }
  }
  if(recent())setTimeout(vernieuw,einde-Date.now()+100);
  window.addEventListener('pageshow',vernieuw);
  window.Tuinplant={tuin,gras};
})();
