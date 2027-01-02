const root=document.getElementById("tb-app").shadowRoot,body=root.getElementById("tb-body");
import {fields,num,euro,label} from './energy.js'
import {roomNames,overview,recent} from './rooms.js'
import {icon} from './art.js'
let data,selected=recent()
const chooser=root.getElementById('places')
function choose(){
 selected=recent()
 const d=overview(selected)
 chooser.innerHTML='<div class=row><h2 id=where>Kies een plek in huis</h2><button aria-label="Sluiten">'+icon('close')+'</button></div><p>Tik in de kamer op de batterij om een kleinere of grotere te proberen.</p><div class=device>'+(data?num(data.capaciteit,1)+' kWh · ':'')+d.type+' · '+d.box+' · '+d.device+'</div><div class=rooms></div><p>Breedte × hoogte × diepte. Alleen een maatvergelijking. Controleer extra ruimte in het productblad. Geen veiligheidscheck.</p><button class=primary>Terug naar de woning</button>'
 chooser.querySelector('.row button').onclick=chooser.querySelector('.primary').onclick=()=>chooser.close()
 roomNames.forEach((name,i)=>{
 const r=overview(name),btn=document.createElement('button')
 btn.className='spot'
 btn.innerHTML='<img src="/thuisbatterij-berekenen/tb0201a/ruimte-'+i+'.webp" alt=""><span><b>'+name+'</b> <small>'+r.source+'</small><span class="dims">'+r.size+(r.obstacles?' · '+r.obstacles:'')+'</span><strong class="'+(r.error?'conflict':'')+'">'+r.title.replace('Behuizing botst met de ','Batterij raakt de ').replace('Over (b × h × d)  ','Over ' )+'</strong></span>'+icon('right')
 btn.onclick=()=>{selected=name;chooser.close();openStudio()}
 chooser.querySelector('.rooms').append(btn)
 })
 chooser.showModal();chooser.scrollTop=0
}

let setStorage
export function sync(d,handler){data=d;setStorage=handler}
const launch = root.getElementById("open3"),
  dialog = root.querySelector("#studio");
let frame,
  ready = false,
  timeout;
function resize() {
  if (!dialog.open) return;
  let v = visualViewport,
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
function send(){
 const d=data
 const calc=d?[d.money?euro(d.past)+' (2026)':'Historisch',d.money?euro(d.before):'Tarieven ontbreken',d.money?euro(d.gain):'Tot '+num(d.b.ontladen)+' kWh',d.term,num(d.b.effectieveCycli,1)]:null
 frame.contentWindow.postMessage({kind:'energy',capacity:d?.capaciteit,ownCap:d?.eigen.includes('capaciteit'),changed:!!d?.eigen.length,calc},location.origin)
}
const summary=root.getElementById('placeText')
let placement = [],
  opener = launch;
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
  summary.hidden=false;
}
try {
  showPlacement(JSON.parse(sessionStorage.getItem("bat.plek.03")));
} catch {}
window.batteryRows = () => [
  ["Mijn batterijplek"],
  ...(placement.length ? placement : ["Nog geen vrije ruimte vergeleken."]).map(
    (x) => [x],
  ),
  ...(placement.length?roomNames.map(name=>{const r=overview(name);return [[name,r.source,r.size,r.wall,r.obstacles,r.title,r.sub].filter(Boolean).join(" · ")]}):[]),
  ["Vergelijk de extra ruimte met het productblad."],
  ["Geen veiligheidscontrole of installatieadvies."],
  ["Zie het eerste blad voor de indicatieve berekening."],
];
function close() {
  if (!dialog.open) return;
  dialog.close();
  if (history.state?.studio) history.back();
}
function openStudio(event, fromHistory = false) {
  if (dialog.open) return;
  opener = event?.currentTarget || opener;
  if (!fromHistory) history.pushState({ studio: true }, "", location.href);
  dialog.showModal();
  resize();
  if (!frame) {
    ready = false;
    dialog.innerHTML =
      '<p role="status">Planner laden…</p><button id="loadBack">Terug naar de rekenhulp</button>';
    dialog.querySelector("button").onclick = close;
    frame = document.createElement("iframe");
    frame.title = "Mijn batterijplek";
    frame.className = "loading";
    frame.src = "/thuisbatterij-berekenen/tb0201a/plek.html?r="+roomNames.indexOf(selected);
    dialog.append(frame);
    timeout = setTimeout(() => {
      if (!ready) {
        frame.remove();
        frame = null;
        dialog.querySelector("p").textContent =
          "De planner kon niet openen. Je berekening blijft bewaard.";
      }
    }, 6500);
  } else if (ready) {
    send();
    frame.contentWindow.focus();
  }
}
for(const el of [launch,root.getElementById('power'),root.getElementById('target')])el.onclick=()=>{opener=el;el.focus({preventScroll:true});choose()}
chooser.onclose=()=>{if(!dialog.open&&!chooser.open)opener.focus({preventScroll:true})}
dialog.oncancel = (e) => {
  e.preventDefault();
  close();
};
dialog.onclose = () => {
 clearTimeout(timeout);frame?.remove();frame=null;ready=false
 if(!chooser.open&&(root.activeElement||body).id!=="opwek")opener.focus({ preventScroll: true })
};
addEventListener("popstate", (e) => {
  if (e.state?.studio) openStudio(null, true);
  else if (dialog.open) dialog.close();
});
addEventListener("message", (e) => {
  if (
    e.origin !== location.origin ||
    !frame ||
    e.source !== frame.contentWindow
  )
    return;
  if(e.data?.kind==='storage' && ready){
    const {value,own}=e.data
    if(data && typeof value==='number' && Number.isInteger(value*10) && value>=.5 && value<=20 && typeof own==='boolean'){
      setStorage(value,own)
    }
    send()
    return
  }
  if (e.data === "ready") {
    clearTimeout(timeout);
    ready = true;
    dialog.querySelector("p")?.remove();
    dialog.querySelector("button")?.remove();
    frame.className = "";
    send();
    if (dialog.open) frame.contentWindow.focus();
  }
  if (e.data?.kind === "plek") {
    showPlacement(e.data.lines);window.dispatchEvent(new Event("roomchoice"));
  }
  if(e.data==="compare"||e.data==="back"){close();choose();return}
  if (e.data === "back" || e.data === "calc") {
    close();
    if (e.data === "calc") {
      root.getElementById("opwek").focus();
      root.getElementById("invoer").scrollIntoView();
    }
  }
});

