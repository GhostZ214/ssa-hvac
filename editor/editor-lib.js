/* SSA HVAC map editor - shared storage/export helpers (editor only; the live maps never load this). */
(function(){
var FACS=[
 {k:'central',n:'Central Office',f:'Central_Office_Map'},
 {k:'phoenix',n:'SSA Phoenix',f:'SSA_Phoenix_Map'},
 {k:'paragon',n:'Paragon Science Academy',f:'Paragon_Map'},
 {k:'tucson-high',n:'Tucson High',f:'Tucson_High_Map'},
 {k:'east',n:'Tucson East',f:'Tucson_East_Map'},
 {k:'elementary',n:'Tucson Elementary',f:'Tucson_Elementary_Map'},
 {k:'dela',n:'Dela Preschool',f:'Dela_Preschool_Map'}
];
var P='ssa-editor:v1:';
function empty(){return {v:1,units:{},hist:[]}}
function load(k){try{var o=JSON.parse(localStorage.getItem(P+k)||'null');if(o&&o.units){o.hist=o.hist||[];return o}}catch(e){}return empty()}
function save(k,o){try{localStorage.setItem(P+k,JSON.stringify(o));return true}catch(e){return false}}
function fac(k){for(var i=0;i<FACS.length;i++)if(FACS[i].k===k||FACS[i].f===k)return FACS[i];return null}
function r3(n){return Math.round(n*1000)/1000}
function rows(k){var f=fac(k),S=load(k),out=[];
 Object.keys(S.units).forEach(function(key){var u=S.units[key];
  var moved=(u.x!=null&&(Math.abs(u.x-u.ox)>0.0005||Math.abs(u.y-u.oy)>0.0005));
  out.push({facility:f.n,building:u.building||'',tag:u.tag,key:key,status:u.status||'',status_on_map:u.raw||'',
   new_tag:u.newTag||'',moved:moved,
   old_x_pct:r3(u.ox),old_y_pct:r3(u.oy),new_x_pct:r3(u.x!=null?u.x:u.ox),new_y_pct:r3(u.y!=null?u.y:u.oy),
   updated:u.t||''});});
 out.sort(function(a,b){return (a.building+a.tag).localeCompare(b.building+b.tag)});
 return out}
function summary(k){var r=rows(k);return {moved:r.filter(function(x){return x.moved}).length,renamed:r.filter(function(x){return x.new_tag}).length,total:r.length}}
function stamp(){var d=new Date();function p(n){return (n<10?'0':'')+n}return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())}
function payload(keys){var all=[];keys.forEach(function(k){all=all.concat(rows(k))});
 return {app:'ssa-hvac-map-editor',version:1,exported:new Date().toISOString(),
  coordinates:'Percent (0-100) of the map image width (x) and height (y), origin top-left, marker center. old = position on the live map when edited; new = where it was dragged to.',
  facilities:keys.map(function(k){return fac(k).n}),count:all.length,changes:all}}
function toJSON(keys){return JSON.stringify(payload(keys),null,1)}
function csvc(v){v=String(v==null?'':v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
function toCSV(keys){var all=[];keys.forEach(function(k){all=all.concat(rows(k))});
 var h=['facility','building','tag','new_tag','status','moved','old_x_pct','old_y_pct','new_x_pct','new_y_pct','key','status_on_map','updated'];
 return h.join(',')+'\n'+all.map(function(r){return h.map(function(c){return csvc(r[c])}).join(',')}).join('\n')+'\n'}
function name(keys,ext){return 'ssa-map-changes-'+(keys.length===1?keys[0]:'all-facilities')+'-'+stamp()+'.'+ext}
function download(fn,text,mime){var b=new Blob([text],{type:mime+';charset=utf-8'}),u=URL.createObjectURL(b),a=document.createElement('a');
 a.href=u;a.download=fn;a.style.display='none';document.body.appendChild(a);a.click();
 setTimeout(function(){URL.revokeObjectURL(u);a.remove()},4000)}
function copy(text){
 function legacy(){try{var t=document.createElement('textarea');t.value=text;t.setAttribute('readonly','');t.style.cssText='position:fixed;left:0;top:0;opacity:0;font-size:16px';document.body.appendChild(t);t.focus();t.select();t.setSelectionRange(0,text.length);var ok=document.execCommand('copy');t.remove();return ok}catch(e){return false}}
 if(navigator.clipboard&&window.isSecureContext)return navigator.clipboard.writeText(text).then(function(){return true},function(){return legacy()});
 return Promise.resolve(legacy())}
function manual(text){/* last resort: show a box the user can long-press / select all in */
 var w=document.createElement('div');w.style.cssText='position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px';
 w.innerHTML='<div style="background:#fff;color:#111;border-radius:12px;padding:14px;max-width:640px;width:100%;font:15px system-ui"><b>Select all and copy</b><textarea readonly style="width:100%;height:50vh;font:12px monospace;margin:8px 0;box-sizing:border-box"></textarea><button style="min-height:44px;padding:0 18px;border:0;border-radius:8px;background:#1F4E79;color:#fff;font-size:16px">Close</button></div>';
 w.querySelector('textarea').value=text;w.querySelector('button').onclick=function(){w.remove()};document.body.appendChild(w);
 var t=w.querySelector('textarea');t.focus();t.select()}
function share(text,title){if(navigator.share)return navigator.share({title:title,text:text}).then(function(){return true},function(){return false});return Promise.resolve(false)}
window.SSAEd={FACS:FACS,load:load,save:save,fac:fac,rows:rows,summary:summary,toJSON:toJSON,toCSV:toCSV,name:name,download:download,copy:copy,manual:manual,share:share,empty:empty,
 clear:function(k){try{localStorage.removeItem(P+k)}catch(e){}}};
})();
