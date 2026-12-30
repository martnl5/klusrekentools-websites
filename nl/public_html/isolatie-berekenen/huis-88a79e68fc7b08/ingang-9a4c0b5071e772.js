const el = (id) => document.getElementById(id)
const win = el('studio'),
  initialHost = document.createElement('div')
let host=initialHost
win.append(host)

let app,
  dirty = false,
  opening = false,
  serial = 0
function size() {
  if (!win.open) return
  const v = window.visualViewport
  let x = v?.offsetLeft || 0,
    y = v?.offsetTop || 0,
    w = Math.min(innerWidth, v?.width || innerWidth),
    h = Math.min(innerHeight, v?.height || innerHeight)
  try {
    if (parent !== window && frameElement) {
      const b = frameElement.getBoundingClientRect(),
        pv = parent.visualViewport
      x = Math.max(x, pv.offsetLeft - b.left - frameElement.clientLeft)
      y = Math.max(y, pv.offsetTop - b.top - frameElement.clientTop)
      w = Math.min(w - x, pv.width + pv.offsetLeft - b.left - frameElement.clientLeft - x)
      h = Math.min(h - y, pv.height + pv.offsetTop - b.top - frameElement.clientTop - y)
    }
  } catch {}
  win.style.setProperty('--cx', x + w / 2 + 'px')
  win.style.setProperty('--cy', y + h / 2 + 'px')
  win.style.setProperty('--cw', w + 'px')
  win.style.setProperty('--ch', h + 'px')
  Object.assign(win.style, {
    top: y + 'px',
    left: x + 'px',
    width: Math.max(1, Math.floor(w)) + 'px',
    height: Math.max(1, Math.floor(h)) + 'px',
  })
}
for (const t of new Set([
  window,
  window.visualViewport,
  (() => {
    try {
      return parent.visualViewport
    } catch {
      return null
    }
  })(),
  (() => {
    try {
      return frameElement ? parent : null
    } catch {
      return null
    }
  })(),
]))
  if (t)
    for (const e of ['resize', 'scroll', 'pageshow', 'orientationchange'])
      t.addEventListener(e, size, { passive: true })
document.addEventListener('visibilitychange', size)
const form = el('insulationGlassForm')
function download(name, data) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([data], { type: 'text/plain;charset=utf-8' }))
  link.download = name + '.txt'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
