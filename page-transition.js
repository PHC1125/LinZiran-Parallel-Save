(()=>{'use strict';
const root=document.documentElement,reduced=matchMedia('(prefers-reduced-motion: reduce)');
const KEY='parallel-save-navigation',EXIT_MS=280,ENTER_MS=380;
const labels={'index.html':'Back to Parallel Save','experience.html':'Opening the interactive lab','explain.html':'Opening the science'};
let leaving=false,leaveTimer=0,enterTimer=0,announcer=null;
function pageName(url){return url.pathname.split('/').pop()||'index.html';}
function labelFor(url){return pageName(url)==='explain.html'&&url.hash==='#references'?'Opening the sources':labels[pageName(url)];}
function reset(){
 clearTimeout(leaveTimer);clearTimeout(enterTimer);leaveTimer=enterTimer=0;leaving=false;
 root.classList.remove('route-leaving','route-arriving','route-uncovering');root.removeAttribute('data-route-label');
 if(document.body)document.body.removeAttribute('aria-busy');if(announcer)announcer.textContent='';
}
// Read before the body paints, so a participating destination starts covered.
try{
 const raw=sessionStorage.getItem(KEY);sessionStorage.removeItem(KEY);
 if(raw&&!reduced.matches){
  const entry=JSON.parse(raw),destination=new URL(entry.to),age=Date.now()-entry.at;
  if(age>=0&&age<15000&&destination.origin===location.origin&&destination.pathname===location.pathname&&destination.search===location.search){root.setAttribute('data-route-label',labelFor(destination)||'Switching timelines');root.classList.add('route-arriving');}
 }
}catch{/* Ordinary navigation still works when session storage is unavailable. */}
function ready(){
 announcer=document.createElement('div');announcer.className='route-transition-announcer';announcer.setAttribute('role','status');announcer.setAttribute('aria-live','polite');document.body.append(announcer);
 if(root.classList.contains('route-arriving')){
  if(reduced.matches){reset();return;}
  // Two frames establish the covered state before revealing the new document.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(leaving||!root.classList.contains('route-arriving'))return;
   root.classList.add('route-uncovering');enterTimer=setTimeout(reset,ENTER_MS);
  }));
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
document.addEventListener('click',event=>{
 if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||reduced.matches)return;
 const anchor=event.target instanceof Element?event.target.closest('a[href]'):null;
 if(!anchor||anchor.hasAttribute('download')||(anchor.target&&anchor.target!=='_self'))return;
 const destination=new URL(anchor.href,location.href);
 if(destination.origin!==location.origin||!labels[pageName(destination)])return;
 // Keep in-page reading links, chapter anchors, and query-preserving jumps native.
 if(destination.pathname===location.pathname&&destination.search===location.search)return;
 event.preventDefault();if(leaving)return;
 clearTimeout(enterTimer);root.classList.remove('route-arriving','route-uncovering');
 leaving=true;root.setAttribute('data-route-label',labelFor(destination));root.classList.add('route-leaving');document.body.setAttribute('aria-busy','true');
 if(announcer)announcer.textContent=labelFor(destination);
 leaveTimer=setTimeout(()=>{
  try{sessionStorage.setItem(KEY,JSON.stringify({to:destination.href,at:Date.now()}));}catch{}
  try{location.assign(destination.href);}catch{reset();}
 },EXIT_MS);
});
// Back/forward may restore the outgoing DOM from the browser's page cache.
window.addEventListener('pageshow',event=>{if(event.persisted)reset();});
reduced.addEventListener('change',()=>{if(reduced.matches&&!leaving)reset();});
})();
