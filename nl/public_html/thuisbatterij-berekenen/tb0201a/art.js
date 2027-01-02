const paths={
 menu:'M3 5h18M3 12h18M3 19h18', table:'M4 3h16v18H4zM4 9h16M4 15h16M11 9v12',
 undo:'M9 5l-6 6 6 6M4 11h11a5 5 0 010 10h-3',help:'M22 12a10 10 0 11-20 0 10 10 0 1120 0M9 9a3 3 0 116 0c0 3-3 2-3 5m0 3h.1',
 pause:'M8 5v14M16 5v14',play:'M6 4l13 8-13 8z', full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 bolt:'M14 2L5 14h6l-1 8 9-13h-6z',left:'M10 5l-6 7 6 7M4 12h16',right:'M14 5l6 7-6 7m6-7H4',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',pencil:'M3 21l1-5L17 3l4 4L8 20zM14 6l4 4',
 reset:'M4 10a8 8 0 118 10 8 8 0 01-7-4M4 4v6h6',tune:'M3 7h3m6 0h9M3 17h9m6 0h3M12 7a3 3 0 11-6 0 3 3 0 116 0M18 17a3 3 0 11-6 0 3 3 0 116 0',
 cube:'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',file:'M5 2h10l4 4v16H5zM14 2v5h5M9 12h6M9 16h4',close:'M5 5l14 14M19 5L5 19'}
export const icon=k=>'<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='pause'?4:1.8)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
const art={
 day:'<circle cx="24" cy="24" r="13" fill="#ffb626"/><circle cx="20" cy="20" r="8" fill="#ffcb42"/>'+Array.from({length:8},(_,i)=>'<path transform="rotate('+45*i+' 24 24)" stroke="#ef9b24" stroke-linecap="round" stroke-width="3" d="M24 3v5"/>').join(''),
 evening:'<circle cx="24" cy="28" r="16" fill="#ff9047"/><path fill="#ffcd55" d="M9 27a15 15 0 0130 0"/><path fill="#398678" d="M1 22l13 5 16 4 17-11v16H1Z"/><path fill="#184e48" d="M3 31l22 4 22-4v8H3Z"/>',
 night:'<path fill="#26455e" d="M28 4A20 20 0 1044 31 16 16 0 0128 4"/><path fill="#f3b539" d="M37 4l2 7 6 2-6 2-2 7-2-7-6-2 6-2zM20 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>',
 house:'<path fill="#ca9363" d="M8 22l13-14 21 9v20l-19 7-15-5z"/><path fill="#ffe4ab" d="M8 22L20 9l8 13v20L8 39Z"/><path fill="#c65b31" d="M3 23L18 5l18 3 10 15-18 2-9-15L7 25Z"/><path fill="#285950" d="M12 25h8v15l-8-1zM31 28l7-1v6l-7 1Z"/>',
 panel:'<path d="M24 27v12m-9 0h18" stroke="#718784" stroke-width="4"/><path d="M9 6h30l7 26H2z" fill="#315773" stroke="#87a6b0" stroke-width="2"/><path d="M18 6l-3 26M30 6l3 26M6 14h36M4 23h40" stroke="#baced5" fill="none"/>',
 battery:'<ellipse fill="#d2ded3" cx="25" cy="41" rx="20" ry="3"/><path fill="#bed1c5" d="M8 9l10-6 22 3v32l-9 5-23-4z"/><path fill="#fff" d="M8 9l10-6 22 3-9 6z"/><path fill="#8bbba4" d="M31 12l9-6v32l-9 5z"/><path fill="#166653" d="M11 13l17 2v22l-17-2z"/><path fill="#ffd45c" d="M22 16l-8 10h5l-2 7 9-10h-5z"/>'}
export function decorate(root=document){
 for(let e of root.querySelectorAll('[data-ico]'))e.insertAdjacentHTML('afterbegin',icon(e.dataset.ico))
 for(let e of root.querySelectorAll('[data-art]'))e.innerHTML='<svg aria-hidden="true" viewBox="0 0 48 48">'+art[e.dataset.art]+'</svg>'
}