const download=root.getElementById('download')
download.onclick=async()=>{
 if(!data)return
 const d=data,notice=root.getElementById('notice')
 download.disabled=true
 try{
 if(!globalThis.XLSX)await new Promise((ok,fail)=>{
 const script=document.createElement('script')
 script.src='/assets/vendor/sheetjs/0.20.1/xlsx.full.min.js'
 script.onload=ok;script.onerror=fail;document.head.append(script)})
 const x=XLSX.utils,book=x.book_new()
 function sheet(name,rows){
 const sh=x.aoa_to_sheet(rows);sh['!cols']=[{wch:95},{wch:30},{wch:20},{wch:20}];x.book_append_sheet(book,sh,name)
 }
 sheet('Thuisbatterij Berekening',[
 ['Thuisbatterij',label(d)],['Invoer','Waarde','Eenheid','Herkomst'],
 ...Object.entries(fields).map(([k,[name,unit]])=>[name,k==='batterijPrijs'?d.prijs||'Onbekend':(!d.money&&unit.includes('€'))?'Onbevestigd':d[k],unit,d.eigen.includes(k)?'Eigen':k in sampleKeys?'Voorbeeld':'Instelling']),
 ['Per jaar','Zonder batterij','Met batterij'],
 ['Eigen zonnestroom (kWh)',d.e.directZelfGebruikt,d.b.eigenGebruik],
 ['Van het net (kWh)',d.verbruik-d.e.directZelfGebruikt,d.verbruik-d.b.eigenGebruik],
 ['Naar het net (kWh)',d.e.teruggeleverd,d.b.teruggeleverd],
 ['Opgeslagen (kWh)',0,d.b.opgeslagen],['Verlies (kWh)',0,d.b.verlies],
 ['Minder inkopen (kWh)',0,d.b.ontladen],['Volledige cycli',0,d.b.effectieveCycli],
 ['Waarde zonnestroom zonder salderen (€)',d.before??'Onbekend',d.after??'Onbekend'],
 ['Historisch met salderen in 2026 (€)',d.past??'Onbekend'],
 ['Extra per jaar (€)',d.gain??'Onbekend'],['Terugverdientijd (jaar)',d.pay??d.term],
 ['Gemiddelde dagen per maand. Bovengrens voor extra zelfgebruik, geen garantie.']])
 sheet('Mijn batterijplek',window.batteryRows())
 XLSX.writeFile(book,'thuisbatterij-berekening.xlsx')
 notice.textContent='Kijk bij Downloads in je browser.'
 }catch{notice.textContent='Excel kon niet openen. Probeer het opnieuw.'}
 finally{download.disabled=!data}
}
const sampleKeys={opwek:1,verbruik:1,capaciteit:1}