const start=el('open'), group=el('iso-ingang'), downloads=el('iso-downloads')
const status=el('iso-melding'), abort=el('iso-annuleer'), retry=el('iso-opnieuw')
let showing=false, leaving=false, restoreFocus=false, token=0, slow, limit
const key='nl.iso.form.1'
let restoreScroll='auto'
function manualScroll(){
  restoreScroll=history.state?.isoScroll||history.scrollRestoration
  history.scrollRestoration='manual'
  document.documentElement.dataset.isoRoute='open'
}
function releaseScroll(){
  if(win.open)return
  history.scrollRestoration=restoreScroll
  delete document.documentElement.dataset.isoRoute
}
const controls=Array.from(form.querySelectorAll('input,select')).filter(c=>c.id||c.name)
const id=c=>c.type==='radio'?c.name+':'+c.value:c.id
const check=c=>['checkbox','radio'].includes(c.type)
const current=c=>check(c)?c.checked:c.value
const defaults=new Map(controls.map(c=>[c,current(c)]))
// Bewaar uitsluitend de door KR4 geleverde maatregels bij de actieve invoer.
// Zo hoeft een download na verversen de planner niet te laden.
let dimensions=null
function areaKey(input){
  const mode=form.elements.areaMode.value
  return JSON.stringify([input.scenario,input.netAreaM2,mode,
    ...(mode==='dimensions'?[el('areaLengthM').value,el('areaWidthM').value]:[])])
}
function measurementNotes(input){
  const signature=areaKey(input)
  if(showing){
    const text=app.notes(input)
    dimensions=text?{signature,text}:null
  }
  if(dimensions?.signature!==signature)dimensions=null
  remember()
  return dimensions?.text||''
}
function remember(){
  try{
    const values=Object.fromEntries(controls.map(c=>[id(c),current(c)]))
    sessionStorage.setItem(key,JSON.stringify({values,dirty,dimensions}))
  }catch{}
}
let restoredValues
function assign(control,value){
  if(check(control))control.checked=value
  else control.value=value
}
function restore(){
  try{
    const data=JSON.parse(sessionStorage.getItem(key))
    if(!data||typeof data.dirty!=='boolean'||!data.values)return
    const values=data.values
    if(!controls.every(c=>typeof values[id(c)]===typeof current(c)&&
      (c.tagName!=='SELECT'||[...c.options].some(o=>o.value===values[id(c)]))))return
    for(const name of new Set(controls.filter(c=>c.type==='radio').map(c=>c.name))){
      if(controls.filter(c=>c.name===name&&values[id(c)]).length!==1)return
    }
    for(const c of controls){
      const value=values[id(c)]
      if(current(c)===value)continue
      assign(c,value)
      if(c.type!=='radio'||c.checked)c.dispatchEvent(new Event('change',{bubbles:true}))
    }
    // De controles hierboven zetten de afhankelijke groepen en datums goed.
    // Laat rekenstand.js de oorspronkelijke waarden van de opties vastleggen.
    const extra=window.KRT_UX_CONFIG?.advanced?.fields||[]
    for(const c of controls){
      if(extra.includes(c.id)||c.closest('details'))assign(c,defaults.get(c))
    }
    restoredValues=values
    dirty=data.dirty
    if(typeof data.dimensions?.signature==='string'&&typeof data.dimensions.text==='string')
      dimensions=data.dimensions
  }catch{}
}
function update(event){
  if(!event.isTrusted||!event.target.matches('input,select'))return
  const field=event.target
  if(['areaMode','scenario'].includes(field.name)||
     ['areaLengthM','areaWidthM','netAreaM2'].includes(field.id))dimensions=null
  dirty=true
  downloads.hidden=true
  el('calcDown').disabled=el('quoteDown').disabled=true
  remember()
}
form.addEventListener('input',update)
form.addEventListener('change',update)
const anchor=document.createComment('3D')
group.before(anchor)
function position(){
  if(win.open||el('expertResult').contains(group))return
  const banner=el('krt-consent-banner')?.getBoundingClientRect()
  const limit=banner?.height?banner.top:innerHeight
  const main=el('main')
  const compact=limit<370
  const label=compact?'Mijn huis in 3D →':'Mijn huis isoleren in 3D →'
  if(start.textContent!==label)start.textContent=label
  if(compact){
    const header=el('rond')
    if(header && header.getBoundingClientRect().height+start.offsetHeight+24>limit){
      if(header.previousElementSibling!==group)header.before(group)
    }else if(main.firstElementChild!==group)main.prepend(group)
  }else if(anchor.nextSibling!==group)anchor.after(group)
}
function reveal(){
  if(win.open)return
  const b=start.getBoundingClientRect()
  const banner=el('krt-consent-banner')?.getBoundingClientRect()
  const edge=banner?.height?Math.min(innerHeight,banner.top):innerHeight
  if(b.top<0||b.bottom>edge-5)window.scrollBy({top:b.top-Math.max(4,Math.min(edge-b.height-12,edge*.36)),behavior:'instant'})
}
function returnFocus(){
  start.focus({preventScroll:true})
  reveal()
}
start.addEventListener('focus',()=>{if(start.matches(':focus-visible'))reveal()})
function clear(){
  clearTimeout(slow)
  clearTimeout(limit)
  token++
  opening=false
}
function failed(n){
  if(n!==token||!opening)return
  clear()
  host.hidden=true
  status.hidden=false
  el('iso-bericht').textContent='Het huis kon niet laden. Je kunt opnieuw proberen of verder rekenen.'
  retry.hidden=false
  retry.focus({preventScroll:true})
}
async function open(fromHistory=false){
  if(opening||showing||leaving)return
  restoreFocus=false
  if(!win.open){
    manualScroll()
    if(!fromHistory)try{history.pushState({...history.state,isoHuis:true,isoScroll:restoreScroll},'',location.href)}catch{}
    win.showModal()
  }
  size()
  opening=true
  const n=++token
  status.hidden=false
  host.hidden=true
  retry.hidden=true
  el('iso-bericht').textContent='Huis laden…'
  abort.focus({preventScroll:true})
  slow=setTimeout(()=>{if(n===token){
    el('iso-bericht').textContent='Het laden duurt langer. Je kunt wachten of opnieuw proberen.'
    retry.hidden=false
  }},3500)
  limit=setTimeout(()=>failed(n),15000)
  try{
    if(!app){
      const mod=await import('./studio-c245d8beb78b6c.js?try='+serial++)
      if(n!==token)return
      const temp=document.createElement('div')
      const next=await mod.mount(temp.attachShadow({mode:'open'}),win)
      if(n!==token)return
      host.replaceWith(temp)
      host=temp
      if(n!==token)return
      app=next
    }
    clearTimeout(slow)
    clearTimeout(limit)
    status.hidden=true
    host.hidden=false
    app.open(dirty)
    showing=true
    opening=false
    dirty=false
    remember()
  }catch{failed(n)}
}
function close(){
  if(!win.open)return
  if(showing)app.close()
  else{restoreFocus=true;clear();win.close()}
}
start.onclick=()=>open()
abort.onclick=close
retry.onclick=()=>{clear();open(true)}
win.oncancel=e=>{e.preventDefault();close()}
win.onclose=()=>{
  if(win.open)return
  clear()
  showing=false
  if(history.state?.isoHuis){leaving=true;history.back()}
  if(restoreFocus||[document.body,start,win,host].includes(document.activeElement))returnFocus()
  alignAfterClose()
}
// Bij Terug kan de browser na de focus de vorige scrollpositie herstellen.
function alignAfterClose(){
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(win.open)return
    if(!leaving)releaseScroll()
    const target=document.activeElement
    if(target===el('expertResult')){
      target.scrollIntoView({block:'start',behavior:'instant'})
      reveal()
    }else if(target===start||(restoreFocus&&target===document.body))returnFocus()
    else if(['subsidie','offerte-aanvraag','insulationGlassForm'].includes(target?.id))
      target.scrollIntoView({block:'start',behavior:'instant'})
  }))
}
window.addEventListener('popstate',e=>{
  const wasLeaving=leaving
  leaving=false
  if(e.state?.isoHuis)open(true)
  else if(win.open)close()
  else if(wasLeaving)alignAfterClose()
})
document.addEventListener('plan-ready',()=>{
  el('primaryResult').after(group)
  downloads.hidden=false
  requestAnimationFrame(()=>{
    if(!win.open&&(!showing||document.activeElement===el('expertResult'))){
      if(innerWidth<=900)el('expertResult').scrollIntoView({block:'start',behavior:'instant'})
      reveal()
    }
  })
})
// Eerst de bestaande veldafhankelijkheden herstellen op document, vóór
// de gebruiksregistratie op window. Pas daarna zijn de standknoppen klaar.
document.addEventListener('DOMContentLoaded',restore,{once:true})
window.addEventListener('DOMContentLoaded',()=>{
  // Nu ook de eigen waarden terug die door een preset kunnen zijn vervangen.
  if(restoredValues){
    for(const c of controls)assign(c,restoredValues[id(c)])
    restoredValues=null
  }
  if(controls.some(c=>defaults.get(c)!==current(c)&&c.closest('.rs-folded,.krt-advanced,[data-krt-advanced-field]')))
    document.querySelector('#rekenstand .rs-switch button:nth-child(2)[aria-pressed=false]')?.click()
  group.hidden=false
  position()
  const observer=new ResizeObserver(position)
  if(el('krt-consent-banner'))observer.observe(el('krt-consent-banner'))
  observer.observe(start)
  window.addEventListener('resize',position)
  window.addEventListener('load',position,{once:true})
  if(history.state?.isoHuis)open(true)
})
document.addEventListener('plan-ready', (e) => {
  const { input: i, result: r } = e.detail
  const f = (n) => n?.toLocaleString('nl-NL', { maximumFractionDigits: 8 })
  const label = { roof: 'Dak', floor: 'Vloer', facade: 'Gevel', cavity: 'Spouw', glazing: 'Glas' }[
    i.scenario
  ]
  const info =
    i.scenario === 'glazing'
      ? 'Glas Ug ' +
        f(i.currentUValue) +
        ' → ' +
        f(i.newGlassUValue) +
        ' W/m²K · ' +
        (i.hasNewFrames ? 'met' : 'zonder') +
        ' nieuwe kozijnen'
      : i.materialName + ' · ' + f(r.thicknessMm) + ' mm · materiaal-Rd ' + f(r.addedRd) + ' m²K/W'
  const summary = [
    label + ' · ' + info,
    'Netto ' +
      f(i.netAreaM2) +
      ' m² · reserve ' +
      f(i.reservePercent) +
      '% · bestellen ' +
      f(r.purchaseAreaM2) +
      ' m² vóór verpakking',
    'Subsidieoppervlak ' + (i.assessSubsidy ? f(i.subsidyAreaM2) + ' m² ingevoerd' : 'nog controleren'),
    measurementNotes(i),
    r.modelVersion +
      ' · ' +
      r.policyVersion +
      ' · lokale indicatie, geen aanvraag of uitvoeringsadvies',
  ]
    .filter(Boolean)
    .join('\n')
  el('summary').textContent = summary
  el('quoteDown').disabled = el('calcDown').disabled = false
  el('quoteDown').onclick = () => download('Offertevoorbereiding', summary)
  el('calcDown').onclick = () =>
    download('Isolatieberekening', summary + '\n\n' + [
      el('primaryResultLabel').textContent.trim() + ' · ' + el('primaryResult').textContent.trim(),
      el('primaryResultNote').textContent.trim(),
      ...['techniqueResult', 'materialResult', 'financialResult', 'contextResult'].map(id => {
        const rows = Array.from(el(id).querySelectorAll('dt'), term =>
          term.textContent.trim() + ' · ' + term.nextElementSibling.textContent.trim())
        return [el(id + 'Title').textContent.trim(), ...rows].join('\n')
      })
    ].filter(Boolean).join('\n\n'))
})
