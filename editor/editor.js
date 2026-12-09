/* SSA HVAC map editor - runs on top of an unmodified live map page (loaded by map.html). */
(function(){
if(window.__ssaEditor)return;window.__ssaEditor=1;
var Lib=window.SSAEd,doc=document;
var file=(new URLSearchParams(location.search).get('m')||'').replace(/\.html$/,'');
var F=Lib.fac(file);if(!F)return;
function qa(s){return [].slice.call(doc.querySelectorAll(s))}
function G(n){try{return (0,eval)('typeof '+n+'!=="undefined"?'+n+':undefined')}catch(e){return undefined}}
function txt(s,n){s=String(s==null?'':s).replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n-1)+'\u2026':s}
function norm(r){r=String(r||'').toLowerCase();
 if(/^(red|unk|r|unid)$/.test(r))return 'unidentified';
 if(/^(orange|guess|y|approx)$/.test(r))return 'unconfirmed';
 if(/^(green|ok|g|snapped)$/.test(r))return 'confirmed';
 return 'other'}
function cls(el,list){for(var i=0;i<list.length;i++)if(el.classList.contains(list[i]))return list[i];return ''}
/* ---- per-map adapters: where the markers are, what they are called, how "unidentified" is encoded ---- */
function collect(){var out=[],els,i,D,m;
 function push(el,tag,raw,building,desc){out.push({el:el,tag:String(tag==null?'':tag).trim(),raw:raw,status:norm(raw),building:building||'',desc:desc||''})}
 if(F.k==='central'){qa('a.m').forEach(function(el){push(el,el.textContent,cls(el,['ok','unk']),'Central Office','')})}
 else if(F.k==='dela'){D=G('D')||[];qa('.m').forEach(function(el,i){m=D[i]||{};var sp=el.querySelector('span:not(.fpl)');
  push(el,m.tag||(sp&&sp.textContent)||('#'+(m.n||i+1)),cls(el,['green','orange','red']),'Dela Preschool (Building 4)',m.info)})}
 else if(F.k==='paragon'){D=G('D')||[];qa('.pin').forEach(function(el,i){m=D[i]||{};var sp=el.querySelector('span');
  push(el,m.label||(sp&&sp.textContent),cls(el,['ok','guess','unk','off']),'Main Building',(m.m||[]).map(function(x){return x.t+(x.n?' - '+x.n:'')}).join('; ')||(m.s==='unk'?'Not identified yet - needs a plate photo.':'Capped-off unit, not on the list.'))})}
 else if(F.k==='phoenix'){D=(G('D')||{}).markers||[];qa('.mk').forEach(function(el,i){m=D[i]||{};
  push(el,m.tag||'',m.status||cls(el,['snapped','approx','unid']),m.building||'',[m.type,m.room?'Room '+m.room:'',m.note].filter(Boolean).join(' - '))})}
 else if(F.k==='tucson-high'){D=G('U')||[];qa('.mk').forEach(function(el,i){m=D[i]||{};
  push(el,m.tag||el.title,m.st||cls(el,['g','y','r']),m.bld||'Main Building',[m.room?'Room '+m.room:'',m.why].filter(Boolean).join(' - '))})}
 else if(F.k==='elementary'){D=(G('DATA')||{}).markers||[];qa('.mk').forEach(function(el,i){m=D[i]||{};var u=(m.units||[])[0]||{};
  push(el,m.id||el.title,m.color||cls(el,['green','orange','red','gray']),u.bldg||'',(m.units||[]).map(function(x){return x&&x.tag}).filter(Boolean).join(', ')+(m.pnote?' - '+m.pnote:''))})}
 else if(F.k==='east'){qa('.m').forEach(function(el){var sp=el.querySelector(':scope>span'),b=el.querySelector('.pop b'),p=el.querySelector('.pop');
  push(el,b?b.textContent:('#'+(sp?sp.textContent:'')),cls(el,['green','orange','red']),'Tucson East',p?p.textContent.replace(b?b.textContent:'','').replace(/Possible units:.*/,'').trim():'')})}
 return out}
function isPlaceholder(t){return /\?|unknown|unid|cluster|^\s*$/i.test(t.tag)}
var S=Lib.load(F.k),items=[],byEl=new Map(),sel=null,editOn=true,filter='all',findIdx=-1;
function pct(v){var n=parseFloat(v);return isFinite(n)&&/%/.test(v)?n:NaN}
function labelOf(el){var n=el.nextElementSibling;return n&&/(^|\s)(lb|lab)(\s|$)/.test(n.className)&&!isNaN(pct(n.style.left))?n:null}
function build(){var seen={};
 collect().forEach(function(it){var x=pct(it.el.style.left),y=pct(it.el.style.top);if(isNaN(x)||isNaN(y))return;
  var base=it.tag||'(unlabeled)',k=base;seen[base]=(seen[base]||0)+1;if(seen[base]>1)k=base+'#'+seen[base];
  it.key=k;it.ox=x;it.oy=y;it.x=x;it.y=y;it.label=labelOf(it.el);it.ph=isPlaceholder(it);
  it.el.classList.add('ed-mk');byEl.set(it.el,it);items.push(it)});
 /* chips for renamed tags are separate elements placed on the same parent */
 items.forEach(function(it){var c=doc.createElement('div');c.className='ed-chip';c.hidden=true;it.el.parentNode.appendChild(c);it.chip=c;
  var e=S.units[it.key];if(e){if(e.x!=null)place(it,e.x,e.y);if(e.newTag)chip(it,e.newTag)}});
 items.forEach(classes)}
function place(it,x,y){var dx=x-it.x,dy=y-it.y;it.x=x;it.y=y;it.el.style.left=x+'%';it.el.style.top=y+'%';
 if(it.label){var l=pct(it.label.style.left),t=pct(it.label.style.top);if(!isNaN(l))it.label.style.left=(l+dx)+'%';if(!isNaN(t))it.label.style.top=(t+dy)+'%'}
 it.chip.style.left=x+'%';it.chip.style.top=y+'%'}
function chip(it,t){it.newTag=t||'';it.chip.hidden=!t;it.chip.textContent=t?'\u2192 '+t:'';it.chip.style.left=it.x+'%';it.chip.style.top=it.y+'%'}
function isMoved(it){return Math.abs(it.x-it.ox)>0.0005||Math.abs(it.y-it.oy)>0.0005}
function classes(it){var c=it.el.classList;c.toggle('ed-unid',it.status==='unidentified'||it.ph);c.toggle('ed-unconf',it.status==='unconfirmed'&&!(it.status==='unidentified'||it.ph));
 c.toggle('ed-moved',isMoved(it));c.toggle('ed-sel',it===sel);
 var show=match(it);c.toggle('ed-dim',!show);if(it.label)it.label.classList.toggle('ed-dim',!show);it.chip.classList.toggle('ed-dim',!show)}
function match(it){return filter==='all'||(filter==='unid'&&(it.status==='unidentified'||it.ph))||(filter==='unconf'&&it.status==='unconfirmed')||(filter==='moved'&&(isMoved(it)||!!it.newTag))}
/* ---- state persistence ---- */
function entryFor(it){var e={tag:it.tag,building:it.building,status:it.status,raw:it.raw,ox:it.ox,oy:it.oy,t:new Date().toISOString()};
 if(isMoved(it)){e.x=it.x;e.y=it.y}if(it.newTag)e.newTag=it.newTag;return e}
function persist(it){if(!isMoved(it)&&!it.newTag)delete S.units[it.key];else S.units[it.key]=entryFor(it);
 if(!Lib.save(F.k,S))toast('Could not save on this device (storage full or blocked)')}
function pushHist(it){var last=S.hist[S.hist.length-1],now=Date.now();
 if(last&&last.key===it.key&&last.nudge&&now-last.at<1500)return;
 S.hist.push({key:it.key,prev:S.units[it.key]?JSON.parse(JSON.stringify(S.units[it.key])):null,at:now});if(S.hist.length>200)S.hist.shift()}
function restore(it,e){place(it,e&&e.x!=null?e.x:it.ox,e&&e.x!=null?e.y:it.oy);chip(it,e&&e.newTag||'');}
function done(it){persist(it);classes(it);ui()}
/* ---- drag ---- */
var drag=null;
function itemAt(t){var el=t;while(el&&el!==doc.body){if(byEl.has(el))return byEl.get(el);el=el.parentNode}return null}
/* nearest marker to the pointer (with a 15px slop), so tiny / overlapping units are still easy to grab */
function pick(x,y,t){var best=null,bd=1e9,hit=itemAt(t);
 items.forEach(function(it){var r=it.el.getBoundingClientRect();if(!r.width&&!r.height)return;if(it.el.classList.contains('ed-dim')&&filter!=='all'&&it!==hit)return;
  var cx=r.left+r.width/2,cy=r.top+r.height/2,px=Math.max(15,r.width/2),py=Math.max(15,r.height/2);
  if(Math.abs(x-cx)<=px&&Math.abs(y-cy)<=py){var d=(x-cx)*(x-cx)+(y-cy)*(y-cy);if(d<bd){bd=d;best=it}}});
 return best||hit}
doc.addEventListener('pointerdown',function(e){if(!editOn||e.button>0||(e.target.closest&&e.target.closest('#ed-bar,.ed-modal')))return;
 if(e.target.closest&&e.target.closest('.pop'))return;var it=pick(e.clientX,e.clientY,e.target);if(!it)return;
 var r=(it.el.offsetParent||doc.body).getBoundingClientRect();if(!r.width||!r.height)return;
 drag={it:it,id:e.pointerId,sx:e.clientX,sy:e.clientY,x0:it.x,y0:it.y,w:r.width,h:r.height,moved:false,had:S.units[it.key]?JSON.parse(JSON.stringify(S.units[it.key])):null};
 try{it.el.setPointerCapture(e.pointerId)}catch(x){}
 if(e.pointerType==='mouse')e.preventDefault()},true);
doc.addEventListener('pointermove',function(e){if(!drag||e.pointerId!==drag.id)return;
 var dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;
 if(!drag.moved){if(dx*dx+dy*dy<25)return;drag.moved=true;doc.body.classList.add('ed-dragging');select(drag.it,true)}
 var x=Math.max(0,Math.min(100,drag.x0+dx*100/drag.w)),y=Math.max(0,Math.min(100,drag.y0+dy*100/drag.h));
 place(drag.it,x,y);info();e.preventDefault()},true);
function end(e,cancel){if(!drag||e.pointerId!==drag.id)return;var d=drag;drag=null;doc.body.classList.remove('ed-dragging');
 try{d.it.el.releasePointerCapture(e.pointerId)}catch(x){}
 if(cancel){place(d.it,d.x0,d.y0);return}
 if(d.moved){S.hist.push({key:d.it.key,prev:d.had,at:Date.now()});if(S.hist.length>200)S.hist.shift();done(d.it);d.it.el.dataset.edj=1;setTimeout(function(){delete d.it.el.dataset.edj},400)}
 else select(d.it)}
doc.addEventListener('pointerup',function(e){end(e,false)},true);
doc.addEventListener('pointercancel',function(e){end(e,true)},true);
['mousedown','dragstart','selectstart'].forEach(function(n){doc.addEventListener(n,function(e){if(editOn&&e.target&&e.target.nodeType===1&&!e.target.closest('#ed-bar,.ed-modal')&&itemAt(e.target)){e.preventDefault();if(n==='mousedown')e.stopImmediatePropagation()}},true)});
['click','dblclick','auxclick','contextmenu'].forEach(function(n){doc.addEventListener(n,function(e){if(editOn&&e.target&&e.target.nodeType===1&&!e.target.closest('#ed-bar,.ed-modal')&&itemAt(e.target)&&!(n==='contextmenu')){e.preventDefault();e.stopImmediatePropagation()}},true)});
/* ---- UI ---- */
var css=doc.createElement('style');css.id='ed-css';css.textContent=
'body.ed-on .ed-mk{cursor:grab!important;touch-action:none!important;-webkit-user-select:none;user-select:none;-webkit-user-drag:none}'+
'body.ed-on.ed-dragging,body.ed-on.ed-dragging *{cursor:grabbing!important}'+
'body.ed-on .ed-mk::before{content:"";position:absolute;left:50%;top:50%;width:max(100%,30px);height:max(100%,30px);transform:translate(-50%,-50%);border-radius:50%}'+
'body.ed-on .ed-unid{outline:3px dashed #ff2bd6!important;outline-offset:3px;filter:drop-shadow(0 0 5px #ff2bd6)}'+
'body.ed-on .ed-unconf{outline:2px dashed #ffb000!important;outline-offset:2px}'+
'body.ed-on .ed-moved{filter:drop-shadow(0 0 4px #00e5ff) drop-shadow(0 0 2px #00e5ff)}'+
'body.ed-on .ed-unid.ed-moved{filter:drop-shadow(0 0 5px #ff2bd6) drop-shadow(0 0 4px #00e5ff)}'+
'.ed-mk.ed-sel{outline:3px solid #00e5ff!important;outline-offset:3px;z-index:60!important}'+
'.ed-mk.ed-dim,.ed-dim{opacity:.2!important}'+
'.ed-chip{position:absolute;transform:translate(-50%,calc(-100% - 14px));z-index:80;pointer-events:none;white-space:nowrap;background:#0b2a44;color:#fff;border:1px solid #00e5ff;border-radius:4px;padding:0 4px;font:700 calc(10px*var(--lz,1))/1.3 system-ui,sans-serif}'+
'.ed-chip[hidden]{display:none}'+
'#ed-bar{position:fixed;left:0;right:0;bottom:0;z-index:2147483600;background:rgba(11,42,68,.96);color:#fff;font:14px/1.3 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;padding:6px calc(8px + env(safe-area-inset-right)) calc(6px + env(safe-area-inset-bottom)) calc(8px + env(safe-area-inset-left));box-shadow:0 -2px 10px rgba(0,0,0,.4);touch-action:manipulation;max-height:60vh;overflow:auto}'+
'#ed-bar .ed-r{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:3px 0}'+
'#ed-bar b.ed-t{font-size:14px;margin-right:4px}'+
'#ed-bar button{font:600 14px system-ui,sans-serif;min-height:38px;padding:0 11px;border-radius:8px;border:1px solid #6d93b8;background:#1F4E79;color:#fff;cursor:pointer;touch-action:manipulation}'+
'#ed-bar button.ed-act{background:#00a6c4;border-color:#fff}#ed-bar button.ed-warn{background:#7a2a2a;border-color:#d98}#ed-bar button:disabled{opacity:.4}'+
'#ed-bar button.ed-f{background:#12324f}#ed-bar button.ed-f.ed-act{background:#fff;color:#0b2a44}'+
'#ed-bar input{font-size:16px;min-height:38px;padding:0 8px;border-radius:8px;border:1px solid #6d93b8;min-width:0;flex:1 1 140px;max-width:260px}'+
'#ed-bar .ed-s{background:#12324f;border-radius:8px;padding:5px 8px;width:100%;box-sizing:border-box}'+
'#ed-bar small{opacity:.85}#ed-bar .ed-nud button{min-width:38px;padding:0}'+
'#ed-toast{position:fixed;left:50%;bottom:calc(var(--edh,60px) + 10px);transform:translateX(-50%);background:#111;color:#fff;border-radius:18px;padding:8px 16px;z-index:2147483601;font:15px system-ui;max-width:90vw;box-shadow:0 2px 10px #000a}'+
'body.ed-on #ask-bar,body #ask-bar{display:none!important}';
doc.head.appendChild(css);
var bar=doc.createElement('div');bar.id='ed-bar';doc.body.appendChild(bar);
var collapsed=false;try{collapsed=localStorage.getItem('ssa-editor:collapsed')==='1'}catch(e){}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function counts(){var c={unid:0,unconf:0,moved:0};items.forEach(function(it){if(it.status==='unidentified'||it.ph)c.unid++;else if(it.status==='unconfirmed')c.unconf++;if(isMoved(it)||it.newTag)c.moved++});return c}
function html(){var c=counts();
 var h='<div class="ed-r"><b class="ed-t">\u270E EDITOR (master copy) \u00B7 '+esc(F.n)+'</b>'+
 '<button id="ed-edit" class="'+(editOn?'ed-act':'')+'">'+(editOn?'Edit mode: ON':'Edit mode: OFF')+'</button>'+
 '<button class="ed-f '+(filter==='all'?'ed-act':'')+'" data-f="all">All ('+items.length+')</button>'+
 '<button class="ed-f '+(filter==='unid'?'ed-act':'')+'" data-f="unid">\u2753 Unidentified ('+c.unid+')</button>'+
 '<button class="ed-f '+(filter==='unconf'?'ed-act':'')+'" data-f="unconf">\u26A0 Unconfirmed ('+c.unconf+')</button>'+
 '<button class="ed-f '+(filter==='moved'?'ed-act':'')+'" data-f="moved">\u2194 Changed ('+c.moved+')</button>'+
 (filter!=='all'?'<button id="ed-find">Next \u25B8</button>':'')+
 '<button id="ed-col" aria-label="Show or hide editor tools">'+(collapsed?'\u25B4 Tools':'\u25BE Hide')+'</button></div>';
 if(!collapsed){
  h+='<div class="ed-s" id="ed-sel"></div>';
  h+='<div class="ed-r"><button id="ed-undo">\u21B6 Undo last change</button><button id="ed-ru" class="ed-warn">Reset this unit</button><button id="ed-ra" class="ed-warn">Reset all</button>'+
  '<button id="ed-xj">Export JSON</button><button id="ed-xc">Export CSV</button><button id="ed-cp">Copy changes</button>'+(navigator.share?'<button id="ed-sh">Share\u2026</button>':'')+
  '<a href="./" style="color:#bfe3ff;margin-left:6px">Editor home</a></div>'+
  '<div class="ed-r"><small>Edits save on this device automatically (work offline). They do not change the live maps until Central publishes the exported file.</small></div>'}
 return h}
function ui(){bar.innerHTML=html();wire();info();setTimeout(function(){doc.documentElement.style.setProperty('--edh',bar.offsetHeight+'px');doc.body.style.paddingBottom=bar.offsetHeight+'px'},0)}
function info(){var box=bar.querySelector('#ed-sel');if(!box)return;var it=sel;
 var u=bar.querySelector('#ed-undo');if(u)u.disabled=!S.hist.length;
 if(!it){box.innerHTML='<small>'+(editOn?'Drag any unit to move it (mouse or finger). Tap a unit to select it, then rename or nudge it here.':'Edit mode is off: the map works like the live one. Turn it on to drag units.')+' Pink dashed = unidentified, amber dashed = unconfirmed, cyan glow = changed.</small>';return}
 var st={unidentified:'Unidentified',unconfirmed:'Unconfirmed',confirmed:'Confirmed',other:'Other'}[it.status]+(it.raw?' <small>('+esc(it.raw)+')</small>':'')+(it.ph&&it.status!=='unidentified'?' <small>(placeholder tag)</small>':'');
 box.innerHTML='<div class="ed-r"><b>'+esc(it.tag)+'</b><span>'+st+(it.building?' \u00B7 '+esc(it.building):'')+'</span><span>x '+it.x.toFixed(2)+'%, y '+it.y.toFixed(2)+'%'+(isMoved(it)?' <small>(was '+it.ox.toFixed(2)+', '+it.oy.toFixed(2)+')</small>':'')+'</span></div>'+
  (it.desc?'<div><small>'+esc(txt(it.desc,170))+'</small></div>':'')+
  '<div class="ed-r"><input id="ed-name" type="text" placeholder="'+(it.ph?'Placeholder \u2013 type the real tag, e.g. RTU-215':'New tag (optional)')+'" value="'+esc(it.newTag)+'" autocapitalize="characters" autocomplete="off"><button id="ed-ren">Set tag</button>'+
  '<span class="ed-nud"><button data-n="l">\u25C0</button><button data-n="u">\u25B2</button><button data-n="d">\u25BC</button><button data-n="r">\u25B6</button></span><button id="ed-desel">\u2715</button></div>'}
function select(it,keep){sel=it;items.forEach(classes);if(!keep)ui();else info()}
function toast(m){var t=doc.getElementById('ed-toast');if(!t){t=doc.createElement('div');t.id='ed-toast';doc.body.appendChild(t)}t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(function(){t.hidden=true},2600)}
function nudge(dir,big){if(!sel)return;var s=big?0.5:0.1,it=sel;pushHist(it);S.hist[S.hist.length-1].nudge=1;
 place(it,Math.max(0,Math.min(100,it.x+(dir==='r'?s:dir==='l'?-s:0))),Math.max(0,Math.min(100,it.y+(dir==='d'?s:dir==='u'?-s:0))));done(it)}
function undo(){var h=S.hist.pop();if(!h){toast('Nothing to undo');return}var it=items.filter(function(x){return x.key===h.key})[0];
 if(it){restore(it,h.prev);persist(it);items.forEach(classes);sel=it;toast('Undid change to '+it.tag)}ui()}
function wire(){function $(s){return bar.querySelector(s)}
 $('#ed-edit').onclick=function(){editOn=!editOn;doc.body.classList.toggle('ed-on',editOn);ui()};
 [].forEach.call(bar.querySelectorAll('button.ed-f'),function(b){b.onclick=function(){filter=b.dataset.f;findIdx=-1;items.forEach(classes);ui()}});
 var f=$('#ed-find');if(f)f.onclick=function(){var m=items.filter(match);if(!m.length){toast('None in this view');return}findIdx=(findIdx+1)%m.length;var it=m[findIdx];
  try{it.el.scrollIntoView({block:'center',inline:'center',behavior:'smooth'})}catch(e){it.el.scrollIntoView()}select(it)};
 $('#ed-col').onclick=function(){collapsed=!collapsed;try{localStorage.setItem('ssa-editor:collapsed',collapsed?'1':'0')}catch(e){}ui()};
 if(collapsed)return;
 $('#ed-undo').onclick=undo;
 $('#ed-ru').onclick=function(){if(!sel){toast('Tap a unit first');return}var it=sel;pushHist(it);place(it,it.ox,it.oy);chip(it,'');done(it);toast('Reset '+it.tag)};
 $('#ed-ra').onclick=function(){var n=Object.keys(S.units).length;if(!n){toast('Nothing to reset');return}
  if(!confirm('Reset ALL '+n+' edited unit(s) on '+F.n+' back to the live map positions? This cannot be undone.'))return;
  items.forEach(function(it){place(it,it.ox,it.oy);chip(it,'')});S.units={};S.hist=[];Lib.save(F.k,S);items.forEach(classes);ui();toast('All edits reset')};
 function ex(kind){if(!Object.keys(S.units).length){toast('No changes to export yet');return}
  if(kind==='j')Lib.download(Lib.name([F.k],'json'),Lib.toJSON([F.k]),'application/json');else Lib.download(Lib.name([F.k],'csv'),Lib.toCSV([F.k]),'text/csv');toast('Downloaded '+Lib.rows(F.k).length+' change(s)')}
 $('#ed-xj').onclick=function(){ex('j')};$('#ed-xc').onclick=function(){ex('c')};
 $('#ed-cp').onclick=function(){if(!Object.keys(S.units).length){toast('No changes to copy yet');return}var t=Lib.toJSON([F.k]);Lib.copy(t).then(function(ok){if(ok)toast('Copied '+Lib.rows(F.k).length+' change(s) \u2013 paste them into a message to Central');else Lib.manual(t)})};
 var sh=$('#ed-sh');if(sh)sh.onclick=function(){if(!Object.keys(S.units).length){toast('No changes to share yet');return}Lib.share(Lib.toJSON([F.k]),'SSA map changes - '+F.n)};
 }
function go(){var inp=bar.querySelector('#ed-name'),it=sel;if(!it||!inp)return;pushHist(it);chip(it,inp.value.trim());done(it);toast(it.newTag?'Tag set to '+it.newTag:'Tag cleared')}
bar.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('button');if(!t)return;
 if(t.id==='ed-ren')go();else if(t.id==='ed-desel')select(null);else if(t.dataset.n)nudge(t.dataset.n,e.shiftKey)});
bar.addEventListener('keydown',function(e){if(e.target.id==='ed-name'&&e.key==='Enter'){e.preventDefault();go()}});
doc.addEventListener('keydown',function(e){if(!sel||!editOn||/INPUT|TEXTAREA/.test((e.target||{}).tagName))return;var m={ArrowLeft:'l',ArrowRight:'r',ArrowUp:'u',ArrowDown:'d'}[e.key];if(m){e.preventDefault();nudge(m,e.shiftKey)}});
/* ---- start ---- */
function start(){build();doc.body.classList.add('ed-on');
 var home=doc.getElementById('ipad-home-btn');if(home){home.setAttribute('href','./');home.innerHTML='&#8962; Editor home'}
 doc.title='EDITOR \u2013 '+F.n;ui();
 if(!items.length)toast('No movable units were found on this map')}
start();
window.__ssaEditorState={items:items,S:function(){return S},select:select};
})();
