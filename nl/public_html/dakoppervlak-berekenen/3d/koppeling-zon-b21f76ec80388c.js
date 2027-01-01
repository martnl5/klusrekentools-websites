(()=>{
 'use strict'
 const solar=!!document.getElementById('oppervlak')
 const block=document.getElementById('dakStart'),start=block.querySelector('.openDak')
 const msg=block.querySelector('[role=status]'),result=document.getElementById(solar?'resultPanel':'uitkomst')
 const banner=document.getElementById('krt-consent-banner'),home=document.createComment('3D')
 const form=document.getElementById('rekensom')
 if(!result||(!solar&&!form))return
 const inputs=[...document.querySelectorAll(solar?'.igx-form input,.igx-form select':'#rekensom input,#rekensom select')].filter(e=>e.id)
 const touched=new Set()
 const values=()=>Object.fromEntries(inputs.map(e=>[e.id,['checkbox','radio'].includes(e.type)?e.checked:e.value]))
 const track=e=>{if(inputs.includes(e.target))touched.add(e.target.id)}
 document.addEventListener('input',track)
 document.addEventListener('change',track)
 block.insertBefore(document.getElementById('dakUitleg'),msg)
 block.before(home)
 function place(){
  if(!result.hidden&&getComputedStyle(result).display!=='none'){
   if(!result.contains(block)){
    if(solar){
     result.querySelector('#planStart').append(block)
     requestAnimationFrame(()=>{if(!open&&result.contains(block))result.scrollIntoView({block:'start',behavior:'instant'})})
    }
    else{touched.add('daktype');document.getElementById('hoofd').after(block)}
   }
  }else if(result.contains(block))home.after(block)
 }
 new MutationObserver(place).observe(result,{attributes:true,attributeFilter:['hidden','style','class']})
 place()
 function space(){
  const rect=banner?.getBoundingClientRect()
  const edge=rect?.height?Math.max(0,innerHeight-rect.top+5):0
  start.style.scrollMarginBottom=edge+'px'
  return innerHeight-edge
 }
 function reveal(){
  const bottom=space(),r=start.getBoundingClientRect()
  if(r.top<0||r.bottom>bottom)window.scrollBy({top:r.top-Math.max(2,(bottom-r.height)/2),behavior:'instant'})
 }
 if(banner)new ResizeObserver(space).observe(banner)
 window.addEventListener('resize',space)
 start.addEventListener('focus',()=>{if(start.matches(':focus-visible'))reveal()})
 block.hidden=false
 space()
 let open=false
 // De dakvelden zitten in het bestaande uitklapvak. Laat de rekenhulp
 // zelf de uitleg bij Simpel bepalen, ook na een bewuste keuze voor Simpel.
 const [simple,advanced]=document.querySelectorAll('#rekenstand .rs-switch button')
 const details=solar?null:form.querySelector('#kop').closest('details')
 const hasExtras=()=>!!details&&[...details.querySelectorAll('input')].some(el=>el.value!==el.defaultValue)
 function roofMode(saved,hadExtras=false){
  if(!details)return
  const custom=hasExtras()
  if(!custom&&!saved&&!hadExtras)return
  // Ook als de laatste afwijking vervalt, moet Simpel de uitleg vernieuwen.
  const keepSimple=saved===false||(!custom&&saved!==true&&simple?.getAttribute('aria-pressed')==='true')
  advanced?.click()
  if(keepSimple&&simple&&!simple.disabled)simple.click()
  else details.open=true
 }
 function consume(restore=false){
  if(open||!history.state?.dakNL)return
  const {dakNL,...rest}=history.state
  history.replaceState(rest,'')
  if(!restore||dakNL.page!==location.pathname)return
  // Eerst de afhankelijke velden actualiseren. De keuze 'Bekende maat' wist zelf het vorige getal.
  for(const el of inputs){
   const v=dakNL.fields?.[el.id]
   if(el.tagName==='SELECT'&&typeof v==='string'&&el.value!==v){
    el.value=v
    el.dispatchEvent(new Event('change',{bubbles:true}))
   }
   if(['checkbox','radio'].includes(el.type)&&typeof v==='boolean'&&el.checked!==v){
    el.checked=v
    el.dispatchEvent(new Event('change',{bubbles:true}))
   }
  }
  for(const el of inputs){
   const v=dakNL.fields?.[el.id]
   if(typeof v==='string')el.value=v
  }
  roofMode(dakNL.advanced)
  touched.clear()
  for(const id of dakNL.touched||[])touched.add(id)
 }
 // rekenstand.js staat als eerder defer-script op beide pagina's en
 // registreert op window. Herstel synchroon ná het vastleggen van de basis.
 window.addEventListener('DOMContentLoaded',()=>consume(true),{once:true})
 window.addEventListener('popstate',()=>consume())
 window.addEventListener('beforeunload',event=>{
  if(window.dakUnsaved&&!open){event.preventDefault();event.returnValue=true}
 })
 start.addEventListener('click',()=>{
  if(open)return
  open=true
  msg.textContent=''
  const dialog=document.createElement('dialog'), frame=document.createElement('iframe')
  const wait=document.createElement('div'),back=document.createElement('button')
  const y=scrollY,style=document.documentElement.style,scroll=style.scrollBehavior
  const hadExtras=hasExtras()
  let closed=false,marked=false,ready=false,timeout,poll
  function mark(){
   try{
    history.pushState({...history.state,dakNL:{page:location.pathname,fields:values(),advanced:advanced?.getAttribute('aria-pressed')==='true',touched:[...touched]}},'')
    marked=true
   }catch{}
  }
  function stop(){
   if(closed)return
   if(ready)frame.contentWindow.terug()
   else finish()
  }
  function pop(){
   marked=false
   stop()
   if(!closed)mark()
  }
  function finish(action){
   if(closed)return
   closed=true
   clearTimeout(timeout);clearInterval(poll)
   window.removeEventListener('popstate',pop)
   delete window.dakHost
   frame.onload=frame.onerror=null
   // KR14 heeft de bevestigde maten nu ingevuld. Toon ze vóór het sluiten.
   if(action==='apply')roofMode(undefined,hadExtras)
   dialog.close();dialog.remove()
   if(!action||action==='close')start.focus({preventScroll:true})
   style.scrollBehavior='auto'
   function restore(){
    open=false
    style.scrollBehavior=scroll
    if(action==='apply'){
     if(!solar){form.requestSubmit();return}
     result.style.display='none'
     const el=document.getElementById('oppervlak')
     el.focus({preventScroll:true});el.scrollIntoView({block:'center',behavior:'instant'})
     return
    }
    const button=document.querySelector(solar?'[data-bobex-open]':'.ko-action button')
    if(action==='offer'&&button&&!button.hidden){
      button.focus({preventScroll:true})
      button.scrollIntoView({block:'center',behavior:'instant'})
      button.click()
      return
    }
    if(action==='offer')msg.textContent='De offertekeuze is nu niet beschikbaar.'
    window.scrollTo({top:y,behavior:'instant'})
    start.focus({preventScroll:true});reveal()
   }
   if(marked&&history.state?.dakNL){
    function done(){clearTimeout(timer);window.removeEventListener('popstate',done);requestAnimationFrame(restore)}
    const timer=setTimeout(done,900)
    window.addEventListener('popstate',done)
    history.back()
   }else restore()
  }
  function fail(){
   if(closed||ready)return
   msg.textContent='Je dak kon niet laden. Je invoer blijft staan. Probeer opnieuw of gebruik de rekenhulp.'
   finish()
  }
  dialog.id='dakVenster';dialog.setAttribute('aria-label','Dakplanner')
  frame.title='Dakplanner'
  frame.src=solar?'/dakoppervlak-berekenen/3d/zon-KR15-9679f4b67684d1.html':'/dakoppervlak-berekenen/3d/dak-KR14-ad5c96b5eedd.html'
  frame.onload=()=>{
   if(closed)return
   try{
    const doc=frame.contentDocument
    if(!doc.querySelector('link[rel=stylesheet]')?.sheet?.cssRules?.length)return fail()
    const check=()=>{
     if(closed||!doc.querySelector('main header button')||!frame.contentWindow.terug)return
     ready=true;clearTimeout(timeout);clearInterval(poll);wait.hidden=true
     doc.querySelector('main header button').focus({preventScroll:true})
    }
    clearTimeout(timeout);timeout=setTimeout(fail,2800)
    poll=setInterval(check,35);check()
   }catch{fail()}
  }
  frame.onerror=fail
  wait.textContent='Je dak wordt geladen…'
  back.type='button';back.textContent='Terug naar rekenhulp';back.onclick=stop
  wait.append(back)
  dialog.oncancel=e=>{e.preventDefault();stop()}
  window.dakHost={touched:[...touched],close:finish}
  document.body.append(dialog)
  dialog.append(wait,frame);dialog.showModal();back.focus({preventScroll:true})
  timeout=setTimeout(fail,15000)
  mark()
  window.addEventListener('popstate',pop)
 })
})()
