
const host=document.getElementById('tb-app'),root=host.attachShadow({mode:'open'})
root.append(document.getElementById('tb-template').content.cloneNode(true))
const body=root.getElementById('tb-body')
root.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]')
 if(a?.hash==='#offerte-aanvraag'){e.preventDefault();root.getElementById('offer').click();return}
 if(a){const dest=root.getElementById(a.hash.slice(1));if(dest){e.preventDefault();dest.scrollIntoView({block:'start'})}}
})
await import('./app.js')
const old=document.getElementById('main')
for(const link of document.querySelectorAll('#header-offertes,[data-kosten-knop],[data-offerte-shortcut],[data-bobex-open]')){
 link.addEventListener('click',event=>{
  if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
  event.preventDefault()
  event.stopImmediatePropagation()
  root.getElementById('offer').click()
 },true)
}
const more=document.getElementById('tb-extra')
for(const section of old.querySelectorAll('section.calc-content,section.igx-faq-section'))more.append(section)
const links=document.querySelector('#rond nav')
if(links)document.getElementById('tb-nav').append(links)
document.body.classList.add('tb-active')
host.hidden=false
const sync=()=>{
 document.body.classList.toggle('tb-lock',!!root.querySelector('dialog[open],.visual.big'))
}
new MutationObserver(sync).observe(body,{subtree:true,attributes:true,attributeFilter:['open','class']})
function hash(){
 const h=location.hash.slice(1)
 if(h==='rekenstand'||h==='main'||h==='offerte-aanvraag'){
 const t=h==='offerte-aanvraag'?'offer':h==='main'?'boven':'invoer'
 if(h==='rekenstand'&&!body.classList.contains('simple'))root.getElementById('plain').click()
 root.getElementById(t).scrollIntoView()
 }else if(h&&more.contains(document.getElementById(h))){more.open=true;document.getElementById(h).scrollIntoView()}
}
addEventListener('hashchange',hash)
if(location.hash)hash()
