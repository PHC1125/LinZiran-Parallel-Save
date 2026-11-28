(()=>{'use strict';
const stage=document.querySelector('#human-stage'),img=document.querySelector('#human-image'),canvas=document.querySelector('#digital-reveal');
const ctx=canvas.getContext('2d'),digital=document.createElement('canvas'),mask=document.createElement('canvas'),frame=document.createElement('canvas');
const HEAD_RADIUS=70,FADE_MS=550;
const figure=document.querySelector('#human-figure'),main=document.querySelector('.home-main');
const pose={x:0,y:0,vx:0,vy:0,targetX:0,targetY:0};
let w=0,h=0,dpr=1,raf=0,ready=false,blob=null,lastFrame=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const introCaption=document.querySelector('#intro-caption');
const introPasses=[{name:'Head',y:.20,direction:1},{name:'Shoulders',y:.43,direction:-1},{name:'Chest',y:.59,direction:1},{name:'Waist',y:.82,direction:-1}];
const IDLE_MS=3000;
let intro=null,introInitialized=false,idleTimer=0,portrait={x:0,y:0,w:0,h:0};
function canAutoPlay(){
 return ready&&!reduced.matches&&!document.hidden&&scrollY<=30&&!document.querySelector('.home-shell').classList.contains('menu-open');
}
function clearIdleDemo(){if(idleTimer){clearTimeout(idleTimer);idleTimer=0;}}
function armIdleDemo(){
 clearIdleDemo();
 if(intro||!canAutoPlay())return;
 idleTimer=setTimeout(()=>{idleTimer=0;startIntro();},IDLE_MS);
}
function startIntro(delay=0){
 clearIdleDemo();
 if(!canAutoPlay()){stage.dataset.intro='skipped';return;}
 intro={start:performance.now()+delay,pass:-1};stage.dataset.intro='waiting';
 if(!raf)raf=requestAnimationFrame(paint);
}
function stopIntro(state='interrupted',schedule=true){
 if(!intro)return;
 intro=null;blob=null;stage.dataset.intro=state;introCaption.textContent='';
 if(schedule&&!raf)raf=requestAnimationFrame(paint);
}
function recordActivity(){stopIntro();armIdleDemo();}
function makeBlob(x,y,now,radius=HEAD_RADIUS,direction=1){
 return{target:{x,y},lastMove:now,radius,direction:{x:direction,y:0},nodes:Array.from({length:8},()=>({x,y,vx:0,vy:0}))};
}
function advanceIntro(now){
 if(!intro)return false;
 const elapsed=now-intro.start;
 if(elapsed<0)return true;
 const travel=950/3,slot=travel+600,index=Math.floor(elapsed/slot);
 if(index>=introPasses.length){stopIntro('complete',false);armIdleDemo();return false;}
 const pass=introPasses[index],time=elapsed-index*slot;
 if(time<=travel){
  const progress=time/travel,ease=progress*progress*(3-2*progress);
  const x=portrait.x+portrait.w*(.5+(ease-.5)*1.60*pass.direction),y=portrait.y+portrait.h*pass.y;
  if(intro.pass!==index){blob=makeBlob(x,y,now,Math.min(38,portrait.w*.095),pass.direction);intro.pass=index;}
  else{blob.target={x,y};blob.lastMove=now;}
  stage.dataset.intro='playing';stage.dataset.introPart=pass.name;stage.dataset.introDirection=pass.direction===1?'left-to-right':'right-to-left';
  introCaption.textContent=`0${index+1} / ${pass.name} · ${pass.direction===1?'→':'←'}`;
 }
 return true;
}
// Input anywhere on the page interrupts the demo and restarts the idle clock.
// Capture pointer input before the portrait's own reveal handler runs.
for(const event of ['pointermove','pointerdown','pointercancel','wheel','touchstart','touchmove']){
 document.addEventListener(event,recordActivity,{passive:true,capture:true});
}
document.addEventListener('keydown',recordActivity,{capture:true});
document.addEventListener('visibilitychange',recordActivity);
window.addEventListener('scroll',recordActivity,{passive:true});
window.addEventListener('blur',()=>{clearIdleDemo();stopIntro();});
window.addEventListener('focus',armIdleDemo);
// Decorative synthetic symbols only; no personal or medical records.
const codeBackdrop=document.querySelector('#code-backdrop');
if(codeBackdrop){
 const alphabet='01010123456789ABCDEF{}[]<>:=/';
 for(let col=0;col<34;col++){
  const line=document.createElement('span');let symbols='';
  for(let row=0;row<58;row++)symbols+=alphabet[(col*17+row*7+row*row)%alphabet.length];
  line.textContent=symbols;line.style.left=`${col/33*100}%`;line.style.top=`${-18+(col*13)%25}%`;line.style.opacity=String(.3+(col%5)*.13);codeBackdrop.appendChild(line);
 }
}
const seeds=['PERSON_28','INPUT: OBSERVED','STATE: UNKNOWN','MODEL(x,t)','DATA → MODEL','SOURCE: CHECK','01001011','UPDATE(t+1)','VERIFY(INPUT)','PARAMETER[i]','IF / THEN','CONTEXT: DEMO'];
function setup(){if(!img.complete||!img.naturalWidth)return;const r=stage.getBoundingClientRect();w=r.width;h=r.height;dpr=Math.min(devicePixelRatio||1,1.5);for(const c of[canvas,digital,mask,frame]){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);}const dc=digital.getContext('2d');dc.setTransform(dpr,0,0,dpr,0,0);const scale=Math.min(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*scale,ih=img.naturalHeight*scale,ix=(w-iw)/2,iy=h-ih;portrait={x:ix,y:iy,w:iw,h:ih};dc.drawImage(img,ix,iy,iw,ih);dc.globalCompositeOperation='source-in';dc.fillStyle='#073d35';dc.fillRect(0,0,w,h);dc.globalCompositeOperation='source-atop';dc.font='10px ui-monospace, monospace';for(let row=0,y=iy+8;y<h;y+=14,row++){for(let col=0,x=ix+5;x<ix+iw;x+=91,col++){dc.fillStyle=(row+col)%4===0?'#d0ffb5':(row+col)%3===0?'#6ae6c0':'#299b7e';dc.fillText(seeds[(row*7+col*3)%seeds.length],x,y);}}dc.strokeStyle='#76e9bf66';dc.lineWidth=.6;for(let y=iy;y<h;y+=28){dc.beginPath();for(let x=ix;x<ix+iw;x+=8){const yy=y+Math.sin((x-ix)/iw*Math.PI*2)*7;if(x===ix)dc.moveTo(x,yy);else dc.lineTo(x,yy);}dc.stroke();}for(let x=ix;x<ix+iw;x+=30){dc.beginPath();dc.moveTo(x,iy);dc.lineTo(x,h);dc.stroke();}dc.globalCompositeOperation='source-over';ready=true;stage.dataset.ready='true';if(!raf)raf=requestAnimationFrame(paint);if(!introInitialized){introInitialized=true;startIntro(900);}}
// A single spring-driven droplet: rounded head, curved taper, no stamped circles.
function advanceDroplet(dt){
 const head=blob.nodes[0];
 head.vx=(head.vx+(blob.target.x-head.x)*.18*dt)*Math.pow(.65,dt);
 head.vy=(head.vy+(blob.target.y-head.y)*.18*dt)*Math.pow(.65,dt);
 head.x+=head.vx*dt;head.y+=head.vy*dt;
 for(let i=1;i<blob.nodes.length;i++){
  const n=blob.nodes[i],leader=blob.nodes[i-1];
  n.vx=(n.vx+(leader.x-n.x)*.13*dt)*Math.pow(.70,dt);
  n.vy=(n.vy+(leader.y-n.y)*.13*dt)*Math.pow(.70,dt);
  n.x+=n.vx*dt;n.y+=n.vy*dt;
  const dx=n.x-leader.x,dy=n.y-leader.y,gap=Math.hypot(dx,dy),limit=38;
  if(gap>limit){n.x=leader.x+dx/gap*limit;n.y=leader.y+dy/gap*limit;}
 }
}
function drawDroplet(c,radius){
 const head=blob.nodes[0],tail=blob.nodes.at(-1);
 let dx=head.x-tail.x,dy=head.y-tail.y,distance=Math.hypot(dx,dy);
 if(distance>1)blob.direction={x:dx/distance,y:dy/distance};
 const d=blob.direction,n={x:-d.y,y:d.x};
 if(distance<2){c.beginPath();c.arc(head.x,head.y,radius,0,Math.PI*2);return;}
 const stretch=Math.min(distance*.85,radius*2.6),tip={x:head.x-d.x*(radius+stretch),y:head.y-d.y*(radius+stretch)};
 const nose={x:head.x+d.x*radius,y:head.y+d.y*radius},left={x:head.x+n.x*radius,y:head.y+n.y*radius},right={x:head.x-n.x*radius,y:head.y-n.y*radius};
 const k=radius*.5523,length=radius+stretch,roundTip=radius*.10;
 c.beginPath();c.moveTo(nose.x,nose.y);
 c.bezierCurveTo(nose.x+n.x*k,nose.y+n.y*k,left.x+d.x*k,left.y+d.y*k,left.x,left.y);
 c.bezierCurveTo(left.x-d.x*length*.62,left.y-d.y*length*.62,tip.x+n.x*roundTip,tip.y+n.y*roundTip,tip.x,tip.y);
 c.bezierCurveTo(tip.x-n.x*roundTip,tip.y-n.y*roundTip,right.x-d.x*length*.62,right.y-d.y*length*.62,right.x,right.y);
 c.bezierCurveTo(right.x+d.x*k,right.y+d.y*k,nose.x-n.x*k,nose.y-n.y*k,nose.x,nose.y);c.closePath();
}
function updatePose(dt){
 if(reduced.matches){pose.x=pose.y=pose.vx=pose.vy=pose.targetX=pose.targetY=0;}
 for(const axis of ['x','y']){
  const target=axis==='x'?'targetX':'targetY',velocity=axis==='x'?'vx':'vy';
  pose[velocity]=(pose[velocity]+(pose[target]-pose[axis])*.075*dt)*Math.pow(.72,dt);
  pose[axis]+=pose[velocity]*dt;
  if(Math.abs(pose[target]-pose[axis])<.0005&&Math.abs(pose[velocity])<.0005){pose[axis]=pose[target];pose[velocity]=0;}
 }
 figure.style.transform=`perspective(1800px) rotateX(${(-pose.y*3).toFixed(3)}deg) rotateY(${(pose.x*5).toFixed(3)}deg)`;
 return Math.abs(pose.x-pose.targetX)+Math.abs(pose.y-pose.targetY)+Math.abs(pose.vx)+Math.abs(pose.vy)>.001;
}
function movePose(e){
 if(reduced.matches||document.querySelector('.home-shell').classList.contains('menu-open'))return;
 const r=stage.getBoundingClientRect();
 pose.targetX=Math.max(-1,Math.min(1,(e.clientX-r.left)/r.width*2-1));
 pose.targetY=Math.max(-1,Math.min(1,(e.clientY-r.top)/r.height*2-1));
 if(!raf)raf=requestAnimationFrame(paint);
}
function resetPose(){pose.targetX=pose.targetY=0;if(!raf)raf=requestAnimationFrame(paint);}
// Inverse projection onto z=0 keeps the reveal directly under the pointer after tilt.
function pointerInFigure(e){
 const r=stage.getBoundingClientRect(),ox=w*.5,oy=h*.55;
 const sx=e.clientX-r.left-ox,sy=e.clientY-r.top-oy;
 const m=new DOMMatrix(getComputedStyle(figure).transform);
 const a=m.m11-sx*m.m14,b=m.m21-sx*m.m24,c=sx*m.m44-m.m41;
 const d=m.m12-sy*m.m14,f=m.m22-sy*m.m24,g=sy*m.m44-m.m42,det=a*f-b*d;
 if(Math.abs(det)<.00001)return{x:e.clientX-r.left,y:e.clientY-r.top};
 return{x:(c*f-b*g)/det+ox,y:(a*g-c*d)/det+oy};
}
main.addEventListener('pointermove',movePose);main.addEventListener('pointerleave',resetPose);
main.addEventListener('pointercancel',resetPose);
reduced.addEventListener('change',()=>{recordActivity();resetPose();});
function paint(now){
 raf=0;ctx.clearRect(0,0,canvas.width,canvas.height);if(!ready)return;
 const dt=Math.min(Math.max((now-(lastFrame||now-16.67))/16.67,.25),1.6);lastFrame=now;
 const introActive=advanceIntro(now),motionActive=updatePose(dt);
 const active=blob&&now-blob.lastMove<FADE_MS;
 if(!active){blob=null;stage.dataset.revealing='false';if(motionActive||introActive)raf=requestAnimationFrame(paint);else lastFrame=0;return;}
 const fc=frame.getContext('2d');fc.setTransform(1,0,0,1,0,0);fc.clearRect(0,0,frame.width,frame.height);fc.globalCompositeOperation='source-over';fc.drawImage(digital,0,0);
 {
  advanceDroplet(dt);
  const age=Math.max(0,now-blob.lastMove),fade=Math.max(0,1-age/FADE_MS),opacity=fade*fade*(3-2*fade),radius=(blob.radius||HEAD_RADIUS)*(.78+.22*fade);
  const mc=mask.getContext('2d');mc.setTransform(1,0,0,1,0,0);mc.clearRect(0,0,mask.width,mask.height);mc.setTransform(dpr,0,0,dpr,0,0);mc.globalAlpha=opacity;mc.fillStyle='#fff';mc.shadowColor='#fff';mc.shadowBlur=5*dpr;
  drawDroplet(mc,radius);
  mc.fill();mc.shadowBlur=0;mc.globalAlpha=1;
  fc.globalCompositeOperation='destination-in';fc.drawImage(mask,0,0);
 }
 ctx.drawImage(frame,0,0);stage.dataset.revealing='true';stage.dataset.revealShape='droplet';
 raf=requestAnimationFrame(paint);
}
function point(e){
 stopIntro();
 if(!ready||reduced.matches)return;
 const now=performance.now(),local=pointerInFigure(e),x=local.x,y=local.y;
 if(!blob){blob=makeBlob(x,y,now);lastFrame=0;}
 else{blob.target={x,y};blob.lastMove=now;blob.radius=HEAD_RADIUS;}
 if(!raf)raf=requestAnimationFrame(paint);
}
stage.addEventListener('pointermove',point);stage.addEventListener('pointerdown',point);
stage.addEventListener('pointerleave',()=>{if(blob&&!raf)raf=requestAnimationFrame(paint);});
img.addEventListener('load',setup);img.addEventListener('error',()=>{document.querySelector('#asset-error').hidden=false;});new ResizeObserver(setup).observe(stage);if(img.complete)setup();
const menuButton=document.querySelector('#menu-toggle'),menu=document.querySelector('#home-menu');
function closeMenu(){menu.hidden=true;menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-label','Open navigation');document.querySelector('.home-shell').classList.remove('menu-open');document.querySelector('.home-main').inert=false;armIdleDemo();}
menuButton.addEventListener('click',()=>{if(!menu.hidden){closeMenu();return;}menu.hidden=false;clearIdleDemo();stopIntro();resetPose();menuButton.setAttribute('aria-expanded','true');menuButton.setAttribute('aria-label','Close navigation');document.querySelector('.home-shell').classList.add('menu-open');document.querySelector('.home-main').inert=true;menu.querySelector('a').focus();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){closeMenu();menuButton.focus();}if(e.key==='Tab'&&!menu.hidden){const focusable=[menuButton,...menu.querySelectorAll('a')],first=focusable[0],last=focusable.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
})();
