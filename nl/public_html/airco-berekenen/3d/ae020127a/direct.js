if(window.parent!==window&&window.parent.airStart){
 const l=document.createElement('link'),s=document.createElement('script')
 l.rel='stylesheet'; l.href='/airco-berekenen/3d/index-CiwIepBR.css';l.integrity='sha384-CB7jFc+CNQZNaR3FzCWGWCsg12t1NIwwFSBl1AWnmD5jzbOO7nikLxe1m7lQXxNr'
 s.type='module';s.src='/airco-berekenen/3d/index-nl3012a2.js';s.integrity='sha384-/BdQZVkRjQNNhqVJqF+g1bLq+TG9rC7DrSRCG6+BFxhxIsdI+DUTr8COw39H6Eh7'
 document.head.append(l,s)
}else{import('./kamer.js').catch(()=>document.getElementById('airco-terug').hidden=false)}
