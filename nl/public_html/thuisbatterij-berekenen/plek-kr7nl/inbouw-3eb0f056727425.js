(()=>{
const dialog=document.getElementById("studio");
let frame,
  ready = false,
  timeout;
const fields = [...document.querySelectorAll("#calculator .calc-card input[type=number]")];
let changed = false;
// Alleen volledige snapshots uit deze rekenhulp overnemen. Controleer vóór het schrijven.
try {
  const snapshot = JSON.parse(sessionStorage.getItem('bat.calc'));
  if (snapshot && !Array.isArray(snapshot) && fields.length === 11 &&
      fields.every(field => {
        const value = snapshot[field.id];
        if (typeof value !== 'string') return false;
        const test = field.cloneNode();
        test.value = value;
        return test.value === value && (value === '' || Number.isFinite(test.valueAsNumber));
      })) {
    for (const field of fields) field.value = snapshot[field.id];
    changed = true;
  }
} catch {}

// De bestaande rekenstand wordt tijdens DOMContentLoaded klaargezet door defer-scripts.
function toonEigenAannames() {
  const ids = window.KRT_UX_CONFIG?.advanced?.fields || [];
  const afwijkend = fields.some(f =>
    (ids.includes(f.id) || f.closest('.krt-advanced,[data-krt-advanced-field],.rs-folded')) &&
    (f.value === '' || f.valueAsNumber !== Number(f.defaultValue)));
  if (afwijkend) {
    const knoppen = document.querySelectorAll('#rekenstand .rs-switch button');
    const meer = Array.from(knoppen).find(b => b.textContent.trim() === 'Geavanceerd');
    if (meer?.getAttribute('aria-pressed') === 'false') meer.click();
  }
}
// De koppeling laadt vóór de uitgestelde rekenstand. Registreer pas op
// document de laatste stap op window, ná de initialisatie van de knoppen
// in dezelfde DOMContentLoaded-gebeurtenis, zonder op afbeeldingen te wachten.
document.addEventListener('DOMContentLoaded', () => {
  window.addEventListener('DOMContentLoaded', toonEigenAannames, {once:true});
}, {once:true});
// Bij terugkeer uit de paginacache komt er geen nieuwe DOMContentLoaded.
// Bij de eerste pageshow blijft een inmiddels gekozen Simpel gerespecteerd.
window.addEventListener('pageshow', event => {
  if (event.persisted) toonEigenAannames();
});
for (const field of fields)
  field.addEventListener("input", () => {
    changed = true;
    document.getElementById("resultPanel").style.display = "none";
    try {
      sessionStorage.setItem(
        "bat.calc",
        JSON.stringify(Object.fromEntries(fields.map((e) => [e.id, e.value]))),
      );
    } catch {}
  });
function resize() {
  if (!dialog.open) return;
  let v = window.visualViewport,
    w = Math.min(innerWidth, v?.width ?? innerWidth),
    h = Math.min(innerHeight, v?.height ?? innerHeight),
    x = v?.offsetLeft || 0,
    y = v?.offsetTop || 0;
  try {
    if (window.frameElement) {
      let b = frameElement.getBoundingClientRect(),
        pv = parent.visualViewport;
      let left = Math.max(x, pv.offsetLeft - b.left),
        top = Math.max(y, pv.offsetTop - b.top);
      w = Math.min(w + x, pv.offsetLeft + pv.width - b.left) - left;
      h = Math.min(h + y, pv.offsetTop + pv.height - b.top) - top;
      x = left;
      y = top;
    }
  } catch {}
  if (w > 0 && h > 0)
    Object.assign(dialog.style, {
      width: w + "px",
      height: h + "px",
      top: y + "px",
      left: x + "px",
    });
}
for (let t of [
  window,
  visualViewport,
  ...(window.frameElement ? [parent, parent.visualViewport] : []),
])
  for (let n of ["resize", "scroll", "pageshow", "focus"])
    t?.addEventListener(n, resize);
function send() {
  frame?.contentWindow.postMessage(
    {
      kind: "energy",
      changed,
      calc:
        document.getElementById("resultPanel").style.display === "block"
          ? Array.from(
              document.querySelectorAll(
                "#opbrengstSalderen,#opbrengstNa2027,#extraOpbrengst,#terugverdientijd,#effectieveCycli",
              ),
              (e) => e.textContent,
            )
          : null,
    },
    location.origin,
  );
}
const panel=document.getElementById('resultPanel'), slot=document.getElementById('bat-start');
const summary=document.createElement('div');
summary.id='bat-plek';
panel.append(summary);
const button=document.createElement('button');
button.id='open3';
button.type='button';
button.textContent='Bekijk mijn batterijplek in 3D';
button.setAttribute('aria-haspopup','dialog');
button.setAttribute('aria-controls','studio');
const uitleg=document.getElementById('uitleg3d');
button.setAttribute('aria-describedby',uitleg.id);
function move(){
 const shown=panel.style.display==='block'&&!panel.hidden;
 const host=shown?panel:slot;
 if(button.parentNode!==host){
   if(shown)panel.querySelector('#verliesPerJaar').after(button,uitleg);
   else slot.append(button,uitleg);
 }
}
move();
new MutationObserver(move).observe(panel,{attributes:true,attributeFilter:['style','hidden']});
function reserve(){
 const banner=document.querySelector('#krt-consent-banner');
 const offset=banner?.getBoundingClientRect().height||0;
 button.style.setProperty('--bat-safe',Math.max(88,offset+20)+'px');
}
function entryBounds(){
 const b=button.getBoundingClientRect(), bottom=uitleg.getBoundingClientRect().bottom;
 return {top:b.top,bottom,height:bottom-b.top};
}
function reveal(){
 reserve();
 const b=entryBounds(), c=document.querySelector('#krt-consent-banner')?.getBoundingClientRect();
 // Een al zichtbare ingang mag niet onder de vinger verschuiven.
 const end=c?.height?c.top:innerHeight;
 if(b.bottom>end||b.top<0)button.scrollIntoView({block:'start',behavior:'instant'});
}
button.addEventListener('focus',reveal);
window.addEventListener('load',reserve);
window.addEventListener('resize',reserve);
let placement=[];

// De rekenhulp richt de pagina op het midden van een hoge resultaatkaart.
// Wacht tot de bestaande samenvatting en de knop hun plek hebben.
panel.addEventListener('bat-uitkomst',()=>{
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(!panel.contains(button)||dialog.open)return;
  const r=entryBounds(), c=document.querySelector('#krt-consent-banner')?.getBoundingClientRect();
  const end=c?.height?c.top-10:innerHeight-10;
  if(r.top<0||r.bottom>end||innerWidth<740){
    panel.scrollIntoView({block:'start',behavior:'instant'});
    const next=entryBounds();
    if(next.bottom>end||next.top<0)window.scrollBy({top:next.top-Math.max(4,end-next.height-12),behavior:'instant'});
  }
 }));
});
function showPlacement(lines) {
  if (
    !Array.isArray(lines) ||
    lines.length !== 6 ||
    !lines.every((l) => typeof l === "string")
  )
    return;
  placement = lines;
  const [room, space, device, , outcome, limit] = lines;
  summary.textContent = [
    room,
    space,
    device,
    outcome,
    limit +
      (limit.includes("Geen veiligheidscheck")
        ? ""
        : " · Geen veiligheidscheck"),
  ].join("\n");
  button.textContent = "Pas mijn batterijplek aan in 3D";
}
try {
  showPlacement(JSON.parse(sessionStorage.getItem("bat.plek.03")));
} catch {}
window.batteryRows = () => [
  ["Mijn batterijplek"],
  ...(placement.length ? placement : ["Nog geen vrije ruimte vergeleken."]).map(
    (x) => [x],
  ),
  ["Vergelijk de extra ruimte met het productblad."],
  ["Geen veiligheidscontrole of installatieadvies."],
  ["Zie het eerste blad voor de indicatieve berekening."],
];
let returnTarget=button, warning;
function retryButton(){
 if(dialog.querySelector('#retry'))return;
 const retry=document.createElement('button');
 retry.type='button';retry.textContent='Opnieuw proberen';retry.id='retry';
 retry.onclick=()=>{clearTimeout(timeout);clearTimeout(warning);frame?.remove();frame=null;load()};
 dialog.append(retry);
}
function close(toCalc=false){
 if(!dialog.open)return;
 returnTarget=toCalc?document.getElementById('opwek'):button;
 dialog.close();
 if(history.state?.studio)history.back();
}
function fail(current){
 if(ready||current!==frame)return;
 clearTimeout(timeout);
 frame.remove();frame=null;
 dialog.querySelector('p').textContent='De planner kon niet openen. Je berekening blijft bewaard.';
 clearTimeout(warning);
 retryButton();
}
function load(){
 ready=false;
 dialog.innerHTML='<p role="status">Planner laden…</p><button type="button" id="loadBack">Terug naar de rekenhulp</button>';
 const back=dialog.querySelector('button');
 back.onclick=()=>close();
 back.focus();
 const current=frame=document.createElement('iframe');
 current.title='Mijn batterijplek';
 current.className='loading';
 current.src='/thuisbatterij-berekenen/plek-kr7nl/';
 current.onerror=()=>fail(current);
 current.onload=()=>{
  if(current!==frame||ready)return;
  try{
   if(!current.contentDocument.querySelector('#app')||!current.contentDocument.querySelector('link[rel=stylesheet]')?.sheet?.cssRules.length)fail(current);
  }catch{fail(current)}
 };
 warning=setTimeout(()=>{
   if(current!==frame||ready)return;
   dialog.querySelector('p').textContent='Het laden duurt langer. Je kunt wachten of opnieuw proberen.';
   retryButton();
 },3500);
 timeout=setTimeout(()=>fail(current),15000);
 dialog.append(current);
}
function openStudio(fromHistory=false){
 if(dialog.open)return;
 returnTarget=button;
 if(!fromHistory)try{history.pushState({...history.state,studio:true},'',location.href)}catch{}
 dialog.showModal();
 resize();
 if(!frame)load();
 else if(ready){send();frame.contentWindow.focus()}
}
button.onclick=()=>openStudio();
dialog.oncancel=e=>{e.preventDefault();close()};
dialog.onclose=()=>{
 if(dialog.open)return;
 if(frame&&!ready){clearTimeout(warning);clearTimeout(timeout);frame.remove();frame=null}
 returnTarget.focus({preventScroll:true});
 if(returnTarget===button)reveal();
 else returnTarget.scrollIntoView({block:'center',behavior:'instant'});
};
addEventListener('popstate',e=>{
 if(e.state?.studio)openStudio(true);
 else if(dialog.open)dialog.close();
});
addEventListener('message',e=>{
 if(e.origin!==location.origin||!frame||e.source!==frame.contentWindow)return;
 if(e.data==='batLoadError')return fail(frame);
 if(e.data==='ready'){
  if(!frame.contentDocument.querySelector('link[rel=stylesheet]')?.sheet?.cssRules.length)return fail(frame);
  ready=true;
  clearTimeout(timeout);
  clearTimeout(warning);dialog.querySelector('#retry')?.remove();
  dialog.querySelector('p')?.remove();
  dialog.querySelector('button')?.remove();
  frame.className='';
  send();
  if(dialog.open)frame.contentDocument.getElementById('back')?.focus({preventScroll:true});
 }
 if(e.data?.kind==='plek')showPlacement(e.data.lines);
 if(e.data==='back'||e.data==='calc')close(e.data==='calc');
});
if(history.state?.studio)openStudio(true);

})();
