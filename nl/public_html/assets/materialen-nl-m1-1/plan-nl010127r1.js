/* De tuinplanner bewaart het ontwerp op dit apparaat. Overnemen gebruikt dit tabblad. */
'use strict';
(()=>{
const $=s=>document.querySelector(s), kind=$('.tuin').dataset.tool, form=$('#velden'), output=$('#uitkomst');
const fmt=(x,n=4)=>Number(x.toFixed(10)).toLocaleString('nl-NL',{maximumFractionDigits:Math.abs(x)>0&&Math.abs(x)<.0001?10:n,useGrouping:false});
const money=x=>x.toLocaleString('nl-NL',{style:'currency',currency:'EUR'});
const whole=x=>Math.ceil(x-1e-10),fix=x=>+x.toFixed(10);
// Alleen afronden voor de weergave. Oppervlakten en bestelhoeveelheden blijven getallen.
const kortOppervlak=x=>fix(x).toLocaleString('nl-NL',{maximumFractionDigits:2,useGrouping:false})+' m²';
const m=x=>fmt(x)+' m', area=x=>kind==='plan'?kortOppervlak(x):fmt(x)+' m²', cm=x=>fmt(x)+' cm';
const metEenheid=(waarde,eenheid)=>waarde+(eenheid==='%'?'':' ')+eenheid;
const stop=(id,msg)=>{throw {id,msg}};
function parse(el){
 const s=el.value.trim();
 if(el.tagName==='SELECT')return s;
 if(!s&&el.dataset.optional)return null;
 const name=el.labels[0].querySelector('span').textContent;
 if(!/^(?:\d+(?:[.,]\d{1,3})?|[.,]\d{1,3})$/.test(s))stop(el.id,name+' — vul een positief getal of nul in, met maximaal drie decimalen en zonder duizendtallen.');
 if(el.dataset.unit==='€'&&/[.,]\d{3}$/.test(s))stop(el.id,name+' — gebruik maximaal twee decimalen voor bedragen.');
 const v=Number(s.replace(',','.'));
 if(v<+el.dataset.min||v>+el.dataset.max)stop(el.id,name+' — kies een waarde van '+fmt(+el.dataset.min)+' tot en met '+fmt(+el.dataset.max)+'.');
 return v
}
const t=(x,y,label,size=16,extra='')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="middle" fill="#133f34" font-weight="650" '+extra+'>'+label+'</text>';
const box=(x,y,w,h,fill,attr='')=>'<rect x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+Math.max(0,h)+'" fill="'+fill+'" '+attr+'/>';
const path=(d,c='#345945',a='')=>'<path d="'+d+'" stroke="'+c+'" fill="none" '+a+'/>';
const svg=(h,body,label)=>'<svg viewBox="0 0 442 '+h+'" role="img" aria-label="'+label+'" xmlns="http://www.w3.org/2000/svg"><defs>'+
 '<pattern id="steen" width="32" height="22" patternUnits="userSpaceOnUse">'+box(0,0,32,22,'#ecc099')+path('M0 0H32M0 11H32M0 0V11M16 11V22','#b17b56')+'</pattern>'+
 '<pattern id="gras" width="37" height="23" patternUnits="userSpaceOnUse">'+box(0,0,37,23,'#bcd18c')+path('M6 9l2 3 2-5M26 19l2 2 1-4','#91ae6b')+'</pattern>'+
 '<pattern id="bloem" width="38" height="49" patternUnits="userSpaceOnUse">'+box(0,0,38,49,'#65845d')+'<circle cx="13" cy="14" r="13" fill="#305b41"/><circle cx="25" cy="33" r="12" fill="#96ac62"/><circle cx="12" cy="11" r="4" fill="#ffcf75"/><circle cx="23" cy="35" r="5" fill="#fff3df"/><circle cx="33" cy="9" r="3" fill="#ef9979"/></pattern>'+
 '<pattern id="zand" width="17" height="14" patternUnits="userSpaceOnUse">'+box(0,0,17,14,'#f3d09a')+'<circle cx="4" cy="4" r="1" fill="#c98747"/><circle cx="14" cy="11" r=".9" fill="#b27c3e"/></pattern>'+
 '<pattern id="plank" width="10" height="8" patternUnits="userSpaceOnUse">'+box(0,0,10,8,'#dca56b')+path('M0 0V8','#905d34')+'</pattern>'+
 '</defs>'+body+'</svg>';
function dim(x,y,w,txt,rot=false){
 return '<g transform="translate('+x+' '+y+')'+(rot?' rotate(-90)':'')+'">'+path('M0 -5V5M0 0H'+w+'m0 -5V5')+t(w/2,-8,txt,16)+'</g>'
}
function tag(x,y,i){
 return '<circle cx="'+x+'" cy="'+y+'" r="13" fill="#fffef9" stroke="#31523e"/>'+t(x,y+5,i,15)
}
const list=(rows)=>'<dl>'+rows.map(([a,b],i)=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl>';
function costs(v,qty,unit){
 let r=[],sum=0;
 for(const [name,value,n] of [['Materiaal',v.prijs,qty],['Bezorging',v.bezorg,1],['Arbeid',v.arbeid,1]]){
  if(value===null)continue;
  const cents=Math.round(value*n*100+1e-7);
  sum+=cents;r.push([name+(name==='Materiaal'?' ('+fmt(qty)+' × '+money(value)+' per '+unit+')':''),money(cents/100)])
 }
 if(r.length)r.push([r.length===3?'Totaal':'Alleen ingevulde posten',money(sum/100)]);
 return r
}
// Bij verwijderen blijft het oude vak vrij. Alleen de vijf numerieke maten
// worden onthouden. Voorbeelden en andere calculators beginnen zonder gaten.
// Begin tuinmodel
// Vrij indelen. Reken in hele millimeters zodat aansluitende randen elkaar exact raken.
// De uitsparing, bestaande eigen vakken en het dak begrenzen het slepen.
const VrijModel=(()=>{
 const mm=x=>Math.round(x*1000), meters=rect=>rect.map(n=>n/1000);
 const binnen=(n,min,max)=>Math.max(min,Math.min(n,max));
 const actief=([,,w,h])=>w>0&&h>0;
 const rechts=r=>r[0]+r[2], onder=r=>r[1]+r[3];
 const raakt=(a,b)=>a[0]<rechts(b)&&rechts(a)>b[0]&&a[1]<onder(b)&&onder(a)>b[1];
 const groter=([x,y,w,h],d)=>[x-d,y-d,w+2*d,h+2*d];
 const uniek=waarden=>[...new Set(waarden)].sort((a,b)=>a-b);
 function ruimte(m,skip=-1,grond=false){
  const W=mm(m.w),H=mm(m.h),X=mm(m.x??0),Y=mm(m.y??0);
  const dak=grond?0:mm(m.roof??0),luifel=mm(m.wing??0);
  const blokken=(m.locked??[]).map(r=>r.map(mm));
  if(X&&Y)blokken.push([W-X,0,X,Y]);
  m.zones.forEach((zone,i)=>{
   if(i===skip)return;
   const r=zone.slice(1,5).map(mm);
   if(actief(r))blokken.push(i===4?groter(r,dak):r);
  });
  const d=skip===4?dak:0;
  return {W,H,d,minB:100+(skip===4?luifel:0),blokken};
 }
 function valid(m){
  if(!m||!Array.isArray(m.zones)||!Array.isArray(m.locked??[]))return false;
  const maat=n=>Number.isFinite(n)&&n>=0&&Math.abs(mm(n)-n*1000)<1e-5;
  if(![m.w,m.h,m.x??0,m.y??0,m.roof??0,m.wing??0].every(maat)||
     m.w<=0||m.h<=0||m.x>=m.w||m.y>=m.h)return false;
  const ok=r=>Array.isArray(r)&&r.length===4&&r.every(maat);
  if(!m.zones.every(z=>Array.isArray(z)&&ok(z.slice(1,5)))||
     !(m.locked??[]).every(r=>ok(r)&&actief(r)))return false;
  const huis=m.zones[4];
  if(huis&&huis[3]&&huis[4]&&mm(huis[3])<=mm(m.wing??0))return false;
  const {W,H,blokken}=ruimte(m);
  return blokken.every((r,i)=>r[0]>=0&&r[1]>=0&&rechts(r)<=W&&onder(r)<=H&&
   !blokken.some((b,j)=>j<i&&raakt(r,b)));
 }
 // Alle vrije verticale intervallen voor een vaste horizontale strook.
 function gaten({H,blokken},links,rechtsGrens){
  const rijen=blokken.filter(b=>b[0]<rechtsGrens&&rechts(b)>links).sort((a,b)=>a[1]-b[1]);
  const vrij=[];
  let y=0;
  for(const b of rijen){
   if(b[1]>y)vrij.push([y,b[1]]);
   y=Math.max(y,onder(b));
  }
  if(y<H)vrij.push([y,H]);
  return vrij;
 }
 function fit(m,i,doel,mode='move'){
  const oud=m.zones[i].slice(1,5);
  if(!actief(oud)||!doel.every(Number.isFinite)||doel.length!==4)return oud;
  const tuin=ruimte(m,i),{W,H,d,minB,blokken}=tuin;
  // Spiegel de hele tuin voor de boven- en linkergrepen, inclusief L-hoek en vaste vakken.
  // De gewenste breedte en diepte bepalen de nieuwe rand. De overkant blijft liggen.
  const west=mode.includes('w'),noord=mode.includes('n');
  const spiegel=([x,y,w,h])=>[west?W-x-w:x,noord?H-y-h:y,w,h];
  if(west||noord){
   mode=mode.replace('w','e').replace('n','s');
   for(let j=0;j<blokken.length;j++)blokken[j]=spiegel(blokken[j]);
  }
  const [x,y,w,h]=spiegel(oud.map(mm)),[tx,ty,tw,th]=doel.map(mm);
  let best=oud,afstand=Infinity;
  function kies(r,kosten){
   if(kosten<afstand){best=meters(spiegel(r));afstand=kosten}
  }
  if(mode==='move'){
   const bw=w+2*d,bh=h+2*d;
   // Dichtstbijzijnde punt ligt op de gevraagde x of tegen een van de randen.
   const xs=uniek([binnen(tx-d,0,W-bw),0,W-bw,...blokken.flatMap(b=>[b[0]-bw,rechts(b)])]);
   for(const a of xs){
    if(a<0||a+bw>W||(a+d-tx)**2>afstand)continue;
    for(const [van,tot] of gaten(tuin,a,a+bw)){
     if(tot-van<bh)continue;
     const b=binnen(ty-d,van,tot-bh);
     kies([a+d,b+d,w,h],(a+d-tx)**2+(b+d-ty)**2);
    }
   }
  }else if(['se','e','s'].includes(mode)){
   const maxB=mode==='s'?w:binnen(tw,Math.min(minB,w),W-x-d);
   const maxD=mode==='e'?h:binnen(th,Math.min(100,h),H-y-d);
   const breedtes=mode==='s'?[w]:uniek([maxB,...blokken.map(b=>b[0]-x-d)]);
   for(const breedte of breedtes){
    if(breedte<Math.min(minB,w)||breedte>maxB)continue;
    let diepte=maxD;
    for(const b of blokken){
     if(b[0]<x+breedte+d&&rechts(b)>x-d&&onder(b)>y-d)diepte=Math.min(diepte,b[1]-y-d);
    }
    if(diepte<Math.min(100,h)||(mode==='e'&&diepte<h))continue;
    kies([x,y,breedte,diepte],(breedte-tw)**2+(diepte-th)**2);
   }
  }
  return best;
 }
 // Met een aangewezen plek moet het nieuwe vak die plek bevatten.
 // extra=true laat een bestaand vak van deze soort staan als obstakel.
 function add(m,i,plek=null,extra=false){
  if(!m.zones[i]||(!extra&&actief(m.zones[i].slice(1,5))))return null;
  if(plek&&(!Array.isArray(plek)||plek.length!==2||!plek.every(Number.isFinite)))return null;
  const [px,py]=plek?plek.map(mm):[0,0];
  const tuin=ruimte(m,i),{W,H,d,minB,blokken}=tuin;
  const bestaand=m.zones[i].slice(1,5).map(mm);
  if(extra&&actief(bestaand))blokken.push(groter(bestaand,d));
  const [breed,diep]=[[3500,2500],[1000,4000],[3000,3000],[900,3000],[2500,2000]][i];
  const B=Math.max(minB,breed),D=diep;
  let best=null,score=-1,afstand=Infinity;
  // Zoek ook over aansluitende restvakken heen. Voorkeur voor terras aan de gevel.
  for(const links of uniek([0,...blokken.map(rechts)])){
   for(const rand of uniek([W,...blokken.map(b=>b[0])])){
    const w=Math.min(B,rand-links-2*d);
    if(w<minB||plek&&(px<links+d||px>rand-d))continue;
    for(const [van,tot] of gaten(tuin,links,rand)){
     const h=Math.min(D,tot-van-2*d);
     if(h<100||plek&&(py<van+d||py>tot-d))continue;
     const waarde=w*h;
     const x=plek?binnen(px-Math.round(w/2),links+d,rand-w-d):links+d;
     const y=plek?binnen(py-Math.round(h/2),van+d,tot-h-d):i===0?tot-h-d:van+d;
     const kosten=plek?(x+w/2-px)**2+(y+h/2-py)**2:i===0?-y-h:0;
     if(waarde>score||(waarde===score&&kosten<afstand)){
      best=[x,y,w,h];score=waarde;afstand=kosten;
     }
    }
   }
  }
  return best&&meters(best);
 }
 function vrijeStroken(tuin){
  const {W,blokken}=tuin;
  const xs=uniek([0,W,...blokken.flatMap(b=>[b[0],rechts(b)])]);
  const vrij=[];
  for(let n=1;n<xs.length;n++){
   const a=xs[n-1],b=xs[n];
   for(const [van,tot] of gaten(tuin,a,b)){
    const buur=vrij.find(r=>rechts(r)===a&&r[1]===van&&onder(r)===tot);
    if(buur)buur[2]+=b-a;
    else vrij.push([a,van,b-a,tot-van]);
   }
  }
  return vrij.map(meters);
 }
 // Grond onder het dak telt als onbebouwde grond, maar is geen plaatsbare ruimte.
 const open=m=>vrijeStroken(ruimte(m,-1,true));
 const available=m=>vrijeStroken(ruimte(m));
 return {fit,add,open,available,valid};
})();

// Einde tuinmodel
let basisRuimte={}
function leesRuimte(raw){
 const maten={}
 for(const id of ['terras','pad','gazon','border','schuur']){
  const n=raw?.[id]
  if(Number.isFinite(n)&&n>0&&n<=100)maten[id]=n
 }
 return maten
}
// Begin gezamenlijke tuin
// Coördinaten in meters, gemeten vanaf de linker achterhoek.
// Bij een vrije indeling zijn breedtes en posities onafhankelijk van de buurvakken.
let ligging=null
function leesLigging(data){
 if(!Array.isArray(data)||data.length!==5||!data.every(r=>Array.isArray(r)&&r.length===4&&r.every(n=>Number.isFinite(n)&&n>=0&&n<=100)))return null
 return data.map(r=>r.slice())
}
function ingedeeldPlan(v,r,eigen){
 const {breed:w,diep:h,achter:e,terras:a,pad:b,border:c,schuur:d}=v
 const x=v.vorm==='hoek'?v.hoekX:0,y=v.vorm==='hoek'?v.hoekY:0
 const wing=d?v.luifel||0:0,roof=d?v.dak||0:0
 const l=v.gazon??r[2][3],g=r[2][2],p=r[1][3],band=r[3][3]
 const hx=v.huisX??r[4][0],hy=v.huisY??r[4][1],hd=v.huisD??r[4][3],foot=fix(d+wing)
 const tx=v.terrasLinks??0,ty=fix(h-a-(v.terrasAfstand||0))
 const zones=[
  ['Terras',tx,ty,v.terrasBreedte??w,a,'#e0dcd1'],
  ['Pad',r[1][0],r[1][1],b,p,'url(#steen)'],
  ['Gras',r[2][0],fix(r[2][1]+r[2][3]-l),g,l,'url(#gras)'],
  ['Planten',fix(r[3][0]+r[3][2]-c),r[3][1],c,band,'url(#bloem)'],
  ['Tuinhuis',hx,hy,foot,hd,'#608171']
 ]
 for(const z of zones)if(!z[3]||!z[4])z.splice(1,4,0,0,0,0)
 const total=fix(w*h-x*y),rest=fix(total-somM2(zones.map(z=>z.slice(1,5))))
 const m={w,h,a,b,c,d,e,x,y,p,l,g,band,total,rest,zones,hx,hy,hd,foot,wing,roof,ingedeeld:true}
 if(!VrijModel.valid({...m,locked:eigen.map(v=>v.rect)})){
  const key=drag?.id||document.activeElement?.id
  const id=({maatvak:parts[picked]?.[2],maatvak_breedte:'terrasBreedte'})[key]||key
  stop(form.elements[id]?.name||'breed','Deze maat past niet. Houd alle onderdelen binnen de tuin en laat ze elkaar niet overlappen.')
 }
 return toonPlan(m)
}

// Einde gezamenlijke tuin
function plan(v,ruimte={},r=null,eigen=[]){
 if(r)return ingedeeldPlan(v,r,eigen)
 const {breed:w,diep:h,terras:a,pad:b,border:c,schuur:d,achter:e,hoekX:q,hoekY:z}=v;
 const tw=a>0?(v.terrasBreedte??w):w;
 if(!Number.isFinite(tw)||tw<.1||tw>w+1e-9)stop('terrasBreedte','Kies een terrasbreedte tussen 0,1 en '+m(w)+'. Laat het veld leeg voor de hele gevel.');
 const tx=a>0?v.terrasLinks??0:0, af=a>0?v.terrasAfstand??0:0;
 if(!Number.isFinite(tx)||tx<0||tx+tw>w+1e-9)stop('terrasLinks','Je terras is '+m(tw)+' breed. Houd links maximaal '+m(w-tw)+' vrij of maak het terras smaller.');
 if(!Number.isFinite(af)||af<0||af+a+e>h+1e-9&&af>0)stop('terrasAfstand','Met deze diepte past je terras niet op deze plek. Schuif het naar de gevel of maak het minder diep.');
 const cut=v.vorm==='hoek',x=cut?q:0,y=cut?z:0;
 if(cut&&(x>=w||y>=h))stop(x>=w?'hoekX':'hoekY','De uitsparing moet smaller en minder diep zijn dan de tuin.');
 if(a+e>h+1e-9)stop(a>h?'terras':'achter','Terras en achterstrook vragen samen '+m(a+e)+'. Je tuin is '+m(h)+' diep. Je komt '+m(a+e-h)+' tekort.');
 if(y>e)stop('hoekY','De uitsparing past alleen in de achterstrook. Maak die strook minstens '+m(y)+' diep. Er ontbreekt '+m(y-e)+'.');
 if(oprit&&b+c>w+1e-9)stop('pad','Er is '+m(w-c)+' ruimte voor de oprit. Maak de oprit smaller of pas de voortuin en de plantenstrook aan.');
 if(b+c>w+1e-9)stop(b>w?'pad':'border','Pad en planten zijn samen '+m(b+c)+' breed. Er is maar '+m(w)+' beschikbaar. Je komt '+m(b+c-w)+' tekort.');
 if(b+x>w+1e-9)stop('pad','Pad en uitsparing zijn samen '+m(b+x)+' breed. Beschikbaar: '+m(w)+'. Je komt '+m(b+x-w)+' tekort.');
 if(d&&!(v.huisD??e))stop('achter','Geef het tuinhuis een diepte of zet de breedte op nul.');
 const leegVoor=a?0:Math.min(ruimte.terras||0,Math.max(0,fix(h-e-(v.gazon||0))))
 const voor=fix(af+leegVoor)
 const links=b||Math.min(ruimte.pad||0,fix(w-c))
 const rechts=c||Math.min(ruimte.border||0,fix(w-links))
 const band=fix(h-a-voor-e),l=v.gazon??band,g=fix(w-links-rechts),einde=fix(h-a-voor),p=oprit&&b?v.opritLengte:einde;
 if(oprit&&b&&p>einde+1e-9)stop('opritLengte','Je oprit kan hier maximaal '+m(einde)+' lang zijn. Verkort de oprit of pas de diepte van de voortuin aan.');
 const beginPad=fix(einde-p);
 if(l>band)stop('gazon','Tussen het terras en de achterstrook past maximaal '+m(band)+' gras. Je komt '+m(l-band)+' tekort.');
 if(v.gazon>0&&!g)stop('gazon','Naast pad en planten blijft geen breedte over voor het gras.');
 const hx=v.huisX??links,hy=v.huisY??0,hd=v.huisD??e,roof=d?v.dak||0:0,wing=d?v.luifel||0:0,foot=fix(d+wing);
 const total=w*h-x*y,rest=fix(total-tw*a-b*p-l*g-c*band-foot*hd);
 const zones=[['Terras',tx,einde,tw,a,'#e0dcd1'],[oprit?'Oprit':'Pad',0,beginPad,b,p,'url(#steen)'],['Gras',links,einde-l,g,l,'url(#gras)'],['Planten',w-c,e,c,band,'url(#bloem)'],['Tuinhuis',hx,hy,foot,hd,'#608171']];
 if(d)checkFit({w,h,x,y,zones},hx,hy,foot,hd,roof,'schuur');
 const occupied=zones.reduce((s,[_,X,Y,W,H])=>s+W*H,0);
 if(occupied>total+1e-8||rest<0)stop('breed','De vlakken nemen meer ruimte in dan je tuin.');
 return toonPlan({w,h,a,b,c,d,e,x,y,p,l,g,band,total,rest,zones,hx,hy,hd,foot,wing,roof})
}
function toonPlan(geo){
 const {w,h,a,b,c,d,e,x,y,p,l,g,band,total,rest,zones,hx,hy,hd,foot,wing,roof}=geo,cut=!!x,occupied=fix(total-rest)
 const sc=Math.min(346/w,317/h),W=w*sc,H=h*sc,X=(442-W)/2+7,Y=(317-H)/2+38;
 let draw=dim(X,Y-7,W,m(w))+dim(X-10,Y+H,H,m(h),true);
 draw+='<g transform="translate('+X+' '+Y+')">';
 const edge='M0 0H'+(W-x*sc)+'V'+(y*sc)+'H'+W+'V'+H+'H0Z';
 draw+='<path d="'+edge+'" fill="#fffdf3"/>';
 zones.forEach(([n,xx,yy,ww,hh,col],i)=>{
  let A=xx*sc,B=yy*sc,C=ww*sc,D=hh*sc;
  if(C<0.01||D<0.01)return;
  draw+=oprit&&i===1?ritDek('rit-print',sc,A,B,C,D):box(A,B,C,D,col,'stroke="#405d46"');
  if(i===0&&C>82&&D>48){
   draw+='<g transform="translate('+A+' 0)">';
   for(let j=25;j<C;j+=25)draw+=path('M'+j+' '+B+'v'+D,'#c7c2b9');
   for(let j=25;j<D;j+=25)draw+=path('M0 '+(B+j)+'h'+C,'#c7c2b9');
   if(C>133&&D>65)draw+='<g transform="translate('+(C*.26)+' '+(B+D/2)+')" stroke="#724f30">'+box(-15,-18,30,36,'url(#plank)','rx="4"')+[-1,1].map(s=>box(23*s-5,-8,10,16,'#fcf1d5','rx="3"')).join('')+'</g>'
   draw+='</g>';
  }
  if(i===4)draw+='<g transform="translate(0 '+B+')">'+path('M'+A+' 0l'+C/2+' '+D*.26+'V'+D*.74+'L'+A+' '+D+'M'+(A+C)+' 0l-'+C/2+' '+D*.26+'M'+(A+C)+' '+D+'l-'+C/2+' -'+D*.26,'#244736','stroke-width="2"')+'</g>';
  if(C>=27&&D>=27)draw+=tag(A+C/2,B+D/2,i+1)
 });
 if(oprit&&b>=1.5)draw+=box(0,zones[1][2]*sc-6,b*sc,6,'#858a80')
 draw+=path(edge,'#193d2d','stroke-width="2"')+'</g>'+t(X+W/2,Y+H+24,oprit?'Straat':'Woning',15);
 const rows=zones.map(([n,xx,yy,ww,hh],i)=>[(i+1)+'. '+n+' · '+fmt(ww)+' × '+m(hh),area(ww*hh)]).filter((_,i)=>!oprit||zones[i][3]*zones[i][4]);
 rows.push([(oprit?'Voortuin':'Tuin')+(cut?' na aftrek van '+area(x*y):''),area(total)],['Ingedeeld',area(occupied)],['Vrije ruimte',area(rest)]);
 return {geo,main:area(rest)+' vrij',diagram:svg(390,draw,oprit?'Oprit met de straat onderaan.':'Bovenaanzicht met woning onderaan. De nummers horen bij de maten in de lijst.'),rows,
 notes:oprit?['Meet vanaf de straat tot het einde van je oprit. De garage is ter illustratie.']:['Meet ook de looproute, draairuimte van de poort en eventuele obstakels buiten de schets.','Achterzijde tot aan de eventuele uitsparing: '+m(w-x)+'.'],
 routes:{huis:d?{omgeving:'plan',breed:d,diep:hd,links:hx,boven:hy,luifel:wing,dak:roof}:null,zand:p>=.01&&b>=.01?{lengte:p,breed:b}:null,gras:l>=.01&&g>=.01?{lengte:l,breed:g}:null,hek:fix(w-x)>=.01?{lijn:fix((w-x)*100)}:null}}
}
function sand(v){
 const {lengte:l,breed:w,start:a,eind:end,reserve:r}=v;
 const b=v.verloop==='ja'?end:a;
 if(a+b===0)stop('start','Geef een laagdikte groter dan nul op aan ten minste één kant.');
 const depth=(a+b)/2,net=fix(l*w*depth*10),need=fix(net*(1+r/100)),loose=v.levering==='los',pack=loose?v.stap*1000:v.inhoud;
 const n=whole(need/pack),litres=fix(n*pack),order=loose?m3(litres):n+' × '+fmt(pack)+' l';
 const k=108/Math.max(a,b),ya=167-k*a,yb=167-k*b;
 const draw=dim(75,34,292,m(l))+'<path d="M75 '+ya+'L367 '+yb+'V167H75Z" fill="url(#zand)" stroke="#936536"/>'+box(75,167,292,9,'#846446')+t(37,114,cm(a),14)+t(404,114,cm(b),14)+t(221,201,'Breedte '+m(w)+' · hoogte uitvergroot',15);
 return {geo:{l,w,a,b,net,need,n,pack,litres,loose},main:order,diagram:svg(216,draw,'Doorsnede zand van '+cm(a)+' naar '+cm(b)),rows:[
 ['Oppervlakte · '+fmt(l)+' × '+m(w),area(l*w)],['Dikte · ('+fmt(a)+' + '+fmt(b)+') ÷ 2',cm(depth)],['Netto zand',m3(net)+' ('+fmt(net)+' l)'],['Extra · '+fmt(r)+'%',fmt(need-net)+' l'],['Nodig vóór afronden',fmt(need)+' l'],['Bestellen per '+(loose?m3(pack):fmt(pack)+' l'),order],['Over na toeslag',fmt(litres-need)+' l'],...costs(v,loose?litres/1000:n,loose?'m³':'verpakking')],
 notes:['Controleer zandsoort, verdichtingstoeslag, levervolume, minimale afname en losplek. Geen gewicht berekend.']}
}
function m3(litres){return fmt(litres/1000,7)+' m³'}
function grass(v){
 const {lengte:l,breed:w,rolbreed:B,rollang:L,reserve:r}=v;
 function way(a,b){
  const lanes=whole(b*100/B),len=fix(lanes*a),net=fix(a*b),cut=fix(len*B/100),need=fix(cut*(1+r/100)),unit=B*L/10000,n=whole(need/unit);
  return {a,b,lanes,len,net,cut,need,unit,n}
 }
 const along=v.richting==='lang',s=along?way(l,w):way(w,l),other=along?way(w,l):way(l,w);
 const {a,b,lanes,len,net,cut,need,unit,n}=s;
 const scale=Math.min(338/b,195/a),W=b*scale,H=a*scale,X=(442-W)/2+7,Y=41+Math.max(0,90-H)/2;
 let draw=dim(X,Y-11,W,m(b))+dim(X-10,Y+H,H,m(a),true)+box(X,Y,W,H,'url(#gras)','stroke="#294f32"');
 if(lanes<=64)for(let i=0;i<lanes;i++){
  const start=i*B*scale/100,wi=Math.min(W-start,B*scale/100);
  if(i%2)draw+=box(X+start,Y,wi,H,'#618a4a40');
  draw+=path('M'+(X+start)+' '+Y+'v'+H,'#4e743e');
  if(a*100/L<30)for(let h=L*(i%2?.5:1);h<a*100;h+=L)draw+=path('M'+(X+start)+' '+(Y+h*scale/100)+'h'+wi,'#426335','stroke-dasharray="3 3"')
 }
 draw+=t(221,Math.max(Y+H,134)+25,lanes+' banen van '+m(a)+(lanes>64?' · vereenvoudigd':''),16);
 return {geo:{...s,other,B,L,along},main:n+(n===1?' rol':' rollen'),diagram:svg(Math.max(Y+H,134)+40,draw,'Bovenaanzicht met '+lanes+' banen. Naden als voorbeeld.'),rows:[
 ['Gras · '+fmt(l)+' × '+m(w),area(net)],['Per rol · '+fmt(B)+' × '+cm(L),area(unit)],['Richting',along?'In de lengte':'In de breedte'],['Banen · '+fmt(b*100)+' ÷ '+fmt(B),lanes+' × '+m(a)],['Breedte laatste baan',cm(b*100-(lanes-1)*B)],['Volle baanbreedtes',area(cut)+' ('+m(len)+' lang)'],['Snijstrook',area(cut-net)],['Extra · '+fmt(r)+'%',area(need-cut)],['Nodig vóór afronden',area(need)],['Hele rollen',n+' ('+area(n*unit)+')'],['Over na snijden en reserve',area(n*unit-need)],['Dwars op deze richting',other.lanes+' banen, '+other.n+' rollen'+(n===other.n?' · evenveel':'')],...costs(v,n,'rol')],
 notes:['Plan verspringende naden en hergebruik van stukken op volle breedte. Controleer rolmaat, afname per rol en leverdag. De smalle snijstrook telt niet opnieuw mee.']}
}

// Links en rechts delen elk één paal met de poort. De eerste paal zonder poort is ook al gereserveerd.
function fence(v){
 const {lijn:l,paal:p,paneel:b,ruimte:s,minimum:min}=v,gate=v.poort==='ja',q=gate?v.opening:0;
 const rest=fix(l-q-(gate?2:1)*p),pos=gate?v.positie??0:0;
 if(rest<0)stop('lijn','Voor de '+(gate?'poort met beide palen':'eerste paal')+' ontbreekt '+cm(-rest)+'.');
 if(pos>rest)stop('positie','De rechter poortpaal valt '+cm(pos-rest)+' buiten de schutting. Schuif de poort naar links.');
 if(min>b)stop('minimum','De minimale pasmaat is '+cm(min-b)+' groter dan een heel scherm.');
 const step=p+s+b;
 function side(len,label){
  const n=whole(len/step),wood=fix(len-n*(p+s)),last=n?fix(wood-(n-1)*b):0;
  const even=v.verdeling==='paar'&&n>1&&last<b,cut=even?fix((last+b)/2):last;
  const count=even?2:last<b&&n?1:0;
  if((n&&(cut<=0||cut<min))||(!gate&&!n)){
   const deficit=fix((Math.max(min,.001)-cut)*(even?2:1)+(!n?p+s:0));
   const hint=gate?' Schuif de poort of zet hem tegen een uiteinde.':' Pas de totale lengte aan.';
   stop(gate?'positie':cut>0?'minimum':'lijn',label+' '+(cut>0?'Het pasdeel wordt '+cm(cut)+'.':'Er past geen scherm meer naast de paal en het beslag.')+' Er ontbreekt '+cm(deficit)+' voor deze verdeling.'+(!even&&n>1&&(last+b)/2>=min&&last+b>0?' Probeer twee gelijke pasdelen.':hint))
  }
  return {len,label,n,wood,last,even,cut,count}
 }
 const sides=gate?[side(pos,'Links van de poort.'),side(fix(rest-pos),'Rechts van de poort.')]:[side(rest,'Zonder poort.')];
 const sum=key=>fix(sides.reduce((acc,z)=>acc+z[key],0));
 const n=sum('n'),wood=sum('wood'),count=sum('count'),posts=n+(gate?2:1);
 const {last,even,cut}=sides.find(z=>z.count)||sides.find(z=>z.n)||sides[0];
 const cuts=sides.filter(z=>z.count).map(z=>z.count+' × '+cm(z.cut)).join(' + ')||'Geen';
 // Dezelfde maatketting voor de werkbank, het meetvoorbeeld en de afdruk.
 let at=0;const items=[];
 function add(type,size){items.push({type,size,at});at=fix(at+size)}
 add(1,p);
 sides.forEach((z,i)=>{
  if(i){add(0,q);add(1,p)}
  if(z.n>70){add(5,z.len);return}
  for(let j=0;j<z.n;j++){
   const saw=z.count&&(j===z.n-1||z.even&&!j);
   add(3,s/2);add(saw?4:2,saw?z.cut:b);add(3,s/2);add(1,p)
  }
 });
 const geo={l,p,b,s,q,gate,n,posts,wood,last,even,cut,count,pos,cuts,sides,items};
 const info=gate?sides.map(z=>[z.label+' '+cm(z.len),z.n?z.n+(z.n===1?' scherm':' schermen')+' ('+cm(z.wood)+'), '+z.n+(z.n===1?' extra paal':' extra palen')+' ('+cm(z.n*p)+'), '+cm(z.n*s)+' beslag'+(z.count?', op maat '+z.count+' × '+cm(z.cut):''):'Geen scherm of extra paal']):[];
 const main=n+(n===1?' scherm':' schermen')+' en '+posts+' palen';
 let draw=dim(23,31,396,cm(l));
 for(const {type,size,at} of items){
  const x=23+396*at/l,w=396*size/l;
  if(type===3)continue;
  draw+=box(x,type===1?46:55,w,type===1?110:94,['#77947b','#62462e','url(#plank)','','#efbc7c','url(#plank)'][type],'stroke="#775637"');
  if(type===0)draw+=path('M'+x+' 149l'+w+' -94');
  if(w>fmt(size).length*9+10&&type!==5)draw+=t(x+w/2,108,fmt(size),14)
 }
 draw+=t(221,183,main,16);
 return {geo,main,diagram:svg(198,draw,'Vooraanzicht in cm met '+main),rows:[
 ['Buitenmaat',cm(l)],...(gate?[['Tot buitenkant linker poortpaal',cm(pos)],['Poortopening incl. speling',cm(q)],['Twee poortpalen',cm(2*p)]]:[]),
 ['Te verdelen na vaste palen en poort',cm(rest)],['Per vol vak incl. nieuwe paal',cm(step)],...info,
 ['Palen · '+posts+' × '+cm(p),cm(posts*p)],['Beslagruimte · '+n+' × '+cm(s),cm(n*s)],['Netto schermbreedte',cm(wood)],['Hele schermen zonder zagen',n-count],['Pasdelen',cuts],['Afkorting totaal',cm(n*b-wood)],['Te bestellen',n+' × '+cm(b)+', '+posts+' palen'+(gate?', 1 poort':'')],...costs(v,1,'materiaalpakket')],
 notes:['Een scherm is één compleet schuttingdeel. Controleer paaldoorsnede, bevestigingssets en zaagbaarheid. Geen extra reservescherm gerekend.'+(gate?' De twee poortpalen zijn al meegeteld. Controleer de poortset en draairichting.':'')]};
}

// Eén lokaal vel met zes transparante aquarellen. Elk motief houdt zijn eigen verhouding.
const crops=[[0,0,500,500],[512,0,500,500],[1024,0,505,500],[0,512,466,503],[472,512,506,506],[1024,512,506,506]];
const art=(index,x,y,size)=>{
 const [a,b,w,h]=crops[index];
 return `<svg x="${x-size/2}" y="${y-size/2}" width="${size}" height="${size}" viewBox="${a} ${b} ${w} ${h}" overflow="hidden" aria-hidden="true"><use href="#tuinverf"/></svg>`
};
function materials(){
 const defs=$(kind==='plan'?'#erf defs':'#detailtekening defs');
 const grad=(id,c)=>'<linearGradient id="'+id+'" x2="32%" y2="100%">'+c.map((x,i)=>'<stop offset="'+i/(c.length-1)+'" stop-color="'+x+'"/>').join('')+'</linearGradient>';
 const pat=(id,w,h,b)=>`<pattern id="${id}" patternUnits="userSpaceOnUse" width="${w}" height="${h}">${b}</pattern>`;
 let seed=127;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 // Kleine, herhaalbare pigmentstreken. Geen variatie bij het opnieuw tekenen.
 let d='<image id="tuinverf" href="/assets/images/tuindetails-v3.webp" width="1536" height="1024"/>'+
 grad('weide',['#7b9646','#b6c959','#a9be53','#70913b'])+grad('leem',['#b7a378','#edddba','#e3cda9'])+
 grad('zon',['#fff2bf','#fff2bf','#513217'])+grad('duin',['#ffe3a2','#dfab60','#bf8645'])+
 grad('staander',['#ba8043','#9e6237','#66381d'])+grad('klei',['#e8a579','#b96941','#854226'])+
 grad('kastanje',['#fdca82','#cd9054','#936338'])+grad('ruit',['#a1c9ba','#395c50','#f3bf66'])+
 '<radialGradient id="waas"><stop stop-color="#453017" stop-opacity=".5"/><stop offset="1" stop-color="#493526" stop-opacity="0"/></radialGradient>';
 let specks='',blades='',dust='';
 for(let i=0;i<140;i++){
  const x=Math.floor(60*rand()),y=Math.floor(60*rand());
  specks+=`M${x} ${y}l${i%5+1} -1`;
  blades+=`M${x} ${y}l${i%3-1} -${i%3+1}`;
  if(i<65)dust+=`M${x} ${y}l1 .2`
 }
 d+=pat('nerf',60,60,path(specks,'#502f14','opacity=".16" stroke-width=".75"')+path(dust,'#fffada','opacity=".6" stroke-width="1.5"'));
 d+=pat('spriet',60,60,path(blades,'#3b5b13','opacity=".24" stroke-width=".78"')+path(specks,'#f8f6a8','opacity=".25" stroke-width=".85"'));
 let bricks=box(0,0,60,60,'#715440');
 const colors=['#c17650','#c98759','#b9633e','#d28a5e','#b56b4f','#dd9b71','#ba7b60','#aa6549'];
 for(let i=0;i<5;i++)for(let j=0;j<5;j++)for(let m=0;m<2;m++){
  const X=i*12,Y=j*12,horiz=(i+j)%2===0;
  let x=X+(horiz?0:m*6),y=Y+(horiz?m*6:0);
  bricks+=box(x+.28,y+.28,(horiz?12:6)-.56,(horiz?6:12)-.56,colors[Math.floor(rand()*8)],'rx=".7"')+path('M'+(x+.6)+' '+(y+1)+'h'+(horiz?10:4),'#ffc590','stroke-width=".8" opacity=".8"')
 }
 d+=pat('waaltjes',60,60,bricks+box(0,0,60,60,'url(#nerf)'));
 let tile='';
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
  const x=i*33,y=j*33;
  tile+=box(x,y,33,33,['#c7b598','#dac7a4','#dcccb4','#d4c3a9'][Math.floor(rand()*4)],'stroke="#948163" stroke-width="1"')+path(`M${x+.8} ${y+32}v-31h31`,'#fff7dd','stroke-width="1.5"')
 }
 d+=pat('steenplaat',99,99,tile+box(0,0,99,99,'url(#nerf)'));
 let planks='';
 for(let i=0;i<6;i++)planks+=box(i*8,0,8,90,['#bf824e','#cd9159','#d59e69','#ad7445','#c38753','#dda365'][i],'stroke="#6b4225" stroke-width=".9"')+
 path(`M${i*8+1} 0v90`,'#efbd82')+path(`M${i*8+4} 0q3 19 0 42t2 48`,'#83411e','stroke-width=".7" opacity=".55"');
 d+=pat('rabat',48,90,planks);
 d+=pat('pannen',10,12,box(0,0,10,12,'url(#klei)')+path('M0 10Q3 12 5 10T10 10M0 0V10','#763c23','stroke-width="1.3"')+path('M3 0L3 10','#f5b475','stroke-width="1.8"'));
 d+=pat('gevel',44,8,box(0,0,44,8,'#315942')+path('M0 1H44','#759473')+path('M0 7H44','#183b31','stroke-width="2"'));
 d+=pat('zandkorrel',60,60,box(0,0,60,60,'url(#nerf)')+path(dust,'#8e571e','stroke-width="1.15" opacity=".55"'));
 d+=pat('split6',22,18,box(0,0,22,18,'#c7c2b5')+'<ellipse cx="5" cy="4" rx="4" ry="3" fill="#8b8b7c"/><ellipse cx="12" cy="12" rx="5" ry="4" fill="#aaa191"/><circle cx="18" cy="4" r="3" fill="#e6e1d3"/>');
 defs.insertAdjacentHTML('beforeend',d)
}
materials();
const wash=(x,y,w,h)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="url(#waas)" pointer-events="none"/>`;
function timber(x,y,w,h,door=false){
 let s=box(x,y,w,h,door?'url(#gevel)':'url(#rabat)','stroke="#5c4027" stroke-width="1.1"');
 if(w<6)return s;
 if(door)s+=path(`M${x+2} ${y+h-6}l${w-4} -${h-12}`,'#acb893','stroke-width="4"');
 for(const dy of [3,h-9]){
  s+=box(x,y+dy,w,5,door?'#366149':'url(#kastanje)','stroke="#69462c" stroke-width="1"')+path(`M${x} ${y+dy}h${w}`,'#f5d399','stroke-width="1"');
  if(door)s+=box(x,y+dy,Math.min(w/2,18),4,'#352e24')
 }
 if(door)s+=box(x+w-6,y+h*.54,4,7,'#ebac55','stroke="#422c19"');
 return s
}
function cottage(D,E,k){
 const h=Math.min(k*1.52,D*1.18,E*1.2,104),r=Math.min(D*.29,k*.53);
 if(D<8||E<5)return '';
 const rim='stroke="#563a24" stroke-width="1.2"';
 // De zijgevel, kopgevel en beide dakhellingen delen hun nok en goot.
 const face=(x,y)=>[x+.67*y,-.24*x+.46*y];
 const [a,b]=face(0,E),[c,d]=face(D,E);
 let s=`<g transform="translate(${a} ${b}) matrix(1 -.24 0 1 0 0)">`;
 s+=box(0,-h,D,h,'url(#gevel)',rim)+`<path d="M0 -${h}l${D/2} -${r}L${D} -${h}Z" fill="#264936"/>`;
 for(const x of [0,D-4])s+=box(x,-h,4,h,'#efd7a7');
 const fw=Math.min(D*.39,h*.58);
 s+=box(D*.10,-h*.9,fw,h*.9,'url(#rabat)','stroke="#f3deb1" stroke-width="3"')+box(D*.10+fw*.16,-h*.78,fw*.68,h*.34,'url(#ruit)','stroke="#fff1d2" stroke-width="2"')+box(D*.1+fw*.8,-h*.38,fw*.14,3,'#291e12');
 const wx=D*.59,ww=D*.29;
 s+=box(wx,-h*.77,ww,h*.42,'url(#ruit)','stroke="#f8eaca" stroke-width="3"')+path(`M${wx} -${h*.56}h${ww}M${wx+ww/2} -${h*.77}v${h*.42}`,'#f5e1b4','stroke-width="2"')+box(wx-3,-h*.35,ww+6,3,'#d4a36a');
 s+='</g>'+ `<g transform="matrix(-.67 -.46 0 1 ${a} ${b})">`+box(0,-h,E,h,'url(#gevel)',rim)+box(0,-h,E,h,'#142d27','opacity=".36"')+box(E-3,-h,3,h,'#c8af85')+'</g>';
 for(const sign of [-1,1]){

  s+=`<g transform="matrix(${sign} ${sign*-.24+2*r/D} -.67 -.46 ${a+D/2} ${b-.12*D-h-r})">`+
   box(0,-3,D*.53,E+6,'url(#pannen)',rim)+box(0,-3,D*.53,E+6,sign>0?'#57290f':'#ffb544','opacity=".18"')+box(0,-5,D*.54,5,'#fbebc4',rim)+'</g>'
 }
 return s+path(`M${a+D/2-2} ${b-.12*D-h-r}l${4-E*.67} -${E*.46+2}`,'#a24e2d','stroke-width="4"')
}

// Dezelfde meters en vakken als in de matenlijst, op een schuin tekenvlak.
const parts={pad:['Pad','Breedte pad','pad'],gazon:['Gras','Lengte gras','gazon'],hek:['Schutting en poort','Tuinbreedte','breed'],terras:['Terras','Diepte terras','terras'],border:['Planten','Breedte plantenstrook','border'],schuur:['Tuinhuis','Breedte huisje','schuur'],vrij:['Vrije ruimte','Achterstrook','achter']};
let verdeling='laatste';
let picked='pad',beforePad=null,turn='lang',lastGeo,frame,fadeTimer,marked=false;
const precision=(x,min=0)=>x.toLocaleString('nl-NL',{minimumFractionDigits:min,maximumFractionDigits:3});
const sizeOf=(z)=>area(z[3]*z[4]);
const gardenSand=(g)=>sand({lengte:g.p,breed:g.b,start:12,reserve:10,levering:'pak',inhoud:500,prijs:null,bezorg:null,arbeid:null}).geo;
function previewFence(G,mode){
 const cmLine=fix((G.w-G.x)*100);
 try{return fence({lijn:cmLine,poort:'ja',opening:100,paal:9,paneel:180,ruimte:2,minimum:30,verdeling:mode,prijs:null,bezorg:null,arbeid:null}).geo}
 catch(err){if(!err.id)throw err;return null}
}
// Dezelfde keuze voor het isometrische beeld, de plattegrond en de afdruk.
function opritMateriaal(){
 let s=ritKeuze()
 if(!s)try{s=JSON.parse(localStorage.getItem('krt-tuin-nl-kr2-oprit-materialen'))?.data?.pad}catch{}
 if(!s||typeof s!=='object')s={}
 const grind=overgenomen==null&&s.type==='gravel'
 const index=Number.isInteger(s.tone)&&s.tone>=0&&s.tone<4?s.tone:0
 const palet=grind?['#aa9b89','#e7e4dd','#65696c','#d5ae79']:['#a75f49','#644d49','#c28a55','#51575a']
 const naam=(grind?['Maasgrind','Carrara','Basaltsplit','Taunus']:['Roodbruin','Mangaan','Oker','Basalt'])[index]
 const maten=[[20,10],[21,7],[22,11],[21,10.5],[18,8]]
 const [a,b]=maten[overgenomen??(Number.isInteger(s.format)?s.format:0)]||maten[0]
 const voeg=Math.max(0,Math.min(50,Number(String(s.joint).replace(',','.'))||0))
 const vorm=s.pattern==='elbow'&&a===2*b&&!voeg?'elbow':s.pattern==='straight'?'straight':'half'
 return {grind,kleur:palet[index],naam,a,b,voeg,vorm,dwars:s.direction==='across'&&vorm!=='elbow'}
}
function ritDek(id,k,x,y,w,h,attr=''){
 const {grind,kleur,naam,a,b,voeg,vorm,dwars}=opritMateriaal()
 const voegPx=voeg*k/1000
 let A=a*k/100+voegPx,B=b*k/100+voegPx
 let W=A,H=2*B,pat=''
 if(grind){
   W=H=k*.23
   for(let i=0;i<36;i++){
     const x=((i%6)+.45+.13*Math.cos(i))*W/6,y=(Math.floor(i/6)+.5+.11*Math.sin(i))*H/6
     pat+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+W*.082+'" ry="'+H*.064+'" fill="'+(i%3?'#fff':'#20170a')+'" opacity="'+(.07+.07*(i%4))+'"/>'
   }
 }else{
   const steen=(x,y,w,h,i)=>box(x,y,w,h,i%2?'#fff':'#12110f','fill-opacity="'+(.025+.028*(Math.abs(i)%3))+'" stroke="#241f19" stroke-opacity=".56" stroke-width="'+Math.max(voegPx,B*.087)+'"')
   if(vorm==='elbow'){
     W=H=B*4
     for(let r=-1;r<4;r++)for(let c=-1;c<4;c++){
       const v=(c-r+40)%4
       if(v===0||v===3)pat+=steen(c*B,r*B,v?B:A,v?A:B,c+r)
     }
   }else{
     W=3*A;H=4*B
     for(let i=0;i<4;i++)for(let j=-1;j<3;j++)
       pat+=steen((j+(vorm==='half'&&i%2?.5:0))*A,i*B,A,B,i*2+j)
   }
 }
 const def='<defs><pattern id="'+id+'" width="'+W+'" height="'+H+'" patternUnits="userSpaceOnUse"'+(dwars?' patternTransform="rotate(90)"':'')+'>'+box(0,0,W,H,kleur)+pat+'</pattern></defs>'
 return '<g data-oprit-materiaal="'+naam+'">'+def+box(x,y,w,h,'url(#'+id+')',attr)+'</g>'
}
function ritGarage(k,B,PY,W,H,F){
 const no='pointer-events="none"',hoog=Math.min(k*2.35,152),dak=hoog*.2,rand=Math.min(B*.12,hoog*.082)
 let s='<g data-oprit-context '+no+'>'
 const straat=Math.min(18,.3*k)
 s+='<g transform="matrix(1 -.24 .67 .46 0 0)">'+box(0,H,W,straat,'#aaa89c')+box(0,H,W,straat*.23,'#dcd5c3')+'</g>'
 s+='<g transform="matrix(1 -.24 0 1 '+(.67*(H+straat))+' '+(.46*(H+straat))+')">'+box(0,0,W,5,'#777871')+'</g>'
 const schut=Math.min(1.48*k,98)
 if(F>B){
   s+='<g transform="matrix(1 -.24 0 1 0 0)">'+box(B,-schut,F-B,schut,'#9b795a')
   for(let i=1;i<12;i++)s+=path('M'+B+' '+(-i*schut/12)+'H'+F,'#6c4a31','stroke-width="1.1"')
   for(let i=B;i<F;i+=k*1.7)s+=box(i,-schut-3,4,schut+3,'#574433')
   s+='</g>'
 }
 if(B<1.5*k)return s+'</g>'
 s+='<g data-oprit-garage transform="translate('+(.67*PY)+' '+(.46*PY)+')">'
 s+='<g transform="matrix(1 -.24 0 1 0 0)">'+box(0,-hoog,B,hoog,'#894f39')+box(rand,-hoog+rand,B-2*rand,hoog-rand,'#3f4240')+box(rand+3,-hoog+rand+3,B-2*rand-6,hoog-rand-5,'#c7c9bd')
 const paneel=(hoog-rand-5)/6
 for(let i=1;i<=5;i++){
   const y=-2-i*paneel
   s+=path('M'+(rand+3)+' '+y+'H'+(B-rand-3),'#767d79','stroke-width="1.6"')+path('M'+(rand+3)+' '+(y+1.5)+'H'+(B-rand-3),'#ecece2')
 }
 const glas=(B-rand*2-18)/4
 for(let i=0;i<4;i++)s+=box(rand+6+i*(glas+2),-hoog+rand+paneel*.33,glas,paneel*.55,'#546667','rx="1"')
 s+=box(B*.45,-paneel*1.6,B*.1,3,'#393e38','rx="1"')+box(-3,-hoog-4,B+6,7,'#393d39')+'</g>'
 s+='<path d="M0 0l-'+.67*dak+' -'+.46*dak+'v-'+hoog+'l'+.67*dak+' '+.46*dak+'Z" fill="#754733"/>'
 s+='<g transform="matrix(1 -.24 .67 .46 0 '+(-hoog-4)+')">'+box(-3,-dak,B+6,dak,'#92978b','stroke="#585e56"')+'</g></g></g>'
 return s
}
function drawGarden(G){
 const {w,h,a,b,c,d,e,x,y,p,l,g,band}=G;
 const k=drag?.projection?.k??Math.min((oprit?646:690)/(w+.67*h),444/(.24*w+.46*h+(oprit?3.16:2.6)));
 const TW=G.zones[0][3]*k,TX=G.zones[0][1]*k;const SX=G.hx*k,SY=G.hy*k,SD=G.hd*k,SW=G.foot*k;
 const W=w*k,H=h*k,B=b*k,T=p*k,E=e*k,C=c*k,D=d*k,L=l*k,F=(w-x)*k,Q=y*k;
 const elev=Math.min(1.48*k,98),X=drag?.projection?drag.projection.u-.67*H:(740-W-.67*H)/2,Y=drag?.projection?drag.projection.v-.46*H:(478+.24*W-.46*H+Math.min(2.45*k,150))/2;
 projection={k,u:X+.67*H,v:Y+.46*H};
 const xy=(u,v)=>[u+.67*v,-.24*u+.46*v];
 const edge=`M0 0H${F}V${Q}H${W}V${H}H0Z`;
 const ground=(body)=>`<g transform="matrix(1 -.24 .67 .46 0 0)">${body}</g>`;
 const zone=(id,body)=>`<g data-vlak="${id}"${picked===id?' class="gekozen"':''}>${body}</g>`;
 const nohit='pointer-events="none"';
 const artAt=(i,u,v,r)=>{const [cx,cy]=xy(u,v);return wash(cx+4,cy,r*.59,r*.22)+art(i,cx,cy-r*.32,r)};
 const contour=(id,shape)=>picked===id?path(shape,'#fffae7','stroke-width="6" '+nohit)+path(shape,'#155338','stroke-width="3" '+nohit):'';
 const rect=(id,u,v,width,depth,body)=>{
  if(width<.001||depth<.001)return '';
  return zone(id,ground(`<g transform="translate(${u} ${v})">${body}${contour(id,'M0 0h'+width+'v'+depth+'H0Z')}</g>`))
 };
 const Wg=g*k;
 const treeline=Math.min(1.19*F,8.25*k,430);
 let scene=ground(`<path d="${edge}" fill="#735532" stroke="#9e7940" stroke-width="12" opacity=".21" transform="translate(4 8)" style="filter:blur(10px)" pointer-events="none"/>`);
 scene+=`<g transform="matrix(1 -.24 0 1 0 0)" pointer-events="none"><image href="/assets/images/bomen-v3.webp" x="${F-treeline*.91}" y="${-treeline*.316-elev*.22}" width="${treeline}" height="${treeline*.34}"/></g>`;
 if(F>k*2)for(const [u,i] of [[-.12,2],[.12,1],[.3,5],[.98,2],[1,1]]){
  const px=u<0?-k*.13:u<.5?u*k:F+(u-.93)*k;
  scene+=`<g pointer-events="none">${art(i,px,-px*.24-k*.53,k*.95)}</g>`
 }
 scene+=ground(`<path d="${edge}" transform="translate(6 7)" fill="#b9a17c" stroke="#ab8d68" stroke-width="2"/>`);
 scene+=zone('vrij',ground(`<path d="${edge}" fill="url(#leem)" stroke="#ae9571" stroke-width="2"/><path d="${edge}" fill="url(#zandkorrel)"/>`));
 if(picked==='vrij'&&G.rest){
  const free=G.open.map(([u,v,r,d])=>'M'+(u*k)+' '+(v*k)+'h'+r*k+'v'+d*k+'h'+(-r*k)+'Z').join(' ');
  scene+=ground(path(free,'#255c3e','stroke-width="3" stroke-dasharray="6 3" '+nohit))
 }
 const A=a*k,TY=G.zones[0][2]*k,PX=G.zones[1][1]*k,PY=G.zones[1][2]*k,GY=G.zones[2][2]*k,BX=G.zones[3][1]*k,BY=G.zones[3][2]*k,BH=band*k;
 scene+=rect('terras',TX,TY,TW,A,box(0,0,TW,A,'url(#steenplaat)')+box(0,0,TW,A,'url(#zon)','opacity=".14"'));
 scene+=rect('pad',PX,PY,B,T,oprit?ritDek('rit-erf',k,0,0,B,T):box(0,0,B,T,'url(#waaltjes)')+box(0,0,B,T,'url(#zon)','opacity=".12"')+path('M2 0V'+T+'M'+(B-2)+' 0V'+T,'#78452d','stroke-width="2"'));
 const across=turn==='breed',acrossSize=across?L:Wg,along=across?Wg:L,gap=k*.4;
 const lanes=whole(acrossSize/gap);
 let lines=box(0,0,Wg,L,'url(#weide)');
 const stripe=(u,wide,fill,attr='')=>across?box(0,u,along,wide,fill,attr):box(u,0,wide,along,fill,attr);
 for(let i=0;i<Math.min(150,lanes);i++){
  const u=i*gap,wide=Math.min(gap,acrossSize-u);
  if(i%2)lines+=stripe(u,wide,'#335d22','opacity=".16"');
  if(i>0)lines+=path(across?'M0 '+u+'h'+along:'M'+u+' 0v'+along,'#305627','opacity=".55" stroke-width=".8"')
 }
 lines+=box(0,0,Wg,L,'url(#spriet)');
 const last=acrossSize-(lanes-1)*gap;
 if(lanes&&last<gap-1e-6)lines+=stripe(acrossSize-last,last,'url(#verschil1)','data-snijstrook="true" stroke="#753e12" stroke-width="1"');
 scene+=rect('gazon',G.zones[2][1]*k,GY,Wg,L,lines);
 scene+=rect('border',BX,BY,C,BH,box(0,0,C,BH,'#645332')+box(0,0,C,BH,'url(#nerf)'));
 if(G.eigen.length)scene+=ground(G.eigen.map(v=>zone('vrij','<g data-extra-vak>'+dekking(v,k)+'</g>')).join('')+(G.leg?'<g pointer-events="none">'+grasBeeld(G.leg,k,0,0)+'</g>':''));
 scene+=rect('schuur',SX,SY,SW,SD,box(0,0,SW,SD,'#4b553c'));
 // Licht valt van linksboven. Schaduwen laten de klikgebieden vrij.
 scene+=ground(`<clipPath id="omtrek"><path d="${edge}"/></clipPath><g clip-path="url(#omtrek)" ${nohit}>`+
 box(0,oprit?PY:0,oprit?B:F,.48*elev,'#403521','opacity=".19"')+
 (D?box(SX,SY+SD-1,SW,.45*elev,'#233c1b','opacity=".22"')+box(SX+SW,SY,elev*.23,SD,'#553c25','opacity=".22"'):'')+'</g>');
 const previousPad=beforePad??lastWidth;
 if(!oprit&&!G.ingedeeld&&marked&&previousPad!==null&&b>previousPad){
  const u=previousPad*k,width=B-u;
  scene+=ground('<g '+nohit+'>'+box(u,0,width,T-L,'url(#verschil2)')+box(u,T-L,width,L,'url(#verschil1)')+'</g>')
 }
 // Achtergrens, vaste poort links. De projectpagina verdeelt de echte schermmaten.
 if(oprit)scene+=ritGarage(k,B,PY,W,H,F);else{
 let fenceInk='';
 const q=previewFence(G,verdeling);
 const post=k*.09;
 const stake=x=>box(x-post/2,-elev-5,post,elev+6,'url(#staander)','stroke="#644520"')+box(x-post*.7,-elev-6,post*1.4,3,'#d7ad71');
 if(q&&q.n<=70){
  const sc=k/100;
  let u=q.p*sc;
  fenceInk=timber(u,-elev,q.q*sc,elev,true)+stake(u/2);
  u+=q.q*sc;fenceInk+=stake(u+post/2);u+=q.p*sc;
  for(let i=0;i<q.n;i++){
   const cut=i===q.n-1||q.even&&i===0,len=(cut?q.cut:q.b)*sc,gap=q.s*sc/2;
   u+=gap;
   fenceInk+=timber(u,-elev,len,elev);
   if(cut&&q.count)fenceInk+=box(u,-elev,len,elev,'#ffb041','opacity=".32" data-pasdeel="'+q.cut+'"');
   u+=len+gap;fenceInk+=stake(u+post/2);u+=q.p*sc
  }
 }else{
  const open=Math.min(k,F);
  fenceInk=timber(0,-elev,open,elev,true)+timber(open,-elev,F-open,elev)+stake(0)+stake(F)
 }
 fenceInk+=contour('hek',`M0 0V-${elev}H${F}V0Z`);
 const eigen=window.eigenHek?.(G,k);if(eigen)scene+=zone('hek',eigen.svg);else scene+=zone('hek','<g transform="matrix(1 -.24 0 1 0 0)">'+fenceInk+'</g>');
 }
 if(D)scene+=zone('schuur',`<g transform="translate(${SX+.67*SY} ${-.24*SX+.46*SY})">${cottage(SW,SD,k)}</g>`);
 if(C&&band){
  let blooms='';
  const r=Math.min(C*1.26,k*1.22,BH*.86),n=Math.min(34,Math.ceil(BH/r*2.15));
  for(let i=0;i<n;i++){
   const j=[0,5,1,2,1,0,5,2,0][i%9],v=BY+BH*(i+.5)/n;
   blooms+=artAt(j,BX+C*.50+(i%2?.1:-.1)*r,v,r*(i%3===0?1:.93));
   if(C>r*1.5)blooms+=artAt(2,BX+C*.16,v,r*.77)
  }
  scene+=zone('border',blooms)
 }
 if(A>0){
  const r=Math.min(A*.9,TW*.52,k*2.88);
  let terrace=artAt(4,TX+TW*.52,TY+A*.66,r);
  if(TW>k*2)for(const [u,v,i] of [[.11,.82,3],[.85,.29,0],[.92,.56,3],[.15,.22,1]])terrace+=artAt(i,TX+TW*u,TY+A*v,r*(i===0?.45:.31));
  scene+=zone('terras',terrace)
 }
 // Eén actieve aanduiding. De rest van de illustratie blijft vrij.
 const mid={pad:[PX+B/2,PY+T*.57],gazon:[G.zones[2][1]*k+Wg/2,GY+L*.52],border:[BX+C*.5,BY+BH*.6],terras:[TX+TW*.5,TY+A*.55],schuur:[SX+SW*.5,SY+SD*.7],hek:[F*.77,0],vrij:W-B-D>0&&E>0?[B+D+(F-B-D)*.58,E*.63]:[B+Wg*.5,E+(T-L-E)*.5]};
 if(picked==='vrij'){
  const spaces=G.open.map(([xx,yy,ww,hh])=>[ww*k,hh*k,xx*k,yy*k]).concat([[0,0,0,0]]).sort((a,b)=>b[0]*b[1]-a[0]*a[1]);
  const [ww,hh,xx,yy]=spaces[0];mid.vrij=[xx+ww*.58,yy+hh*.6]
 }
 const [u,v]=xy(...mid[picked]),cy=v-(picked==='hek'?elev+16:picked==='schuur'?elev*.42:0);
 if(({pad:B*T,gazon:L*Wg,border:C*band,terras:A,schuur:D,hek:F,vrij:G.rest})[picked]>0){
  const zoom=innerWidth<540?1.38:1;
  const name={schuur:'Tuinhuis',vrij:'Vrije ruimte',hek:'Schutting',terras:'✥ Terras'}[picked]||parts[picked][0],size=24+name.length*10;
  scene+=`<g transform="translate(${Math.min(735-X-size*zoom/2,Math.max(size*zoom/2+5-X,u))} ${cy}) scale(${zoom})" data-vlak="${picked}" class="deelvlag">${box(-size/2,-17,size,34,'#144c39','rx="17" stroke="#fffae7" stroke-width="2"')}<text y="6" font-size="18" font-weight="700" fill="white" text-anchor="middle">${name}</text></g>`
 }
 $('#land').classList.toggle('terras-keuze',picked==='terras');
 $('#land').innerHTML=`<g transform="translate(${X} ${Y})" stroke-linejoin="round">${scene}</g>`
}

function animateGarden(g){cancelAnimationFrame(frame);lastGeo=g;drawGarden(g)}
// Gebruik de lijn uit de editor. Bij meerdere lijnen blijven hoeken en gedeelde palen in de editor.
function eigenSchuttingRoute(g){
  if(oprit)return null;
  const controle={kop:'Schutting controleren',uitleg:'Bekijk je opgeslagen lijnen en maten in de schuttingeditor.',knop:'Open mijn schutting'};
  const venster=document.querySelector('iframe[name="tuin-kr2"]')?.contentWindow;
  let gegevens;
  try{
    if(!venster?.schuttingActief){
      const opgeslagen=JSON.parse(localStorage.getItem('krt-schutting-1/krt-tuin-nl-kr2'));
      return opgeslagen?.lines?.length?controle:null
    }
    gegevens=venster.schuttingData(venster.tuinKern.model({...g,padFunctie:'pad'}))
  }catch{return controle}
  if(!gegevens)return controle;
  const {s,plan}=gegevens;
  if(!plan.lines.length)return null;
  const info=plan.panels.length+(plan.panels.length===1?' paneel':' panelen')+' · '+plan.posts.length+' palen · '+plan.gates.length+(plan.gates.length===1?' poort':' poorten');
  const editor={kop:'Schutting · '+m(plan.net/1000)+' netto',uitleg:info+'. Bekijk de exacte verdeling in je ontwerp.',knop:'Open mijn schutting'};
  const lijn=plan.lines[0];
  if(plan.lines.length!==1||!lijn.side||lijn.wall||!plan.route)return editor;
  const poort=lijn.gate;
  // De editor meet in mm tot het begin van de opening. De rekenhulp meet in cm tot de buitenkant van de eerste poortpaal.
  const basis={lijn:plan.route/10,paal:s.post/10,paneel:s.width/10,ruimte:2*s.gap/10,minimum:s.min/10,
    poort:poort?'ja':'nee',...(poort?{opening:poort.width/10,positie:(poort.pos-s.post)/10}:{})};
  if(basis.lijn<1||basis.lijn>30000||basis.paal<1||basis.paal>50||basis.paneel<1||basis.paneel>500||
     basis.ruimte<0||basis.ruimte>25||basis.minimum<0||basis.minimum>500||
     (poort&&(basis.opening<1||basis.opening>600||basis.positie<0)))return editor;
  let alternatief=null;
  for(const verdeling of (s.balance?['paar','laatste']:['laatste','paar'])){
    const route={...basis,verdeling};
    let uit;
    try{uit=fence({...route,prijs:null,bezorg:null,arbeid:null}).geo}catch{continue}
    if(uit.n!==plan.panels.length||uit.posts!==plan.posts.length)continue;
    const delen=uit.items.filter(v=>v.type===2||v.type===4);
    const gelijk=delen.length===uit.n&&delen.every((v,i)=>Math.abs(v.size*10-plan.panels[i].width)<.001);
    const zijde=({left:'Links',right:'Rechts',back:'Achter',step:'Uitsparing',inset:'Uitsparing'})[lijn.side]||'Schutting';
    const uitkomst={route,kop:zijde+' · '+m(plan.route/1000),
      uitleg:info+(poort?' · '+m(plan.net/1000)+' zonder poortopening.':'.')+
        (gelijk?'':' De rekenhulp verdeelt de pasdelen anders. Je eigen verdeling staat in de materiaallijst van je ontwerp.'),
      knop:gelijk?'Verdeel mijn schutting':'Andere verdeling berekenen'};
    if(gelijk)return uitkomst;
    if(!alternatief)alternatief=uitkomst
  }
  return alternatief||editor
}
function updateGarden(R,error){
 const [name,label,key]=parts[picked],field=form.elements[key],input=$('#maatvak'),trial=$('#probeer');
 const terr=picked==='terras', breedte=$('#maatvak_breedte');
 $('#terrasbreedtemeter').hidden=!terr;
 if(terr){
   const tw=measure('terrasBreedte');
   if(document.activeElement!==breedte)breedte.value=Number.isFinite(tw)?fmt(tw,3):form.elements.terrasBreedte.value;
   breedte.setAttribute('aria-invalid',String(error?.id==='terrasBreedte'));
   $('#minmaat_breedte').disabled=!R||tw<=.1;
   $('#plusmaat_breedte').disabled=!R||tw+measure('terrasLinks')>=measure('breed')-1e-8
 }
 $('#deelnaam').textContent=name;$('#maatnaam').textContent=label+' (m)';
 if(document.activeElement!==input)input.value=field.value;
 input.placeholder=key==='gazon'&&R?fmt(R.geo.l):'';
 input.setAttribute('aria-invalid',String(!!error&&error.id===key));
 document.querySelectorAll('[data-kies]').forEach(tag=>tag.setAttribute('aria-pressed',String(tag.dataset.kies===picked)));
 trial.hidden=picked!=='pad'||!!ligging;trial.textContent=beforePad===null?'Maak het pad 40 cm breder':'Terug naar mijn vorige indeling';
 $('#draai').hidden=picked!=='gazon';
 const toggle=$('#verdeel');
 toggle.hidden=true;
 $('#hulp').replaceChildren();$('#effect').replaceChildren();$('#volgende').replaceChildren();
 window.Tuinplant?.tuin($('#tuin-winkel'),picked==='gazon'?'gras':picked==='border'?'planten':null,error||oprit?null:R.geo);
 if(error){
  cancelAnimationFrame(frame);lastGeo=null;
  for(const id of ['#land','#totaal','#vrijruimte','#deelmaat'])$(id).replaceChildren();
  // De enige maatmelding staat bij de invoer in het tuinpaneel.
  trial.disabled=beforePad===null;return
 }
 const G=R.geo,{w,h,a,b,c,d,e,x,p,l,g,band,total,rest,zones}=G;
 animateGarden(G);
 const hekKeuze=eigenSchuttingRoute(G);
 const hekKnop=$('[data-send=hek]');
 if(hekKnop){
   hekKnop.hidden=oprit;
   hekKnop.disabled=oprit||!(hekKeuze||R.routes.hek);
   hekKnop.textContent=(hekKeuze?.knop||'Achterzijde naar schutting')+' →';
   hekKnop.title=hekKeuze?hekKeuze.kop+' · '+hekKeuze.uitleg:''
 }
 $('#totaal').textContent=m(w)+' × '+m(h)+' · '+area(total);
 $('#vrijruimte').textContent=area(rest)+' vrij';
 const follow=(key,label)=>'<button type="button" class="knop" data-verder="'+key+'" '+(!R.routes[key]?'disabled':'')+'>'+label+' →</button>';
 const link=(url,label)=>'<a class="knop" href="'+url+'">'+label+' →</a>';
 let body='',action='',value='';
 if(picked==='pad'){
  const zand=gardenSand(G),max=w-Math.max(c,d+x);
  trial.disabled=beforePad===null&&fix(b+.4)>fix(max);
  value=m(p)+' lang · '+sizeOf(zones[1]);
  const start=beforePad??(lastWidth??b),diff=fix(b-start),old=gardenSand({...G,b:start});
  if(!oprit&&diff&&!G.ingedeeld&&!G.eigen.length){
   body='<p>Het '+(diff>0?'bredere':'smallere')+' pad '+(diff>0?'kost ':'geeft ')+
    (marked?'<i class="strook strepen"></i>':'')+area(Math.abs(diff)*l)+' gras, '+(marked?'<i class="strook puntjes"></i>':'')+area(Math.abs(diff)*(p-l))+' vrije ruimte'+(diff>0?'':' terug')+(zand.n>old.n?' en '+(zand.n-old.n)+' extra '+(zand.n-old.n===1?'bigbag':'bigbags'):'')+'.</p>'
  }
  body+='<p>Gras <strong>'+area(G.grasTotaal)+'</strong> · vrij <strong>'+area(rest)+'</strong></p>';
  const changed=diff&&old.n!==zand.n;
  body+='<div class="getal"><b>'+(diff?precision(old.need)+' → ':'')+precision(zand.need)+' liter zand</b>'+(changed?'Van '+old.n+' naar ':'')+zand.n+(zand.n===1?' bigbag':' bigbags')+(changed&&zand.n>old.n?' · '+(zand.n-old.n)+' extra':'')+'</div><small>Voorbeeld met 12 cm zand, 10% extra en 500 liter per bigbag. Pas dit aan bij ophoogzand.</small>';
  if(!ligging&&trial.disabled)body+='<small>Een extra 40 cm past hier niet. Het pad kan maximaal '+m(max)+' breed worden.</small>';
  action=follow('zand','Bereken mijn ophoogzand')
 }else if(picked==='gazon'){
  value=sizeOf(zones[2]);
  if(G.totals.gras){
   value=area(G.grasTotaal);const q=G.leg;
   body='<p>'+baanTekst(q)+' · '+m(q.len)+' strekkend.</p><div class="getal"><b>'+rollen(q.n)+'</b>Andere richting: '+rollen(q.other.n)+'.</div><small>Inclusief de gekozen stroken. Rollen 40 × 250 cm en 5% reserve.</small>'
  }else if(g*l){
   const q=grass({lengte:l,breed:g,richting:turn,rolbreed:40,rollang:250,reserve:5,prijs:null,arbeid:null,bezorg:null}).geo;
   body='<p>'+m(l)+' lang en '+m(g)+' breed. '+q.lanes+' banen van '+m(q.a)+' '+(q.along?'vanaf het terras':'dwars op het pad')+'.</p><div class="getal"><b>'+q.n+' rollen</b>Andere richting: '+q.other.n+' rollen.</div><small>Laatste baan '+cm(fix(q.b*100-(q.lanes-1)*q.B))+'. Bij 40 × 250 cm en 5% reserve. Laat de lengte leeg om het hele vak te vullen.</small>'
  }else body='Maak ruimte door de plantenstrook of het pad smaller te maken of geef het gras meer lengte.';
  action=follow('gras','Legplan en eigen prijzen')
 }else if(picked==='hek'){
  value=m(w-x)+' achterzijde';
  const current=previewFence(G,verdeling),other=previewFence(G,verdeling==='laatste'?'paar':'laatste');
  toggle.hidden=!other||other.n<2||!other.count;
  toggle.textContent=verdeling==='laatste'?'Twee gelijke pasdelen':'Eén pasdeel aan het eind';
  body='<p>De achterzijde is '+cm(fix((w-x)*100))+(x?' tot de uitsparing':'')+'. In dit voorbeeld staat de poort links. Schuif hem in de schuttingcalculator naar de juiste plek.</p>';
  if(current){
   body+='<div class="getal"><b>'+current.n+' schermen · '+current.posts+' palen</b>'+(current.count?current.count+' × '+cm(current.cut)+' op maat':'Volle schermen')+'</div>';
  }else body+='<p>De voorbeeldverdeling past hier niet. Kies een andere verdeling of pas de maten aan in de rekenhulp.</p>';
  body+='<small>Voorbeeld met een opening van 100 cm, palen van 9 cm, schermen van 180 cm en 2 cm speling per vak.</small>';
  action=follow('hek','Verdeel mijn schutting')
 }else if(picked==='terras'){
  value=sizeOf(zones[0]);body='<p>Je terras is '+m(zones[0][3])+' breed en '+m(a)+' diep. Achter het terras blijft '+m(zones[0][2])+' diepte over, met '+area(G.grasTotaal)+' gras in de tuin.</p><small>Sleep het terras om het te verplaatsen. Met de pijlen aan de randen maak je het breder, smaller of dieper.</small>';action=link('/klinkers-per-m2-berekenen/','Bereken je klinkers')
 }else if(picked==='border'){
  value=sizeOf(zones[3]);body='<p>De plantenstrook loopt '+m(band)+' door de tuin. Meet de breedte haaks op de rand, op meerdere plekken.</p><small>Neem de lengte en breedte zelf over en vul de laagdikte in voor het volume tuingrond.</small>';action=link('/m3-berekenen/','Tuingrond berekenen')
 }else{
  value=picked==='vrij'?area(rest)+' vrij':sizeOf(zones[4]);
  if(picked==='vrij'&&(Object.keys(basisRuimte).length||zones[0][3]<w||G.eigen.length||G.hd!==e||G.hx!==b||G.hy||G.wing)){body='<p>'+area(rest)+' vrij. Kies een vlak bij de tekening om de indeling aan te passen.</p>';action=link('#planner','Kies een vlak')}else if(picked==='schuur'||G.hd!==e||G.hx!==b||G.hy||G.wing){
   body='<p>'+m(d)+' breed en '+m(G.hd)+' diep.'+(G.wing?' Luifel rechts '+m(G.wing)+'.':'')+' Je houdt '+area(rest)+' vrij.</p><small>Controleer ook de deur en de ruimte binnen.</small>';
   action=follow('huis','Bekijk dit tuinhuis')
  }else{
  body=oprit&&!d?'<p>'+area(rest)+' vrije ruimte in je voortuin.</p>':'<p>Het tuinhuis is '+m(d)+' breed en '+m(e)+' diep. Van de tuin is '+area(total-rest)+' ingedeeld.</p><div class="getal"><b>'+area(rest)+' vrij</b>Achterin '+area(rest-(band-l)*g)+' · achter het gras '+area((band-l)*g)+'</div><small>De achterstrook bepaalt ook hoe diep het tuinhuis is. Zet de breedte van het huisje op nul om het weg te laten.</small>';action=link('#planner','Bekijk alle maten')}
 }
 if(picked==='hek'&&hekKeuze){
   value=hekKeuze.kop;
   body='<p>'+hekKeuze.uitleg+'</p>';
   toggle.hidden=true;
   action='<button type="button" class="knop" data-verder="hek">'+hekKeuze.knop+' →</button>'
 }
 $('#effect').innerHTML=body;$('#volgende').innerHTML=action;$('#deelmaat').textContent=value
}
let lastWidth=null;
function resetTrial(){beforePad=null;lastWidth=null;marked=false;clearTimeout(fadeTimer)}
function glans(sel){
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$(sel)?.animate?.([{opacity:.65},{opacity:1}],{duration:175})
}
// Gebruik dezelfde vaste onderrand, uitsparing en eigen vakken als bij slepen in 3D.
function grasGrens(geo,next){
 const r=geo.zones[2].slice(1,5);
 if(!r[2]||!r[3]||next<=r[3])return null;
 const tuin={...geo,locked:invulling.map(v=>v.rect)};
 if(!VrijModel.valid(tuin))return null;
 const [x,y,w,h]=r;
 const max=VrijModel.fit(tuin,2,[x,y+h-next,w,next],'n')[3];
 if(!max||max>=next)return null;
 const vleugel=fix(geo.w-geo.x);
 const hoek=geo.x>0&&geo.y>0&&fix(x+w)>vleugel&&fix(y+h-max)===geo.y;
 const reden=hoek?'Naast de uitsparing is '+m(vleugel)+' ruimte. ': '';
 return {value:max,notice:reden+'Hier past maximaal '+m(max)+' gras in de lengte.'};
}
function limitGrassLength(next){
 const g=result?.geo;
 if(!g||next<=g.l)return {value:next};
 if(ligging)return grasGrens(g,next)||{value:next};
 if(!g.g)return {value:g.l,notice:'Naast het pad en de planten blijft geen ruimte over voor gras.'};
 const max=g.band;
 const value=Math.min(next,max);
 const notice=next>max?'Tussen het terras en de achterstrook past maximaal '+m(max)+' gras.':'';
 if(value>g.l){
  try{
   const fields=Object.fromEntries(controls.filter(el=>!el.disabled).map(el=>[el.name,parse(el)]));
   plan({...fields,gazon:value},basisRuimte,ligging,invulling);
  }catch(error){
   if(!error.id)throw error;
   return {value:g.l,notice:error.msg};
  }
 }
 return {value,notice};
}
function gardenEvents(){
 $('#atelier').hidden=false;
 const meter=$('#maatvak').closest('.meter');
 const rij=meter.cloneNode(true);
 rij.id='terrasbreedtemeter';
 for(const el of rij.querySelectorAll('[id]'))el.id+='_breedte';
 const label=rij.querySelector('label'),breedte=rij.querySelector('input');
 label.htmlFor=breedte.id;
 label.textContent='Breedte terras (m)';
 breedte.setAttribute('aria-labelledby',label.id);
 meter.before(rij);
 breedte.oninput=()=>{
   clearChoice();verlies='';
   form.elements.terrasBreedte.value=breedte.value;
   render()
 };
 breedte.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();breedte.blur()}};
 for(const [knop,stap] of [['#minmaat_breedte',-.1],['#plusmaat_breedte',.1]]){
   $(knop).setAttribute('aria-label',stap<0?'Terras 10 centimeter smaller':'Terras 10 centimeter breder');
   $(knop).onclick=()=>moveTo('terrasBreedte',fix(measure('terrasBreedte')+stap));
 }
 function choose(key){
  picked=key;render();
  if(innerWidth<=980&&$('#keuze').getBoundingClientRect().bottom>innerHeight-4){
   const top=$('.vlak').getBoundingClientRect().top;
   if(top>4)window.scrollBy({top:top-4,behavior:'instant'})
  }
 }
 for(const btn of document.querySelectorAll('[data-kies]')){
  btn.onclick=()=>choose(btn.dataset.kies);
  for(const event of ['focus','blur','mouseenter','mouseleave'])btn.addEventListener(event,()=>document.querySelectorAll('[data-vlak="'+btn.dataset.kies+'"]').forEach(el=>el.classList.toggle('licht',event==='focus'||event==='mouseenter')))
 }
 let touchStart=null;
 $('#erf').addEventListener('pointerdown',e=>{
  touchStart=e.pointerType==='touch'?document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-vlak]')?.dataset.vlak:null
 });
 $('#erf').onpointercancel=()=>{touchStart=null};
 $('#erf').onclick=ev=>{
  const key=touchStart||ev.target.closest('[data-vlak]')?.dataset.vlak;
  touchStart=null;if(key)choose(key)
 };
 const field=()=>form.elements[parts[picked][2]];
 function edit(s){
  clearChoice();verlies='';
  if(picked==='pad'&&result&&beforePad===null)lastWidth=result.geo.b;
  field().value=s;
  if(picked==='terras')pasGrasAan();
  info.textContent='';render()
 }
 $('#maatvak').oninput=e=>edit(e.target.value);
 $('#maatvak').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.target.blur()}};
 for(const [id,delta] of [['#plusmaat',.1],['#minmaat',-.1]])$(id).onclick=()=>{
  const el=field(),v=el.value===''&&el.id==='gazon'?result?.geo.l:Number(el.value.replace(',','.'));
  if(!Number.isFinite(v))return;
  const next=fix(v+delta);
  const {value,notice}=delta>0&&el.id==='gazon'?limitGrassLength(next):{value:next};
  if(value!==v)edit(fmt(Math.min(+el.dataset.max,Math.max(+el.dataset.min,value)),3));
  if(notice)$('#hulp').textContent=notice
 };
 $('#probeer').onclick=()=>{
  if(innerWidth<=980&&$('.vlak').getBoundingClientRect().top>6)$('.vlak').scrollIntoView({block:'start',behavior:'instant'});
  if(beforePad!==null){
   const prev=beforePad;resetTrial();$('#pad').value=fmt(prev,3);render()
  }else if(result){
   beforePad=result.geo.b;marked=true;edit(fmt(beforePad+.4,3));
   fadeTimer=setTimeout(()=>{marked=false;if(result)updateGarden(result)},7500)
  }
 };
 $('#verdeel').onclick=()=>{verdeling=verdeling==='laatste'?'paar':'laatste';render();glans('#land [data-vlak=hek]')};
 $('#draai').onclick=()=>{turn=turn==='lang'?'breed':'lang';render();glans('#land [data-vlak=gazon]')};
 $('#volgende').onclick=e=>{if(e.target.dataset.verder)go(e.target.dataset.verder,e.target)}
}

// De maten van de detailbeelden komen rechtstreeks uit de rekenhulp.
let meetPunt=0;
const sprout=(x,y,k=1)=>`<use href="#bloeier" transform="translate(${x} ${y}) scale(${k})"/>`;
function sandView(q){
 const {a,b,l,w,need}=q;
 projection=drag?.projection||{depth:70/Math.max(a,b,3),k:Math.min(378/l,110/w)};
 const section=(measure)=>{
  const left=84,right=426,top=measure?84:110,scale=measure?76/Math.max(a,b):projection.depth;
  const A=top+a*scale,B=top+b*scale;
  let s='';
  if(!measure){
   s+=`<g transform="matrix(1 0 .76 -.6 84 90)" stroke="#517144">
    ${box(0,0,342,83,'url(#waaltjes)')}${box(-57,0,57,83,'url(#zode)')}${box(342,0,19,83,'url(#zode)')}
    </g>
    ${art(2,111,35,67)}${art(0,81,53,73)}${art(1,52,58,66)}${art(5,112,71,44)}`
  }
  s+=`<path d="M84 ${A}L426 ${B}V${top+96}H84Z" fill="#946445" stroke="#67472f"/>
   <path d="M84 ${top}H426V${B}L84 ${A}Z" fill="url(#duin)" stroke="#96612d" stroke-width="1.8"/>
   <path d="M84 ${top}H426V${B}L84 ${A}Z" fill="url(#zandkorrel)"/>
   ${box(left,top-20,342,20,'url(#klei)','stroke="#835131" stroke-width="1.5"')}`;
  for(let i=1;i<9;i++)s+=path(`M${left+i*38} ${top-20}v20`,'#764731');
  for(const [x,y,val,name] of [[43,A,a,'Begin'],[467,B,b,'Einde']]){
   s+=t(x,top+10,name,19,'data-pick="'+(x===43||$('#verloop').value==='nee'?'start':'eind')+'"')+t(x,top+38,cm(val),fmt(val).length>4?15:19,'data-pick="'+(x===43||$('#verloop').value==='nee'?'start':'eind')+'"');
   const u=x===43?92:418;
   s+=path(`M${u-6} ${top}h12m-6 0V${y}m-6 0h12`,'#244531','stroke-width="3"')
  }
  if(measure){
   s+=path('M64 64H446','#173d30','stroke-dasharray="7 4" stroke-width="3"')+t(255,24,'Meetlijn boven op de stenen',19)+path('M255 32V62')+t(255,206,'Meet aan beide kanten en in het midden',18)+path(`M255 84V${(A+B)/2}`,'#604421','stroke-dasharray="4 3" stroke-width="2"')
  }else s+=t(255,232,'Zijaanzicht · dikte uitvergroot',17);
  return s
 };
 return [sandTop(q)+'<g data-pick="start" transform="translate(0 110)">'+section(false)+'</g>',svgDetail(222,section(true),'Meetpunten van het zandbed'),'<b>'+precision(need)+' liter</b> inclusief '+$('#reserve').value+'% extra · <a href="#start">Dikte aanpassen</a>','Meet van de onderkant van de steen tot het bestaande bed. Gemiddelde in deze schets: '+cm((a+b)/2)+'.']
}
function svgDetail(height,s,label){
 return `<svg viewBox="0 0 510 ${height}" role="img" aria-label="${label}">${s}</svg>`
}
function grassView(q){
 const {a,b,lanes,B,n,other,along}=q;
 const w=along?b:a,h=along?a:b,scale=drag?.projection?.k??Math.min(300/w,193/h);
 const W=w*scale,H=h*scale,start=drag?.projection?.x??255-W/2+.24*(H+56);
 projection={k:scale,x:start};
 const last=fix(b*100-(lanes-1)*B);
 let s=`<g transform="translate(${start} ${157-H*.58}) skewX(-26) scale(1 .60)" stroke="#63784a" stroke-width="1.4">
 ${box(-43,0,43,H,'url(#waaltjes)')}${box(W,0,42,H,'#668446')}${box(-43,H,85+W,56,'url(#steenplaat)')}
 ${box(0,0,W,H,'url(#weide)')}`;

 let line='',sub='';
 const mode=lanes<=120?lanes:1;
 for(let i=0;i<mode;i++){
  if(lanes>120)i=lanes-1;
  const u=i*B*scale/100,r=(i===lanes-1?last:B)*scale/100;
  const color=i===lanes-1?'url(#restbaan)':i%2?'#385a2126':'#fff7b110';
  s+=along?box(u,0,r,H,color):box(0,u,W,r,color);
 }
 s+=box(0,0,W,H,'url(#spriet)','stroke="none"');
 const k=Math.min(1.35,scale*B/100/19,scale*a/72);
 if(k>.09){
  const trans=along?`translate(0 ${H*.37})`:`translate(${W*.48} 0) rotate(90)`;
  s+=`<g transform="${trans} scale(${k})" fill="#82aa54" stroke="#294d27" stroke-width="2"><path d="M0 0v-10a12 14 0 0 1 24 0V0Z"/><rect x="0" y="-25" width="27" height="27" rx="8"/><ellipse cx="27" cy="-11" rx="7" ry="14" fill="#d2ac70"/><path d="M27 -4q-7 -15 2 -12l-2 6" fill="none"/></g>`
 }
 s+='</g>';
 for(let j=10,i=0;j<H;j+=20,i++)s+=art([0,5,1,2][i%4],start+W+21-.293*j,142-.58*H+j*.60,44);
 s='<g data-pick="richting">'+s+'</g>'+t(255,225,lanes+' banen · laatste '+cm(last),20,'data-pick="rolbreed"');
 const sc=Math.min(320/b,182/a),BW=b*sc,AH=a*sc,X=260-BW/2,Y=146-AH/2;
 sub=dim(X,40,BW,m(b))+dim(X-10,Y+AH,AH,m(a),true)+box(X,Y,BW,AH,'#bdd98f','stroke="#42613a"');
 if(lanes<=100)for(let i=0;i<lanes;i++){
  const u=i*B*sc/100,r=(i===lanes-1?last:B)*sc/100;
  if(i===lanes-1)sub+=box(X+u,Y,r,AH,'url(#restbaan)');
  sub+=path(`M${X+u} ${Y}v${AH}`);
 }
 sub+=t(255,266,'Laatste baan '+cm(last)+' van '+cm(B),20);
 return [s,svgDetail(284,sub,'Baanbreedte en lengte in de gekozen richting'),'<b>'+n+' rollen</b> '+(along?'in de lengte':'in de breedte')+' · andersom '+other.n+(n===other.n?' (evenveel)':'')+'<br>Snijstrook '+area(q.cut-q.net)+' · reserve '+$('#reserve').value+'%','Je rolt '+lanes+' banen van '+m(a)+' uit. De laatste baan is '+cm(last)+' breed. Alleen stukken op volle breedte tellen mee voor de volgende baan.']
}
function detail(R,error){
 const root=$('.detailbeeld'),meas=$('.meetkaart');
 root.hidden=false;meas.hidden=false;
 const key={zand:'verloop',gras:'richting',hek:'verdeling'}[kind],sel=form.elements[key];
 for(const button of root.querySelectorAll('[data-stand]')){
  if(kind!=='gras')button.setAttribute('aria-pressed',String(button.dataset.stand===sel.value));
  button.onclick=()=>{
   sel.value=kind==='gras'?(sel.value==='lang'?'breed':'lang'):button.dataset.stand;
   sel.dispatchEvent(new Event('input',{bubbles:true}));glans('#doorsnede')
  }
 }
 if(error){
  $('#doorsnede').replaceChildren();$('#detailtekening').setAttribute('aria-label','Controleer de invoer');
  $('#samenvatting').innerHTML=error.msg+' <a href="#'+error.id+'">Naar deze maat</a>';
  meas.hidden=true;return
 }
 const [art,diagram,answer,tip]=overdracht?grasDetail(R.geo):({zand:sandView,gras:grassView,hek:fenceView})[kind](R.geo);
 $('#doorsnede').innerHTML=art;
 $('#detailtekening').setAttribute('aria-label',$('main h1').innerText+' · '+R.main);
 $('#meetbeeld').innerHTML=diagram;
 $('#samenvatting').innerHTML=answer;
 $('#meettip').innerHTML=tip;
 if(kind==='hek'){
  for(const button of document.querySelectorAll('[data-punt]')){
   const i=+button.dataset.punt;
   button.disabled=!i&&!R.geo.gate;
   button.setAttribute('aria-pressed',String(i===meetPunt));
   button.onclick=()=>{meetPunt=i;render()}
  }
  for(const element of [$('#meetbeeld'),$('#doorsnede')])element.onclick=e=>{
   const target=e.target.closest('[data-stuk]');if(!target)return;
   meetPunt=+target.dataset.stuk;render();
   if(element.id==='doorsnede')highlightPart()
  }
 }
}
function sandTop(q){
 const {k}=projection,W=q.l*k,H=q.w*k;
 const x=drag?.projection?.x??(510-W)/2,y=drag?.projection?.y??(148-H)/2;
 Object.assign(projection,{x,y});
 return box(x-11,y-10,W+22,H+20,'url(#weide)','rx="6"')+
 box(x,y,W,H,'url(#waaltjes)','stroke="#905930" data-pick="lengte"')+
 art(0,x-3,y+H*.27,42)+art(1,x+13,y+H,34)+''
}
const partNames=['Poortopening','Palen','Schermen','Beslagruimte','Pasdelen'];
function fenceView(g){
 const {l,p,b,s,q,gate,n,posts,wood,count,items,pos,cuts}=g;
 if(!gate&&!meetPunt)meetPunt=1;
 const k=drag?.projection?.k??424/l;
 projection={k};
 const front=real=>{
  let ink='',marks='';
  const f=real?458/l:k,origin=real?26:35,h=real?105:82,y=real?57:66;
  for(const {at,type:i,size} of items){
   const x=origin+at*f,w=size*f;
   let part='';
   if(i===1)part=box(x,y-8,w,h+16,'url(#staander)')+path('M'+x+' '+(y-8)+'l'+w/2+' -5 '+w/2+' 5','#755236');
   else if(i===3){
    if(s&&real)part=path(`M${x+w/2} ${y+23}v13m0 36v13`,'#653877','stroke-width="4"')
   }else if(i===5)part=box(x,y,w,h,'url(#hout)');
   else if(i===0)part=real?box(x,y,w,h,'#719277')+path(`M${x} ${y}l${w} ${h}h-${w}l${w} -${h}`,'#f1e4bb','stroke-width="2"'):timber(x,y,w,h,true)+box(x,y,w,h,'transparent','pointer-events="all"');
   else part=real?box(x,y,w,h,i===4?'#edbd80':'url(#rabat)')+path(`M${x} ${y+11}h${w}M${x} ${y+h-11}h${w}`,'#785032','stroke-width="3"'):timber(x,y,w,h)+(i===4?box(x,y,w,h,'#ffb041','opacity=".41"'):'');
   const mark=real&&i===meetPunt;
   ink+=`<g data-stuk="${i}" stroke="${mark?'#943a06':'#755236'}" stroke-width="${mark?3:1.2}">${part}</g>`;
   if(real&&i!==5&&w>fmt(size).length*11+6)ink+=t(x+w/2,y+h/2+6,fmt(size),18,'stroke="#fff9e3" stroke-width="5" paint-order="stroke" pointer-events="none"');
   if(i===4&&!real)marks+=path(`M${x} 153v12m0 -5h${w}m0 -7v12`,'#703908','stroke-width="2"')+
    (w>fmt(size).length*7+10?t(x+w/2,182,cm(size),Math.min(16,w/(fmt(size).length+2)*1.6),'class="maattekst" data-pick="verdeling"'):'')
  }
  return ink+marks
 };
 const gw=q*k,gx=35+pos*k;
 let scene='<image href="/assets/images/bomen-v3.webp" x="156" y="2" width="270" height="90" pointer-events="none"/>'+box(35,140,l*k,52,'url(#weide)')+box(35,140,l*k,52,'url(#spriet)')+box(gx+p*k,144,gw,48,'url(#waaltjes)')+front(false);
 for(const [i,x,y,size] of [[2,464,140,68],[0,447,159,42],[5,479,164,45],[1,28,155,50],[5,47,166,35]])if(!gate||x<gx-20||x>gx+gw+p*k+20)scene+='<g pointer-events="none">'+wash(x,y+size*.32,size*.56,size*.16)+art(i,x,y,size)+'</g>';
 if(gate){
  scene+=path(`M35 41v-12m0 6H${gx}m0 -6V57`,'#214d3a','stroke-width="1.8"')+t(Math.max(60,35+pos*k/2),23,cm(pos),17,'data-pick="positie" class="maattekst"');
 }
 scene+=path(`M35 198v10m0 -5h${l*k}m0 -5v10`)+t(35+l*k/2,226,cm(l),19,'data-pick="lijn" class="maattekst"');
 const measure=dim(26,34,458,cm(l))+front(true)+t(255,224,partNames[meetPunt]+' · maten in cm',20);
 const spans=n>7||!n?fmt(wood):items.filter(z=>[2,4].includes(z.type)).map(z=>fmt(z.size)).join(' cm + ');
 const chain=(gate?cm(q)+' opening + ':'')+cm(p*posts)+' palen + '+cm(n*s)+' voor het beslag + '+spans+' cm schermen = '+cm(l);
 const matched=count&&g.sides.every(z=>!z.count||z.cut===g.cut);
 const shortCuts=matched?count+' × '+cm(g.cut):cuts;
 const shorten=matched?cm(b-g.cut):g.sides.filter(z=>z.count).map(z=>cm(b-z.cut)).join(' / ');
 const tips=['Leg het lint tussen de binnenkanten van de twee poortpalen. De complete set vraagt '+cm(q)+'.','Meet over elke paal in de richting van de schutting. '+posts+' × '+cm(p)+' = '+cm(p*posts)+'.','Meet de schermen zelf van rand tot rand, zonder het beslag. Samen '+cm(wood)+'.','Meet tussen paal en scherm. Tel de ruimte links en rechts per scherm samen. Hier is dat '+cm(s)+' per vak.','Meet tussen de palen en trek '+cm(s)+' af voor het beslag. Op maat: '+cuts+'.'];
 return [scene,svgDetail(242,measure,'Schutting van voren. '+chain),count?'<b>Op maat · '+shortCuts+'</b> · '+shorten+' per pasdeel afkorten<br>'+(n-count)+(n-count===1?' heel scherm':' hele schermen')+' zonder zagen':'Geen scherm inkorten.',tips[meetPunt]+'<p>'+chain+'</p>']
}
function highlightPart(){
 const id=['opening','paal','paneel','ruimte','verdeling'][meetPunt];focusMeasure(id)
}

// Een greep beschrijft uitsluitend de projectie van een bestaande maat.
function handles(g){
 const arr=[],add=(id,name,x,y,dx,dy,x1,y1,x2,y2)=>arr.push({id,name,x,y,dx,dy,line:[x1,y1,x2,y2]});
 const {k,x,y}=projection;
 if(kind==='hek'){
  if(g.gate){
   add('positie','Poort',35+(g.pos+g.p+g.q/2)*k,109,k,0,35,35,35+g.pos*k,35);
   add('opening','Opening',35+(g.pos+g.p+g.q)*k,45,k,0,35+(g.pos+g.p)*k,56,35+(g.pos+g.p+g.q)*k,56)
  }
  add('lijn','Lengte',35+g.l*k,108,k,0,35+g.l*k,57,35+g.l*k,157)
 }else if(kind==='zand'){
  const W=g.l*k,H=g.w*k,d=projection.depth;
  add('lengte','Lengte',x+W,y+H*.5,k,0,x+W,y,x+W,y+H);
  add('breed','Breedte',x+W*.46,y+H,0,k,x,y+H,x+W,y+H);
  const a=220+g.a*d,b=220+g.b*d,split=$('#verloop').value==='ja';
  add('start',split?'Begin':'Dikte',split?96:255,a,0,d,84,a,426,b);
  if(split)add('eind','Einde',414,b,0,d,84,a,426,b)
 }else if(kind==='gras'){
  const W=(g.along?g.b:g.a)*k,H=(g.along?g.a:g.b)*k,sk=Math.tan(26*Math.PI/180)*.6;
  const top=157-H*.58;
  add('breed','Breedte',x+W-sk*H*.54,top+.324*H,k,0,x+W,top,x+W-sk*H,top+.6*H);
  add('lengte','Lengte',x+W*.42,top,0,-.58*k,x,top,x+W,top)
 }else{
  const {w,h,p,b,c,d,e,l,x:cut,y:depth}=g;
  const xy=(u,v)=>[projection.u+k*(u+.67*(v-h)),projection.v+k*(-.24*u+.46*(v-h))];
  function edge(id,name,A,B,f,dir){
   const [x1,y1]=xy(...A),[x2,y2]=xy(...B);
   const [dx,dy]=dir==='x'?[k,-.24*k]:dir==='-x'?[-k,.24*k]:dir==='y'?[.67*k,.46*k]:[-.67*k,-.46*k];
   add(id,name,x1+(x2-x1)*f,y1+(y2-y1)*f,dx,dy,x1,y1,x2,y2)
  }
  edge('diep','Diepte',[0,0],[w-cut,0],.59,'-y');
  const top=arr[0],raise=Math.min(1.48*k,98)+5;
  top.y-=raise;top.line[1]-=raise;top.line[3]-=raise;
  edge('breed','Breedte',[w,depth],[w,h],.84,'x');
  const [,px,py]=g.zones[1],gy=g.zones[2][2],[,bx,by,,bh]=g.zones[3];
  if(oprit&&picked==='pad'){
    arr.length=0;
    if(b)edge('opritLengte','Opritlengte',[px,py],[px+b,py],.51,'-y')
  }
  if(picked==='pad'&&b)edge('pad',oprit?'Oprit':'Pad',[px+b,py],[px+b,py+p],.83,'x');
  if(picked==='gazon')edge('gazon','Gras',[g.zones[2][1],gy],[g.zones[2][1]+g.g,gy],.67,'-y');
  if(picked==='terras'){
    arr.length=0; // Alleen het terras wijzigen, niet per ongeluk de hele tuin.
    const tw=g.zones[0][3],tx=g.zones[0][1],p=g.zones[0][2];
    edge('terras','Terrasdiepte',[tx,p],[tx+tw,p],.32,'-y');
    if(g.a>0)edge('terrasLinks','Vanaf links',[tx,p],[tx,p+g.a],.56,'x');
    if(g.a>0)edge('terrasBreedte','Terrasbreedte',[tx+tw,p],[tx+tw,p+g.a],.65,'x')
  }
  if(picked==='border')edge('border','Planten',[bx,by],[bx,by+bh],.27,'-x');
  if(picked==='schuur'){
   edge('schuur','Tuinhuis',[g.hx+d,g.hy],[g.hx+d,g.hy+g.hd],.55,'x');
   arr.at(-1).x+=64/canvas.getScreenCTM().a;
  }
  if(picked==='schuur'&&$('#huisD').value)edge('huisD','Diepte huisje',[g.hx,g.hy+g.hd],[g.hx+d,g.hy+g.hd],.86,'y');else if(!ligging&&(picked==='schuur'||picked==='vrij'))edge('achter','Achterstrook',[b,e],[picked==='schuur'?b+d:w,e],.86,'y');
  if(picked==='schuur'&&g.d){
   const h=arr.at(-1);h.x+=13/canvas.getScreenCTM().a;h.y+=24/canvas.getScreenCTM().a
  }
  if(cut&&picked!=='terras'){
   edge('hoekX','Hoek breed',[w-cut,0],[w-cut,depth],.12,'-x');
   edge('hoekY','Hoek diep',[w-cut,depth],[w,depth],.85,'y')
  }
 }
 return arr
}
function gateDraft(){
 const {lijn,positie,opening,paal,poort}=form.elements;
 if(poort.value!=='ja'){
  try{
   const l=parse(lijn);
   if(!drag)projection={k:424/l};
   $('#doorsnede').innerHTML=box(35,65,l*projection.k,88,'#f1e4ce','stroke="#94501e" stroke-dasharray="5 4"')+t(245,110,'Controleer de verdeling',18);
   return {gate:false,l}
  }catch(e){if(!e.id)throw e;return}
 }
 try{
  const l=parse(lijn),q=parse(opening),p=parse(paal),pos=parse(positie),span=Math.max(l,pos+2*p+q);
  if(!drag)projection={k:424/span};
  const k=projection.k,a=35+pos*k;
  $('#doorsnede').innerHTML=box(35,65,l*k,88,'#f1e4ce','stroke="#94501e" stroke-dasharray="5 4"')+box(a,55,p*k,106,'url(#staander)')+box(a+(p+q)*k,55,p*k,106,'url(#staander)')+'<g data-stuk="0">'+timber(a+p*k,66,q*k,82,true)+'</g>'+t(255,214,'Pas de maten aan',19);
  return {gate:true,l,q,p,pos}
 }catch(e){if(!e.id)throw e}
}
function moveTo(id,next){
 const el=form.elements[id];
 if(kind==='plan'&&id==='terrasLinks'&&result){
   const z=(drag?.geo||result.geo).zones[0],right=fix(z[1]+z[3]);
   const links=fix(Math.min(right-.1,Math.max(0,next)));
   const patch={terrasLinks:links,terrasBreedte:fix(right-links)};
   try{api.preview(patch)}catch{return}
   for(const [key,n] of Object.entries(patch))form.elements[key].value=fmt(n,3);
   render();return
 }
 const {value,notice}=kind==='plan'&&id==='gazon'?limitGrassLength(next):{value:next};
 const val=Math.min(id==='opritLengte'?measure('diep')-measure('terras')-measure('terrasAfstand'):id==='pad'&&oprit?measure('breed')-measure('border'):id==='terrasBreedte'?measure('breed')-measure('terrasLinks'):+el.dataset.max,Math.max(+el.dataset.min,value));
 if(kind==='plan'&&['terras','terrasBreedte'].includes(id)&&result){
   const patch=terrasWijziging({[id]:id==='terras'?fix(Math.max(.1,Math.min(val,result.geo.h-(ligging?0:result.geo.e)-measure('terrasAfstand')))):val});
   try{api.preview(patch)}catch{return}
   if('gazon' in patch)form.elements.gazon.value=fmt(patch.gazon,3);
   el.value=fmt(patch[id],3);
   el.dispatchEvent(new Event('input',{bubbles:true}));
   return
 }
 if(kind!=='plan'||id!=='gazon'||val!==measure(id)){
  el.value=fmt(val,3);
  el.dispatchEvent(new Event('input',{bubbles:true}));
 }
 if(notice)$('#hulp').textContent=notice
}
function setGesture(e,id){
 if(drag||!e.isPrimary||e.button!==0||!current.has(id))return;
 const h=current.get(id),start=measure(id);
 const inv=canvas.getScreenCTM().inverse();
 if(kind==='plan'){clearChoice();verlies=''}
 drag={id,pointer:e.pointerId,h,start,inv,point:new DOMPoint(e.clientX,e.clientY).matrixTransform(inv),projection:{...projection},geo:result?.geo,old:snapshot(),startWidth:lastWidth};
 mark(id);
 if(id==='pad'&&result){resetTrial();lastWidth=result.geo.b;marked=true}
 if(kind==='plan')cancelAnimationFrame(frame);
 stage.setPointerCapture(e.pointerId);e.preventDefault()
}
function dragMove(e){
 if(!drag||drag.pointer!==e.pointerId)return;
 const {id,h,inv,point,start}=drag,pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(inv);
 if(drag.moveTerrace){
   const {geo:g,projection:{k}}=drag;
   const a=(pt.x-point.x)/k,b=(pt.y-point.y)/k;
   const dx=(.46*a-.67*b)/.6208,dy=(.24*a+b)/.6208;
   if(!drag.moved&&Math.hypot(a,b)*k<3)return;
   drag.moved=true;
   const [,tx,p,tw,d]=g.zones[0],snap=n=>Math.round(n*20)/20;
   const patch={terrasLinks:fix(Math.min(g.w-tw,Math.max(0,tx+snap(dx)))),
    terrasAfstand:fix(Math.min(g.h-(g.ingedeeld?0:g.e)-d,Math.max(0,g.h-p-d-snap(dy))))};
   const gras=drag.old.fields.gazon;
   patch.gazon=gras===''?null:Math.min(Number(gras.replace(',','.')),fix(g.h-(g.ingedeeld?0:g.e)-d-patch.terrasAfstand));
   if(ligging)delete patch.gazon
   try{api.preview(patch)}catch{return}
   for(const [key,n] of Object.entries(patch))form.elements[key].value=n==null?'':fmt(n,3);
   render();return
 }
 const delta=((pt.x-point.x)*h.dx+(pt.y-point.y)*h.dy)/(h.dx**2+h.dy**2);
 const step=kind==='plan'&&['terrasLinks','terrasBreedte','terras'].includes(id)?.05:form.elements[id].dataset.unit==='m'?.01:kind==='hek'?1:.1;
 let v=fix(start+Math.round(delta/step)*step);
 if(id==='positie')v=Math.max(0,Math.min(v,drag.geo?drag.geo.l-drag.geo.q-2*drag.geo.p:measure('lijn')-measure('opening')-2*measure('paal')));
 if(v!==measure(id))moveTo(id,v)
}
function endGesture(e){
 if(!drag||drag.pointer!==e.pointerId)return;
 const {old}=drag;drag=null;
 if(e.type==='pointercancel'||(!result&&kind==='plan'&&['terras','terrasBreedte'].includes(old.picked))||!different(old,snapshot()))applyState(old);
 else if(different(old,snapshot()))remember(old);
 mark(null);render()
}
function nudge(e,h){
 const el=form.elements[h.id],step=(el.dataset.unit==='m'?.01:kind==='hek'?1:.1)*(e.shiftKey?10:1);
 let n=measure(h.id),max=h.id==='positie'?Math.max(0,measure('lijn')-2*measure('paal')-measure('opening')):+el.dataset.max;
 switch(e.key){
  case 'ArrowRight':case 'ArrowUp':n+=step;break;
  case 'ArrowLeft':case 'ArrowDown':n-=step;break;
  case 'Home':n=+el.dataset.min;break;
  case 'End':n=max;break;
  case 'Enter':case ' ':focusMeasure(h.id);break;
  default:return
 }
 e.preventDefault();
 if(e.key!=='Enter'&&e.key!==' ')moveTo(h.id,Math.min(n,max))
}

let drag=null,projection={},previous,typing,saveTyping,activeId;
const current=new Map(),historyList=[],canvas=$(kind==='plan'?'#erf':'#detailtekening');
const stage=document.createElement('div'),labels=document.createElement('div'),bar=document.createElement('div');
const snapshot=()=>({fields:values(),turn,verdeling,beforePad,lastWidth,picked});
const different=(a,b)=>a.turn!==b.turn||a.verdeling!==b.verdeling||JSON.stringify(a.fields)!==JSON.stringify(b.fields);
function remember(s){
 historyList.push(s);
 if(historyList.length>80)historyList.shift()
}
function applyState(s){
 clearChoice();verlies='';ligging=leesLigging(s.fields._ligging);basisRuimte=leesRuimte(s.fields._ruimte);invulling=leesVakken(s.fields._vakken);overdracht=s.fields._gras||null;
 resetTrial();
 for(const el of controls)el.value=s.fields[el.name];
 ({turn,verdeling,beforePad,picked,lastWidth}=s);marked=beforePad!==null;
 previous=s;saveTyping=null;info.textContent=''
}
function measure(id){
 const v=form.elements[id].value;
 if(id==='terrasBreedte'&&!v)return measure('breed');
 return id==='gazon'&&!v?(result?.geo.l??0):Number(v.replace(',','.'))
}
function focusMeasure(id){
 const el=form.elements[id];if(!el||el.disabled)return;
 const basisBlad=el.closest('#tuinblad')
 if(basisBlad?.hidden)$('#bladknop').click()
 if(el.closest('#startmaat')&&!el.getClientRects().length)$('#indeling-terug').click()
 if(!el.getClientRects().length)switchMode(true);
 const more=el.closest('details');if(more)more.open=true;
 el.focus({preventScroll:true});el.select?.();el.scrollIntoView({block:'center',behavior:'instant'});mark(id)
}
function mark(id){
 activeId=drag?.id||id;
 for(const el of controls)el.labels[0].classList.toggle('actief',el.id===activeId);
 stage.querySelectorAll('[data-edge],[data-handle]').forEach(node=>node.classList.toggle('actief',(node.dataset.edge||node.dataset.handle)===activeId));
 labels.querySelectorAll('button').forEach(node=>node.classList.toggle('actief',node.dataset.field===activeId))
}
function setupEditor(){
 stage.className='werkbeeld';labels.className='maatlint';bar.className='handelingen';
 canvas.before(stage);stage.append(canvas);stage.after(labels);stage.before(bar);
 if(kind!=='plan')canvas.setAttribute('viewBox',kind==='zand'?'0 0 510 360':'0 0 510 242');
 bar.innerHTML=(kind==='plan'?'':'<span>Sleep een rand of tik op een maat.</span>')+'<button type="button" id="herstel" aria-label="Laatste wijziging ongedaan maken" title="Laatste wijziging ongedaan maken">↶ Ongedaan maken</button><button type="button" id="opnieuw">Voorbeeld herstellen</button>';
 $('#herstel').onclick=()=>{if(historyList.length){applyState(historyList.pop());render()}};
 $('#opnieuw').onclick=()=>$('#voorbeeld').click();
 if(kind==='hek'){
  const pos=document.createElement('div');pos.className='poortkeuze';
  pos.innerHTML='<span>Poort</span>'+['Links','Midden','Rechts','Geen poort'].map((txt,i)=>'<button type="button" data-place="'+i+'">'+txt+'</button>').join('');
  labels.after(pos);
  pos.onclick=e=>{
   const i=Number(e.target.dataset.place);if(!Number.isInteger(i))return;
   $('#poort').value=i===3?'nee':'ja';
   if(i<3){
    const len=measure('lijn')-2*measure('paal')-measure('opening');
    if(Number.isFinite(len))$('#positie').value=fmt(Math.max(0,len*i/2),3)
   }
   render()
  };
  $('#gereedschap').insertAdjacentHTML('beforeend','<small>Per kant · het linker uiteinde blijft staan.</small>')
 }
 if(kind==='plan'){
  $('#vrijruimte').outerHTML='<button type="button" id="vrijruimte"></button>';
  $('#totaal').outerHTML='<span id="totaal" role="button" tabindex="0" aria-label="Pas de tuinmaten aan"></span>';
  $('#totaal').onclick=()=>focusMeasure('breed');
  $('#totaal').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();focusMeasure('breed')}};
  $('#vrijruimte').onclick=()=>$('[data-kies=vrij]').click()
 }
 stage.addEventListener('pointerdown',e=>{
  const id=e.target.closest('[data-handle]')?.dataset.handle||(e.target.closest('[data-stuk="0"]')?'positie':null);
  if(id)setGesture(e,id);
  else if(kind==='plan'&&picked==='terras'&&e.target.closest('[data-vlak="terras"]')&&result?.geo.a&&!drag){
    setGesture(e,'terrasLinks');
    if(drag)drag.moveTerrace=true
  }
 });
 stage.addEventListener('pointermove',dragMove);
 for(const type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,endGesture);
 canvas.addEventListener('click',e=>{
  const id=e.target.closest('[data-pick]')?.dataset.pick;
  if(id){e.stopPropagation();focusMeasure(id)}
 },true);
 for(const el of [...controls,$('#maatvak'),$('#maatvak_breedte')].filter(Boolean)){
  el.addEventListener('focus',()=>{typing=el.tagName==='INPUT'?el:null;saveTyping=null;mark(el.id==='maatvak'?parts[picked][2]:el.id==='maatvak_breedte'?'terrasBreedte':el.id)});
  el.addEventListener('blur',()=>{typing=saveTyping=null;mark(null)})
 }
 window.addEventListener('resize',place);
 new ResizeObserver(place).observe(stage)
}
function place(){
 const matrix=canvas.getScreenCTM();if(!matrix||!stage.clientWidth)return;
 const rect=stage.getBoundingClientRect(),placed=[];
 const cottageBox=kind==='plan'&&result?$('#land [data-vlak="schuur"] rect[fill="url(#pannen)"]')?.closest('[data-vlak]')?.getBoundingClientRect():null;
 const coversShed=(u,v)=>cottageBox&&u+rect.left+23>cottageBox.left&&u+rect.left-23<cottageBox.right&&v+rect.top+23>cottageBox.top&&v+rect.top-23<cottageBox.bottom;
 for(const h of current.values()){
  const pt=new DOMPoint(h.x,h.y).matrixTransform(matrix),node=h.node;
  if(!result&&kind!=='hek'&&drag?.id===h.id){
   const delta=measure(h.id)-drag.start;
   pt.x+=delta*h.dx*matrix.a;pt.y+=delta*h.dy*matrix.d
  }
  const clamp=(a,b)=>Math.max(22,Math.min(a,b-22));
  let x=clamp(pt.x-rect.left,rect.width),y=clamp(pt.y-rect.top,rect.height);
  const close=(x,y)=>coversShed(x,y)||placed.some(([u,v])=>Math.abs(u-x)<44&&Math.abs(v-y)<44);
  if(close(x,y)){
   for(let r=46;r<Math.max(165,rect.width)&&close(x,y);r+=46)for(const [a,b] of [[1,0],[0,1],[0,-1],[-1,0],[1,1],[-1,-1],[1,-1],[-1,1]]){
    const u=clamp(x+a*r,rect.width),v=clamp(y+b*r,rect.height);
    if(!close(u,v)){x=u;y=v;break}
   }
  }
  placed.push([x,y]);node.style.left=x+'px';node.style.top=y+'px';
  const to=new DOMPoint(rect.left+x,rect.top+y).matrixTransform(matrix.inverse());
  h.edge.setAttribute('d','M'+h.line.join(' ')+'M'+(h.id==='schuur'?h.x-64/matrix.a:h.id==='achter'&&picked==='schuur'?h.x-13/matrix.a:h.x)+' '+(h.id==='achter'&&picked==='schuur'?h.y-24/matrix.a:h.y)+'L'+to.x+' '+to.y)
 }
}
function updateHandles(){
 const isPlan=kind==='plan',g=result?.geo||(kind==='hek'?gateDraft():null);
 let next=g&&!overdracht?handles(g):[];
 if(!g&&drag)next=[...current.values()];
 if(!g&&drag&&drag.geo&&isPlan){
  const {w,h,x,y}=drag.geo;
  const W=measure('breed'),H=measure('diep'),{k,u,v}=projection;
  const screen=(a,b)=>[u+k*(a+.67*(b-H)),v+k*(-.24*a+.46*(b-H))].join(' ');
  $('#land').innerHTML=path('M'+[[0,0],[Math.max(0,W-x),0],[Math.max(0,W-x),y],[W,y],[W,H],[0,H]].map(a=>screen(...a)).join('L')+'Z','#973e1f','stroke-width="4" stroke-dasharray="8 4"')+t(370,247,'Deze indeling past niet',25,'class="maattekst"');
 }
 stage.classList.toggle('ongeldig',!result);
 if(!g&&!drag)stage.dataset.alert='Controleer je maten hieronder';else delete stage.dataset.alert;
 for(const [id,h] of current)if(!next.some(n=>n.id===id)){
  h.node.remove();h.edge.remove();h.label.remove();current.delete(id)
 }
 for(const h of next){
  const id=h.id;
  if(!current.has(id)){
   const node=document.createElement('button'),edge=document.createElementNS(canvas.namespaceURI,'path'),label=document.createElement('button');
   node.type=label.type='button';node.dataset.handle=id;node.setAttribute('role','slider');edge.dataset.edge=id;label.dataset.field=id;
   node.innerHTML='<span aria-hidden="true">'+(!h.dx?'↕':!h.dy?'↔':h.dy*h.dx<0?'↔':'&#10529;')+'</span>';
   stage.append(node);canvas.append(edge);labels.append(label);
   label.onclick=()=>focusMeasure(id);
   for(const btn of [node,label]){
    for(const ev of ['pointerenter','focus'])btn.addEventListener(ev,()=>mark(id));
    for(const ev of ['pointerleave','blur'])btn.addEventListener(ev,()=>mark(null))
   }
   node.onkeydown=e=>nudge(e,current.get(id));
   node.onclick=e=>{if(e.detail===0)focusMeasure(id)};
   current.set(id,{node,edge,label})
  }
  const {node,label}=Object.assign(current.get(id),h),el=form.elements[id],v=measure(id);
  if(id==='terrasLinks')node.title='Sleep de linkerrand van het terras';
  if(id==='terrasBreedte')node.title='Sleep de rechterrand van het terras';
  const val=(Number.isFinite(v)?metEenheid(fmt(v,3),el.dataset.unit):'—');
  const max=id==='positie'?Math.max(0,measure('lijn')-2*measure('paal')-measure('opening')):
    id==='terrasBreedte'?measure('breed')-measure('terrasLinks'):
    id==='terrasLinks'?measure('terrasLinks')+measure('terrasBreedte')-.1:
    id==='opritLengte'?measure('diep')-measure('terras')-measure('terrasAfstand'):id==='terras'?measure('diep')-measure('achter')-measure('terrasAfstand'):+el.dataset.max;
  for(const [key,value] of Object.entries({label:el.labels[0].querySelector('span').textContent,valuemin:el.dataset.min,valuemax:Math.max(v,max),valuenow:v,valuetext:val,orientation:h.dx?'horizontal':'vertical',controls:id}))node.setAttribute('aria-'+key,value);
  label.textContent=h.name+' '+val+(id==='gazon'&&!el.value?' · automatisch':'')
 }
 if(kind==='hek'){
  const room=measure('lijn')-measure('opening')-2*measure('paal');
  document.querySelectorAll('[data-place]').forEach((btn,i)=>btn.setAttribute('aria-pressed',String($('#poort').value==='nee'?i===3:i<3&&room>=0&&Math.abs(measure('positie')-room*i/2)<.00051&&(room>0||i===0))));
 }
 if(!result){
  $('#regels').replaceChildren();$('#schets').replaceChildren();$('#kop').textContent='';plain='';
  document.querySelectorAll('[data-send]').forEach(b=>b.disabled=true);
  if(!isPlan)$('#meetbeeld').replaceChildren()
 }
 mark(activeId);place()
}
function render(jump=false){
 const state=snapshot();
 if(previous&&!drag&&!gesture&&different(previous,state)){
  if((kind!=='plan'||!problem)&&(!typing||saveTyping!==typing))remember(previous);
  saveTyping=typing
 }
 previous=state;
 $('#terugstap').disabled=!historyList.length;
 const ok=paint(jump);
 if(kind==='plan')previous=snapshot();
 if(kind!=='huis'){$('#herstel').disabled=!historyList.length;updateHandles()}
 drawBoard();
 if(kind==='plan' && plannerReady){herkenOprit();if(!gesture&&!drag)window.dispatchEvent(new Event('tuin:berekend'))}
 if(kind==='plan'&&ok&&plannerReady&&!drag&&!gesture)persistDesign();
 return ok
}

// Rechthoeken [links, achter, breedte, diepte] in meters. Elk snijpunt
// wordt met dezelfde precisie verwerkt als de vaste vakken.
const gebruik={gras:'Gras',planten:'Planten',grind:'Grind',stenen:'Bestrating',vrij:'Vrij laten'};
let invulling=[],overdracht=null,verlies='',keus=null;
const breedteVan=([x,y,w])=>fix(x+w),diepteVan=([x,y,w,h])=>fix(y+h);
const somM2=rs=>fix(rs.reduce((n,[x,y,w,h])=>n+w*h,0));
const schoon=rs=>rs.map(r=>r.map(fix)).filter(a=>a[2]>0&&a[3]>0);
function snij(r,s){
 const x=Math.max(r[0],s[0]),y=Math.max(r[1],s[1]);
 return [x,y,fix(Math.min(breedteVan(r),breedteVan(s))-x),fix(Math.min(diepteVan(r),diepteVan(s))-y)]
}
function trekAf(r,s){
 if(!overlap(r,s))return [r];
 const [a,b]=r,[x,y,w,h]=snij(r,s),e=fix(y+h);
 return schoon([[a,b,r[2],fix(y-b)],[a,y,fix(x-a),h],[fix(x+w),y,fix(breedteVan(r)-x-w),h],[a,e,r[2],fix(diepteVan(r)-e)]])
}
function voegSamen(rs){
 const ret=rs.map(r=>r.slice());
 for(let i=0;i<ret.length;i++)for(let j=i+1;j<ret.length;j++){
  const a=ret[i],b=ret[j];
  if(a[1]===b[1]&&a[3]===b[3]&&(breedteVan(a)===b[0]||breedteVan(b)===a[0])){
   ret[i]=[Math.min(a[0],b[0]),a[1],fix(a[2]+b[2]),a[3]]
  }else if(a[0]===b[0]&&a[2]===b[2]&&(diepteVan(a)===b[1]||diepteVan(b)===a[1])){
   ret[i]=[a[0],Math.min(a[1],b[1]),a[2],fix(a[3]+b[3])]
  }else continue;
  ret.splice(j,1);i=-1;break
 }
 return ret.sort((a,b)=>a[1]-b[1]||a[0]-b[0])
}
function vakken(g,oude,huis){
 const vast=schoon(g.zones.slice(0,4).map(a=>a.slice(1,5)).concat([[fix(g.w-g.x),0,g.x,g.y],huis]));
 let open=[[0,0,g.w,g.h]];
 for(const r of vast)open=open.flatMap(q=>trekAf(q,r));
 open=voegSamen(open);
 const eigen=[],verliesPerSoort={},totals={gras:0,planten:0,grind:0,stenen:0};
 for(const a of oude){
  const delen=voegSamen(schoon(open.map(r=>snij(a.rect,r))));
  const om=somM2(delen),diff=fix(somM2([a.rect])-om);
  if(diff>0)verliesPerSoort[a.type]=fix((verliesPerSoort[a.type]||0)+diff);
  totals[a.type]=fix(totals[a.type]+om);
  for(const rect of delen)eigen.push({type:a.type,rect});
  open=open.flatMap(r=>trekAf(r,a.rect))
 }
 open=voegSamen(open);
 const rest=somM2(open),totaal=fix(g.w*g.h-g.x*g.y);
 const gras=schoon([g.zones[2].slice(1,5),...eigen.filter(a=>a.type==='gras').map(a=>a.rect)]);
 if(Math.abs(rest+somM2(eigen.map(a=>a.rect))+somM2(vast)-g.w*g.h)>1e-7)throw Error('Controle oppervlak mislukt');
 const melding=Object.entries(verliesPerSoort).map(([type,n])=>area(n)+' minder '+gebruik[type].toLowerCase()).join(' · ');
 return {open,eigen,gras,totals,rest,totaal,melding}
}
function leesVakken(a){
 return Array.isArray(a)?a.filter(t=>Object.hasOwn(gebruik,t?.type)&&t.type!=='vrij'&&Array.isArray(t.rect)&&t.rect.length===4&&t.rect.every(v=>Number.isFinite(v)&&v>=0&&v<=100)&&t.rect[2]&&t.rect[3]):[]
}
function plaatsNaam(g,r){
 const [x,y,w,h]=r;
 if(g.d&&y<g.hy+g.hd&&diepteVan(r)>g.hy){
  if(x>=g.hx+g.foot-1e-8)return 'Rechts van het tuinhuis';
  if(breedteVan(r)<=g.hx+1e-8)return 'Links van het tuinhuis'
 }
 return (y+h/2<g.h/3?'Achter':y+h/2>g.h*.67?'Voor':'Midden')+(w>=g.w*.8?'':x+w/2>g.w*.55?' rechts':x+w/2<g.w*.45?' links':' in de tuin')
}
function uitPlan(R){
 const g=R.geo;
 const basis=gesture?.deel?invulling:gesture?.old.fields._vakken??drag?.old.fields._vakken??invulling;
 const v=vakken(g,basis,g.zones[4].slice(1,5));
 if(v.melding&&basis.some(vak=>overlap(vak.rect,g.zones[0].slice(1,5)))){
   const id=drag?.id||gesture?.veld||document.activeElement?.id;
   stop(id==='terras'?'terras':'terrasBreedte','Je terras overlapt een eigen vak. Maak het terras kleiner of pas eerst dat vak aan.');
 }
 if(v.melding||gesture||drag)verlies=v.melding;
 invulling=v.eigen;Object.assign(g,v);
 if(g.ingedeeld)ligging=g.zones.map(z=>z.slice(1,5));
 const n=somM2(v.gras);g.grasTotaal=n;
 if(v.eigen.length){
  R.rows=R.rows.slice(0,5).map((row,i)=>i===2?['3. Gras in het vaste vak',row[1]]:row);
  for(const [type,om] of Object.entries(v.totals))if(om)R.rows.push([gebruik[type]+' in gekozen vakken',area(om)]);
  if(v.totals.planten)R.rows.push(['Planten samen',area(v.totals.planten+g.c*g.band)]);
  R.rows.push(['Netto tuin',area(v.totaal)],['Ingedeeld',area(v.totaal-v.rest)],['Vrije ruimte',area(v.rest)]);
 }
 R.main=area(v.rest)+' vrij';
 if(n){
  const q=legplan(v.gras,40,250,5,turn);g.leg=q;
  if(v.eigen.length)R.rows.push(['Gras samen',area(n)],['Graszoden · 40 × 250 cm, 5% extra',rollen(q.n)]);
  if(v.totals.gras||!R.routes.gras)R.routes.gras={_gras:v.gras,richting:turn};
 }else R.routes.gras=null;
 return R
}
const rollen=n=>n+(n===1?' rol':' rollen');
const baanTekst=q=>[...q.lengtes].sort((a,b)=>b[0]-a[0]).map(([len,n])=>n+' × '+m(len)).join(' · ');
// Veeg per rolbreedte over het vlak. Een baan mag alleen over een grens
// heen doorlopen wanneer er langs die grens werkelijk gras aansluit.
function legplan(vakken,B,L,r,richting,vergelijk=true){
 const along=richting==='lang',step=B/100;
 const rs=schoon(vakken).map(([x,y,w,h])=>along?[x,y,w,h]:[y,x,h,w]);
 const start=Math.min(...rs.map(t=>t[0])),end=Math.max(...rs.map(breedteVan)),bands=[],lengtes=new Map();
 let len=0;
 for(let i=0;i<whole((end-start)/step);i++){
  const a=fix(start+i*step),b=fix(a+step);
  const stukken=rs.filter(r=>r[0]<b&&breedteVan(r)>a).map(([x,y,w,h])=>[Math.max(x,a),y,fix(Math.min(b,x+w)-Math.max(x,a)),h]).sort((l,r)=>l[1]-r[1]);
  // Verbonden delen in deze baan. Een gat blijft een gat, ook na draaien.
  let clusters=[];
  for(const t of stukken){
   const links=[],rest=[];
   for(const c of clusters){
    const raakt=c.some(s=>Math.min(breedteVan(s),breedteVan(t))-Math.max(s[0],t[0])>1e-9&&diepteVan(s)>=t[1]||Math.min(diepteVan(s),diepteVan(t))-Math.max(s[1],t[1])>1e-9&&(breedteVan(s)===t[0]||breedteVan(t)===s[0]));
    (raakt?links:rest).push(c)
   }
   clusters=[...rest,[...links.flat(),t]]
  }
  for(const c of clusters){
   const y=Math.min(...c.map(t=>t[1])),h=fix(Math.max(...c.map(diepteVan))-y);
   const baan={i,y,h,a,rects:c.map(([x,y,w,h])=>along?[x,y,w,h]:[y,x,h,w])};
   bands.push(baan);len=fix(len+h);lengtes.set(h,(lengtes.get(h)||0)+1)
  }
 }
 const net=somM2(vakken),cut=fix(step*len),need=fix(cut*(1+r/100)),unit=B*L/10000,n=whole(need/unit);
 const q={along,bands,len,lanes:bands.length,net,cut,need,n,unit,B,L,lengtes,vakken};
 if(vergelijk)q.other=legplan(vakken,B,L,r,along?'breed':'lang',false);
 return q
}
function grasResult(v){
 const q=legplan(overdracht,v.rolbreed,v.rollang,v.reserve,v.richting);
 const {net,cut,need,len,unit,n,other}=q;
 return {geo:q,main:rollen(n),diagram:'',rows:[
 ['Gras uit je tuinplan',area(net)],['Per rol',cm(q.B)+' × '+cm(q.L)],['Banen',baanTekst(q)],['Vóór reserve',m(len)+' strekkend'],['Snijverlies',area(cut-net)],['Volle baanbreedtes',area(cut)],['Reserve · '+fmt(v.reserve)+'%',area(need-cut)],['Nodig vóór afronden',area(need)],['Hele rollen',rollen(n)+' · '+area(n*unit)],['Na afronden over',area(n*unit-need)],['Andere richting',baanTekst(other)+' · '+m(other.len)+' · '+rollen(other.n)],...costs(v,n,'rol')],
 notes:['We snijden de banen op volgorde van de rol. Alleen een restant op volle rolbreedte gaat mee naar de volgende baan. Een smalle zijstrook telt helemaal als snijverlies. Dit kan extra naden geven en is geen garantie op de kleinst mogelijke bestelling.']}
}
function grasBeeld(q,k,X,Y){
 let out='',over=0;
 for(const {rects,i,h,y} of q.bands){
  const stops=[];let pos=over||q.L/100;
  for(let n=0;pos<h-1e-8&&n<150;n++,pos+=q.L/100)stops.push(y+pos);
  over=fix((q.L/100-(fix(h-over)%(q.L/100)))%(q.L/100));
  for(const [x,v,w,d] of rects){
   const a=X+x*k,b=Y+v*k,c=w*k,f=d*k;
   out+=box(a,b,c,f,i%2?'#92ac54':'#abc664')+box(a,b,c,f,'url(#spriet)');
   const l=q.along?'M'+a+' '+b+'v'+f+'M'+(a+c)+' '+b+'v'+f:'M'+a+' '+b+'h'+c+'M'+a+' '+(b+f)+'h'+c;
   out+=path(l,'#537037','stroke-width=".9"');
   for(const u of stops)if(q.along?u>=v&&u<v+d:u>=x&&u<x+w)out+=path(q.along?'M'+a+' '+(Y+u*k)+'h'+c:'M'+(X+u*k)+' '+b+'v'+f,'#436133','stroke-dasharray="4 2"')
  }
 }
 return out
}
function grasSchets(q,W,H){
 const a=Math.min(...q.vakken.map(r=>r[0])),b=Math.min(...q.vakken.map(r=>r[1])),w=fix(Math.max(...q.vakken.map(breedteVan))-a),h=fix(Math.max(...q.vakken.map(diepteVan))-b);
 const k=Math.min((W-94)/w,(H-76)/h),x=(W-w*k)/2,y=(H-h*k)/2+10;
 return dim(x,y-10,w*k,m(w))+dim(x-8,y+h*k,h*k,m(h),true)+grasBeeld(q,k,x-a*k,y-b*k)
}
function grasDetail(q){
 return [grasSchets(q,510,242),svgDetail(270,grasSchets(q,510,270),'De echte vorm van het gras'),'<b>'+rollen(q.n)+'</b> · '+m(q.len)+' strekkend · andersom '+rollen(q.other.n),baanTekst(q)+'. De maatlijnen geven de uiterste maten. Alleen de groene delen tellen mee.']
}

function vormVelden(){
 const ouder=$('#lengte').closest('fieldset');
 for(const id of ['lengte','breed'])$('#'+id).labels[0].hidden=!!overdracht;
 if(!$('#terugPlan6')){
  ouder.insertAdjacentHTML('beforeend','<div id="terugPlan6"><p>Je rekent met de groene vakken uit je eigen tuin. Pas de vorm daar aan of begin met een losse rechthoek.</p><a href="/tuinaanleg/#planner">Terug naar je tuinplan</a> <button type="button" id="los6">Losse rechthoek</button></div>');
  $('#los6').onclick=()=>{overdracht=null;render()}
 }
 $('#terugPlan6').hidden=!overdracht;
 ouder.querySelector('legend + p').hidden=!!overdracht
}

let deel=null,highlight=null;
function stroken(g){
 return [...g.open.map(rect=>({type:'vrij',rect})),...g.eigen]
}
function dekking(v,k,X=0,Y=0){
 const [x,y,w,h]=v.rect,a=X+x*k,b=Y+y*k,W=w*k,H=h*k;
 const col={gras:'url(#weide)',stenen:'url(#waaltjes)',planten:'#719448',grind:'url(#split6)',vrij:'#f7ebcf'}[v.type];
 let s=box(a,b,W,H,col);
 if(v.type==='planten'){
  const n=Math.min(36,Math.ceil(W/24)),m=Math.min(24,Math.ceil(H/26));
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)s+=art([0,1,3][(i+j)%3],a+W*(i+.5)/n,b+H*(j+.5)/m,Math.min(W/n,H/m)*1.12)
 }
 return s
}
function dekPlan(g,X,Y,k,actief){
 const items=stroken(g);
 let s=items.map(v=>dekking(v,k,X,Y)).join('');
 if(g.leg)s+='<g pointer-events="none">'+grasBeeld(g.leg,k,X,Y)+'</g>';
 if(!actief)return s;
 return s+items.map(({type,rect},i)=>{
  const [x,y,w,h]=rect,naam=(type==='vrij'?'Vrij':gebruik[type])+' · '+plaatsNaam(g,rect)+' · '+area(w*h);
  const a=X+x*k,b=Y+y*k,W=w*k,H=h*k;
  return `<g data-vak="${i}" tabindex="0" role="button" aria-label="${naam}" aria-pressed="${keus===i}">${box(a,b,W,H,'transparent','class="vlakrand"')}${type==='vrij'&&!(keus===i&&mode)&&W>=44&&H>=30?t(a+W/2,b+H/2+6,'Vrij',16):''}</g>`
 }).join('')
}
function markeer(i){
 highlight=i;
 for(const el of sheet.querySelectorAll('[data-vak]'))el.classList.toggle('licht',i===+el.dataset.vak)
}
function selecteer(i){
 if(!result)return;
 const g=result.geo,entry=stroken(g)[i];if(!entry)return;
 $('#deelbreedte').removeAttribute('aria-invalid');$('#fout6').textContent='';keus=i;slot=0;$('#vak').value=0;
 const [x,y,w,h]=entry.rect;
 let max=w;
 if(entry.type!=='vrij'){
  let extend;
  do{
   extend=g.open.find(([a,b,c,d])=>a===fix(x+max)&&b<=y&&fix(b+d)>=fix(y+h));
   if(extend)max=fix(max+extend[2])
  }while(extend)
 }
 deel={x,y,w,h,max,type:entry.type,basis:invulling.filter((a,j)=>j!==i-g.open.length)};
 drawBoard();markeer(i)
}
function kiesType(type){
 if(!deel)return;
 $('#fout6').textContent='';
 const {x,y,w,h,basis}=deel;
 invulling=type==='vrij'?basis:[...basis,{rect:[x,y,w,h],type}];
 verlies='';keus=null;deel=null;render();
 if(type!=='vrij'&&result)selecteer(result.geo.open.length+invulling.length-1)
}
function maakDeel(w){
 if(!deel||!Number.isFinite(w)||w<=0||w>deel.max+1e-8)return;
 deel.w=fix(w);$('#deelbreedte').removeAttribute('aria-invalid');$('#fout6').textContent='';
 if(deel.type!=='vrij'){
  const {x,y,h,type,basis}=deel;
  invulling=[...basis,{type,rect:[x,y,deel.w,h]}];
  if(gesture)gesture.deel=true;
  render()
 }else drawBoard()
}
function buurGras(r,g){
 const [x,y]=r;
 return g.gras.some(t=>
  (t[0]===breedteVan(r)||x===breedteVan(t))&&Math.min(diepteVan(t),diepteVan(r))>Math.max(t[1],y)||
  (t[1]===diepteVan(r)||y===diepteVan(t))&&Math.min(breedteVan(t),breedteVan(r))>Math.max(t[0],x))
}
function regelsVoorStroken(){
 const g=result?.geo,regel=$('#ruimte6'),menu=$('#bestemming');
 regel.hidden=!g;menu.hidden=!deel||!g;
 if(!g)return;
 const items=stroken(g);
 if(deel&&deel.type!=='vrij')keus=g.open.length+invulling.length-1;
 const html=items.map(({type,rect},i)=>`<div class="stukregel"><button type="button" data-strook="${i}">${type==='vrij'?'Vrij':gebruik[type]} · ${plaatsNaam(g,rect)} · ${area(somM2([rect]))}</button>${type==='vrij'&&buurGras(rect,g)?'<button type="button" data-bij="'+i+'" aria-label="Voeg '+area(somM2([rect]))+' '+plaatsNaam(g,rect)+' toe aan gras">+ Gras</button>':''}</div>`).join('');
 if(regel.dataset.lijst!==html){
  regel.dataset.lijst=html;
  $('#stukken').innerHTML=html
 }
 $('#vrijhint').hidden=!g.rest||!!deel;
 $('#totaal6').textContent='Vrije ruimte · '+area(g.rest);
 $('#bericht6').textContent=verlies;
 $('#gras6').textContent=g.leg?area(g.grasTotaal)+' gras · '+rollen(g.leg.n)+' →':'';
 $('#gras6').hidden=!g.leg;
 if(!menu.hidden){
  $('#naam6').textContent=area(deel.w*deel.h);
  for(const btn of menu.querySelectorAll('[data-soort]'))btn.setAttribute('aria-pressed',String(btn.dataset.soort===deel.type));
  $('#deelmaat6').hidden=!mode;
  if(document.activeElement!==$('#deelbreedte'))$('#deelbreedte').value=fmt(deel.w);
  $('#max6').textContent='van '+m(deel.max);
  $('#deelroute').hidden=!['grind','stenen','planten'].includes(deel.type);
  $('#deelroute').textContent={grind:'Bereken grind voor ',stenen:'Klinkers · neem over ',planten:'Tuinaarde · neem over '}[deel.type]+area(deel.w*deel.h)
 }
}
function initKeuze(){
 board.insertAdjacentHTML('beforeend',`<div id="ruimte6" hidden>
 <div id="bericht6" role="status"></div><div class="vrijregel"><strong id="totaal6"></strong><button type="button" id="gras6"></button></div>
 <div id="stukken"></div><small id="vrijhint">Licht betekent vrij in je plan. Kies het vlak om het in te vullen.</small></div>
 <div id="bestemming" hidden>
 <div class="vrijregel"><strong>Wat wil je hier? <span id="naam6"></span></strong><button type="button" id="sluit6" aria-label="Keuze sluiten">×</button></div>
 <div class="soorten">${Object.entries(gebruik).map(([k,v])=>`<button type="button" data-soort="${k}">${v}</button>`).join('')}</div>
 <label id="deelmaat6">Breedte vanaf links <input inputmode="decimal" id="deelbreedte" autocomplete="off" maxlength="7"> m <span id="max6"></span></label>
 <div id="fout6" role="alert"></div><button id="deelroute" type="button" hidden></button></div>`);
 const route=$('#deelroute');
 route.onclick=()=>{
  const value=fix(deel.w*deel.h);
  if(deel.type==='grind'){
   try{sessionStorage.setItem('krt-eenmalig-v1',JSON.stringify({dest:'grind-berekenen',value,time:Date.now()}))}
   catch{message.hidden=false;message.textContent='Opslaan lukt niet. Neem '+area(value)+' handmatig over.';return}
   location.assign('/grind-berekenen/');return
  }
  const link=deel.type==='stenen'?'/klinkers-per-m2-berekenen/':'/m3-berekenen/';
  $('#fout6').innerHTML='Neem '+m(deel.w)+' × '+m(deel.h)+' ('+area(value)+') over. <a href="'+link+'">Open de rekenhulp →</a>'
 };
 for(const el of [sheet,$('#stukken')]){
  const index=e=>{const t=e.target.closest('[data-vak],[data-strook]');return t?Number(t.dataset.vak??t.dataset.strook):null};
  for(const ev of ['pointerover','focusin'])el.addEventListener(ev,e=>{if(index(e)!=null)markeer(index(e))});
  for(const ev of ['pointerout','focusout'])el.addEventListener(ev,e=>{if(index(e)!=null)markeer(null)});
  el.addEventListener('click',e=>{const i=index(e);if(i!=null){$('#fout6').textContent='';selecteer(i);if(!e.detail)$('#bestemming [data-soort]').focus({preventScroll:true})}});
  el.addEventListener('keydown',e=>{if(el===sheet&&index(e)!=null&&['Enter',' '].includes(e.key)){e.preventDefault();selecteer(index(e));$('#bestemming [data-soort]').focus({preventScroll:true})}})
 }
 $('#stukken').addEventListener('click',e=>{
  if(e.target.dataset.bij!=null){selecteer(+e.target.dataset.bij);kiesType('gras')}
 });
 $('#gras6').onclick=()=>go('gras',$('#gras6'));
 $('#sluit6').onclick=()=>{const i=keus;deel=keus=null;drawBoard();sheet.querySelector('[data-vak="'+i+'"]')?.focus({preventScroll:true})};
 for(const btn of board.querySelectorAll('[data-soort]'))btn.onclick=()=>{if(!$('#deelbreedte').hasAttribute('aria-invalid'))kiesType(btn.dataset.soort)};
 $('#deelbreedte').oninput=e=>{
  const v=e.target.value.replace(',','.'),w=Number(v);
  if(!/^(?:\d+(?:\.\d{0,3})?|\.\d{1,3})$/.test(v)||w<=0||w>deel.max){
   e.target.setAttribute('aria-invalid','true');$('#fout6').textContent='Kies een breedte groter dan 0 tot en met '+m(deel.max)+'.';return
  }
  e.target.removeAttribute('aria-invalid');$('#fout6').textContent='';maakDeel(w)
 };
 $('#deelbreedte').onblur=e=>{if(deel&&!e.target.hasAttribute('aria-invalid'))e.target.value=fmt(deel.w)};
 $('#deelbreedte').onkeydown=e=>{if(e.key==='Enter'&&!e.target.hasAttribute('aria-invalid'))$('#bestemming [data-soort]').focus()};
}
function clearChoice(){
 keus=deel=highlight=null;
 if(kind==='plan')$('#fout6').textContent=''
}


// Rechthoeken zijn halfopen. Aanraken mag, overlap telt niet als vrije ruimte.
const objects={fiets:'Fiets',maaier:'Grasmaaier',rek:'Rek',bank:'Werkbank',blok:'Obstakel'};
const overlap=([x,y,w,h],[a,b,c,d])=>Math.min(x+w,a+c)-Math.max(x,a)>1e-8&&Math.min(y+h,b+d)-Math.max(y,b)>1e-8;
function checkFit(g,x,y,w,h,r,id){
 const env=[x-r,y-r,w+2*r,h+2*r];
 const fail=msg=>{throw {msg:'Tuinhuis'+(r?' met overstek':'')+' '+msg,id,conflict:{...g,env}}};
 if(x-r< -1e-8||y-r< -1e-8||x+w+r>g.w+1e-8||y+h+r>g.h+1e-8)fail('valt buiten de tuin. Schuif het naar binnen of maak het kleiner.');
 if(overlap(env,[g.w-g.x,0,g.x,g.y]))fail('valt in de uitsparing rechtsachter.');
 for(const [name,...a] of g.zones.slice(0,4))if(overlap(env,a))fail('overlapt het vak ‘'+name+'’. Schuif het naar een lege plek.')
}
let gardenBase,problem,inside=false,item='fiets',own=null;
function savedGarden(){
 try{
  const raw=JSON.parse(sessionStorage.getItem(storage+'plan'));if(!raw)return;
  const v=Object.fromEntries(Object.entries(raw).map(([k,a])=>[k,k==='vorm'?a:a===''?null:Number(String(a).replace(',','.'))]));
  const g=plan({...v,schuur:0,huisD:null,huisX:null,huisY:null,luifel:0,dak:0},leesRuimte(raw._ruimte),leesLigging(raw._ligging),leesVakken(raw._vakken)).geo;
  if(Number.isFinite(g.rest))return {raw,g}
 }catch{}
}
function huis(v){
 const {breed:w,diep:h,luifel:u,dak:r,links:x,boven:y,binB:b,binD:d,opening:q,offset:o,deur:door}=v;
 const foot=fix(w+u),used=fix(foot*h),linked=v.omgeving==='plan',free=v.omgeving==='geen';
 const g=linked?gardenBase?.g:free?null:{w:v.tuinB,h:v.tuinD,x:0,y:0,rest:fix(v.tuinB*v.tuinD),zones:[]};
 if(linked&&!g)stop('omgeving','Open eerst een geldig tuinplan in dit tabblad.');
 if(g)checkFit(g,x,y,foot,h,r,'links');
 const verdeling6=linked?vakken(g,leesVakken(gardenBase.raw._vakken),[x,y,foot,h]):null;
 const left=verdeling6?verdeling6.rest:g?fix(g.rest-used):null,notes=[],warnings=[],stuff=[];
 if(verdeling6?.melding)warnings.push(verdeling6.melding+' bij overnemen.');
 if(!g)notes.push('Zonder tuingrenzen zijn de resterende ruimte en de passing onbekend.');
 const rows=[['Berging buiten',m(w)+' × '+m(h)],['Onder de luifel',area(u*h)],['Grondbeslag samen',area(used)],['Resterende tuinruimte',g?area(left):'Onbekend']];
 rows.push(['Dak van boven gezien',r?m(foot+2*r)+' × '+m(h+2*r):'Geen overstek gerekend']);
 if(r)notes.push('De stippellijn is de rand van het dak. We controleren die op overlap, maar trekken alleen de voetafdruk af.');
 if((v.fundB===null)!==(v.fundD===null)||v.fundB===0||v.fundD===0)stop('fundB','Vul beide positieve funderingsmaten in of laat ze allebei leeg.');
 rows.push(['Fundering volgens jouw opgave',v.fundB?m(v.fundB)+' × '+m(v.fundD):'Onbekend']);
 if(v.fundB)notes.push('Controleer de plaats van de fundering op de montagetekening. De schets rekent met de buitenwanden en luifel.');
 if((b===null)!==(d===null)||b===0||d===0||b>w||d>h)stop('binB','Geef twee positieve binnenmaten binnen de berging of laat beide leeg.');
 rows.push(['Bruikbare binnenmaat',b?m(b)+' × '+m(d)+' · '+kortOppervlak(b*d):'Onbekend']);
 if(!b&&(door!=='geen'||Object.keys(objects).some(k=>v[k]==='ja')))stop('binB','Vul eerst de vrije binnenbreedte en binnendiepte in.');
 if(door!=='geen'&&o+q>b+1e-8)stop('offset','De opening valt buiten de voorwand. Verklein de afstand links of de deuropening.');
 if(door==='in'&&q>d)warnings.push('De deur raakt de achterwand.');
 for(const [key,name] of Object.entries(objects)){
  if(v[key]!=='ja')continue;
  const rect=['X','Y','B','D'].map(j=>v[key+j]),[a,c,i,j]=rect;
  const reasons=[];
  if(a+i>b+1e-8||c+j>d+1e-8)reasons.push('steekt door de wand');
  for(const z of stuff)if(overlap(rect,z.rect)){reasons.push('overlapt '+z.name.toLowerCase());z.bad=true}
  if(door!=='geen'){
   const dx=Math.max(0,a-o),dy=Math.max(0,d-c-j);
   if(door==='in'&&a+i>o+1e-8&&c<d&&dx*dx+dy*dy<q*q-1e-8)reasons.push('blokkeert de draaicirkel');
   else if(overlap(rect,[o,d-Math.min(d,q),q,Math.min(d,q)]))reasons.push('staat in de doorgang');
   if(Math.min(i,j)>q+1e-8)reasons.push('is ook gedraaid breder dan de opening')
  }
  stuff.push({key,name,rect,bad:!!reasons.length});if(reasons.length)warnings.push(name+' '+reasons.join(' en ')+'.');
  rows.push([name,m(i)+' × '+m(j)])
 }
 if(b){
  rows.push(['Vrije deuropening',door==='geen'?'Onbekend':m(q)]);
  notes.push(door==='geen'?'Kies een deur om de toegang te controleren.':'De gestreepte toegangszone is één opening diep. Controleer drempels, bochten en de ruimte buiten zelf. Ook een vrije opening garandeert geen vrije fietsroute.')
 }
 const main=g?area(left)+' vrij':area(used)+' grondbeslag';
 return {main,rows,notes:[...warnings,...notes],diagram:'',geo:{g:verdeling6?{...g,...verdeling6}:g,x,y,w,h,foot,r,u,b,d,q,o,door,stuff,used,left,warnings,linked}}
}
const models=[
 {breed:2,diep:2.5,tuinB:3,tuinD:8,links:.5,boven:.5,binB:1.85,binD:2.35,deur:'in',opening:.9,offset:.12,fiets:'ja',fietsX:.15,fietsY:.12},
 {breed:3,diep:2,tuinB:6,tuinD:10,binB:2.8,binD:1.8,deur:'uit',opening:1,offset:.9,maaier:'ja',maaierX:.12,maaierY:.54,rek:'ja',rekX:1.4,rekY:.12},
 {breed:3,diep:3,tuinB:8,tuinD:12,luifel:2,dak:.25,binB:2.8,binD:2.8,deur:'schuif',opening:1.2,offset:.15,bank:'ja',bankX:.5,bankY:.1}
];
function initHouse(){
 gardenBase=savedGarden();
 $('#omgeving option[value="plan"]').disabled=!gardenBase;
 if(!gardenBase&&$('#omgeving').value==='plan')$('#omgeving').value='geen';
 initSchets();
 const slots=[null,null];
 function compare(){
  $('#varianten').innerHTML=slots.map((z,i)=>`<div><strong>${i?'B':'A'}</strong>${z?'<p>'+z.desc+'</p><button type="button" data-load="'+i+'">Kies '+(i?'B':'A')+'</button>':''}<button type="button" data-save="${i}">${z?'Vervang':'Bewaar als'} ${i?'B':'A'}</button></div>`).join('')
 }
 compare();
 $('#varianten').onclick=e=>{
  const {load,save}=e.target.dataset;
  if(load!=null){set(slots[load].data);inside=slots[load].inside;render()}
  if(save!=null&&result){
   const z=result.geo;
   slots[save]={data:values(),inside,desc:[m(z.w)+' × '+m(z.h),area(z.used)+' incl. luifel',result.main,binnenMaat(z),z.door==='geen'?'Deur onbekend':'Deur '+m(z.q),...z.warnings].join('<br>')};compare()
  }
 };
 $('#zicht').onclick=()=>{inside=!inside;if(inside&&!result?.geo.b){switchMode(true);focusMeasure('binB')}drawBoard()};
 for(const el of document.querySelectorAll('[data-object]'))el.onclick=()=>{
  item=el.dataset.object;inside=true;
  const a=$('#'+item+'B'),b=$('#'+item+'D');[a.value,b.value]=[b.value,a.value];render()
 };
 for(const el of document.querySelectorAll('[data-demo]'))el.onclick=()=>{
  if(!own)own={data:values(),inside,mode,item,history:historyList.splice(0)};
  previous=null;historyList.length=0;form.reset();set({omgeving:'los',...models[el.dataset.demo]});
  $('#eigen').hidden=false;switchMode(true);inside=el.dataset.demo!=='2';item=['fiets','maaier','bank'][el.dataset.demo];info.textContent='Voorbeeldindeling. Je eigen tuinplan blijft bewaard.';render();$('#planner').scrollIntoView()
 };
 $('#eigen').onclick=()=>{
  if(!own)return;
  const eigen=own;own=null;
  set(eigen.data);item=eigen.item;inside=eigen.inside;
  historyList.splice(0,historyList.length,...eigen.history);previous=null;
  $('#eigen').hidden=true;switchMode(eigen.mode);
  info.textContent='Je eigen indeling is teruggezet.';render();
  $('#zicht').focus({preventScroll:true})
 };
 $('#gebruik').onclick=()=>{
  if(own||!result)return;
  const z=result.geo;
  if(!z.g)return;
  if(!z.linked&&savedGarden()&&!confirm('Je vervangt het bestaande tuinplan in dit tabblad door deze rechthoekige tuin. Doorgaan?'))return;
  const raw=z.linked?gardenBase.raw:{breed:z.g.w,diep:z.g.h,vorm:'recht',terras:0,pad:0,border:0,gazon:0,achter:0};
  try{
   const { _overname, ...oud }=raw;
   const terug=z.linked?{vorig:oud,verlies:z.g.melding}:null;
   sessionStorage.setItem(storage+'plan',JSON.stringify({...oud,_overname:terug,_vakken:z.g.eigen||[],schuur:z.w,huisD:z.h,huisX:z.x,huisY:z.y,luifel:z.u,dak:z.r,_keuze:'schuur'}));
   sessionStorage.setItem(storage+'binnen',JSON.stringify(values()))
  }catch{info.textContent='Opslaan lukt niet in dit tabblad.';return}
  location.assign('/tuinaanleg/#planner')
 }
}


// De bovenste grepen werken in het schuine vlak van de gevel.
let camera='auto',gevel;
const binnenMaat=z=>z.b?kortOppervlak(z.b*z.d)+' binnen':'Binnenmaat onbekend';
const buitenMaat=z=>z.g?area(z.left)+' tuin vrij':'Tuinruimte onbekend';
function schetsHuis(){
 const z=result?.geo,w=measure('breed'),h=measure('diep'),u=measure('luifel')||0;
 const read=$('#huismaat6'),prent=$('#huisprent');
 read.textContent=z?[area(z.used)+' grondbeslag',buitenMaat(z),z.linked?area(somM2(z.g.gras))+' gras':''].filter(Boolean).join(' · '):problem?.msg||message.textContent;
 $('#huisalarm6').textContent=z?.g?.melding||'';
 if(!(w>0&&h>0&&Number.isFinite(w+h))){prent.replaceChildren();return}
 const k=gesture?.boven?gesture.k:Math.min(382/(w+u+.67*h),226/(.24*(w+u)+.46*h+2.06));
 const D=k*w,E=k*h,U=k*u;
 const x=gesture?.boven?gesture.x:Math.max(58,265-(D+U+.67*E)/2);
 const y=gesture?.boven?gesture.y:255-.46*E;
 gevel={x,y,k};
 const a=x+.67*E,b=y+.46*E;
 let s='<image href="/assets/images/bomen-v3.webp" x="85" y="33" width="370" height="148"/>'+wash(264,220,245,48);
 if(U)s+=`<g transform="translate(${x+D} ${y-D*.24})">${path('M0 0h0l'+U+' '+(-U*.24)+'l'+E*.67+' '+E*.46+'v-75','#815634','stroke-width="6"')}<path fill="url(#pannen)" stroke="#593729" d="M0 -75l${U} ${-U*.24}l${E*.67} ${E*.46}l${-U} ${U*.24}Z"/></g>`;
 s+=`<g transform="translate(${x} ${y})">${cottage(D,E,k)}</g>`+art(1,x-10,y-19,74)+art(3,Math.min(479,a+D+U+26),b-.24*(D+U)-15,68);
 const focus=document.activeElement?.dataset?.boven;
 function lijn(id,naam,l,v,i,j,val){
  const px=Math.max(32,Math.min(495,i)),py=Math.max(31,Math.min(294,j)),el=$('#'+id);
  const tx=Math.max(58,Math.min(460,(l+i)/2+(id==='diep'?-38:0))),ty=(v+j)/2+(id==='diep'?13:15);
  return path(`M${l} ${v-6}v12m0 -6L${i} ${j}`,pen,'stroke-width="2"')+
   `<g transform="translate(${tx} ${ty})">${box(-43,-16,86,28,'#fffdf3','rx="10"')}${t(0,5,m(val),18)}</g>
    <g role="slider" tabindex="0" data-boven="${id}" aria-label="${naam} tuinhuis" aria-valuemin="${el.dataset.min}" aria-valuemax="${el.dataset.max}" aria-valuenow="${val}" aria-valuetext="${m(val)}" transform="translate(${px} ${py})"><title>${naam} aanpassen</title><circle r="30" fill="transparent"/><circle r="16" stroke="#fffaf0" stroke-width="3" fill="${gold}"/><path transform="rotate(${id==='breed'?-13:35})" d="M-8 0H8M-4 -4L-8 0L-4 4M4 -4L8 0L4 4" fill="none" stroke="${pen}" stroke-linecap="round" stroke-width="2.6"/></g>`
 }
 prent.innerHTML=s+lijn('breed','Breedte',a,b+22,a+D,b+22-.24*D,w)+lijn('diep','Diepte',x-24,y+12,a-24,b+12,h);
 if(focus&&!gesture)prent.querySelector('[data-boven="'+focus+'"]')?.focus({preventScroll:true})
}
function initSchets(){
 const svg=$('#detailtekening');
 const update=(id,n)=>{const el=$('#'+id);el.value=fmt(Math.min(+el.dataset.max,Math.max(+el.dataset.min,n)),3);render()};
 svg.onpointerdown=e=>{
  const id=e.target.closest('[data-boven]')?.dataset.boven;
  if(!id||gesture||e.button!==0)return;
  e.preventDefault();const inv=svg.getScreenCTM().inverse();
  gesture={...gevel,boven:id,pointer:e.pointerId,inv,axes:{...axes},old:snapshot(),start:new DOMPoint(e.clientX,e.clientY).matrixTransform(inv),value:measure(id)};
  svg.setPointerCapture(e.pointerId)
 };
 svg.onpointermove=e=>{
  if(!gesture?.boven||gesture.pointer!==e.pointerId)return;
  const {start,inv,k,value,boven}=gesture,p=new DOMPoint(e.clientX,e.clientY).matrixTransform(inv);
  const dx=p.x-start.x,dy=p.y-start.y;
  const delta=boven==='breed'?dx:(.67*dx+.46*dy)/(.67**2+.46**2);
  update(boven,value+Math.round(delta*20/k)/20)
 };
 svg.onpointerup=e=>{if(gesture?.boven&&gesture.pointer===e.pointerId)finishBoard(false)};
 svg.onpointercancel=svg.onlostpointercapture=e=>{if(gesture?.boven&&gesture.pointer===e.pointerId)finishBoard(true)};
 svg.onkeydown=e=>{
  const id=e.target.dataset.boven,f={ArrowRight:1,ArrowLeft:-1,ArrowUp:1,ArrowDown:-1}[e.key];
  if(id&&f){e.preventDefault();update(id,measure(id)+f*(e.shiftKey ? .5 : .05))}
 };
 $('#bord .werkbalk').insertAdjacentHTML('afterend','<div id="kijk6"><button type="button" id="groot6" aria-expanded="false">Vergroot</button><button type="button" id="alles6">Alles in beeld</button><button type="button" id="zoom6">Zoom op tuinhuis</button></div>');
 $('#groot6').onclick=e=>{
  const open=board.classList.toggle('vergroot');
  e.target.textContent=open?'Verklein':'Vergroot';e.target.setAttribute('aria-expanded',String(open));
  if(!open)board.scrollIntoView({block:'nearest'})
 };
 $('#alles6').onclick=()=>{inside=false;camera='all';drawBoard()};
 $('#zoom6').onclick=()=>{inside=false;camera='huis';drawBoard()};
 board.onkeydown=e=>{if(e.key==='Escape'&&!gesture&&board.classList.contains('vergroot'))$('#groot6').click()}
}
function miniatuur(o,x,y,w,h,ink){
 const vert=h>w,key=o.key;
 const p=(d,c=pen,s=1.6)=>path(d,c,'stroke-width="'+s+'" stroke-linecap="round" stroke-linejoin="round"');
 const r=(x,y,w,h,c,b=2)=>box(x,y,w,h,c,'rx="'+b+'" stroke="#433929" stroke-width="1"');
 const detail={
 fiets:r(3,17,33,6,'#293632',3)+r(64,17,33,6,'#293632',3)+p('M7 20H32M68 20H94','#bdc6b7')+p('M18 20H80M41 13V27M30 20L40 12M30 20L40 28','#42654d',3)+p('M70 20L74 10L68 5M70 20L74 30L68 35','#70421e',3)+p('M62 5H69M62 35H69',pen,4)+r(26,15,12,10,'#b67b45',4)+r(38,10,7,3,pen)+r(38,27,7,3,pen)+r(75,16,6,8,'#e2b34e'),
 maaier:p('M47 11L92 6V34L47 29','#35443a',3)+p('M88 7V33','#ce8632',4)+r(50,10,22,20,'#77765a')+r(8,5,46,30,'#407257',10)+[9,41].map(v=>r(v,1,13,6,'#30342c')+r(v,33,13,6,'#30342c')).join('')+r(16,10,29,20,'#e69b41',8)+r(22,13,16,14,'#413e34',6)+p('M26 17H34M26 20H34M26 23H34','#d2c8a9',1),
 bank:r(1,1,98,38,'#dca465')+p('M2 12H98M2 24H98M2 33H98','#b6723e',1)+r(8,19,16,17,'#627778')+r(6,23,20,5,'#c6c7ad')+p('M16 28V38M10 37H22')+r(34,7,31,16,'#fff2cb')+p('M39 18V11H58V18H39M72 30L84 10','#774620',2)+p('M78 6L91 14','#444e44',5),
 rek:r(1,2,98,36,'#87705a')+[5,36,67].map((v,i)=>r(v,6,26,27,['#dac08b','#8aa07c','#c4874e'][i])+r(v+7,15,12,6,'#fff1c8')+p('M'+(v-2)+' 2v36','#294938',3)).join('')+p('M2 3H98M2 37H98',pen,3),
 blok:r(2,2,96,36,'#c3ac8c')+p('M4 4L96 36M4 36L96 4','#71533b',3)
 };
 return box(x,y,w,h,o.bad?'#ffd9c6':'#fff9e6','rx="5" stroke="'+ink+'" stroke-width="'+(o.bad?4:1.6)+'"')+
 `<g transform="translate(${x+w/2} ${y+h/2}) rotate(${vert?90:0})"><title>${o.name}</title><g transform="scale(${(vert?h:w)/104} ${(vert?w:h)/43}) translate(-50 -20)">${detail[key]}</g></g>`+
 (o.bad?`<circle cx="${x+w-7}" cy="${y+8}" r="12" fill="${rust}"/><text x="${x+w-7}" y="${y+14}" text-anchor="middle" style="fill:white;stroke:none">!</text>`:'')
}

// Eén schaal per bovenaanzicht. De doorsnede heeft een eigen verticale schaal.
const sheet=$('#kaart'),board=$('#bord'),pen='#214c3a',gold='#ecaa43',rust='#a6351e';
let gesture=null,axes={},targets={},slot=0,mode=false;
function scene(){
 const z=result?.geo,conf=problem?.conflict;
 let s='',dots='',read='',hint='',k=1,X=0,Y=0;
 const axial=(w,h,W=462,H=281,cx=315,cy=196)=>{
  k=gesture?.axes.k??Math.min(W/w,H/h);
  X=gesture?.axes.X??cx-w*k/2;Y=gesture?.axes.Y??cy-h*k/2;axes={k,X,Y}
 };
 const pick=(action,body)=>`<g data-zone="${action}">${body}</g>`;
 const move=(id,body)=>`<g data-shift="${id}">${body}</g>`;
 const knob=(id,x,y,name,changes,unit=.05,icon='')=>{
  targets[id]={changes,unit,name};
  x=Math.min(575,Math.max(25,x));y=Math.min(364,Math.max(25,y));
  dots+=`<g role="button" aria-label="${name}" tabindex="0" data-grip="${id}" transform="translate(${x} ${y})"><title>${name}</title><circle r="23" fill="transparent"/><circle class="gouden" r="13" stroke="#fff9e8" stroke-width="3" fill="${gold}"/><path stroke="${pen}" stroke-width="2.6" stroke-linecap="round" fill="none" d="${icon||'M-4 0H4M0 -4V4'}"/></g>`
 };
 const single=(key,x,y,id,name,dx,dy,val,step)=>knob(key,x,y,name,([a,b])=>({[id]:val+dx*a+dy*b}),step,dx?'M-6 0H6M-3 -3L-6 0L-3 3M3 -3L6 0L3 3':'M0 -6V6M-3 -3L0 -6L3 -3M-3 3L0 6L3 3');
 const gap=(x,y,w,h,one,two)=>{
  const y1=y>55?y-13:Math.min(352,y+h+36),x1=x>62?x-15:x+w+38;
  if(one)s+=dim(x,y1,w,one);
  if(two)s+=dim(x1,y+h,h,two,true)
 };
 const lawn=(x,y,w,h)=>box(x,y,w,h,'url(#weide)')+box(x,y,w,h,'url(#spriet)');
 const outline='stroke="#34583a" stroke-width="1.5"';
 const shed=(x,y,w,h,u,r)=>{
  let a=box(x+6,y+7,w+u,h,'#4e3a23','opacity=".19"')+box(x,y,w,h,'url(#pannen)',outline);
  a+=box(x+w/2,y,w/2,h,'#582b1a','opacity=".29"')+path(`M${x+w/2} ${y}v${h}`,'#ffcb89','stroke-width="3"');
  if(u)a+=box(x+w,y,u,h,'url(#rabat)',outline);
  if(r)a+=box(x-r,y-r,w+u+r*2,h+r*2,'none',outline+' stroke-dasharray="6 4"');return a
 };
 const garden=(g,active=true)=>{
  const W=g.w*k,H=g.h*k;
  const edge=`M${X} ${Y}h${W-g.x*k}v${g.y*k}h${g.x*k}V${Y+H}H${X}Z`;
  s+=`<path d="${edge}" fill="#f3e8cd" stroke="#836542" stroke-width="3"/><path d="${edge}" fill="url(#nerf)"/>`;
  g.zones.slice(0,4).forEach(([name,a,b,c,d],i)=>{
   if(!c||!d)return;
   const x=X+a*k,y=Y+b*k,w=c*k,h=d*k;
   let q=oprit&&i===1?ritDek('rit-kaart',k,x,y,w,h,outline):box(x,y,w,h,['url(#steenplaat)','url(#waaltjes)','url(#weide)','#64804b'][i],outline);
   if(i===2)q+=box(x,y,w,h,'url(#spriet)');
   if(i===3){
    const l=Math.min(60,w*1.6,h);
    for(let j=0;j<Math.min(32,Math.ceil(h/l*1.4));j++)q+=art([0,1,3][j%3],x+w*.5,y+l*.4+j*l*.67,l)
   }
   if(i===0&&w>90&&h>36){
    const cx=x+w*.53,cy=y+h*.5;
    q+=box(cx-21,cy-13,42,26,'url(#rabat)','rx="5" '+outline)+[-31,31].map(u=>box(cx+u-6,cy-9,12,18,'#fff2c9','rx="4" '+outline)).join('')
   }
   s+=active?pick(i+1,q):q
  });
  if(g.open)s+=dekPlan(g,X,Y,k,active);
  if(oprit&&g.b>=1.5){
    const breed=g.b*k,rand=Y+g.zones[1][2]*k
    s+='<g pointer-events="none" data-oprit-garage>'+box(X,rand-8,breed,8,'#92978b')+box(X+4,rand-3,breed-8,3,'#484c49')+(breed>70?t(X+breed/2,rand-12,'Garage',13):'')+'</g>'
  }
  if(oprit)s+=box(X,Y+H,W,7,'#aaa89c')+t(X+W/2,Y+H+35,'Straat',15)
  s+=path(edge,pen,'stroke-width="2" pointer-events="none"')+(!oprit&&active&&slot===0&&!deel?t(X+W/2,Y+H+40,'Woning',17):'');
 };
 const editHome=(x,y,w,h,px,py,ww,hh,main)=>{
  const ix=main?'huisX':'links',iy=main?'huisY':'boven',iw=main?'schuur':'breed',ih=main?'huisD':'diep';
  const cx=x+w/2,cy=y+h/2;
  const petite=w<120||h<116;
  const side=Math.max(57,w/2),top=Math.max(56,h/2);
  const x1=cx-side,x2=cx+side,y1=cy-top,y2=cy+top;
  if(petite){
   s+=path(`M${cx} ${y+h}V${y2}M${x+w} ${cy}H${x2}`,pen,'stroke-dasharray="4 3" stroke-width="1.5"');
   if(!main)s+=path(`M${cx} ${y}V${y1}M${x} ${cy}H${x1}M${x+w} ${y+h}L${x2} ${y2}`,pen,'stroke-dasharray="4 3" stroke-width="1.5"')
  }
  knob('verplaats',cx,cy,'Verplaats tuinhuis',([a,b])=>({[ix]:px+a,[iy]:py+b}));
  single('rechts',x2,cy,iw,'Breedte tuinhuis',1,0,ww);
  single('onder',cx,y2,ih,'Diepte tuinhuis',0,1,hh);
  if(!main){
   knob('hoek',x2,y2,'Rechteronderhoek',([a,b])=>({breed:ww+a,diep:hh+b}));
   knob('links',x1,cy,'Linkerrand',([a])=>({links:px+a,breed:ww-a}));
   knob('boven',cx,y1,'Achterrand',([a,b])=>({boven:py+b,diep:hh-b}))
  }
 };
 if(conf){
  axial(conf.w,conf.h);garden(conf,false);
  const [a,b,w,h]=conf.env;
  s+=box(X+a*k,Y+b*k,w*k,h*k,'#cd5132','fill-opacity=".5" stroke="#a6351e" stroke-width="4"');
  if(kind==='huis')editHome(X+measure('links')*k,Y+measure('boven')*k,measure('breed')*k,measure('diep')*k,measure('links'),measure('boven'),measure('breed'),measure('diep'),false);
  else if(measure('schuur'))editHome(X+(a+measure('dak'))*k,Y+(b+measure('dak'))*k,measure('schuur')*k,(h-2*measure('dak'))*k,a+measure('dak'),b+measure('dak'),measure('schuur'),h-2*measure('dak'),true)
 }else if(!z&&kind!=='hek'){
  s=t(300,178,'Controleer je maten',25)+t(300,218,'Pas het gemarkeerde veld aan.',19);
  if(kind==='plan'){
   const horizontal=['pad','border','schuur','hoekX'].includes(problem?.id);
   const max=measure(horizontal?'breed':'diep');
   const used=horizontal?measure('pad')+measure('border'):measure('terras')+measure('terrasAfstand')+measure('achter')+measure('gazon');
   if(Number.isFinite(max+used)&&max>0&&used>max){
    const L=max/used*470;
    s+=box(65,254,L,18,'url(#weide)')+box(65+L,254,470-L,18,rust)+t(300,306,m(used-max)+' te veel',18)
   }
  }
 }else if(kind==='plan'){
  axial(z.w,z.h);garden(z);
  const g=slot?z.zones[slot-1]:['Tuin',0,0,z.w,z.h];
  const [name,a,b,c,d]=g,x=X+a*k,y=Y+b*k,w=c*k,h=d*k;
  if(z.d){
   const left=X+z.hx*k,top=Y+z.hy*k;
   // Alleen de voetafdruk is aanraakbaar. Schaduw en daklijn laten tikken door.
   const hit=box(left,top,z.foot*k,z.hd*k,'transparent');
   s+='<g pointer-events="none">'+shed(left,top,z.d*k,z.hd*k,z.wing*k,z.roof*k)+'</g>';
   s+=pick(5,slot===5?move('verplaats',hit):hit);
  }
  if(slot&&w*h)s+=box(x,y,w,h,'none','stroke="#fff9da" stroke-width="3" pointer-events="none"');
  if(!deel&&(!slot||w>122&&h>112))gap(x,y,w,h,m(c),m(d));read=name+' · '+fmt(c)+' × '+m(d);
  if(deel){
   const dx=X+deel.x*k,dy=Y+deel.y*k,W=deel.w*k,H=deel.h*k;
   read=plaatsNaam(z,[deel.x,deel.y,deel.w,deel.h])+' · '+area(W*H/(k*k));
   if(mode){
    s+=box(dx,dy,W,H,'#f8cb62','fill-opacity=".28" stroke="#a65b1c" stroke-width="2.5" pointer-events="none"');
    single('deel',dx+W,dy+H*.5,'deelbreedte','Breedte gekozen strook',1,0,deel.w)
   }
  }else if(!slot){
   single('breed',x+w,y+Math.max(z.y*k,h*.5),'breed','Breedte tuin',1,0,c);
   single('diep',x+w*.5,y+h,'diep','Diepte tuin',0,1,d)
  }
  if(slot===1&&d>0){
    const afstand=fix(z.h-b-d);
    s+=move('schuifterras',box(x,y,w,h,'transparent','style="cursor:move"'));
    knob('schuifterras',x+w/2,y+h/2,'Verplaats terras',([dx,dy])=>({
     terrasLinks:Math.max(0,Math.min(z.w-c,a+dx)),
     terrasAfstand:Math.max(0,Math.min(z.h-(z.ingedeeld?0:z.e)-d,afstand-dy))
    }),.05,'M-8 0H8M0 -8V8M-5 -3L-8 0L-5 3M5 -3L8 0L5 3M-3 -5L0 -8L3 -5M-3 5L0 8L3 5');
    single('terrasbreed',x+w,y+h/2,'terrasBreedte','Breedte terras',1,0,c);
    if(w>66)knob('terraslinks',x,y+h/2,'Linkerrand terras',([dx])=>{
      const links=Math.max(0,Math.min(a+c-.1,a+dx));
      return {terrasLinks:links,terrasBreedte:a+c-links}
    },.05,'M-6 0H6M-3 -3L-6 0L-3 3M3 -3L6 0L3 3')
  }
  if(slot===1||slot===3)single('diepte',x+w*.5,y,slot===1?'terras':'gazon',name+' aanpassen',0,-1,d);
  if(slot===2&&oprit&&c)single('ritlengte',x+w*.5,y,'opritLengte','Opritlengte',0,-1,d);
  if(slot===2||slot===4)single('strook',slot===2?x+w:x,y+h/2,slot===2?'pad':'border',name+' aanpassen',slot===2?1:-1,0,c);
  if(slot===5)editHome(x,y,z.d*k,h,a,b,z.d,d,true)
 }else if(kind==='gras'&&overdracht){
  s+=grasSchets(z,600,390);
  read=area(z.net)+' · '+m(z.len)+' baanlengte';
  hint=baanTekst(z)+' · '+(z.n===z.other.n?'Na afronden evenveel rollen.':'Na draaien '+rollen(z.other.n)+'.')
 }else if(kind==='gras'){
  const a=z.along?z.b:z.a,b=z.along?z.a:z.b;
  axial(a,b);const w=a*k,h=b*k;
  s+=lawn(X,Y,w,h);
  const step=z.B*k/100;
  for(let i=0;i<Math.min(200,z.lanes);i++){
   const j=i*step,l=Math.min(step,z.b*k-j);
   const p=z.along?[X+j,Y,l,h]:[X,Y+j,w,l];
   s+=box(...p,i===z.lanes-1&&z.cut>z.net?'#ffc842':i%2?'#405914':'#fffcb5','fill-opacity=".26" stroke="#44632c" stroke-width=".8"');
   for(let f=(i%2?.5:1)*z.L*k/100,n=0;f<z.a*k-.01&&n++<80;f+=z.L*k/100)s+=path(z.along?`M${X+j} ${Y+f}h${l}`:`M${X+f} ${Y+j}v${l}`,'#4a6728')
  }
  s+=box(X,Y,w,h,'none',outline);
  gap(X,Y,w,h,m(a),m(b));single('breed',X+w,Y+h/2,'breed','Breedte gras',1,0,a);
  single('lengte',X+w/2,Y+h,'lengte','Lengte gras',0,1,b);
  read=z.lanes+(z.lanes===1?' baan · ':' banen · ')+area(z.cut-z.net)+' snijverlies';
  hint=z.n===z.other.n?'Beide richtingen ronden met reserve af op hetzelfde aantal hele rollen.':'Na draaien heb je '+z.other.n+' rollen nodig.';
 }else if(kind==='zand'){
  axial(z.l,z.w,445,134,300,116);const w=z.l*k,h=z.w*k;
  s+=box(X,Y,w,h,'url(#duin)',outline)+box(X,Y,w,h,'url(#zandkorrel)')+box(X,Y,w,Math.min(h,8),'#87592f','opacity=".3"');
  gap(X,Y,w,h,m(z.l),m(z.w));single('lengte',X+w,Y+h/2,'lengte','Lengte pad',1,0,z.l);
  single('breed',X+w/2,Y+h,'breed','Breedte pad',0,1,z.w);
  const scale=gesture?.axes.scale??86/Math.max(3,z.a,z.b);axes.scale=scale;
  const A=349-scale*z.a,B=349-scale*z.b;
  s+=t(300,235,'Doorsnede · hoogte uitvergroot',18)+box(74,349,452,16,'url(#staander)')+box(74,349,452,16,'url(#nerf)');
  const shape=`M84 ${A}L516 ${B}V349H84Z`;
  s+=`<path d="${shape}" fill="url(#duin)" stroke="#87592f"/><path d="${shape}" fill="url(#zandkorrel)"/>`+t(151,A-9,cm(z.a),19)+t(449,B-9,cm(z.b),19);
  single('start',84,A,'start','Laagdikte begin',0,-k/scale,z.a,.5);
  if($('#verloop').value==='ja')single('eind',516,B,'eind','Laagdikte einde',0,-k/scale,z.b,.5);
  read=fmt(z.net/1000)+' m³ netto'
 }else if(kind==='hek'){
  const g=z||{l:measure('lijn'),p:measure('paal'),q:measure('opening'),pos:measure('positie'),gate:$('#poort').value==='ja',items:[]};
  if(!g.l||!Number.isFinite(g.l))return {s:t(300,200,'Vul de lengte in',22)};
  axial(g.l,1,462,290,300,200);
  const w=k*g.l;
  s+='<image href="/assets/images/bomen-v3.webp" x="85" y="46" width="428" height="143"/>'+lawn(X,227,w,78)+dim(X,53,w,cm(g.l));
  if(!z)s+=box(X,140,w,105,'#f1dab9','stroke="'+rust+'" stroke-dasharray="5 6"');
  for(const a of g.items){
   const x=X+k*a.at,b=k*a.size;
   if(a.type===1)s+=box(x,126,b,133,'url(#staander)',outline);
   if(a.type===2||a.type>=4)s+=box(x,141,b,108,'url(#rabat)',outline)+box(x,141,b,7,'#724223')+(a.type===4?box(x,141,b,108,gold,'opacity=".45"'):'')
  }
  if(g.gate&&Number.isFinite(g.q+g.p+g.pos)){
   const x=X+(g.pos+g.p)*k,u=g.q*k;
   s+=move('poort',timber(x,136,u,113,true))+dim(x,319,u,cm(g.q));
   knob('poort',x+u/2,192,'Schuif de poort',([a])=>({positie:Math.max(0,Math.min(g.l-g.q-2*g.p,g.pos+a))}),1);
   single('opening',x+u,286,'opening','Poortbreedte',1,0,g.q,1)
  }
  knob('begin',X,112,'Linker uiteinde',([a])=>({lijn:g.l-a,...(g.gate?{positie:Math.max(0,g.pos-a)}:{})}),1);
  single('einde',X+w,112,'lijn','Rechter uiteinde',1,0,g.l,1);
  read=z?cm(g.l)+' · '+g.count+(g.count===1?' pasdeel':' pasdelen'):''
 }else if(kind==='huis'&&(!inside||!z.b)){
  const g=z.g||{w:z.x+z.foot+z.r+1,h:z.y+z.h+z.r+1,x:0,y:0,zones:[]};
  if(camera==='huis'||camera==='auto'&&!z.g){
   const normaal=camera==='auto'&&innerWidth>900;
   axial(z.foot+2*z.r,z.h+2*z.r,normaal?386:442,normaal?212:254,300,192);
   if(!gesture?.axes.k){X-=(z.x-z.r)*k;Y-=(z.y-z.r)*k;axes={X,Y,k}}
  }else axial(g.w,g.h);
  if(z.g)garden(g,false);
  else if(camera==='all')s+=path(`M${X+g.w*k} ${Y}H${X}v${g.h*k}`,pen,'stroke-dasharray="5 6"')+t(300,364,'Zonder tuingrenzen',18);
  const x=X+z.x*k,y=Y+z.y*k,w=z.w*k,h=z.h*k;
  s+=move('verplaats',shed(x,y,w,h,z.u*k,z.r*k));
  if(w>122&&h>112)gap(x,y,w,h,m(z.w),m(z.h));editHome(x,y,w,h,z.x,z.y,z.w,z.h,false);
  read=fmt(z.w)+' × '+m(z.h)+' · '+area(z.used)+' grondbeslag';
  if(inside)hint='Geef eerst de binnenmaten op.'
 }else if(kind==='huis'){
  const out=z.door==='uit'?z.q:0;
  axial(z.b,z.d+out);const w=z.b*k,h=z.d*k,p=X+z.o*k,q=z.q*k,y=Y+h;
  s+=box(X,Y,w,h,'#f5e4c4','stroke="#214c3a" stroke-width="7"')+box(X,Y,w,h,'url(#nerf)');gap(X,Y,w,h,m(z.b),m(z.d));
  if(z.door!=='geen'){
   const sign=out?1:-1,f=Math.min(q,h);
   s+=box(p,y-f,q,f,'#b3c781','fill-opacity=".38" stroke="#407753" stroke-dasharray="6 3"')+path(`M${p} ${y}h${q}`,'#fff9ee','stroke-width="9"');
   if(z.door!=='schuif')s+=`<path d="M${p} ${y}h${q}a${q} ${q} 0 0 ${out?1:0} -${q} ${sign*q}Z" fill="#edb75c" fill-opacity=".4" stroke="${pen}" stroke-dasharray="5 4"/>`+path(`M${p} ${y}v${sign*q}`,pen,'stroke-width="5"');
   s+=t(p+q/2,y+26,m(z.q),18);
   single('deur',p,y,'offset','Plaats deur',1,0,z.o);single('opening',p+q,y,'opening','Vrije opening',1,0,z.q)
  }
  for(const o of z.stuff){
   const [a,b,c,d]=o.rect,x=X+a*k,y=Y+b*k,W=c*k,H=d*k;
   const id=o.key,hot=item===id;
   const ink=o.bad?rust:pen,vertical=H>W;
   const face=miniatuur(o,x,y,W,H,ink);
   s+=pick(id,move(id,face));
   knob(id,x+W*.5,y+H*.5,'Verplaats '+o.name,([u,v])=>({[id+'X']:a+u,[id+'Y']:b+v}));
   if(!hot)dots=dots.slice(0,dots.lastIndexOf('<g role='));
   else {dots=dots.replace('translate('+ (x+W*.5)+' '+(y+H*.5)+')','translate('+x+' '+y+')');knob('formaat',x+W,y+H,'Formaat '+o.name,([u,v])=>({[id+'B']:c+u,[id+'D']:d+v}))}
  }
  if(z.door!=='geen'&&z.door!=='schuif'){
   const sign=out?1:-1;
   s+='<g pointer-events="none">'+path(`M${p} ${y}v${sign*q}`,pen,'stroke-width="6"')+path(`M${p+q} ${y}a${q} ${q} 0 0 ${out?1:0} -${q} ${sign*q}m10 -5l-10 5 10 5`,pen,'stroke-width="2.5" stroke-dasharray="6 3"')+'</g>'
  }
  read=binnenMaat(z)+(z.stuff.some(i=>i.key===item)?' · '+objects[item]:'')
 }
 return {s:s+dots,read,hint}
}


function switchMode(advanced){
 mode=advanced;form.classList.toggle('simpel',!mode);
 for(const b of document.querySelectorAll('[data-modus]'))b.setAttribute('aria-pressed',String((b.dataset.modus==='lang')===mode));
 if(!mode){inside=false;if(deel&&deel.type==='vrij')deel.w=deel.max}
 if(previous)drawBoard()
}
function drawBoard(){
 if(kind==='plan')regelsVoorStroken();
 if(kind==='huis'){
  schetsHuis();
  if(!gesture){
   const zoom=!inside&&!problem&&(camera==='huis'||camera==='auto'&&!result?.geo.g);
   sheet.setAttribute('viewBox',zoom&&(camera!=='auto'||innerWidth<=900)?'35 8 530 370':'0 0 600 390');
   board.classList.toggle('dichtbij',zoom);
   $('#zoom6').setAttribute('aria-pressed',String(zoom&&camera==='huis'));
   $('#alles6').setAttribute('aria-pressed',String(!inside&&!zoom))
  }
 }
 if(kind==='gras')vormVelden();
 const id=sheet.contains(document.activeElement)?document.activeElement.dataset.grip:null;
 targets={};const {s,read,hint}=scene();
 sheet.innerHTML=s;
 if(id&&!gesture)sheet.querySelector('[data-grip="'+id+'"]')?.focus({preventScroll:true});
 board.classList.toggle('fout',!result);
 const warning=result?.geo.warnings?.join(' ')||'';
 $('#lezing').textContent=result?[read,kind==='huis'?buitenMaat(result.geo)+(result.geo.linked?' · '+area(somM2(result.geo.g.gras))+' gras':''):result.main].filter(Boolean).join(' · '):problem?.msg||message.textContent;
 $('#vinger').textContent=warning||hint||'Sleep een gouden stip of gebruik de pijltjestoetsen. Esc annuleert.';
 $('#vinger').classList.toggle('alarm',!!warning);
 if(kind==='plan')$('#naarhuis').disabled=!result?.routes.huis;
 if(kind==='huis'){
  $('#gebruik').disabled=!!own||!result?.geo.g;
  $('#gebruik').hidden=!own&&$('#omgeving').value==='geen';
  $('#demouitleg').hidden=!own;
  if(own)$('#gebruik').setAttribute('aria-describedby','demouitleg');
  else $('#gebruik').removeAttribute('aria-describedby');
  $('#zicht').textContent=inside?'Buiten bekijken':'Binnen bekijken';
  $('#zicht').setAttribute('aria-pressed',String(inside));
  for(const el of document.querySelectorAll('[data-object]'))el.hidden=$('#'+el.dataset.object).value!=='ja';
  for(const el of document.querySelectorAll('[data-save]'))el.disabled=!result
 }
 const active=controls.filter(el=>!(oprit&&['luifel','dak','huisX','huisY','huisD'].includes(el.id))&&el.closest('.extra')&&!el.disabled&&el.value!==''&&el.value!=='nee'&&el.value!=='geen'&&!(kind==='huis'&&['opening','offset'].includes(el.id)&&$('#deur').value==='geen'));
 $('#instellingen').hidden=mode||!active.length;
 $('#instellingen').textContent=active.map(el=>el.labels[0].querySelector('span').textContent+' '+(el.tagName==='SELECT'?el.selectedOptions[0].textContent:metEenheid(el.value.replace('.',','),el.dataset.unit))).join(' · ');
 const edit=document.createElement('button');edit.type='button';edit.textContent='Wijzig instellingen';edit.onclick=()=>{switchMode(true);if(active.length)focusMeasure(active[0].id)};$('#instellingen').append(' ',edit)
}
function shift(handle,dx,dy,key=false){
 const step=handle.unit;
 // Een muispositie kan op hele CSS-pixels afgerond zijn. Gebruik op kleine
 // schalen een grover raster zodat één pixel geen willekeurige centimeters kiest.
 const pixels=(gesture?.inv.a||1)/(gesture?.axes.k||1);
 const snap=!key&&step===.05&&pixels>.047 ? (pixels>.08 ? .20 : .10) : step;
 let vals=handle.changes([dx,dy].map(v=>key?v*step:Math.round(v/snap)*snap));
  if(kind==='plan'&&slot===1&&!deel&&result){
    const g=result.geo;
    if('terras' in vals)vals.terras=Math.max(.1,Math.min(g.h-(ligging?0:g.e)-measure('terrasAfstand'),vals.terras));
    if('terrasBreedte' in vals)vals.terrasBreedte=Math.max(.1,Math.min(g.w-(vals.terrasLinks??measure('terrasLinks')),vals.terrasBreedte));
    for(const id in vals)vals[id]=fix(vals[id]);
    try{
      vals=terrasWijziging(vals);
      api.preview(vals)
    }catch{return}
  }
 for(const [id,n] of Object.entries(vals)){
  if(id==='deelbreedte'){maakDeel(Math.min(deel.max,Math.max(.001,n)));return}
  const el=form.elements[id];if(!Number.isFinite(n))continue;
  const limit=kind==='plan'&&id==='gazon'?limitGrassLength(n):{value:n};
  if(kind!=='plan'||id!=='gazon'||limit.value!==measure(id))el.value=fmt(Math.max(+el.dataset.min,Math.min(id==='terrasBreedte'?measure('breed')-measure('terrasLinks'):+el.dataset.max,limit.value)),3);
  if(limit.notice){render();$('#hulp').textContent=limit.notice;return}
 }
 render()
}
function finishBoard(cancel){
 if(!gesture)return;
 const {old,pointer,boven}=gesture;gesture=null;
 if(boven&&canvas.hasPointerCapture(pointer))canvas.releasePointerCapture(pointer);
 if(sheet.hasPointerCapture(pointer))sheet.releasePointerCapture(pointer);
 if(cancel||(!result&&kind==='plan'&&slot===1))applyState(old);else if(different(old,snapshot()))remember(old);
 render()
}
function setupBoard(){
 board.hidden=false;
 if(kind==='huis')initHouse();
 const extraFields={plan:['gazon'],gras:['rolbreed','rollang','reserve'],zand:['verloop','eind','reserve','stap'],hek:['paal','ruimte','paneel','minimum'],huis:[]};
 for(const id of extraFields[kind])form.elements[id].labels[0].classList.add('extra');
 if(kind==='gras')$('#rollang').closest('fieldset').classList.add('extra');
 switchMode(false);
 form.querySelectorAll('[data-modus]').forEach(el=>el.onclick=()=>switchMode(el.dataset.modus==='lang'));
 $('#terugstap').onclick=()=>{if(historyList.length){applyState(historyList.pop());render()}};
 if(kind==='plan'){
  initKeuze();
  $('#vak').onchange=e=>{clearChoice();slot=+e.target.value;drawBoard()};
  $('#naarhuis').onclick=()=>go('huis',$('#naarhuis'))
 }
 if(kind==='gras')$('#keerbaan').onclick=()=>{set({richting:$('#richting').value==='lang'?'breed':'lang'});render()};
 form.addEventListener('input',e=>{
  const id=e.target.id;if(!id||id==='velden')return;
  if(kind==='plan'){clearChoice();slot=({terras:1,terrasBreedte:1,terrasLinks:1,terrasAfstand:1,pad:2,gazon:3,border:4,schuur:5,huisD:5,huisX:5,huisY:5,luifel:5,dak:5})[id]||0;$('#vak').value=slot}
  if(kind==='huis'){
   const k=Object.keys(objects).find(t=>id.startsWith(t));
   if(k)item=k;
   inside=!!k||['binB','binD','opening','offset','deur'].includes(id)
  }
 },true);
 document.addEventListener('click',e=>{if(kind==='zand'&&e.target.closest('[data-stand="ja"]'))switchMode(true)},true);
 sheet.addEventListener('click',e=>{
  const zone=e.target.closest('[data-zone]')?.dataset.zone;
  if(zone&&kind==='plan'){clearChoice();slot=+zone;$('#vak').value=slot;drawBoard()}
 });
 sheet.addEventListener('pointerdown',e=>{
  if(gesture||e.button!==0)return;
  const g=e.target.closest('[data-grip],[data-shift]');if(!g)return;
  const id=g.dataset.grip||g.dataset.shift,handle=targets[id];if(!handle)return;
  if(kind==='plan'){verlies='';if(id!=='deel')clearChoice()}
  if(objects[id]){item=id;drawBoard()}
  e.preventDefault();const inv=sheet.getScreenCTM().inverse();
  gesture={veld:id==='diepte'&&slot===1?'terras':id,pointer:e.pointerId,old:snapshot(),start:new DOMPoint(e.clientX,e.clientY).matrixTransform(inv),axes:{...axes},handle,inv};
  sheet.setPointerCapture(e.pointerId)
 });
 sheet.onpointermove=e=>{
  if(!gesture||gesture.boven||e.pointerId!==gesture.pointer)return;
  const {start,inv,axes,handle}=gesture,now=new DOMPoint(e.clientX,e.clientY).matrixTransform(inv);
  shift(handle,(now.x-start.x)/axes.k,(now.y-start.y)/axes.k)
 };
 sheet.onpointerup=e=>{if(e.pointerId===gesture?.pointer)finishBoard(false)};
 sheet.onlostpointercapture=sheet.onpointercancel=e=>{if(e.pointerId===gesture?.pointer)finishBoard(true)};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(gesture)finishBoard(true);else if(deel)$('#sluit6').click();else if(drag)endGesture({type:'pointercancel',pointerId:drag.pointer})}});
 sheet.onkeydown=e=>{
  const h=targets[e.target.dataset.grip];if(!h)return;
  const vec={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!vec)return;
  e.preventDefault();shift(h,...vec.map(n=>n*(e.shiftKey?10:1)),true)
 }
}


const solve={huis,plan,zand:sand,gras:grass,hek:fence}[kind];
const controls=Array.from(form.elements).filter(el=>el.matches('input,select'));
const message=$('#melding'), info=$('#overname'), feedback=$('#bericht');
let result=null,plain='';
function sync(){
 if(kind==='plan'){
   const el=form.elements.terrasBreedte;
   const w=measure('breed');
   el.placeholder=Number.isFinite(w)&&w>0?fmt(w):'Hele gevel';
 }
 for(const row of form.querySelectorAll('[data-if]')){
  const [key,val]=row.dataset.if.split('=');
  row.hidden=form.elements[key].value!==val;
  row.querySelectorAll('input,select').forEach(el=>el.disabled=row.hidden)
 }
 if(kind==='zand')$('#prijs').labels[0].querySelector('span').textContent=$('#levering').value==='los'?'Prijs per m³':'Prijs per verpakking'
}
function paint(jump=false){
 problem=null;sync();message.hidden=true;feedback.textContent='';
 controls.forEach(el=>{el.removeAttribute('aria-invalid');el.removeAttribute('aria-describedby')});
 let vals={};
 try{
  controls.filter(el=>!el.disabled&&!(overdracht&&['lengte','breed'].includes(el.id))).forEach(el=>vals[el.name]=parse(el));
  result=kind==='plan'?uitPlan(plan(vals,basisRuimte,ligging,invulling)):kind==='gras'&&overdracht?grasResult(vals):solve(vals)
 }catch(e){
  if(!e.id)throw e;
  if(kind==='plan'&&ligging&&vals.gazon>ligging[2][3]&&ligging[2][3]>0){
   // Alleen de graslengte corrigeren als de rest van de indeling geldig blijft.
   try{
    const oud=plan({...vals,gazon:ligging[2][3]},basisRuimte,ligging,invulling).geo;
    const grens=grasGrens(oud,vals.gazon);
    if(grens){
     plan({...vals,gazon:grens.value},basisRuimte,ligging,invulling);
     e={id:'gazon',msg:grens.notice,gras:grens.value};
    }
   }catch(andere){if(!andere.id)throw andere}
  }
  problem=e;
  const field=form.elements[e.id];
  field.setAttribute('aria-invalid','true');field.setAttribute('aria-describedby','melding');
  if(kind==='plan'&&$('#maatprobleem')){
   field.setAttribute('aria-describedby','maatprobleem');
   message.textContent='';
  }else{
   field.closest('.vakken').after(message);message.hidden=false;message.textContent=e.msg;
  }
  result=null;output.hidden=true;$('#regels').replaceChildren();$('#schets').replaceChildren();$('#kop').textContent='';
  if(kind==='plan')updateGarden(null,e);else if(kind!=='huis')detail(null,e);
  if(jump){if(!field.getClientRects().length)switchMode(true);if(field.closest('details'))field.closest('details').open=true;field.focus();message.scrollIntoView({block:'center'})}
  return
 }
 if(kind==='plan'){
  if(result.routes.gras)result.routes.gras.richting=turn;
  if(result.routes.hek)result.routes.hek.verdeling=verdeling;
  updateGarden(result)
 }else if(kind!=='huis')detail(result);
 output.hidden=false;
 $('#kop').textContent=result.main;
 $('#schets').innerHTML=result.diagram;
 $('#regels').innerHTML=list(result.rows);
 $('#letop').textContent=result.notes.join(' ');
 if(kind==='plan')for(const el of document.querySelectorAll('[data-send]'))if(el.dataset.send!=='hek')el.disabled=!result.routes[el.dataset.send];
 const inputs=controls.filter(el=>!(oprit&&['luifel','dak','huisX','huisY','huisD','schuur'].includes(el.id))&&!el.disabled&&el.value.trim()&&!(overdracht&&['lengte','breed'].includes(el.id))).map(el=>el.labels[0].querySelector('span').textContent+': '+(el.tagName==='SELECT'?el.selectedOptions[0].textContent:metEenheid(el.value.replace('.',','),el.dataset.unit)));
 $('#maten').textContent=inputs.join(' · ');
 plain=[document.title,result.main,...inputs,'',...result.rows.map(([a,b])=>a+': '+b),'',...result.notes,location.origin+location.pathname].join('\n');
 if(jump){$('#kop').focus({preventScroll:true});output.scrollIntoView({block:'start'})}
 return true
}
function set(vals){
 if(kind==='plan'){ligging=leesLigging(vals._ligging);basisRuimte=leesRuimte(vals._ruimte);invulling=leesVakken(vals._vakken)}
 if(kind==='gras'&&vals._gras)overdracht=vals._gras;
 for(const el of controls)if(Object.hasOwn(vals,el.name))el.value=String(vals[el.name]).replace('.',',')
}
const calculatorTab='krt-tuin-1:';
let storage=calculatorTab;
const values=()=>({...Object.fromEntries(controls.map(el=>[el.name,el.value])),...(kind==='plan'?{_vakken:invulling,...(ligging?{_ligging:ligging}:{}),...(Object.keys(basisRuimte).length?{_ruimte:basisRuimte}:{})}:{}),...(kind==='gras'?{_gras:overdracht}:{})});
let oprit=false,doel=null,naarZand=false,ritKeuze=()=>null;
const ingang=new URLSearchParams(location.search);
let overgenomen=ingang.get('oprit')==='1'&&ingang.get('klinker')==='18x8'?4:null;
const tagGeo=g=>({...g,padFunctie:oprit?'oprit':'pad'});
let deviceKey='krt-tuinplanner-ontwerp-v1';
const devicePlan=()=>({...values(),_keuze:picked,_verdeling:verdeling,_richting:turn,_vorig:beforePad});
const serializedPlan=()=>JSON.stringify(devicePlan());
let plannerReady=false,lastDesign=null,suppressTabSave=false;
const storageStatus=text=>{const el=$('#bewaarstatus');if(el&&el.textContent!==text)el.textContent=text};
function persistDesign(){
 const design=serializedPlan();
 if(design===lastDesign)return;
 lastDesign=design;
 suppressTabSave=false;
 try{
  localStorage.setItem(deviceKey,design);
  storageStatus('Ontwerp bewaard.')
 }catch{
  storageStatus('Opslag is niet beschikbaar. Je kunt verder ontwerpen, kopiëren en afdrukken.')
 }
}
function readDeviceDesign(){
 try{
  const raw=localStorage.getItem(deviceKey);
  const saved=JSON.parse(raw);
  if(saved&&typeof saved==='object')for(const key of ['terrasBreedte','terrasLinks','terrasAfstand'])if(!Object.hasOwn(saved,key))saved[key]='';
  return saved&&controls.every(el=>el.id==='opritLengte'&&!Object.hasOwn(saved,el.name)||typeof saved[el.name]==='string'&&saved[el.name].length<=32)?raw:null
 }catch{
  storageStatus('Opslag is niet beschikbaar. Je kunt verder ontwerpen, kopiëren en afdrukken.');
  return null
 }
}
function savePlan(){
 if(kind!=='plan'||!result||suppressTabSave)return;
 try{sessionStorage.setItem(storage+'plan',serializedPlan())}catch{}
}
function restorePlan(last){
 const snapshot=JSON.parse(last);
  if(oprit&&!Object.hasOwn(snapshot,'opritLengte')){
    const num=id=>Number(String(snapshot[id]||0).replace(',','.'))
    snapshot.opritLengte=String(Math.max(.1,fix(num('diep')-num('terras')-num('terrasAfstand'))))
  }
  set({terrasBreedte:'',terrasLinks:'',terrasAfstand:'',...snapshot});
 if(Object.hasOwn(parts,snapshot._keuze))picked=snapshot._keuze;
 verdeling=snapshot._verdeling==='paar'?'paar':'laatste';
 turn=snapshot._richting==='breed'?'breed':'lang';
 beforePad=typeof snapshot._vorig==='number'?snapshot._vorig:null
}
if(kind==='plan'){form.addEventListener('reset',()=>{basisRuimte={};ligging=null});gardenEvents()}
if(kind!=='huis')setupEditor();

try{
 if(kind==='plan'){
  let tabPlan=null,terug=null;
  try{
   tabPlan=sessionStorage.getItem(storage+'plan');
   terug=JSON.parse(tabPlan)?._overname
  }catch{}
  const deviceDesign=readDeviceDesign();
  const last=terug?tabPlan:deviceDesign||tabPlan;
  if(last){
   if(terug?.vorig){restorePlan(JSON.stringify(terug.vorig));remember(snapshot());form.reset()}
   restorePlan(last);
   if(terug?.verlies)verlies=terug.verlies+' · Ongedaan maken met ↶';
   info.textContent=terug?'Je tuinhuis is overgenomen. Gebruik ↶ voor de vorige indeling.':'Je vorige indeling staat klaar.';
   if(deviceDesign&&!terug)storageStatus('Je bewaarde ontwerp staat klaar.')
  }
 }else{
  const raw=sessionStorage.getItem(storage+kind);
  if(raw){if(kind==='huis'){const old=JSON.parse(sessionStorage.getItem(storage+'binnen'));if(old)set(old)}sessionStorage.removeItem(storage+kind);set(JSON.parse(raw));info.textContent='Maten uit je tuinplan overgenomen. Controleer de overige voorbeeldwaarden.'}
 }
}catch{}
function pasGrasAan(){
 if(!form.elements.gazon.value)return;
 try{
   const patch=terrasWijziging({terras:parse(form.elements.terras),terrasAfstand:parse(form.elements.terrasAfstand)??0});
   if('gazon' in patch){
     api.preview(patch);
     form.elements.gazon.value=fmt(patch.gazon,3)
   }
 }catch{} // Reguliere validatie tijdens het typen.
}
function updateInput(e){
 if(kind==='plan'&&['terras','terrasAfstand'].includes(e.target.id))pasGrasAan();
 if(kind==='plan'&&!drag){verlies='';clearChoice()}
 if(kind==='plan'&&e.target.id==='pad'&&!drag&&result&&beforePad===null)lastWidth=result.geo.b;
 info.textContent='';render()
}
form.addEventListener('input',updateInput);
for(const el of controls.filter(el=>!form.contains(el)))el.addEventListener('input',updateInput);
const quickDimensions=$('.tuinmaten');
if(quickDimensions)quickDimensions.hidden=false;
form.addEventListener('submit',e=>{e.preventDefault();render(true)});
if(kind==='plan'){
 const examples=$('.tuinvoorbeelden');
 if(examples){
  examples.hidden=false;
 }
 const saveBox=$('#tuinbewaren');
 if(saveBox){
  saveBox.hidden=false;
  $('#wis-tuinontwerp').addEventListener('click',()=>{
   if(!window.confirm('Wil je je bewaarde ontwerp wissen en opnieuw beginnen?'))return;
   plannerReady=false;
   window.dispatchEvent(new Event('tuin-kr2-gewist'));
   suppressTabSave=true;
   let removed=true;
   try{localStorage.removeItem(deviceKey)}catch{removed=false}
   try{sessionStorage.removeItem(storage+'plan')}catch{removed=false}
   historyList.length=0;previous=null;saveTyping=null;
   clearChoice();verlies='';resetTrial();invulling=[];turn='lang';verdeling='laatste';
   form.reset();if(oprit)opritMaten();info.textContent='';render();
   lastDesign=serializedPlan();plannerReady=true;
   storageStatus(removed?'Ontwerp gewist. Je kunt opnieuw beginnen.':'Voorbeeld teruggezet. De browser geeft geen toegang tot de opslag.')
  });
 }
}
$('#voorbeeld').onclick=()=>{
 clearChoice();invulling=[];verlies='';overdracht=null;resetTrial();verdeling='laatste';turn='lang';form.reset();if(oprit)opritMaten();info.textContent='Het rekenvoorbeeld is teruggezet.';
 if(kind==='plan')try{sessionStorage.removeItem(storage+'plan')}catch{}
 render()
};
document.querySelectorAll('[data-send]').forEach(el=>el.onclick=()=>go(el.dataset.send,el));
function go(id,el){
 if(!result||id==='hek'&&oprit)return;
 const eigen=id==='hek'?eigenSchuttingRoute(result.geo):null;
 if(eigen&&!eigen.route){$('#plaats').click();return}
 const route=eigen?.route||result.routes[id];
 if(!route)return;
 try{
  sessionStorage.setItem(storage+'plan',JSON.stringify({...values(),_keuze:picked,_verdeling:verdeling,_richting:turn,_vorig:beforePad}));
  sessionStorage.setItem(calculatorTab+id,JSON.stringify(route));
  if(id==='zand'){
    if(oprit){
      const {grind,kleur,a,b,vorm,dwars}=opritMateriaal()
      sessionStorage.setItem('krt-zand-oprit',JSON.stringify({...route,kleur:grind?null:kleur,verhouding:a/b,vorm,dwars,overname:overgenomen===4}))
    }
    else sessionStorage.removeItem('krt-zand-oprit')
  }
 }catch{(el.dataset.verder?$('#hulp'):feedback).textContent='Overnemen lukt niet in deze browser. Noteer de maten en kies het project bovenaan.';return}
 location.assign(document.querySelector('[data-send="'+id+'"]').dataset.to+(id==='huis'?'#planner':''))
}
window.addEventListener('pagehide',()=>{
 savePlan();
 try{if(kind!=='plan')history.replaceState({...history.state,tuin:kind==='huis'&&own?own.data:values()},'')}catch{}
});
$('#kopie').onclick=async()=>{
 if(!result)return;
 try{await navigator.clipboard.writeText(plain);feedback.textContent='Gekopieerd. Plak de lijst in je notities.'}
 catch{feedback.innerHTML='<label>Kopieer de geselecteerde lijst zelf<textarea readonly></textarea></label>';const field=feedback.querySelector('textarea');field.value=plain;field.select()}
};
$('#druk').onclick=()=>{if(result)window.print()};
window.addEventListener('pageshow',e=>{
 if(e.persisted&&kind==='plan'){try{const last=sessionStorage.getItem(storage+'plan');if(last){clearChoice();restorePlan(last)}}catch{}}
 if(!e.persisted&&kind!=='plan'&&history.state?.tuin)set(history.state.tuin);
 render()
});
form.hidden=false;
setupBoard();
const initialized=render();
if(kind==='plan'){
 if(!initialized){
  clearChoice();invulling=[];turn='lang';verdeling='laatste';form.reset();previous=null;
  render();storageStatus('Het bewaarde ontwerp kon niet worden geopend.')
 }
 lastDesign=serializedPlan();plannerReady=true
}
    // Houd de tuin en de achterstrook vast. Alleen het gras dat niet meer
    // past wordt korter. Een leeg grasveld blijft automatisch meerekenen.
    function terrasWijziging(patch){
      if(ligging)return patch
      if((!Object.hasOwn(patch,'terras')&&!Object.hasOwn(patch,'terrasAfstand'))||Object.hasOwn(patch,'gazon'))return patch;
      const gras=parse(form.elements.gazon);
      const ruimte=fix((patch.diep??measure('diep'))-(patch.achter??measure('achter'))-(patch.terras??measure('terras'))-(patch.terrasAfstand??measure('terrasAfstand')));
      return gras!=null&&ruimte>=0&&gras>ruimte ? {...patch,gazon:ruimte} : patch
    }
    const api = {
      naarZand(){if(oprit&&result?.routes.zand)naarZand=true},
      opritFormaat(){if(!oprit)return null;const f=overgenomen;overgenomen=null;

        return f},
      startHek:()=>$('#plaats small'),deelmaat:()=>$('#deelmaat'),
      redrawFence(){if(result&&!oprit)updateGarden(result)},
      current: () => ({
        geo: result ? tagGeo(structuredClone(result.geo)) : null,
        fields: devicePlan(),
        selection: !doel && deel ? { ...deel, basis: undefined } : null,
        slot: doel ? 0 : mode ? slot : 0,
        picked:doel || picked,
      }),
      strip(index, w, h, apply) {
        const old = invulling[index]
        if (!old) throw Error("Kies de strook opnieuw.")
        const next = structuredClone(invulling)
        next[index].rect.splice(2, 2, w, h)
        const g = structuredClone(result.geo)
        const extra = vakken(g, next, g.zones[4].slice(1, 5))
        if (extra.melding || extra.eigen.length !== next.length)
          throw Error("De strook past niet. Kies een kleinere maat binnen de vrije ruimte.")
        if (apply) {
          clearChoice()
          resetTrial()
          invulling = next
          render()
        }
        return tagGeo(Object.assign(g, extra))
      },
      preview(patch) {
        const v = {}
        for (const el of controls) if (!el.disabled) v[el.name] = parse(el)
        Object.assign(v, terrasWijziging(patch))
        const g = plan(v,basisRuimte,ligging,invulling).geo
        const extra = vakken(g, invulling, g.zones[4].slice(1, 5))
        if (extra.melding) throw Error("Hier ligt een eigen strook. Pas die eerst aan in de tekening.")
        return tagGeo(Object.assign(g, extra))
      },
      apply(patch) {
        patch=terrasWijziging(patch)
        this.preview(patch)
        clearChoice()
        resetTrial()
        for (const [id, n] of Object.entries(patch))
          form.elements[id].value = id==='terrasBreedte'&&(n==null||n===(patch.breed??measure('breed'))) ? '' : String(n).replace('.', ',')
        render()
      },
      undo() {
        if (historyList.length) {
          applyState(historyList.pop())
          render()
        }
      },
      choose(id) {
        if (id === 'terras' || id === 'pad') {
          picked = id
          render()
        }
      },
    }

// De twee plannen delen dezelfde editor, maar geen maten, geschiedenis of opslag.
const tuinSleutel=deviceKey, tuinTab=storage
const opritSleutel='krt-tuin-nl-kr2-oprit'
const wisselTekst=[]
for(const el of document.querySelectorAll('.projecten, #velden fieldset, #vak, .meenemen')){
  const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
  while(w.nextNode()){
    const n=w.currentNode,t=n.data
    if(/\bpad\b|achtergevel/i.test(t)||t==='Je achtertuin'){
      wisselTekst.push([n,t,t==='Je achtertuin'?'Je voortuin':opritTaal(t)])
    }
  }
}
function opritTaal(t){
  return t.replace('Meet vanaf de achtergevel. Kijk vanuit huis de tuin in.','Meet de voortuin vanaf de voorgevel tot de straat. Meet de oprit apart vanaf de straat.').replace(/\bhet pad\b/g,'de oprit').replace(/\bHet pad\b/g,'De oprit')
    .replace(/\bPad\b/g,'Oprit').replace(/\bpad\b/g,'oprit')
}
const wisselGeheugen=new Map()
function opritMaten(klein){
  set({breed:klein==null?6:klein?5:7,diep:klein?6:7,opritLengte:klein?6:7,terras:0,pad:klein===false?5:3,
       achter:0,schuur:0,border:klein==null ? .8 : .6})
  picked='pad'
}
function herkenOprit(){
  const lijst=$('#tuinzicht')
  if(!lijst)return
  lijst.dataset.plan=oprit?'oprit':'tuin'
  $('#terugTuin').hidden=!oprit
  if(!oprit)return
  const woord=opritTaal
  for(const id of ['keuze','regels','erf','volgende','schets','advies','hulp','kop']){
    const el=$('#'+id)
    if(!el)continue
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
    while(walker.nextNode()){
      const node=walker.currentNode, next=woord(node.data)
      if(next!==node.data)node.data=next
    }
  }
  plain=woord(plain)
}
function wisselPlan(naar){
  if(naar===oprit)return
  wisselGeheugen.set(oprit,{staat:snapshot(),historie:historyList.splice(0),slot,deel,keus,highlight,verlies,lastDesign,suppressTabSave})
  oprit=naar
  $('#opritLengte').disabled=!oprit
  deviceKey=oprit?opritSleutel:tuinSleutel
  storage=oprit?'krt-tuin-nl-kr2-oprit:':tuinTab
  for(const [node,tuin,rit] of wisselTekst)node.data=oprit?rit:tuin
  parts.pad[0]=oprit?'Oprit':'Pad'
  parts.pad[1]=oprit?'Breedte oprit':'Breedte pad'
  $('[data-kies=pad] span').textContent=parts.pad[0]
  for(const btn of document.querySelectorAll('[data-tuinvoorbeeld]')){
    const klein=btn.dataset.tuinvoorbeeld==='klein'
    btn.textContent=oprit?(klein?'Oprit 3 × 6 m':'Brede oprit 5 × 7 m'):(klein?'Kleine achtertuin · 5 × 8 m':'Gezinstuin · 6 × 10 m')
  }
  const vorige=wisselGeheugen.get(oprit)
  clearChoice();resetTrial();invulling=[];verlies='';verdeling='laatste';turn='lang'
  previous=saveTyping=lastDesign=null;suppressTabSave=false
  form.reset()
  if(vorige){
    applyState(vorige.staat)
    historyList.push(...vorige.historie)
    ;({slot,deel,keus,highlight,verlies,lastDesign,suppressTabSave}=vorige)
  }else{
    slot=2
    opritMaten()
    const saved=readDeviceDesign()
    if(saved)restorePlan(saved)
  }
  if($('#vak'))$('#vak').value=slot
  info.textContent=oprit?'Je oprit staat apart. Je tuin blijft bewaard.':'Je eigen tuin staat weer klaar.'
  storageStatus('')
  if(!render()&&!vorige){
    form.reset();opritMaten();previous=null;invulling=[];render()
  }
  try{sessionStorage.setItem(opritSleutel+'-actief',oprit?'ja':'nee')}catch{}
}

// Plaatselijke aansluiting op de bestaande tuinplanner. Het model blijft hier.
if (kind === 'plan' && $('#open3')) {
  const button = $('#open3'), note = $('#zichtbericht')
 const sleutel='krt-tuin-nl-kr2-tegels'
 const standaardKeuze={lengteCm:60,breedteCm:60,perPak:2,reservePct:5,voegMm:0}
 const instellingen={...standaardKeuze}
 function pasIn(d){
   const geldig=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max&&Math.abs(Math.round(x*1000)-x*1000)<1e-6
   if(!d || !geldig(d.lengteCm,.1,1000)||!geldig(d.breedteCm,.1,1000)||
      !geldig(d.reservePct,0,50)||!geldig(d.voegMm,0,30)||
      (d.perPak!==undefined&&(!Number.isInteger(d.perPak)||d.perPak<1||d.perPak>10000)))return false
   for(const k of Object.keys(standaardKeuze))instellingen[k]=d[k]
   return true
 }
 try{pasIn(JSON.parse(localStorage.getItem(sleutel)))}catch{}
 let eerder=JSON.stringify(instellingen)
 function bewaar(){
   const data=JSON.stringify(instellingen)
   if(eerder===data)return
   eerder=data
   try{localStorage.setItem(sleutel,data)}catch{}
 }

  const box = document.createElement('dialog')
  box.id = 'tuinvenster'
  box.setAttribute('aria-label','Mijn tuin in 3D')
  const wait = document.createElement('p')
  wait.textContent = 'Je tuin wordt opgebouwd…'
  wait.setAttribute('role','status')
  const terugLaden=document.createElement('button')
  terugLaden.type='button'
  terugLaden.textContent='Terug naar tuinplan'
  terugLaden.style.cssText='display:block;min-height:44px;min-width:44px;margin:12px auto;padding:8px 14px;pointer-events:auto;font:inherit;color:white;background:#075743;border:0;border-radius:12px'
  wait.style.zIndex='1'
  wait.append(terugLaden)
  box.append(wait)
  terugLaden.addEventListener('click',back)
  box.addEventListener('keydown',e=>{
    if(busy&&e.key==='Escape'){
      e.preventDefault()
      e.stopPropagation()
      back()
    }
  })
  document.body.append(box)
  let frame, viewer, timer, journey = 0, busy = false, focusY, closing = false
  let trigger=button, prefix='krt-tuin-nl-kr2'
  const plaats=$('#plaats')
  function opgeslagen(){
    try{return !!JSON.parse(localStorage.getItem('krt-schutting-1/krt-tuin-nl-kr2'))?.lines?.length}catch{return false}
  }
  
  // Alleen de NL-keuze. De schutting zelf blijft volledig van KR9.
  const voorkeur='krt-eigen-achter-1/krt-tuin-nl-kr2'
  let keuze=null
  try{keuze=JSON.parse(localStorage.getItem(voorkeur))}catch{}
  const achterDelen=s=>s.lines.filter(l=>l.side==='back')
    .map(l=>[l.start,l.end,!!l.wall]).sort((a,b)=>a[0]-b[0])
  function maatcode(tuin,s){
    const huis=tuin.zones.find(z=>z.type==='huis')?.rect
    return JSON.stringify([tuin.w,tuin.x,huis,achterDelen(s)])
  }
  // Voor de knop vóór het laden van de editor alleen een eerder gecontroleerde
  // lengte tonen bij exact dezelfde tuin en schutting. Geen notities bewaren.
  function toestand(geo,s){
    return JSON.stringify([geo.w,geo.h,geo.x,geo.y,geo.zones[4],s.lines,
      s.post,s.width,s.gap,s.min,s.cut,s.balance,s.v])
  }
  function onthoud(x){
    if(JSON.stringify(keuze)===JSON.stringify(x))return
    keuze=x
    try{
      if(x)localStorage.setItem(voorkeur,JSON.stringify(x))
      else localStorage.removeItem(voorkeur)
    }catch{} // De keuze blijft deze sessie bruikbaar.
  }
  api.eigenAchter={
    huidig:()=>keuze,
    herstel:onthoud,
    past:(tuin,s)=>keuze?.code===maatcode(tuin,s),
    kies(tuin,s,plan){
      if(!plan||oprit||!result)return
      onthoud({code:maatcode(tuin,s),toestand:toestand(result.geo,s),net:plan.net})
    },
    gewijzigd(a,b){return JSON.stringify(achterDelen(a))!==JSON.stringify(achterDelen(b))}
  }
  function eersteLengte(){
    if(!keuze||oprit||frame?.contentWindow?.schuttingActief)return
    let label='Schutting controleren'
    try{
      const s=JSON.parse(localStorage.getItem('krt-schutting-1/krt-tuin-nl-kr2'))
      if(!s?.lines?.length)return
      if(result&&keuze.toestand===toestand(result.geo,s)&&Number.isFinite(keuze.net)&&keuze.net>0)
        label='Schutting · '+Number((keuze.net/1000).toFixed(3)).toString().replace('.',',')+' m'
    }catch{return}
    const kopje=plaats.querySelector('small')||plaats;if(kopje.textContent!==label)kopje.textContent=label
  }
  eersteLengte()
  new MutationObserver(eersteLengte).observe($('#deelmaat'),{childList:true})
  ritKeuze=()=>viewer?.opritKeuze?.(opritSleutel)||null
  window.eigenHek=(g,k)=>!oprit&&frame?.contentWindow?.schuttingTekening?.(g,k)
  function profiel(naar){
    if(naar===oprit)return
    if(!naar&&(ingang.has('oprit')||location.hash==='#offerte-tuinaanleg')){
      history.replaceState(history.state,'',location.pathname)
    }
    prefix=naar?opritSleutel:'krt-tuin-nl-kr2'
    wisselPlan(naar)
    meldPlan()
  }
  $('#terugTuin').onclick=()=>{
    profiel(false)
    $('#startOprit').focus({preventScroll:true})
  }
  herkenOprit()
  if(ingang.get('oprit')==='1')profiel(true)
  else try{if(sessionStorage.getItem(opritSleutel+'-actief')==='ja')profiel(true)}catch{}
  if(oprit&&location.hash==='#offerte-tuinaanleg')window.addEventListener('load',()=>{
    requestAnimationFrame(()=>$('#offerte-tuinaanleg').scrollIntoView({block:'center'}))
  })
  const flag = 'tuinweergaveKR2'
  function availability(){
    $('#tuinzicht').hidden = false
    if(!busy) note.textContent=''
  }
  new MutationObserver(availability).observe($('#uitkomst'),{attributes:true,attributeFilter:['hidden']})
  availability()
  function dispose(){
    frame?.remove()
    viewer = frame = null
  }
  let context3='tuin', keuze3=null, stopWaarnemen=null
  function grindPad(){
    if(oprit&&overgenomen!==null)return false
    const keuze=viewer?.keuze?.(prefix)
    if(keuze?.pad)return keuze.pad==='gravel'
    if(keuze?.id==='pad')return ['grind','gravel'].includes(keuze.type)
    try{
      const data=JSON.parse(localStorage.getItem(prefix+'-materialen'))
      return ['grind','gravel'].includes(data?.data?.pad?.type)
    }catch{return false}
  }
  function offertePlan(type,bron,ontwerp){
    if(!result||output.hidden)return null
    const g=ontwerp||result.geo,delen=[]
    function voeg(naam,m2,materiaal){
      if(Number.isFinite(m2)&&m2>0)delen.push({naam,m2:fix(m2),...(materiaal?{materiaal}:{})})
    }
    const maat=zone=>zone[3]*zone[4]
    const grind=(type==='oprit'||type==='pad')&&grindPad()
    if(type==='tuin')voeg('Tuin',g.totaal)
    if(type==='oprit')voeg('Oprit',maat(g.zones[1]),grind?'Grind':'Klinkers')
    if(type==='pad'){
      voeg('Pad',maat(g.zones[1]),grind?'Grind':'Klinkers')
      if(!grind)voeg('Terras',maat(g.zones[0]),'Tegels')
    }
    if(type==='terras'){
      voeg('Terras',maat(g.zones[0]),'Tegels')
      if(!grindPad())voeg('Pad',maat(g.zones[1]),'Klinkers')
      voeg('Klinkers',g.totals?.stenen,'Klinkers')
    }
    return delen.length?{type,bron,delen,grind}:null
  }
  window.tuinOffertePlan=()=>offertePlan(oprit?'oprit':'tuin','planner')
  function meldPlan(){
    window.dispatchEvent(new CustomEvent('tuin:plan-wijzig',{detail:{type:oprit?'oprit':'tuin'}}))
  }
  function offerteInBeeld(){
    const doc=frame.contentDocument, knop=doc.getElementById('offer')
    const uitleg=doc.getElementById('offerteMaat3'), tuin=doc.getElementById('garden')
    const melding=doc.getElementById('issue')
    if(!knop||!uitleg||!tuin||!melding)return
    let gemeld=null, laatste=viewer.keuze?.(prefix)?.id
    const veld=doc.createElement('select')
    veld.id='offerteVlak'
    veld.setAttribute('aria-label','Waarvoor wil je een offerte?')
    veld.style.cssText='font:inherit;max-width:100%;width:auto;min-width:0;min-height:44px;background:#fff;color:#154c3b;border:1px solid #afc8b7;border-radius:10px;padding:4px 6px;flex:1 1 124px'
    uitleg.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap'
    uitleg.before(veld)
    const opties=()=>oprit?['oprit']:['tuin',...(result?.geo.a?['terras']:[]),...(result?.geo.b&&result.geo.p?['pad']:[])]
    const kiesVlak=e=>{
      const id=e.detail?.id||viewer.keuze?.(prefix)?.id
      if(!oprit&&(id!==laatste||e.type==='tuin:bewerkt')&&tuin.open){
        context3=id==='pad'||id==='terras'?id:'tuin'
      }
      laatste=id
      toon()
    }
    const meet=()=>{
      if(!box.open||!tuin.open||document.hidden||knop.disabled||knop.hidden)return
      const plan=actueel()
      if(!plan||gemeld===context3+plan.grind)return
      const r=knop.getBoundingClientRect()
      if(!r.width||!r.height)return
      const x=r.left+r.width/2,y=r.top+r.height/2,f=frame.getBoundingClientRect()
      if(!knop.contains(doc.elementFromPoint(x,y))||document.elementFromPoint(x+f.left,y+f.top)!==frame)return
      gemeld=context3+plan.grind
      window.dispatchEvent(new CustomEvent('tuin:offerte-zichtbaar',{detail:{type:context3,grind:plan.grind}}))
    }
    const actueel=()=>!knop.disabled&&!melding.textContent.trim()?offertePlan(context3,'studio3d'):null
    const toon=()=>{
      const plan=actueel()
      const titel=context3==='oprit'?(plan?.grind?'grindoprit':'oprit'):context3==='pad'?(plan?.grind?'grindpad':'pad'):context3==='terras'?'terras':'tuin'
      const keuzes=opties().map(id=>{
        const keuze=offertePlan(id,'studio3d')
        return [id,(id==='tuin'?'Hele tuin':keuze?.delen[0]?.naam||id)+' · '+(keuze?area(keuze.delen[0].m2):'')]
      })
      const key=JSON.stringify(keuzes)
      if(veld.dataset.key!==key){
        veld.replaceChildren(...keuzes.map(([id,text])=>new Option(text,id)))
        veld.dataset.key=key
      }
      veld.value=context3;veld.disabled=!plan
      veld.hidden=keuzes.length<=1||!plan
      uitleg.style.position=veld.hidden?'static':'absolute'
      uitleg.style.width=uitleg.style.height=veld.hidden?'auto':'1px'
      uitleg.style.clipPath=veld.hidden?'none':'inset(50%)'
      knop.hidden=!offertePlan(context3,'studio3d')
      const tekst=plan?'Offerte voor je '+titel:melding.textContent.trim()?'Controleer je invoer':'Pas eerst de maten toe'
      if(knop.textContent!==tekst)knop.textContent=tekst
      const maat=plan?.delen[0]
      const info=maat?maat.naam+' · '+area(maat.m2):''
      if(uitleg.textContent!==info)uitleg.textContent=info
      meet()
    }
    const kies=e=>{
      keuze3=e.isTrusted&&actueel()
      if(!keuze3){e.preventDefault();e.stopImmediatePropagation()}
    }
    veld.onchange=()=>{context3=veld.value;toon()}
    for(const ev of ['tuin:keuze','tuin:bewerkt'])frame.contentWindow.addEventListener(ev,kiesVlak)
    knop.addEventListener('click',kies,true)
    const volgen=new MutationObserver(toon),zien=new IntersectionObserver(meet)
    volgen.observe(knop,{attributes:true,attributeFilter:['disabled']})
    volgen.observe(melding,{childList:true,subtree:true,characterData:true})
    zien.observe(knop)
    window.addEventListener('tuin:berekend',toon)
    stopWaarnemen=()=>{
      volgen.disconnect();zien.disconnect()
      for(const ev of ['tuin:keuze','tuin:bewerkt'])frame.contentWindow.removeEventListener(ev,kiesVlak)
      veld.remove();uitleg.removeAttribute('style')
      window.removeEventListener('tuin:berekend',toon)
      knop.removeEventListener('click',kies,true)
    }
    toon()
  }
  let lijstNa3D=false
  function verbindMaterialenlijst(doc){
    const menu=doc.getElementById('vrijMenu3'),tuin=doc.getElementById('garden')
    const onderdelen=menu?.querySelector('ul')
    if(!onderdelen||!tuin||doc.getElementById('vrijMaterialen3'))return
    const knop=doc.createElement('button')
    knop.type='button'
    knop.id='vrijMaterialen3'
    knop.textContent='Materialenlijst'
    knop.onclick=()=>{
      if(!menu.open||!tuin.open||busy||!box.open||trigger.id!=='vrij-3d'||!vrij.open)return
      menu.close()
      // De gewone terugroute bewaart de scène en verwerkt de browsergeschiedenis.
      lijstNa3D=true
      back()
      if(tuin.open)lijstNa3D=false
    }
    onderdelen.after(knop)
  }
  function finish(reason='',offer=false,drop=false){
    const toonLijst=lijstNa3D&&!reason&&!offer&&!drop&&trigger.id==='vrij-3d'&&vrij.open
    lijstNa3D=false
    if(toonLijst)directTerug=false
    const terugNaar=trigger.id!=='vrij-3d'&&!drop&&!busy&&trigger!==plaats&&viewer?.keuze?.(prefix)?.id
    stopWaarnemen?.()
    stopWaarnemen=null
    journey++
    clearTimeout(timer)
    busy=false
    button.removeAttribute('aria-disabled')
    button.removeAttribute('aria-busy')
    if (box.open) box.close()
    doel=null
    if(oprit||terugNaar==='terras'||terugNaar==='pad'){
      clearChoice();picked=oprit?'pad':terugNaar;slot=picked==='terras'?1:2;$('#vak').value=slot
      render()
    }
    if (drop) dispose()
    if (history.state?.[flag]) {
      closing = true
      history.back()
    }
    note.textContent=reason
    if(trigger.id==='vrij-3d'&&reason)vrijMeld(reason)
    if(trigger.id==='vrij-3d'&&directTerug&&!reason&&!offer){
      vrij.close();directTerug=false;panel(true)
    }
    const naar=trigger.offsetWidth?trigger:trigger.id==='vrij-3d'?vrijDirect:$('#tuinmeer summary')||button
    if(toonLijst){
      vTabblad('zelf')
      vrij.querySelector('[data-tab="zelf"]').focus({preventScroll:true})
    }else naar.focus({preventScroll:true})
    if(focusY!==undefined) window.scrollTo({top:focusY,behavior:'instant'})
    const overdracht=keuze3
    keuze3=null
    meldPlan()
    if(!closing)vervolgZand()
    if(offer && overdracht && result && !output.hidden){
      window.dispatchEvent(new CustomEvent('tuin:offerte',{detail:overdracht}))
    }
  }
  function vervolgZand(){
    if(!naarZand)return
    naarZand=false
    if(oprit&&result?.routes.zand)go('zand',$('#ritVerder'))
  }
  function fail(){
    naarZand=false
    finish('3D laden lukt nu niet. Je kunt verder tekenen of 3D opnieuw proberen.',false,true)
  }
  function back(){
    if(!box.open) return
    if(busy) finish('',false,true)
    else viewer?.terug()
  }
  box.addEventListener('cancel',e=>{e.preventDefault();back()})
  function markOpen(){
    if(oprit&&overgenomen!==null){
      ingang.delete('klinker')
      history.replaceState(history.state,'',location.pathname+'?'+ingang+location.hash)
    }
    try { history.pushState({...history.state,[flag]:true},'') } catch {}
  }
  window.addEventListener('popstate',()=>{
    if(closing){closing=false;vervolgZand();return}
    if(!box.open || history.state?.[flag]) return
    back()
    if(box.open && viewer?.wacht()) markOpen()
  })
  // Geen automatische heropening bij opnieuw laden.
  if(history.state?.[flag]){
    const s={...history.state};delete s[flag];history.replaceState(s,'')
  }
  window.addEventListener('pagehide',()=>{if(box.open) viewer?.bewaar()})
  window.addEventListener('tuin-kr2-gewist',()=>{
    if(!box.open) viewer?.wis(prefix)
    try{localStorage.removeItem(prefix+'-materialen')}catch{}
    if(!oprit){
      pasIn(standaardKeuze)
      eerder=JSON.stringify(instellingen)
      try{localStorage.removeItem(sleutel)}catch{}
    }
  })
  async function begin(e){
    if(!result || busy || box.open || closing)return
    trigger=e.currentTarget
    trigger.focus({preventScroll:true})
    focusY=window.scrollY
    const hervat=trigger.id==='verder-plan'||trigger.id==='rit3d'
    if(trigger!==button&&!hervat)profiel(false)
    const hek=trigger===plaats
    context3=oprit?'oprit':(trigger===$('#startTerras')||hervat&&picked==='terras')&&result?.geo.a?'terras':hervat&&picked==='pad'&&result?.geo.b&&result.geo.p?'pad':'tuin'
    keuze3=null
    doel=oprit?'pad':!hek&&context3!=='tuin'?context3:null
    busy=true
    const token=++journey
    note.textContent='Je tuin wordt geladen…'
    button.setAttribute('aria-disabled','true')
    button.setAttribute('aria-busy','true')
    timer=setTimeout(()=>{if(token===journey)fail()},12500)
    try{
      if(!viewer){
        frame=document.createElement('iframe')
        frame.title='Tuin bekijken en aanpassen'
        frame.name='tuin-kr2'
        frame.src='/tuinaanleg/tuin3d/beeld-skr5-nl010127r1.html'
        await new Promise((ok,bad)=>{
          frame.onload=ok;frame.onerror=bad
          box.append(frame)
        })
        if(token!==journey)return
        viewer=frame.contentWindow.tuinBeeld
        if(!viewer || !frame.contentDocument.querySelector('link[rel=stylesheet]')?.sheet?.cssRules?.length)throw Error('3D')
        // Bewaar het lokale bestand vanuit de hoofdpagina. Firefox ziet een blob
        // in een ingebed document anders als navigatie naar een nieuw frame.
        frame.contentDocument.addEventListener('click',e=>{
          const exportLink=e.target.closest('a#listFile,a#export,a#tuinTekst')
          if(!exportLink)return
          e.preventDefault()
          if(!box.open || !exportLink.href.startsWith('blob:'+location.origin+'/'))return
          const a=document.createElement('a')
          a.href=exportLink.href
          a.download=exportLink.id==='tuinTekst'?'tuinlijst.txt':exportLink.id==='export' && /^tuin-(terras|grind|split|klinkers)-v1\.json$/.test(exportLink.download)?exportLink.download:'tuinlijst.json'
          box.append(a);a.click();a.remove()
        },true)
        await (globalThis.scheduler?.yield?.() || new Promise(ok=>setTimeout(ok,0)))
        if(token!==journey)return
      }
      if(!result) return finish()
      wait.hidden=false
      box.showModal()
      terugLaden.focus({preventScroll:true})
      markOpen()
      const vrij=trigger.id==='vrij-3d'
      const weergave=vrij?{...api,vrijBedienen,current:()=>({...api.current(),geo:tagGeo(vrijGeo()),selection:null,slot:0,picked:vrijIds[vId]})}:api
      await viewer.toon(weergave,prefix,{...instellingen},
        data=>{if(!vrij&&!oprit&&token===journey&&pasIn(data))bewaar()},
        offer=>{if(token===journey)finish('',offer)},
        ()=>{if(token===journey)fail()},hek,!oprit&&opgeslagen())
      if(token!==journey)return
      wait.hidden=true
      note.textContent=''
      clearTimeout(timer)
      busy=false
      button.removeAttribute('aria-disabled')
      button.removeAttribute('aria-busy')
      if(vrij)verbindMaterialenlijst(frame.contentDocument)
      viewer.focus()
      if(!hek){
        window.dispatchEvent(new CustomEvent('tuin:studio-open',{detail:{type:context3}}))
        if(!vrij)offerteInBeeld()
      }
    }catch{if(token===journey)fail()}
  }
  Object.defineProperty(box,'materiaalPlan',{value:()=>{
    if(!result || output.hidden)return null
    const g=result.geo
    return {oprit,prefix,picked,opritFormaat:oprit?overgenomen:null,slot:mode?slot:0,tegel:{...instellingen},
      selectie:deel?deel.type+[deel.x,deel.y,deel.w,deel.h].join('_'):null,
      zones:[['terras',g.zones[0].slice(1,5)],['pad',g.zones[1].slice(1,5)],
        ...g.eigen.filter(z=>['grind','stenen'].includes(z.type)).map(z=>[z.type+z.rect.join('_'),z.rect.slice()])]}
  }})
  // Startpagina. Alle ingangen gebruiken dezelfde tekening en geschiedenis.
  const routes=$('#tuinzicht'), maten=$('.tuinmaten'), kop=$('.tuinkop')
  const icoon=d=>'<svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'
  const routeInfo=[
    [$('#startOprit'),'Oprit','Klinkers of grind','<path d="m3 29 3-7M29 29l-3-7M6 13l3-7h14l3 7M5 13h22v8H5zM9 17h2m10 0h2M8 21v2m16-2v2M16 25v4M3 11h2m22 0h2"/>'],
    [$('#startTerras'),'Terrastegels','Kies je tegels','<path d="M2 17 15 6l15 9-13 11zM8.5 11.5l15 9M9.5 21.5l13-11M2 17v3l15 9 13-11v-3M17 26v3"/>'],
    [plaats,'Schutting','Plaats een hek of poort','<path d="M3 8l3-3 3 3v19H3zm10 0 3-3 3 3v19h-6zm10 0 3-3 3 3v19h-6zM9 12h4m6 0h4M9 22h4m6 0h4"/>'],
    [button,'Materialen kiezen','Bestrating en hoeveelheden','<path d="M4 23V5h8v18a4 4 0 0 1-8 0ZM4 12h8M4 18h8M12 14l8-8 6 6-14 14m4-16 6 6m-10-2 6 6m-1 0h11v7H8"/><circle cx="8" cy="23" r="1"/>']
  ]
  routes.setAttribute('role','group');routes.setAttribute('aria-label','Wat wil je ontwerpen?')
  for(const [knop,kopje,tekst,beeld] of routeInfo){
    knop.innerHTML=icoon(beeld)+'<span><strong>'+kopje+'</strong><small>'+tekst+'</small></span>'
    routes.insertBefore(knop,note)
  }
  routes.querySelector('.tuinstart')?.remove()
  kop.after(routes)
  routes.insertBefore($('#terugTuin'),note)
  $('#materiaal-intro').textContent='Kies wat je wilt ontwerpen. Je kunt de maten ook in de tekening aanpassen.'
  const navigatie=document.createElement('div')
  navigatie.id='startmaat'
  maten.before(navigatie)
  navigatie.append(maten)
  const vorm=document.createElement('label')
  vorm.innerHTML='<span>Vorm</span><select id="startvorm"><option value="recht">Rechthoek</option><option value="hoek">L-vorm</option></select>'
  maten.append(vorm)
  $('#startvorm').onchange=e=>{
    if(e.target.value==='hoek'&&result&&!result.geo.d&&measure('achter')<measure('hoekY')&&measure('hoekY')<measure('diep')){
      $('#achter').value=$('#hoekY').value
    }
    $('#vorm').value=e.target.value
    $('#vorm').dispatchEvent(new Event('input',{bubbles:true}))
  }
  const hoek=document.createElement('div')
  hoek.className='start-hoek'
  hoek.innerHTML='<span>Uitsparing rechtsachter</span>'
  for(const [id,naam] of [['hoekX','Breedte'],['hoekY','Diepte']]){
    const label=document.createElement('label')
    label.innerHTML='<span>'+naam+' (m)</span><input type="text" inputmode="decimal" maxlength="12" id="start-'+id+'">'
    hoek.append(label)
    const v=label.querySelector('input')
    v.oninput=()=>{$('#'+id).value=v.value;$('#'+id).dispatchEvent(new Event('input',{bubbles:true}))}
  }
  navigatie.after(hoek)
  const startActies=document.createElement('div')
  startActies.id='startacties'
  startActies.innerHTML='<button type="button" id="nieuw-plan">Lege tuin</button><button type="button" id="voorbeelden">Voorbeelden</button><button type="button" id="verder-plan">Ga verder</button>'
  navigatie.append(startActies)
  const hint=document.createElement('div')
  hint.id='startmelding';hint.setAttribute('role','status')
  hoek.after(hint)
  const soort=document.createElement('span')
  soort.id='bewaar-boven'
  kop.append(soort)
  const alles=kop.querySelector('a')
  alles.textContent='Alle maten ↓'
  $('#opnieuw').textContent='Voorbeelden'
  $('#opnieuw').onclick=()=>$('#voorbeelden').click()
  $('#opnieuw').hidden=true
  $('#voorbeeld').textContent='Voorbeeld kiezen'
  const kaart=document.createElement('section')
  kaart.id='planoverzicht'
  kaart.innerHTML='<h2>Mijn tuin</h2><p>Kies een onderdeel om de maten aan te passen.</p><div class="basis-rijen"></div>'
  $('#keuze').before(kaart)
  const retour=document.createElement('button')
  retour.type='button';retour.id='indeling-terug';retour.textContent='← Alle onderdelen'
  $('#keuze').prepend(retour)
  let overzicht=true
  function panel(totaal){
    overzicht=totaal
    kaart.hidden=!totaal
    $('#keuze').classList.toggle('start-verborgen',totaal)
    $('#atelier').classList.toggle('start-overzicht',totaal)
  }
  retour.onclick=()=>{
    if(!result)herstelMaat()
    if(!result)return
    panel(true);kaart.querySelector('button')?.focus({preventScroll:true})
  }
  const onderdelen=[['terras','Terras'],['pad','Pad'],['gazon','Gras'],['border','Planten'],['schuur','Tuinhuis'],['vrij','Vrije ruimte']]
  for(const [id,naam] of onderdelen){
    const b=document.createElement('button')
    b.type='button';b.dataset.start=id;b.innerHTML='<span>'+naam+'</span><strong></strong><i aria-hidden="true">›</i>'
    b.onclick=()=>{
      if(result&&id!=='vrij'&&b.dataset.leeg==='ja'){toevoegen(id);return}
      $('[data-kies='+id+']').click()
    }
    const rij=document.createElement('div')
    rij.className='basis-rij'
    rij.append(b)
    if(id!=='vrij'){
      const weg=document.createElement('button')
      weg.type='button';weg.dataset.verwijder=id
      weg.setAttribute('aria-label','Verwijder '+naam.toLowerCase())
      weg.textContent='Verwijder'
      weg.onclick=()=>basisVerwijder(id)
      rij.append(weg)
    }
    kaart.lastElementChild.append(rij)
  }
  // Begin basisbediening
  const basisDetail=document.createElement('button')
  basisDetail.type='button';basisDetail.id='basis-detail-weg'
  retour.after(basisDetail)
  basisDetail.onclick=()=>basisVerwijder(picked)
  const basisMelding=document.createElement('div')
  basisMelding.id='basis-melding';basisMelding.setAttribute('role','status')
  kaart.append(basisMelding)
  // Houd de schutting bereikbaar als de rij met dubbele knoppen vervalt.
  const hekRij=document.createElement('button')
  hekRij.type='button';hekRij.id='basis-hek'
  hekRij.innerHTML='<span>Schutting</span><strong>Aanpassen</strong><i aria-hidden="true">›</i>'
  hekRij.onclick=()=>$('[data-kies=hek]').click()
  kaart.querySelector('.basis-rijen').append(hekRij)
  let getoondeBasis
  function basisKnoppen(g){
    hekRij.hidden=oprit
    const i=onderdelen.findIndex(([k])=>k===picked)
    basisDetail.hidden=oprit||i<0||i>4||!g.zones[i][3]||!g.zones[i][4]
    if(!basisDetail.hidden)basisDetail.textContent=onderdelen[i][1]+' verwijderen'
    if(getoondeBasis!==g)basisMelding.replaceChildren()
    getoondeBasis=g
    for(const [route,nodig] of [['tuinhuis',g.d],['ophoogzand',g.b*g.p],['graszoden',g.grasTotaal]]){
      const link=$('.projecten a[href="/'+route+'-berekenen/"]')
      if(link)link.classList.toggle('basis-weg',!nodig||oprit&&route==='tuinhuis')
    }
    kaart.querySelector('p').textContent=oprit?'Kies een onderdeel om het aan te passen.':'Tik op een naam om de maten te wijzigen.'
  }
  function basisVerwijder(id){
    if(oprit||!result||drag||gesture)return
    const index=onderdelen.findIndex(([k])=>k===id)
    const g=result.geo,z=g.zones[index]
    if(!z||!z[3]||!z[4])return
    const naam=onderdelen[index][1],was=basisRuimte
    const maat=id==='terras'?fix(g.h-z[2]):id==='gazon'?z[4]:id==='schuur'?g.d:z[3]
    basisRuimte={...was,[id]:maat}
    try{
      const proef=api.preview({[id]:0})
      if(proef.zones.some((vlak,i)=>i!==index&&g.zones[i][3]&&g.zones[i][4]&&vlak.slice(1,5).some((n,k)=>Math.abs(n-g.zones[i][k+1])>1e-7)))throw Error()
    }catch{
      basisRuimte=was
      const tekst='Dit onderdeel kan hier niet weg zonder een ander vlak te veranderen. Controleer de maten.'
      if(overzicht)basisMelding.textContent=tekst
      else $('#hulp').textContent=tekst
      return
    }
    saveTyping=typing=null
    picked='vrij';panel(true)
    api.apply({[id]:0})
    const herstel=document.createElement('button')
    herstel.type='button';herstel.textContent='↶ Ongedaan maken'
    herstel.onclick=()=>{$('#herstel').click();panel(true);kaart.querySelector('[data-start='+id+']').focus({preventScroll:true})}
    basisMelding.append(naam+' verwijderd. ',herstel)
    kaart.querySelector('[data-start='+id+']').focus({preventScroll:true})
  }
  function basisTerugzetten(id){
    if(!basisRuimte[id])return false
    const n=basisRuimte[id]-(id==='terras'?measure('terrasAfstand'):0)
    if(n<=0)return false
    const patch={[id]:opMillimeter(n)}
    const i=onderdelen.findIndex(([k])=>k===id)
    try{
      const z=api.preview(patch).zones[i]
      if(!z[3]||!z[4])return false
    }catch{return false}
    const rest={...basisRuimte};delete rest[id];basisRuimte=rest
    saveTyping=typing=null
    picked=id;api.apply(patch);panel(true)
    basisMelding.textContent=onderdelen[i][1]+' teruggezet.'
    return true
  }

  // Einde basisbediening
  document.addEventListener('click',e=>{
    const geraakt=e.target.closest('#erf [data-vlak],[data-kies],.maatlint button')
    if(!geraakt)return
    if(oprit&&geraakt.dataset.vlak==='pad'&&!$('#tuinpaneel').classList.contains('toon-voortuin')){panel(true);return}
    if(oprit&&geraakt.dataset.vlak&&geraakt.dataset.vlak!=='pad')voortuin(true)
    panel(false)
  },true)
  stage.addEventListener('pointerdown',e=>{
    const greep=e.target.closest('[data-handle]')?.dataset.handle
    if(oprit&&['pad','opritLengte'].includes(greep))return
    if(greep&&greep!=='breed'&&greep!=='diep')panel(false)
  })
  const dialoog=document.createElement('dialog')
  dialoog.id='plan-kiezen';dialoog.setAttribute('aria-labelledby','starttitel')
  document.body.append(dialoog)
  const voorbeelden=$('.tuinvoorbeelden')
  const voorbeeldKnoppen=[...voorbeelden.querySelectorAll('button')]
  voorbeelden.hidden=true
  let herstelData=null
  function herinner(){
    try{herstelData=localStorage.getItem(deviceKey+'-vorige')}catch{herstelData=null}
  }
  function pagina(titel,tekst){
    dialoog.innerHTML='<div><h2 id="starttitel"></h2><p></p><div class="startopties"></div><button type="button" class="terug">Annuleren</button></div>'
    dialoog.querySelector('h2').textContent=titel
    dialoog.querySelector('p').textContent=tekst
    dialoog.querySelector('.terug').onclick=()=>dialoog.close()
    if(!dialoog.open)dialoog.showModal()
  }
  function actie(tekst,fn,primair=false){
    const b=document.createElement('button')
    b.type='button';b.textContent=tekst;b.classList.toggle('gekozen',primair)
    b.onclick=fn;dialoog.querySelector('.startopties').append(b)
    return b
  }
  function bevestig(titel,tekst,nieuw,knoptekst='Gebruik deze indeling'){
    pagina(titel,tekst+' Je vervangt je huidige indeling. Met Ongedaan maken kun je terug.'+(!oprit&&opgeslagen()?' Je schutting blijft apart bewaard. Controleer of de maten nog kloppen.':''))
    actie(knoptekst,()=>{
      const oud=result?serializedPlan():lastDesign
      if(oud){
        herstelData=oud
        try{localStorage.setItem(deviceKey+'-vorige',oud)}catch{}
      }
      dialoog.close()
      clearChoice();resetTrial();invulling=[];verlies='';verdeling='laatste';turn='lang'
      slot=0;$('#vak').value=0
      if(!result&&geldig)previous=geldig
      saveTyping=typing=null
      form.reset()
      nieuw()
      panel(true);render()
      info.textContent='Je nieuwe indeling staat klaar.'
    },true).focus()
  }
  function voorbeeld(klein){
    const uitleg=oprit?(klein?'Een oprit van 3 × 6 m met een plantenstrook.':'Een oprit van 5 × 7 m met een plantenstrook.'):
      klein?'Een tuin van 5 × 8 m met een terras van 5 × 2 m, gras, een pad en een tuinhuis.':'Een tuin van 6 × 10 m met een terras van 6 × 3 m, gras, een pad en een tuinhuis.'
    bevestig(klein?'Klein voorbeeld':'Ruim voorbeeld',uitleg,()=>{
      if(oprit)opritMaten(klein)
      else if(klein)set({breed:5,diep:8,terras:2,pad:.8,achter:1.6,schuur:1.6,border:.7})
      picked=oprit?'pad':'terras'
    })
    const beeld=oprit?[klein?5:7,klein?6:7,0,klein?3:5,0,0,0.6]:klein?[5,8,2,.8,1.6,1.6,.7]:[6,10,3,1,2,2,1]
    const [breed,diep,terras,pad,achter,schuur,border]=beeld
    const mini=plan({breed,diep,terras,pad,achter,schuur,border,vorm:'recht'}).geo
    const svg='<svg aria-hidden="true" viewBox="0 0 '+breed+' '+diep+'"><rect width="100%" height="100%" fill="#f3e5c7"/>'+mini.zones.map(([,x,y,w,h],i)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+['#d5cdc1','#bf7855','#aec985','#478759','#315545'][i]+'" stroke="#fff" stroke-width=".04"/>').join('')+'</svg>'
    dialoog.querySelector('p').insertAdjacentHTML('beforebegin',svg)
    actie('Ander voorbeeld bekijken',toonVoorbeelden)
  }
  function toonVoorbeelden(){
    pagina('Kies een voorbeeld','Bekijk eerst de indeling. Je eigen ontwerp blijft staan tot je een keuze bevestigt.')
    for(const knop of voorbeeldKnoppen)actie(knop.textContent,()=>voorbeeld(knop.dataset.tuinvoorbeeld==='klein'))
    if(herstelData)actie('Vorige indeling terughalen',()=>{
      const oud=herstelData
      bevestig('Vorige indeling terughalen','Je gaat terug naar de indeling van vóór je laatste wissel.',()=>restorePlan(oud),'Haal terug')
    })
    dialoog.querySelector('.startopties button').focus()
  }
  $('#voorbeelden').onclick=toonVoorbeelden
  $('#voorbeeld').onclick=toonVoorbeelden
  $('#verder-plan').addEventListener('click',begin)
  function afmetingen(){
    try{
      const breed=parse($('#breed')),diep=parse($('#diep')),vorm=$('#vorm').value
      const hoekX=vorm==='hoek'?parse($('#hoekX')):0,hoekY=vorm==='hoek'?parse($('#hoekY')):0
      if(hoekX>=breed||hoekY>=diep)return null
      return vorm==='hoek'?{breed,diep,vorm,hoekX,hoekY}:{breed,diep,vorm}
    }catch{return null}
  }
  function leeg(d){
    set({...d,terras:0,pad:0,border:0,schuur:0,gazon:0,achter:d.hoekY||0})
    picked='vrij'
  }
  $('#nieuw-plan').onclick=()=>{
    const d=afmetingen()
    if(!d){$('#breed').focus();return}
    bevestig('Begin met een lege '+(oprit?'voortuin':'tuin'), 'Je begint zonder ingevulde vlakken. De vorm en de maten van '+fmt(d.breed)+' × '+m(d.diep)+' blijven staan.',()=>leeg(d),'Begin leeg')
  }
  const opMillimeter=n=>Math.round(n*1000)/1000
  function toevoegen(id){
    if(!result)return false
    const g=result.geo
    if(!oprit&&ligging)return samenToevoegen(id)
    if(!oprit&&basisTerugzetten(id))return true
    const plek=Math.max(0,opMillimeter(g.h-g.e-measure('terrasAfstand')))
    const patch={
      terras:{terras:Math.min(3,opMillimeter(plek*.5)||plek),terrasBreedte:g.w,terrasLinks:0,terrasAfstand:0},
      pad:{pad:Math.min(oprit?3:1,opMillimeter((g.w-g.c)*.5),opMillimeter(g.w-g.x-g.zones[4][3]))},
      gazon:{gazon:g.band},border:{border:Math.min(1,opMillimeter((g.w-g.b)*.25))},
      schuur:{schuur:Math.min(2,opMillimeter(g.w-g.b-g.x)),achter:Math.max(g.e,Math.min(2,opMillimeter((g.h-g.a-measure('terrasAfstand'))*.4)))}
    }[id]
    if(id==='schuur'&&g.l>opMillimeter(g.band+g.e-patch.achter))patch.gazon=Math.max(0,opMillimeter(g.band+g.e-patch.achter))
    try{
      const z=api.preview(patch).zones[onderdelen.findIndex(([k])=>k===id)]
      if(!z||!z[3]||!z[4]||Object.values(patch).some(n=>n<0)||id==='terras'&&z[4]<.1||id==='pad'&&z[3]<.1)throw Error()
      picked=id;api.apply(patch)
      panel(false)
      return true
    }catch{
      panel(false);$('[data-kies='+id+']').click()
      $('#hulp').textContent='Er is hier te weinig vrije ruimte. Maak eerst een ander onderdeel kleiner of pas de maten aan.'
      return false
    }
  }
  $('#startTerras').addEventListener('click',e=>{
    // Eerst de bewaarde tuin terughalen, ook als daar nog geen terras is.
    if(!result||busy||box.open||closing)return
    profiel(false)
    if(!result||result.geo.a>0)return
    if(!toevoegen('terras'))e.stopImmediatePropagation()
  },true)
  const waarschuwing=document.createElement('div')
  waarschuwing.id='maatprobleem'
  waarschuwing.innerHTML='<span role="alert"></span><button type="button" id="pasindeling">Indeling passend maken</button><button type="button" id="laatstgoed">Vorige maten</button>'
  hoek.after(waarschuwing)
  let geldig=result?snapshot():null,tekening=$('#land').innerHTML
  function passend(d){
    const breed=d.breed,diep=d.diep,achter=Math.max(d.hoekY||0,diep>=4?Math.min(2,opMillimeter(diep*.25)):0)
    const smalste=opMillimeter(breed-(d.hoekX||0))
    const pad=smalste>=.65?Math.min(1,opMillimeter(smalste*.25)):0
    const zijkant=breed>=2?Math.min(1,opMillimeter(breed*.15)):0
    const terras=oprit||diep-achter<.4?0:Math.min(3,opMillimeter((diep-achter)*.5))
    return {...d,terras,pad:oprit?Math.min(3,smalste):pad,border:oprit?0:zijkant,achter,
      schuur:oprit||smalste-pad<1.2||achter<1?0:Math.min(2,opMillimeter(smalste-pad))}
  }
  function herstelMaat(gras){
    if(!geldig)return;
    const gewijzigd=gras!=null;
    const bovenste=historyList.at(-1);
    if(bovenste&&!different(bovenste,geldig))historyList.pop();
    typing=saveTyping=null;
    if(gewijzigd){
      previous=geldig;
      form.elements.gazon.value=fmt(gras,3);
    }else applyState(geldig);
    problem=null;
    render();
    if(gewijzigd&&result){
      $('#hulp').textContent='Gras past nu. De andere vakken zijn blijven staan.';
      if(picked==='gazon')$('#maatvak').focus({preventScroll:true})
    }
  }
  $('#pasindeling').onclick=()=>{
    if(oprit&&problem?.id==='opritLengte'){
      moveTo('opritLengte',measure('diep'))
      return
    }
    if(problem?.gras!=null){herstelMaat(problem.gras);return}
    const d=afmetingen()
    if(!d)return
    const v=passend(d)
    bevestig('Laat de indeling passen', 'Je tuin blijft '+fmt(d.breed)+' × '+m(d.diep)+'. '+(v.terras?'Het terras wordt '+m(v.terras)+' diep. ':'')+(v.schuur?'Het tuinhuis wordt '+m(v.schuur)+' breed.':'Er komt geen tuinhuis in deze indeling.'),()=>{
      set(v);picked=v.terras?'terras':'pad'
    },'Pas indeling aan')
  }
  $('#laatstgoed').onclick=()=>herstelMaat()
  let profielActief=null
  function startBijwerken(){
    if(gesture||drag)return
    if(profielActief!==deviceKey){
      profielActief=deviceKey;herinner();geldig=null;tekening='';panel(true)
    }
    const g=result?.geo
    if(g){geldig=snapshot();tekening=$('#land').innerHTML}
    const fout=!g
    waarschuwing.hidden=!fout
    retour.textContent=fout?'← Vorige maten en alle onderdelen':'← Alle onderdelen'
    // Toon de grens bij het actieve grasveld, ook op een smal scherm.
    if(fout&&problem?.gras!=null&&!overzicht&&picked==='gazon'){
      const meter=$('#maatvak').closest('.meter')
      if(meter.nextElementSibling!==waarschuwing)meter.after(waarschuwing)
    }else if(hoek.nextElementSibling!==waarschuwing)hoek.after(waarschuwing)
    const d=afmetingen()
    $('#nieuw-plan').disabled=!d
    $('#startvorm').value=$('#vorm').value
    hoek.hidden=$('#vorm').value!=='hoek'
    for(const id of ['hoekX','hoekY']){
      const el=$('#start-'+id)
      if(document.activeElement!==el)el.value=$('#'+id).value
    }
    const bewaard=$('#bewaarstatus')?.textContent||''
    const opgeslagenPlan=!/niet beschikbaar|geen toegang/i.test(bewaard)&&!!readDeviceDesign()
    soort.textContent=/kon niet worden geopend/i.test(bewaard)?'Bewaard ontwerp kon niet worden geopend':/niet beschikbaar|geen toegang/i.test(bewaard)?'Opslag niet beschikbaar':opgeslagenPlan?(fout?'Alleen de vorige geldige indeling is bewaard':'✓ Op dit apparaat bewaard'):oprit?'Voorbeeld van een oprit':'Voorbeeldtuin'
    $('#verder-plan').hidden=!opgeslagenPlan||fout||/kon niet worden geopend/i.test(bewaard)
    $('#verder-plan').textContent=oprit?'Verder met oprit':'Ga verder in 3D'
    $('#verder-plan').title=g?'Ga verder met '+fmt(g.w)+' × '+m(g.h):''
    if(fout){
      const melding=problem?.msg||'Controleer de gemarkeerde maten.'
      waarschuwing.querySelector('span').textContent=melding
      const gras=problem?.gras;
      const pas=$('#pasindeling');
      pas.hidden=!d||(!geldig&&gras!=null)||(gras==null&&!!ligging&&!!geldig);
      pas.textContent=gras!=null?'Gebruik '+m(gras):'Nieuwe indeling voorstellen';
      $('#laatstgoed').hidden=!geldig
      if(tekening){
        $('#land').innerHTML=tekening
        stage.dataset.alert='Laatste geldige indeling'
      }
    }
    for(const el of [$('#maatvak'),$('#maatvak_breedte')]){
      if(fout&&el.getAttribute('aria-invalid')==='true')el.setAttribute('aria-describedby','maatprobleem')
      else el.removeAttribute('aria-describedby')
    }
    for(const el of [$('#breed'),$('#diep'),$('#start-hoekX'),$('#start-hoekY')]){
      if(fout)el.setAttribute('aria-describedby','maatprobleem')
      else el.removeAttribute('aria-describedby')
    }
    hint.textContent=g?.d&&(g.d<1||g.zones[4][4]<1)?'Je tuinhuis is '+fmt(g.d)+' × '+m(g.zones[4][4])+'. Controleer of jouw tuinhuis in deze ruimte past.':''
    routes.hidden=false
    for(const [knop] of routeInfo)knop.disabled=fout
    if($('#vrij-start')){$('#vrij-start').hidden=oprit;$('#vrij-start').disabled=!!fout}
    $('#startOprit').setAttribute('aria-current',String(oprit))
    $('#startOprit small').textContent=oprit?'Naar de maten':'Klinkers of grind'
    $('#startTerras small').textContent=oprit?'Naar je terras':!g||g.a?'Kies je tegels':'Terras toevoegen'
    $('#plaats small').textContent=oprit?'Naar je tuin':opgeslagen()?'Schutting aanpassen':'Kies zijden en poort'
    eersteLengte()
    $('#nieuw-plan').textContent=oprit?'Lege voortuin':'Lege tuin'
    $('#terugTuin').hidden=!oprit
    if(!g){kaart.hidden=true;basisDetail.hidden=true;return}
    panel(overzicht)
    basisKnoppen(g)
    kaart.querySelector('h2').textContent=(oprit?'Voortuin':'Mijn tuin')+' · '+area(g.totaal)
    for(const [i,[id,naam]] of onderdelen.entries()){
      const b=kaart.querySelector('[data-start='+id+']')
      const a=i===5?g.rest:g.zones[i][3]*g.zones[i][4]
      b.hidden=oprit&&['terras','schuur'].includes(id)&&!a
      b.dataset.leeg=a?'nee':'ja'
      b.parentElement.hidden=b.hidden
      if(i<5)b.nextElementSibling.hidden=oprit||!a
      b.firstElementChild.textContent=oprit&&id==='pad'?'Oprit':!oprit&&id==='vrij'&&a?'Vrije ruimte invullen':naam
      b.querySelector('strong').textContent=a||i===5?area(a):'+ Toevoegen'
      b.querySelector('i').hidden=!a&&i!==5
    }
  }
  window.addEventListener('tuin:berekend',startBijwerken)
  window.addEventListener('tuin:plan-wijzig',startBijwerken)
  new MutationObserver(startBijwerken).observe($('#bewaarstatus'),{childList:true})
  $('#wis-tuinontwerp').addEventListener('click',()=>{
    if(suppressTabSave){
      herstelData=null;try{localStorage.removeItem(deviceKey+'-vorige')}catch{}
      panel(true);startBijwerken()
    }
  })

  startBijwerken()

  // Begin vrij ontwerp
  // Alle weergaven gebruiken hetzelfde tuinplan en dezelfde opslag.
  const vrijeSleutel=tuinSleutel+'-vrij-v1'
  const ingangVrij=document.createElement('button')
  ingangVrij.type='button';ingangVrij.id='vrij-start'
  ingangVrij.innerHTML=icoon('<path d="M16 3v26M3 16h26M11 8l5-5 5 5M8 11l-5 5 5 5m16-10 5 5-5 5m-13 3 5 5 5-5"/>')+'<span><strong>Vrij indelen</strong><small>Versleep je terras, gras, pad en meer</small></span><b>→</b>'
  hoek.after(ingangVrij)
  const vrij=document.createElement('dialog')
  vrij.id='vrij-ontwerp';vrij.setAttribute('aria-labelledby','vrij-naam')
  document.body.append(vrij)
  vrij.innerHTML=`
    <div class="v-shell">
      <header><button id="vrij-terug" aria-label="Terug naar mijn tuin">← <span>Mijn tuin</span></button>
        <h2 id="vrij-naam">Vrij indelen</h2>
        <button id="vrij-undo" aria-label="Ongedaan maken">↶ <span>Ongedaan maken</span></button>
        <button id="vrij-3d" class="v-main">3D<span> bewerken</span></button>
      </header>
      <div class="v-mainrow">
        <section class="v-canvas" aria-label="Plattegrond">
          <div class="v-meta"><strong id="vrij-totaal"></strong><button type="button" id="vrij-rest" aria-label="Vrije ruimte invullen"></button></div>
          <div id="vrij-ruimte"><div id="vrij-tuin"><div id="vrij-grond"></div><div id="vrij-vakken"></div>
            <div id="vrij-rand">
              <button data-grip="move" aria-label="Klein vlak verplaatsen">✥</button>
              <button data-grip="e" aria-label="Breedte aanpassen">↔</button>
              <button data-grip="n" aria-label="Terras vanaf de woning dieper of minder diep maken">↕</button>
              <button data-grip="s" aria-label="Diepte aanpassen">↕</button>
              <button data-grip="se" aria-label="Breedte en diepte aanpassen">⤡</button>
            </div><span class="v-gevel">Woning</span>
          </div></div>
          <div class="v-onder"><b id="vrij-maat"></b><span role="status" id="vrij-tip"></span></div>
        </section>
        <section class="v-paneel" aria-label="Tuin bewerken en uitvoeren">
          <nav aria-label="Wat wil je doen?"><button data-tab="edit">Bewerken</button><button data-tab="zelf">Zelf<span> aanleggen</span></button><button data-tab="laten">Laten aanleggen</button></nav>
          <div class="v-scroll">
          <section id="v-edit">
            <h3>Onderdelen</h3><div id="vrij-lijst"></div>
            <div id="vrij-keus"><select id="vrij-kies" aria-label="Onderdeel kiezen"></select></div>
            <div class="v-acties"><button id="vrij-nauwkeurig">Maten en plek</button><button id="vrij-verwijder">Verwijder</button><button id="vrij-toevoegen" class="v-main">+ Toevoegen</button></div>
            <form id="vrij-precies" hidden>
              <div>${['Breedte','Diepte','Van links','Van achter'].map((l,i)=>'<label>'+l+' (m)<input inputmode="decimal" maxlength="10" id="vrij-getal-'+i+'"></label>').join('')}</div>
              <button class="v-main" type="submit">Pas toe</button>
            </form>
            <p id="vrij-extra"></p>
          </section>
          <section id="v-zelf" hidden><h3>Materiaallijst</h3>
            <div id="vrij-materialen"></div><button id="vrij-download" class="v-main">Lijst downloaden</button>
            <p>Controleer het formaat, de verpakking en de reserve voor je bestelt.</p></section>
          <section id="v-laten" hidden><h3>Wat wil je laten aanleggen?</h3>
            <p>Kies een klus voor een offerte. Je kunt zelf aangeven welke netto maten je overneemt.</p>
            <div id="vrij-offertes"></div></section>
          <footer><span id="vrij-status"></span><button id="vrij-reset">Wijzigingen sinds openen terugdraaien</button></footer>
          </div>
        </section>
      </div>
    </div>`
  const V=id=>vrij.querySelector('#vrij-'+id)
  const vNamen=['Terras','Pad','Gras','Planten','Tuinhuis']
  const vRect=(o,i)=>o.zones[i].slice(1,5)
  const vPlaats=(o,i,r)=>o.zones[i].splice(1,4,...r)
  const vMaten=([,,w,h])=>fmt(w)+' × '+m(h)
  const vAan=(o,i)=>!!(o.zones[i][3]&&o.zones[i][4])
  let vPlan,vBasis,vId=0,vTab='edit',vSleep,vLijst=[],vStappen=[]
  function vrijMeld(t,letOp=true){
    V('tip').textContent=t;V('tip').classList.toggle('v-warning',letOp)
  }
  function vrijGeo(){
    const g=structuredClone(vPlan),[ter,pad,gras,border,huis]=g.zones
    Object.assign(g,{vrij:true,a:ter[4],b:pad[3],p:pad[4],g:gras[3],l:gras[4],c:border[3],band:border[4],
      hx:huis[1],hy:huis[2],foot:huis[3],hd:huis[4],d:huis[3]?fix(huis[3]-g.wing):0})
    if(!g.d)g.wing=g.roof=0
    Object.assign(g,vakken(g,g.eigen,huis.slice(1,5)))
    g.grasTotaal=somM2(g.gras)
    g.leg=g.grasTotaal?legplan(g.gras,40,250,5,turn):null
    return g
  }
  const vSerie=o=>o.zones.map(z=>z.slice(1,5))
  let directTerug=false
  function gelijkPlan(o){
    const {w,h,x,y,zones,eigen,wing,roof,total}=structuredClone(o)
    const model={w,h,x,y,zones,eigen,wing,roof,total,locked:eigen.map(v=>v.rect)}
    for(let i=0;i<5;i++)if(!vAan(model,i))vPlaats(model,i,[0,0,0,0])
    return model
  }
  function neemOver(o,i){
    if(oprit||!VrijModel.valid(o))return false
    const rects=vSerie(o),[t,p,g,b,z]=rects
    const velden={
      terras:t[3],terrasBreedte:t[2]||'',terrasLinks:t[0],terrasAfstand:t[3]?fix(o.h-t[1]-t[3]):0,
      pad:p[2],gazon:g[3],border:b[2],schuur:z[2]?fix(z[2]-o.wing):0,
      huisX:z[0],huisY:z[1],huisD:z[3]||'',luifel:z[2]?o.wing:0,dak:z[2]?o.roof:0
    }
    const oud=snapshot()
    clearChoice();resetTrial();saveTyping=typing=null;verlies=''
    ligging=rects;basisRuimte={};invulling=structuredClone(o.eigen)
    for(const [id,n] of Object.entries(velden))form.elements[id].value=String(n).replace('.',',')
    picked=rects[i]?.[2]?onderdelen[i][0]:'vrij'
    if(!render()){
      if(historyList.at(-1)&&!different(historyList.at(-1),oud))historyList.pop()
      applyState(oud);render();return false
    }
    savePlan()
    return true
  }
  function vOpslaan(){
    if(!neemOver(vPlan,vId)){
      vPlan=gelijkPlan(result.geo)
      V('status').textContent='De wijziging past niet. De vorige maten blijven staan.'
      return false
    }
    V('status').textContent=$('#bewaarstatus').textContent
    return true
  }
  function vBewaarStap(oud){
    if(JSON.stringify(oud)===JSON.stringify(vSerie(vPlan))&&JSON.stringify(vPlan.eigen)===JSON.stringify(result.geo.eigen))return
    if(!vOpslaan())return
    vStappen.push({oud,id:vId})
    if(vStappen.length>60)vStappen.shift()
  }
  function samenToevoegen(id){
    const i=onderdelen.findIndex(([key])=>key===id)
    const o=gelijkPlan(result.geo)
    let r
    for(const stap of historyList.slice().reverse()){
      const vorig=stap.fields._ligging?.[i]
      if(!vorig?.[2])continue
      vPlaats(o,i,vorig)
      if(VrijModel.valid(o))r=vorig
      vPlaats(o,i,[0,0,0,0]);break
    }
    r=r||VrijModel.add(o,i)
    if(!r){basisMelding.textContent='Hier past geen extra '+onderdelen[i][1].toLowerCase()+'. Maak een vak kleiner.';return false}
    vPlaats(o,i,r)
    if(!neemOver(o,i))return false
    panel(true)
    return true
  }
  function vKies(n){
    vId=n;V('precies').hidden=true
    vToon()
  }
  function vTabblad(naam){
    if(naam!=='edit')V('precies').hidden=true
    vTab=naam
    for(const b of vrij.querySelectorAll('[data-tab]')){
      const actief=b.dataset.tab===naam
      b.setAttribute('aria-pressed',String(actief));$('#v-'+b.dataset.tab).hidden=!actief
    }
    vrij.querySelector('.v-scroll').scrollTop=0
    vToon()
  }
  function vMaak(){
    const vakken=V('vakken')
    vakken.replaceChildren()
    const {w,h,x,y}=vPlan
    V('grond').style.clipPath='polygon(0 0,'+((w-x)/w*100)+'% 0,'+((w-x)/w*100)+'% '+(y/h*100)+'%,100% '+(y/h*100)+'%,100% 100%,0 100%)'
    for(const {rect,type} of vPlan.eigen){
      const vak=document.createElement('div')
      vak.className='v-vast v-'+type;vak.title=gebruik[type]+' · vast vak'
      vPos(vak,rect);vakken.append(vak)
    }
    vNamen.forEach((naam,i)=>{
      const b=document.createElement('button')
      b.dataset.zone=i;b.innerHTML='<span>'+naam+'</span>'
      b.onclick=e=>{if(!e.detail)vKies(i)}
      b.onkeydown=e=>vToets(e,i,'move')
      vakken.append(b)
    })
    V('lijst').innerHTML=vNamen.map((n,i)=>'<button data-rij="'+i+'"><i data-staal="'+i+'"></i><b>'+n+'</b><span></span></button>').join('')
    V('kies').innerHTML=vNamen.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('')
    for(const b of V('lijst').children)b.onclick=()=>{
      const i=+b.dataset.rij
      vKies(i)
      if(!vAan(vPlan,i))vToevoegen()
    }
    V('extra').textContent=[vPlan.eigen.length?'De gearceerde vakken heb je zelf ingevuld.':'',
      vPlan.wing?'Bij een tuinhuis telt de luifel mee in de breedte.':'',
      'Versleep een vlak of trek aan een greep. Elke stap is 5 cm.'].filter(Boolean).join(' ')
  }
  ingangVrij.onclick=()=>{
    if(!result||oprit||output.hidden)return
    directTerug=false
    vBasis=gelijkPlan(result.geo)
    if(!VrijModel.valid(vBasis)){hint.textContent='Controleer eerst de maten en de vrije ruimte rond het tuinhuis.';return}
    vStappen=[]
    vPlan=structuredClone(vBasis)
    const focus=onderdelen.findIndex(([key])=>key===picked)
    vId=focus>=0&&focus<5&&!overzicht&&vAan(vPlan,focus)?focus:Math.max(0,vPlan.zones.findIndex(a=>a[3]&&a[4]))
    V('status').textContent=ligging?'Je tuin is hervat.':'Wijzigingen zie je ook terug in het overzicht.'
    V('precies').hidden=true
    vMaak();vrij.showModal();vSchaal();vTabblad('edit')
  }
  window.addEventListener('tuin-kr2-gewist',()=>{
    if(oprit)return
    vStappen=[]
    try{localStorage.removeItem(vrijeSleutel)}catch{}
    ingangVrij.querySelector('small').textContent='Versleep je terras, gras, pad en meer'
  })
  V('terug').onclick=()=>vrij.close()
  // De 3D-camera levert verplaatsingen in millimeters. Dezelfde berekening
  // als op de plattegrond, met één bewaar- en herstelstap per gebaar.
  const vrijIds=['terras','pad','gras','border','huis']
  const vrijBedienen={
    kiesPlek:fn=>kiesPlek(null,fn),
    kanTerug:()=>vStappen.length>0,
    onderdelen(){
      return vrijIds.map((id,i)=>({id,naam:vNamen[i],aan:vAan(vPlan,i),maat:vMaten(vRect(vPlan,i))}))
    },
    onderdeel(id,toevoegen){
      const i=vrijIds.indexOf(id)
      if(!vrij.open||i<0||vAan(vPlan,i)===toevoegen)return false
      const rect=toevoegen?vNieuwePlek(i):[0,0,0,0]
      if(!rect)return false
      const vorige=vId
      vId=i
      if(!vZet(rect)){vId=vorige;return false}
      V('precies').hidden=true
      V('nauwkeurig').setAttribute('aria-expanded','false')
      return true
    },
    terug(){
      if(vStappen.length)V('undo').click()
      return vrijIds[vId]
    },
    bewerk(id,greep,dx,dy,klaar){
      const i=vrijIds.indexOf(id)
      if(!vrij.open||i<0||!vAan(vPlan,i)||!Number.isFinite(dx+dy))return null
      const basis=vPlan,vorig=vId,oud=vSerie(basis)
      let grens,nieuw
      try{
        vPlan=structuredClone(basis);vId=i
        grens=vPas(oud[i],greep,Math.round(dx/50)/20,Math.round(dy/50)/20)
        if(!VrijModel.valid(vPlan))return null
        nieuw=vPlan
      }finally{vPlan=basis;vId=vorig}
      const rects=vSerie(nieuw),wijzigingen=rects.filter((r,j)=>r.some((n,k)=>n!==oud[j][k]))
      if(klaar){
        vPlan=nieuw;vId=i
        V('precies').hidden=true
        vBewaarStap(oud);vToon()
      }
      return {rect:rects[i],wijzigingen,grens}
    }
  }
  const vrijDirect=document.createElement('button')
  vrijDirect.type='button';vrijDirect.id='vrij-direct'
  vrijDirect.innerHTML=icoon('<path d="M3 9 16 2l13 7v14l-13 7-13-7zM3 9l13 7 13-7M16 16v14M10 5l13 7"/>')+'<span>Vrij in 3D</span>'
  ingangVrij.after(vrijDirect)
  vrijDirect.onclick=()=>{
    ingangVrij.click()
    if(vrij.open){directTerug=true;V('3d').click()}
  }
  function vrijBeschikbaar(){
    vrijDirect.hidden=ingangVrij.hidden;vrijDirect.disabled=ingangVrij.disabled
  }
  new MutationObserver(vrijBeschikbaar).observe(ingangVrij,{attributes:true,attributeFilter:['disabled','hidden']})
  vrijBeschikbaar()
  V('3d').onclick=begin
  V('kies').onchange=e=>vKies(+e.target.value)
  for(const b of vrij.querySelectorAll('[data-tab]'))b.onclick=()=>vTabblad(b.dataset.tab)
  function vPos(el,[x,y,w,h]){
    Object.assign(el.style,{left:x/vPlan.w*100+'%',top:y/vPlan.h*100+'%',width:w/vPlan.w*100+'%',height:h/vPlan.h*100+'%'})
  }
  let vPixel=1
  function vSchaal(){
    if(!vrij.open)return
    const r=V('ruimte'),{w,h}=vPlan
    vPixel=Math.max(1,Math.min((r.clientWidth-64)/w,(r.clientHeight-68)/h))
    Object.assign(V('tuin').style,{width:w*vPixel+'px',height:h*vPixel+'px'})
    vTeken()
  }
  new ResizeObserver(vSchaal).observe(V('ruimte'))
  function vTeken(){
    const o=vPlan,a=vAan(o,vId),rect=vRect(o,vId)
    for(const b of V('vakken').querySelectorAll('button')){
      const i=+b.dataset.zone,r=vRect(o,i)
      b.hidden=!vAan(o,i)
      if(b.hidden)continue
      vPos(b,r);b.dataset.keuze=i===vId
      b.setAttribute('aria-label',vNamen[i]+' '+vMaten(r))
      b.firstChild.hidden=r[2]*vPixel<(i===1?46:78)||r[3]*vPixel<32
    }
    V('rand').hidden=!a
    if(a){
      vPos(V('rand'),rect)
      for(const grip of V('rand').children){
        const ruim=rect[2]*vPixel>=90
        grip.hidden=grip.dataset.grip==='move'?Math.min(rect[2],rect[3])*vPixel>=22&&Math.max(rect[2],rect[3])*vPixel>=55:
          grip.dataset.grip==='n'?vId!==0||!ruim:
          grip.dataset.grip==='s'?!ruim||vId===0&&rect[3]*vPixel<92:grip.dataset.grip==='e'?rect[3]*vPixel<90:false
      }
    }
    V('maat').textContent=vNamen[vId]+(a?' · '+vMaten(rect)+' · '+area(rect[2]*rect[3]):'')
    V('totaal').textContent=vMaten([0,0,o.w,o.h])+' · '+area(o.total)
    V('rest').textContent=area(somM2(VrijModel.open(o)))+' vrij'
  }
  function vOverzicht(){
    const g=vrijGeo()
    const zones=[['terras',g.zones[0].slice(1,5)],['pad',g.zones[1].slice(1,5)],
      ...g.eigen.filter(z=>['grind','stenen'].includes(z.type)).map(z=>[z.type+z.rect.join('_'),z.rect])]
    const keuzes=box.vrijMaterialen?.({oprit:false,prefix,tegel:{...instellingen},zones})||[]
    vLijst=[]
    for(const [i,[naam,r]] of zones.filter(([,r])=>r[2]&&r[3]).entries()){
      const x=keuzes[i]
      vLijst.push([x?.naam||(naam==='terras'?'Terras':'Bestrating'),area(r[2]*r[3]),x?.info||'Controleer de materiaalkeuze.'])
    }
    if(g.grasTotaal)vLijst.push(['Gras',area(g.grasTotaal),rollen(g.leg.n)+' graszoden van 40 × 250 cm, inclusief 5% extra'])
    const planten=fix(g.c*g.band+g.totals.planten)
    if(planten)vLijst.push(['Planten',area(planten),'Plantvak'])
    if(g.d)vLijst.push(['Tuinhuis',area(g.foot*g.hd),vMaten(g.zones[4].slice(1,5))+(g.wing?' inclusief luifel':'')])
    const lijst=V('materialen')
    lijst.textContent=vLijst.length?'':'Voeg eerst een onderdeel toe.'
    for(const [naam,om,info] of vLijst){
      const r=document.createElement('div')
      r.innerHTML='<strong></strong><b></b><small></small>'
      r.children[0].textContent=naam;r.children[1].textContent=om;r.children[2].textContent=info
      lijst.append(r)
      if(naam==='Gras'||naam==='Planten')window.Tuinplant?.tuin(r,naam==='Gras'?'gras':'planten',g)
    }
    V('download').disabled=!vLijst.length
    const offers=V('offertes')
    offers.replaceChildren()
    for(const [type,naam] of [['tuin','Hele tuin'],['terras','Terras'],['pad','Pad']]){
      if(type==='terras'&&!g.a||type==='pad'&&!g.b)continue
      const plan=offertePlan(type,'planner',g)
      if(!plan)continue
      const b=document.createElement('button')
      b.dataset.klus=type;b.textContent=naam+' · '+area(plan.delen[0].m2)+' →'
      b.onclick=()=>window.dispatchEvent(new CustomEvent('tuin:offerte',{detail:plan}))
      offers.append(b)
    }
  }
  V('download').onclick=()=>{
    const a=document.createElement('a'),tekst=['Klusrekentools · Vrij tuinontwerp',V('totaal').textContent+' · '+V('rest').textContent,'',
      ...vLijst.map(r=>r.join(' · ')),'','Controleer de maten, reserve en verpakking voor je bestelt.'].join('\r\n')
    a.download='tuin-materialen.txt'
    a.href=URL.createObjectURL(new Blob(['\uFEFF',tekst],{type:'text/plain;charset=utf-8'}))
    vrij.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  function vToon(bericht){
    vTeken()
    for(const b of V('lijst').children){
      const i=+b.dataset.rij,aan=vAan(vPlan,i),r=vRect(vPlan,i)
      b.setAttribute('aria-pressed',String(i===vId))
      b.lastElementChild.textContent=aan?vMaten(r):'+ Toevoegen'
      V('kies').options[i].textContent=vNamen[i]+' · '+(aan?vMaten(r):'toevoegen')
    }
    V('kies').value=vId
    const aan=vAan(vPlan,vId)
    V('toevoegen').hidden=aan;V('verwijder').hidden=V('nauwkeurig').hidden=!aan
    if(!aan)V('precies').hidden=true
    V('nauwkeurig').setAttribute('aria-expanded',String(!V('precies').hidden))
    const [x,y,w,h]=vRect(vPlan,vId)
    ;[w,h,x,y].forEach((n,i)=>V('getal-'+i).value=fmt(n))
    V('undo').disabled=!vStappen.length
    vrijMeld(bericht||(aan?vId===0&&!V('rand').querySelector('[data-grip=n]').hidden&&[1,2,3].some(i=>vAan(vPlan,i)&&fix(vPlan.zones[i][2]+vPlan.zones[i][4])===y&&vPlan.zones[i][1]<x+w&&vPlan.zones[i][1]+vPlan.zones[i][3]>x)?'Sleep de bovenste greep omhoog. Aansluitende stroken worden dan korter.':'Sleep het vlak om te verplaatsen of trek aan een ronde greep.':'Kies Toevoegen om een vrije plek te zoeken.'),!!bericht)
    if(vTab!=='edit')vOverzicht()
  }
  function vZet(r){
    const oud=vSerie(vPlan)
    vPlaats(vPlan,vId,r)
    if(!VrijModel.valid(vPlan)){
      vPlaats(vPlan,vId,oud[vId]);vrijMeld('Deze maten passen hier niet. Kies een kleinere maat of een andere plek.');return false
    }
    vBewaarStap(oud);vToon();return true
  }
  function vNieuwePlek(i){
    // Geef bij terugplaatsen de vorige maat en plek voorrang als die nog passen.
    const laatst=vStappen.findLast(stap=>stap.oud[i][2]&&stap.oud[i][3])?.oud[i]
    if(laatst){
      const proef=structuredClone(vPlan)
      vPlaats(proef,i,laatst)
      if(VrijModel.valid(proef))return laatst
    }
    return VrijModel.add(vPlan,i)
  }
  function vToevoegen(){
    const nieuw=vNieuwePlek(vId)
    if(nieuw)vZet(nieuw)
    else vrijMeld('Geen plek voor dit onderdeel. Maak eerst een ander vlak kleiner.')
  }
  V('toevoegen').onclick=vToevoegen
  V('verwijder').onclick=()=>vZet([0,0,0,0])
  V('reset').onclick=()=>{
    const oud=vSerie(vPlan);vPlan=structuredClone(vBasis);vBewaarStap(oud);vMaak()
    vKies(Math.max(0,vPlan.zones.findIndex(a=>a[3]&&a[4])))
  }
  V('undo').onclick=()=>{
    const stap=vStappen.pop();if(!stap)return
    vId=stap.id
    api.undo();savePlan()
    vPlan=gelijkPlan(result.geo);vMaak()
    V('status').textContent='Wijziging ongedaan gemaakt.'
    vKies(vId)
  }
  V('nauwkeurig').onclick=()=>{
    const f=V('precies')
    f.hidden=!f.hidden;V('nauwkeurig').setAttribute('aria-expanded',String(!f.hidden))
    if(!f.hidden){V('getal-0').focus();f.scrollIntoView({block:'nearest'})}
  }
  V('precies').onsubmit=e=>{
    e.preventDefault()
    const [w,h,x,y]=[0,1,2,3].map(i=>{
      const s=V('getal-'+i).value.trim().replace(',','.')
      return /^(?:\d+(?:\.\d{1,3})?|\.\d{1,3})$/.test(s)?Number(s):NaN
    })
    if(![w,h,x,y].every(Number.isFinite)||w<.1+(vId===4?vPlan.wing:0)-1e-8||h<.1)return vrijMeld('Vul vier maten in meters in. Minimaal 10 cm breed en diep, buiten de luifel.')
    if(vZet([x,y,w,h]))V('nauwkeurig').click()
  }
  // Houd de rand aan de woning vast. Alleen direct aansluitende stroken
  // mogen korter worden, nooit het tuinhuis, de luifel of eigen vakken.
  function vNoord(oud,dy){
    oud.forEach((r,i)=>vPlaats(vPlan,i,r))
    const [x,y,w,h]=oud[0],onder=fix(y+h),links=x,rechts=fix(x+w)
    let grens=0
    const aansluitend=[]
    function toets([a,b,c,d],i){
      if(!c||!d||fix(a+c)<=links||a>=rechts||fix(b+d)>y)return
      if(i>=1&&i<=3&&fix(b+d)===y){
        grens=Math.max(grens,Math.min(y,fix(b+.1)))
        aansluitend.push(i)
      }else grens=Math.max(grens,fix(b+d))
    }
    for(let i=1;i<=3;i++)toets(oud[i],i)
    const [a,b,c,d]=oud[4],r=vPlan.roof
    if(c&&d)toets([fix(a-r),fix(b-r),fix(c+2*r),fix(d+2*r)])
    toets([fix(vPlan.w-vPlan.x),0,vPlan.x,vPlan.y])
    for(const vast of vPlan.locked)toets(vast)
    const doel=fix(y+dy),ny=Math.max(grens,Math.min(doel,fix(onder-Math.min(h,.1))))
    vPlaats(vPlan,0,[x,ny,w,fix(onder-ny)])
    if(ny<y)for(const i of aansluitend)vPlan.zones[i][4]=fix(ny-oud[i][1])
    if(!VrijModel.valid(vPlan)){
      oud.forEach((rect,i)=>vPlaats(vPlan,i,rect))
      return true
    }
    return ny!==doel
  }
  function vPas(r,mode,dx,dy){
    if(mode==='n')return vNoord(vSleep?.oud||vSerie(vPlan),dy)
    const doel=r.slice()
    if(mode==='move'){doel[0]+=dx;doel[1]+=dy}
    else{if(mode.includes('e'))doel[2]+=dx;if(mode.includes('s'))doel[3]+=dy}
    const nieuw=VrijModel.fit(vPlan,vId,doel,mode)
    vPlaats(vPlan,vId,nieuw)
    return nieuw.some((n,i)=>Math.abs(n-doel[i])>.001)
  }
  const vGrens='Hier is geen ruimte meer. Maak een vlak kleiner of schuif het opzij.'
  function vToets(e,i,mode){
    const delta={ArrowLeft:[-.05,0],ArrowRight:[.05,0],ArrowUp:[0,-.05],ArrowDown:[0,.05]}[e.key]
    if(!delta)return
    e.preventDefault();vId=i
    const oud=vSerie(vPlan),grens=vPas(oud[i],mode,...delta)
    vBewaarStap(oud);vToon(grens?vGrens:'')
  }
  for(const greep of V('rand').children){
    greep.onkeydown=e=>vToets(e,vId,greep.dataset.grip)
    greep.onclick=e=>{if(!e.detail&&V('precies').hidden){vTabblad('edit');V('nauwkeurig').click()}}
  }
  const bord=V('tuin')
  bord.onpointerdown=e=>{
    const b=e.target.closest('button')
    if(!b||vSleep||e.button!==0||!e.isPrimary)return
    e.preventDefault()
    const i=b.dataset.zone===undefined?vId:+b.dataset.zone
    if(i!==vId||!V('precies').hidden)vKies(i)
    vSleep={id:e.pointerId,x:e.clientX,y:e.clientY,oud:vSerie(vPlan),mode:b.dataset.grip||'move',schaal:vPixel}
    bord.setPointerCapture(e.pointerId);bord.classList.add('v-bezig')
  }
  bord.onpointermove=e=>{
    if(vSleep?.id!==e.pointerId)return
    const s=vSleep,stap=n=>Math.round(n/s.schaal*20)/20
    const dx=e.clientX-s.x,dy=e.clientY-s.y
    if(!s.actief&&Math.hypot(dx,dy)<3)return
    s.actief=true
    s.grens=vPas(s.oud[vId],s.mode,stap(dx),stap(dy))
    vTeken()
    for(const b of V('lijst').children){
      const i=+b.dataset.rij
      if(vAan(vPlan,i))b.lastElementChild.textContent=vMaten(vRect(vPlan,i))
    }
    vrijMeld(s.grens?vGrens:s.mode==='n'&&dy<0?'Aansluitende stroken worden korter. Laat los om te bewaren.':'Laat los om de maat en plek te bewaren.',s.grens)
    if(vTab!=='edit')vOverzicht()
  }
  function vStop(e){
    if(!vSleep||e&&e.pointerId!==vSleep.id)return
    const s=vSleep;vSleep=null;bord.classList.remove('v-bezig')
    if(e?.type==='pointerup')vBewaarStap(s.oud)
    else s.oud.forEach((r,i)=>vPlaats(vPlan,i,r))
    vToon(s.grens?vGrens:'')
    if(s.mode==='n'&&!s.grens&&e?.type==='pointerup'){
      const korter=vNamen.slice(1,4).filter((_,j)=>s.oud[j+1][3]>vPlan.zones[j+1][4])
      if(korter.length)vrijMeld('Je hebt ook '+korter.map(n=>n.toLowerCase()).join(', ').replace(/, ([^,]+)$/,' en $1')+' ingekort. Met ↶ zet je alles terug.',false)
    }
  }
  bord.onpointerup=bord.onpointercancel=bord.onlostpointercapture=vStop
  vrij.addEventListener('close',()=>{vStop();panel(true);directTerug=false})
  vrij.addEventListener('keydown',e=>{if(vSleep){e.preventDefault();if(e.key==='Escape')vStop()}})
  vrij.addEventListener('click',e=>{if(vSleep){e.stopImmediatePropagation();e.preventDefault()}},true)
  startBijwerken()

  // De tekening en de maten vormen samen de werkplek. Bestaande knoppen
  // verhuizen met hun eigen bediening en blijven ook met het toetsenbord bereikbaar.
  const paneel=document.createElement('div')
  paneel.id='tuinpaneel'
  kaart.before(paneel)
  paneel.append($('#opritplan'),navigatie,hoek,waarschuwing,hint,kaart,$('#keuze'))
  const gereedschap=document.createElement('div')
  gereedschap.id='tuinacties'
  gereedschap.innerHTML='<details id="tuinmeer"><summary>Meer opties <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20"><path d="m5 8 5 5 5-5" fill="none" stroke="currentColor" stroke-width="2"/></svg></summary><div id="tuinkeuzes"></div></details>'
  kop.append(gereedschap)
  const meer=$('#tuinmeer'),keuzes=$('#tuinkeuzes'),samenvatting=meer.querySelector('summary')
  gereedschap.append(vrijDirect,$('#terugTuin'))
  keuzes.append(startActies,ingangVrij,alles)
  bar.prepend(soort)
  kop.after(note)
  const titel=kop.querySelector('h1'),uitleg=$('#materiaal-intro')
  ingangVrij.querySelector('strong').textContent='Plattegrond bewerken'
  alles.textContent='Alle maten en instellingen'
  $('#voorbeelden').textContent='Voorbeeldtuinen'
  const terugFocus=()=>{meer.open=false;samenvatting.focus({preventScroll:true})}
  meer.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();terugFocus()}})
  document.addEventListener('click',e=>{
    if(!meer.open)return
    if(keuzes.contains(e.target)){
      meer.open=false
      if(!document.querySelector('dialog[open]'))samenvatting.focus({preventScroll:true})
    }else if(!meer.contains(e.target))meer.open=false
  })
  document.addEventListener('focusin',e=>{if(!meer.contains(e.target))meer.open=false})
  // Na een dialoog valt de focus anders op een knop in een gesloten menu.
  for(const venster of [dialoog,vrij,box])venster.addEventListener('close',()=>{
    if(!document.querySelector('dialog[open]')&&(document.activeElement===document.body||venster.contains(document.activeElement))){
      const primair=venster===vrij&&!vrijDirect.hidden?vrijDirect:samenvatting
      primair.focus({preventScroll:true})
    }
  })
  const pictos={
    terras:'<path fill="#eddfc7" d="M3 5h26v22H3z"/><path d="M16 5v22M3 16h26"/>',
    pad:'<path fill="#edc0a3" d="M7 3h18v26H7z"/><path d="M7 10h18M7 17h18M7 23h18M16 3v7m0 7v6m-5-13v7m10-7v7m-10 6v6m10-6v6"/>',
    gazon:'<path fill="#bcd58a" d="M8 26Q8 18 2 12q8 1 11 8Q10 10 14 4q6 6 5 16 3-9 11-11-6 10-6 17z"/>',
    border:'<path d="M16 28V15"/><path fill="#9dc78d" d="M16 24Q4 24 3 14q10 0 13 10Zm0 3Q27 27 29 16q-10 0-13 11Z"/><path fill="#f3c083" d="M12 6a4 4 0 0 1 8 0 4 4 0 0 1 2 7 4 4 0 0 1-6 3 4 4 0 0 1-6-3 4 4 0 0 1 2-7Z"/><circle cx="16" cy="10" r="2"/>',
    schuur:'<path fill="#a2c2b0" d="M5 13 16 5l11 8v14H5Z"/><path fill="#efb482" d="M2 13 16 3l14 10-2 2L16 7 4 15Z"/><path fill="#fff9ed" d="M10 27V16h7v11M20 16h4v5h-4z"/>',
    vrij:'<rect x="4" y="5" width="24" height="22" rx="3" stroke-dasharray="4 4" fill="#f7f3e7"/>',
    hek:routeInfo[3][3].replace('<path','<path fill="#ebcfab"')
  }
  for(const [id,pad] of Object.entries(pictos)){
    const knop=id==='hek'?hekRij:kaart.querySelector('[data-start='+id+']')
    knop.firstElementChild.insertAdjacentHTML('afterend',icoon(pad))
  }
  for(const weg of kaart.querySelectorAll('[data-verwijder]')){
    weg.title=weg.getAttribute('aria-label')
    weg.innerHTML=icoon('<path d="M5 9h22M12 9V5h8v4M8 9l1.5 18h13L24 9M13.5 14v8m5-8v8"/>')
  }
  const rit=$('#opritplan'), ritBreed=$('#opritBreedte'),ritTuin=$('#ritTuin')
  const voortuin=open=>{
    paneel.classList.toggle('toon-voortuin',open)
    ritTuin.setAttribute('aria-expanded',String(open))
  }
  ritTuin.onclick=()=>{
    panel(true)
    voortuin(!paneel.classList.contains('toon-voortuin'))
    opritBijwerken()
  }
  ritBreed.oninput=()=>{
    $('#pad').value=ritBreed.value
    $('#pad').dispatchEvent(new Event('input',{bubbles:true}))
  }
  $('#ritVerder').onclick=()=>go('zand',$('#ritVerder'))
  function opritBijwerken(){
    rit.hidden=!oprit
    document.body.classList.toggle('rijpad',oprit)
    if(!oprit){$('#erf').setAttribute('aria-label','Schuine plattegrond van je tuin');voortuin(false);return}
    if(!overzicht&&picked!=='pad')voortuin(true)
    uitleg.textContent='Vul je maten in, kies je stenen en bereken het zand. Een offerte is optioneel.'
    const g=result?.geo,ok=!!g?.b&&!!g.p
    if(ritBreed.value!==$('#pad').value)ritBreed.value=$('#pad').value
    $('#erf').setAttribute('aria-label','Oprit vanaf de straat. '+(ok?fmt(g.b)+' bij '+m(g.p)+' · '+opritMateriaal().naam:'Controleer de maten.'))
    ritBreed.setAttribute('aria-invalid',String(problem?.id==='pad'))
    $('#ritOpp').textContent=ok?area(g.b*g.p):''
    const {grind,kleur,naam,a,b,voeg}=opritMateriaal()
    $('#ritSteen').textContent=naam+(grind?' · Grind':' · '+fmt(a)+' × '+fmt(b)+' cm · '+fmt(voeg)+' mm voeg')
    $('#ritSteen').style.setProperty('--kleur',kleur)
    $('#rit3d').disabled=!ok
    $('#ritVerder').closest('.ritstap').hidden=grind
    $('#rit3d').textContent=grind?'Kies grind of stenen in 3D →':'Kies stenen in 3D →'
    $('#ritZand').textContent=ok?fmt(g.b)+' × '+m(g.p)+' · '+area(g.b*g.p):'Vul eerst geldige maten in.'
    $('#ritVerder').disabled=!ok
    $('#ritOfferte').hidden=!ok
    if(!g&&(!['opritLengte','pad'].includes(problem?.id)||problem?.msg.includes('voortuin')))voortuin(true)
    if(!g&&problem?.id==='opritLengte'){
      const grens=fix(measure('diep')-measure('terras')-measure('terrasAfstand'))
      const pas=$('#pasindeling')
      pas.hidden=!(grens>=.1&&measure('opritLengte')>grens)
      if(!pas.hidden)pas.textContent='Oprit inkorten tot '+m(grens)
    }
    ritTuin.textContent=(ritTuin.getAttribute('aria-expanded')==='true'?'− Verberg voortuin':'+ Voortuin aanpassen')+(g?' · '+fmt(g.w)+' × '+m(g.h):'')
  }
  function tuinBijwerken(){
    titel.textContent=oprit?'Ontwerp je oprit':'Ontwerp je tuin'
    uitleg.textContent='Kies een onderdeel of sleep aan de pijlen om de maat te veranderen.'
    vrijDirect.querySelector('span').textContent=ligging?'Verder in 3D':'Indelen in 3D'
    button.querySelector('small').textContent=oprit?'Bestrating van je oprit':'Bestrating en hoeveelheden'
    $('#voorbeelden').textContent=oprit?'Voorbeelden':'Voorbeeldtuinen'
    opritBijwerken()
    $('#verder-plan').textContent='Bestrating van het pad'
    $('#verder-plan').hidden=oprit||!result?.geo.b||picked!=='pad'||overzicht

    paneel.classList.toggle('tuin-fout',!result)
  }
  tuinBijwerken()
  window.addEventListener('tuin:berekend',tuinBijwerken)
  window.addEventListener('tuin:plan-wijzig',tuinBijwerken)
  new MutationObserver(tuinBijwerken).observe($('#bewaarstatus'),{childList:true})
  new MutationObserver(tuinBijwerken).observe(ingangVrij.querySelector('small'),{childList:true})

  // Eén tekening bij de start. Toon het uitgebreide werkblad op verzoek,
  // bij een directe link of als een maatveld daar focus moet krijgen.
  new MutationObserver(tuinBijwerken).observe(kaart,{attributeFilter:['hidden']})
  const blad=$('#planner .werkpaar'),schakel=document.createElement('button')
  blad.id='tuinblad'
  schakel.type='button';schakel.id='bladknop'
  schakel.setAttribute('aria-controls',blad.id)
  const links=$('.projecten'),meerTools=document.createElement('details')
  meerTools.id='rekentools-tuin'
  meerTools.innerHTML='<summary>Losse rekentools</summary>'
  const balk=document.createElement('div')
  balk.id='tuinvervolg'
  links.before(balk);balk.append(schakel,meerTools);meerTools.append(links)
  function toonBlad(open){
    blad.hidden=!open
    schakel.setAttribute('aria-expanded',String(open))
    schakel.textContent=open?'Maten en bovenaanzicht inklappen':'Alle maten en bovenaanzicht'
  }
  schakel.onclick=()=>toonBlad(blad.hidden)
  function vanuitLink(){
    const doel=document.getElementById(location.hash.slice(1))
    if(doel&&(doel.id==='planner'||blad.contains(doel)))toonBlad(true)
  }
  toonBlad(false);vanuitLink()
  window.addEventListener('hashchange',vanuitLink)
  alles.onclick=()=>toonBlad(true)
  $('#instellingen').addEventListener('click',()=>toonBlad(true),true)
  if(location.hash==='#planner')requestAnimationFrame(()=>$('#planner').scrollIntoView({block:'start'}))
  // Lege grond is geen object. Bied alleen werkelijk vrije vlakken aan,
  // plus de eigen vakken die iemand hier eerder heeft ingevuld.
  const ruimteKeuze=document.createElement('dialog')
  ruimteKeuze.id='tuinruimte'
  ruimteKeuze.setAttribute('aria-labelledby','pleknaam')
  ruimteKeuze.innerHTML='<header><h2 id="pleknaam">Vrije ruimte invullen</h2><button type="button" aria-label="Sluiten">×</button></header><label>Kies een plek<select></select></label><p></p><div></div><small role="status"></small>'
  document.body.append(ruimteKeuze)
  ruimteKeuze.querySelector('button').onclick=()=>ruimteKeuze.close()
  function kiesPlek(punt,gereed){
    if(oprit||!result||ruimteKeuze.open||vSleep)return
    const model=gelijkPlan(result.geo)
    ruimteKeuze.querySelector('h2').textContent='Vrije ruimte invullen'
    const lijst=VrijModel.available(model).sort((a,b)=>b[2]*b[3]-a[2]*a[3]).map(rect=>({rect,type:'vrij'}))
    model.eigen.forEach((v,i)=>lijst.push({...v,i}))
    const kies=ruimteKeuze.querySelector('select'),uitleg=ruimteKeuze.querySelector('p')
    const acties=ruimteKeuze.querySelector('div'),melding=ruimteKeuze.querySelector('small')
    kies.replaceChildren()
    const bijPunt=([x,y,w,h])=>punt&&punt[0]>=x&&punt[0]<=x+w&&punt[1]>=y&&punt[1]<=y+h
    for(const [j,vak] of lijst.entries()){
      const [x,y,w,h]=vak.rect
      const type=vak.type==='vrij'?'Vrij':gebruik[vak.type]
      const optie=new Option(type+' · '+vMaten(vak.rect)+' · '+area(w*h),String(j))
      kies.add(optie)
      if(bijPunt(vak.rect))kies.value=String(j)
    }
    kies.parentElement.hidden=lijst.length<=1
    function toon(){
      acties.replaceChildren();melding.textContent=''
      const huidig=lijst[+kies.value]
      window.Tuinplant?.tuin(ruimteKeuze,huidig?.type,result.geo,huidig?.i)
      if(!huidig){uitleg.textContent='Er is geen plek meer vrij. Maak een onderdeel kleiner met de pijlen.';return}
      const {i,rect,type}=huidig,[x,y,w,h]=rect
      ruimteKeuze.querySelector('h2').textContent=type==='vrij'?'Vrije ruimte invullen':gebruik[type]+' aanpassen'
      uitleg.textContent=vMaten(rect)+' · '+area(w*h)+' · '+plaatsNaam(result.geo,rect)
      function actie(naam,fn){
        const b=document.createElement('button')
        b.type='button';b.textContent=naam;b.onclick=()=>{
          const nieuw=structuredClone(model)
          const id=fn(nieuw)
          nieuw.locked=nieuw.eigen.map(v=>v.rect)
          const oud=vSerie(model)
          if(!neemOver(nieuw,id)){
            melding.textContent='Deze keuze past hier niet. Kies een andere plek.';return
          }
          if(vrij.open){
            vStappen.push({oud,id:vId})
            vPlan=gelijkPlan(result.geo)
            if(id>=0)vId=id
            vMaak();vToon()
          }
          ruimteKeuze.close();panel(true);gereed?.(vrijIds[id])
        }
        acties.append(b)
      }
      if(type==='vrij'){
        for(let j=0;j<5;j++)if(!vAan(model,j)){
          const r=VrijModel.add(model,j,[x+w/2,y+h/2])
          if(r)actie('+ '+vNamen[j]+' · '+vMaten(r),o=>{vPlaats(o,j,r);return j})
        }
      }
      for(const [key,naam] of Object.entries(gebruik)){
        if(type===key)continue
        actie(key==='vrij'?'Weer vrijmaken':type==='vrij'&&((key==='gras'&&!vAan(model,2))||(key==='planten'&&!vAan(model,3)))?naam+' over '+area(w*h):naam,o=>{
          if(i!==undefined)o.eigen.splice(i,1)
          if(key!=='vrij')o.eigen.push({rect,type:key})
          return -1
        })
      }
    }
    kies.onchange=toon;toon();ruimteKeuze.showModal()
  }
  const vrijeRij=kaart.querySelector('[data-start=vrij]')
  vrijeRij.addEventListener('click',e=>{
    if(!oprit){e.stopImmediatePropagation();kiesPlek()}
  },true)
  canvas.addEventListener('click',e=>{
    if(oprit||!result||!e.target.closest('[data-vlak=vrij],[data-extra-vak]'))return
    e.stopImmediatePropagation();panel(true)
    const punt=new DOMPoint(e.clientX,e.clientY).matrixTransform(canvas.getScreenCTM().inverse())
    const {k,u,v}=projection,dx=(punt.x-u)/k,dy=(punt.y-v)/k
    kiesPlek([(.46*dx-.67*dy)/.6208,result.geo.h+(.24*dx+dy)/.6208])
  },true)
  V('rest').onclick=()=>kiesPlek()
  bord.addEventListener('click',e=>{
    if(e.target.closest('button')||e.target===bord)return
    const r=V('tuin').getBoundingClientRect()
    kiesPlek([(e.clientX-r.left)/vPixel,(e.clientY-r.top)/vPixel])
  })

  const eigenRijen=document.createElement('div')
  vrijeRij.parentElement.before(eigenRijen)
  function vakkenLijst(){
    eigenRijen.replaceChildren()
    const g=result?.geo
    if(!g||oprit)return
    for(const {rect,type} of g.eigen){
      const [x,y,w,h]=rect
      const rij=document.createElement('div'),b=document.createElement('button')
      rij.className='basis-rij'
      b.type='button';b.dataset.eigen=type
      b.innerHTML='<span></span>'+icoon(pictos[({gras:'gazon',planten:'border',stenen:'pad'})[type]||'vrij'])+'<strong></strong><i aria-hidden="true">›</i>'
      b.firstChild.textContent=gebruik[type]+' · extra'
      b.querySelector('strong').textContent=area(w*h)
      b.onclick=()=>kiesPlek([x+w/2,y+h/2])
      rij.append(b);eigenRijen.append(rij)
    }
    vrijeRij.querySelector('span').textContent=g.rest?'Vrije ruimte invullen':'Vrije ruimte'
    vrijeRij.disabled=!g.rest&&!g.eigen.length
  }
  window.addEventListener('tuin:berekend',vakkenLijst)
  window.addEventListener('tuin:plan-wijzig',vakkenLijst)
  vakkenLijst()
  // De vorige proef bewaarde een losse 3D-kopie. Alleen op verzoek
  // overnemen, uitsluitend bij een exact overeenkomende tuin.
  const eerder3D=document.createElement('button')
  eerder3D.type='button';eerder3D.textContent='Eerder 3D-ontwerp overnemen'
  startActies.append(eerder3D)
  function vorig3D(){
    if(oprit||!result||ligging)return
    try{
      const data=JSON.parse(localStorage.getItem(vrijeSleutel))
      const model=gelijkPlan(result.geo),r=leesLigging(data?.rects)
      if(!r||data.basis!==JSON.stringify(model))return
      r.forEach((rect,i)=>vPlaats(model,i,rect))
      if(VrijModel.valid(model))return model
    }catch{}
  }
  function eerderTonen(){eerder3D.hidden=!vorig3D()}
  eerderTonen()
  meer.addEventListener('toggle',eerderTonen)
  eerder3D.onclick=()=>{
    const vorig=vorig3D()
    if(!vorig)return
    pagina('Eerdere indeling gebruiken?','Je kunt met Ongedaan maken terug naar de huidige tuin.')
    actie('Indeling overnemen',()=>{dialoog.close();neemOver(vorig,0);panel(true)},true)
  }

  // Einde vrij ontwerp
  // Einde startpagina
  meldPlan()
  for(const start of [button,plaats,$('#startTerras'),$('#rit3d')])start.addEventListener('click',begin)
  $('#startOprit').onclick=()=>{
    if(oprit){$('#opritBreedte').focus();$('#opritBreedte').select();return}
    profiel(true)
    $('#opritplan').tabIndex=-1
    $('#opritplan').focus({preventScroll:true})
  }
}

})();
