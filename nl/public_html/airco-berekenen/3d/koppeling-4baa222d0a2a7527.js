(() => {
  'use strict'
  const form=document.querySelector('#airco')
  const start=document.querySelector('#airco3d .start3')
  const msg=document.querySelector('#aircoBericht')
  const summary=document.getElementById('aircoSamenvatting')
  function forgetReport(){
    note.textContent=''
    summary.hidden=true
    summary.open=false
    summary.querySelector('pre').textContent=''
  }
  const fields='l b h roomType load sun people extra seer hours price'.split(' ').map(id=>document.getElementById(id))
  if(!form || !start || fields.some(e=>!e))return
  const values=()=>Object.fromEntries(fields.map(e=>[e.id,e.value]))
  const changed=()=>fields.slice(0,3).some(e=>e.value!==e.defaultValue)
  let edited=false, last='', snapshot=null, active=false
  const hint=()=>{
    document.getElementById('eigen3').textContent=fields.some(e=>!e.value)
      ? 'Lege velden krijgen een voorbeeldwaarde in 3D.'
      : edited||changed()?'Je kamer opent met je eigen maten.':'Probeer het voorbeeld of vul eerst je maten in.'
  }
  form.addEventListener('input',e=>{
    if(!summary.hidden&&fields.includes(e.target))forgetReport()
    if(fields.slice(0,3).includes(e.target))edited=true
    hint()
  })
  hint()
  const copy=document.getElementById('kopieerPlan')
  const note=document.getElementById('kopieStatus')
  const plan=summary.querySelector('pre')
  copy.addEventListener('click',async()=>{
    const text=plan.textContent
    if(!text)return
    try{
      await navigator.clipboard.writeText(text)
      if(plan.textContent===text)note.textContent='Je aircoplan is gekopieerd.'
    }catch{
      if(plan.textContent!==text||!summary.open)return
      note.textContent='De tekst is geselecteerd. Kies Kopiëren of druk op Ctrl+C of ⌘C.'
      plan.focus({preventScroll:true})
      const selection=getSelection(), range=document.createRange()
      range.selectNodeContents(plan)
      selection.removeAllRanges()
      selection.addRange(range)
      note.scrollIntoView({block:'center',behavior:'instant'})
    }
  })
  // Een teruggekeerde of vernieuwde pagina is de rekenhulp, zonder actief venster.
  function resetEntry(restore=false){
    if(active||!history.state?.aircoNL)return
    const {aircoNL,aircoInput,...rest}=history.state
    if(restore&&aircoInput&&fields.every(e=>typeof aircoInput[e.id]==='string')){
      for(const field of fields)field.value=aircoInput[field.id]
      hint()
    }
    try{history.replaceState(rest,'')}catch{}
  }
  resetEntry(true)
  window.addEventListener('popstate',()=>resetEntry())
  // Laat de cookiekeuze zelf intact. Reserveer de werkelijke hoogte bij scrollen.
  const banner=document.getElementById('krt-consent-banner')
  function space(){
    const area=banner?.getBoundingClientRect()
    const bottom=area?.height?Math.max(0,innerHeight-area.top+5):0
    start.style.scrollMarginBottom=bottom+'px'
    return innerHeight-bottom
  }
  function showButton(){
    const edge=space(), box=start.getBoundingClientRect()
    if(box.bottom>edge||box.top<0){
      const offset=Math.max(2,(edge-box.height)/2)
      window.scrollBy({top:box.top-offset,behavior:'instant'})
    }
  }
  if(banner)new ResizeObserver(space).observe(banner)
  window.addEventListener('resize',space)
  window.addEventListener('load',space)
  start.addEventListener('focus',()=>{
    if(!start.matches(':focus-visible'))return
    if(banner?.getBoundingClientRect().height){
      space()
      start.scrollIntoView({block:'center',behavior:'instant'})
    }
    showButton()
  })
  space()
  start.addEventListener('click',()=>{
    if(active)return
    msg.textContent=''
    if(fields.some(e=>e.validity.badInput || (e.value!=='' && (!e.validity.valid || +e.value<0 || (['l','b','h','seer'].includes(e.id)&&!+e.value))))){
      form.requestSubmit()
      return
    }
    const input=values(), previous=last===JSON.stringify(input)?snapshot:null
    const scrollStyle=document.documentElement.style.scrollBehavior
    const y=scrollY, overflow=document.documentElement.style.overflow
    const dlg=document.createElement('dialog'), frame=document.createElement('iframe')
    dlg.id='aircoVenster'
    dlg.setAttribute('aria-label','Aircoplanner')
    const wait=document.createElement('div')
    const cancel=document.createElement('button')
    wait.textContent='Je kamer wordt geladen…'
    cancel.textContent='Terug naar rekenhulp'
    cancel.type='button'
    wait.append(cancel)
    frame.title='Aircoplanner'
    frame.src='/airco-berekenen/3d/'
    let gone=false, ready=false, pushed=false, timer, check
    active=true
    function terug(){
      if(gone)return
      if(ready)frame.contentWindow.airClose()
      else finish()
    }
    function onBack(){
      pushed=false
      terug()
      if(!gone)mark()
    }
    function mark(){
      try{history.pushState({...history.state,aircoNL:true,aircoInput:input},'');pushed=true}catch{}
    }
    function finish(saved,report,apply){
      if(gone)return
      gone=true
      clearTimeout(timer);clearInterval(check)
      window.removeEventListener('popstate',onBack)
      delete window.airStart
      frame.onload=null
      dlg.close();dlg.remove()
      document.documentElement.style.overflow=overflow
      if(saved){
        if(!summary.hidden&&!report&&JSON.stringify(snapshot)!==JSON.stringify(saved))forgetReport()
        snapshot=structuredClone(saved)
        last=JSON.stringify(input)
      }
      let target=start
      if(apply){
        for(const e of fields)e.value=apply[e.id]
        for(const e of fields)e.dispatchEvent(new Event('input',{bubbles:true}))
        form.requestSubmit()
        last=JSON.stringify(values())
        target=document.getElementById('result')
        target.tabIndex=-1
      }
      if(report){
        const offer=document.querySelector('#offerte-aanvraag [data-offerte-open]')
        summary.open=false
        note.textContent=''
        summary.hidden=false
        summary.querySelector('pre').textContent=report
        if(offer.getAttribute('aria-expanded')!=='true')offer.click()
        target=summary.querySelector('summary')
      }
      function focus(){
        if(document.querySelector('#aircoVenster'))return
        target.focus({preventScroll:true})
        if(target===start){window.scrollTo({top:y,behavior:'instant'});showButton()}
        else target.scrollIntoView({block:'center',behavior:'instant'})
      }
      function restore(){
        document.documentElement.style.scrollBehavior=scrollStyle
        active=false
        focus()
      }
      if(pushed&&history.state?.aircoNL){
        document.documentElement.style.scrollBehavior='auto'
        focus()
        const onReturn=()=>{
          clearTimeout(fallback)
          window.removeEventListener('popstate',onReturn)
          requestAnimationFrame(restore)
        }
        const fallback=setTimeout(onReturn,800)
        window.addEventListener('popstate',onReturn)
        history.back()
      }else restore()
    }
    function fail(){
      if(gone||ready)return
      finish()
      msg.textContent='De kamer kon niet laden. Je invoer blijft staan. Probeer opnieuw of gebruik de rekenhulp.'
    }
    window.airStart={offerMode:'website',input,previous,edited:edited||changed(),done:finish}
    dlg.oncancel=e=>{e.preventDefault();terug()}
    cancel.onclick=terug
    dlg.addEventListener('keydown',e=>{if(!ready&&e.key==='Escape'){e.preventDefault();terug()}})
    frame.onload=()=>{
      if(gone)return
      try{
        const doc=frame.contentDocument
        if(!doc?.querySelector('link[rel=stylesheet]')?.sheet?.cssRules?.length)return fail()
        const geladen=()=>{
          if(gone||!frame.contentWindow.airClose)return
          ready=true
          clearTimeout(timer);clearInterval(check)
          wait.hidden=true
          const back=doc.querySelector('button[aria-label=Rekenhulp],#root button')
          back?.focus({preventScroll:true})
        }
        // De module is na het load-event uitgevoerd of kon niet laden.
        // Laat de eerste render nog afmaken bij trage apparaten.
        clearTimeout(timer)
        timer=setTimeout(fail,2500)
        check=setInterval(geladen,35)
        geladen()
      }catch{fail()}
    }
    frame.onerror=fail
    timer=setTimeout(fail,15000)
    document.body.append(dlg)
    wait.className='aircoWacht'
    dlg.append(wait,frame)
    dlg.showModal()
    cancel.focus({preventScroll:true})
    document.documentElement.style.overflow='hidden'
    mark()
    window.addEventListener('popstate',onBack)
  })
  document.getElementById('airco3d').hidden=false
})()
