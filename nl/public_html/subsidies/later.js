const box=document.querySelector('#subcheck')
document.addEventListener('plan-ready',e=>box.lastPlan=e.detail)
const observer=new IntersectionObserver(events=>{
 if(events.some(e=>e.isIntersecting)){
 observer.disconnect()
 import('./app.js?v=nl2812r2').catch(()=>box.innerHTML='<a href="/subsidies/">Open de losse subsidiecheck</a>')
 }
},{rootMargin:'650px'})
observer.observe(box)
// Alleen een werkelijk zichtbaar formulier na een bewuste opening, nooit een aanvraag.
const keuze=document.getElementById('offerte-aanvraag')
if(keuze){
 const dienst=box.dataset.mode==='heat'?'warmtepomp':'isolatie'
 let klaar=false, viaPlanner=false
 const sleutel='krt-offerteklik-'+dienst
 if(location.hash==='#offerte-aanvraag'&&window.KlusConsent?.getState()==='granted'){
 try{
 const leeftijd=Date.now()-Number(localStorage.getItem(sleutel))
 localStorage.removeItem(sleutel)
 viaPlanner=leeftijd>=0&&leeftijd<=30000
 }catch{}
 }
 box.addEventListener('offertekeuze',e=>{if(e.detail===dienst)viaPlanner=true})
 const bereikt=new IntersectionObserver(entries=>{
 if(klaar||!entries.some(e=>e.isIntersecting&&e.target.isConnected)||window.KlusConsent?.getState()!=='granted')return
 klaar=true
 bereikt.disconnect()
 const data={calculator_id:box.dataset.mode,lead_type:dienst,lead_partner:'slimster'}
 if(location.hostname==='klusrekentools.nl')window.gtag?.('event','subsidie_formulier_bereikt',data)
 else (window.subsidieTest??=[]).push({event:'subsidie_formulier_bereikt',...data})
 })
 keuze.addEventListener('click',e=>{
 if(klaar||!e.isTrusted||!e.target.closest('button')||e.target.closest('form')||!viaPlanner||window.KlusConsent?.getState()!=='granted')return
 const watch=new MutationObserver(find)
 function find(){const form=keuze.querySelector('form');if(form){bereikt.observe(form);watch.disconnect()}}
 watch.observe(keuze,{subtree:true,childList:true});find()
 setTimeout(()=>watch.disconnect(),30000)
 },true)
}
