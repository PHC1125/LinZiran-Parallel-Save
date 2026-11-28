import {SETTINGS,CALIBRATION,HOLDOUT,heartRate,fitTau,meanAbsoluteError} from './experience-model.mjs?v=080';
const $=selector=>document.querySelector(selector),$$=selector=>[...document.querySelectorAll(selector)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const completed={create:false,parallel:false,trust:false};
const state={chapter:'create',selected:null,placed:new Set(),weightChecked:false,phase:0,processPlaying:false,processTimer:0,time:0,scenario:75,simulationPlaying:false,simulationFrame:0,lastFrame:0,hasRun:false,branchCorrect:false,updated:false,checkRevealed:false,trustCorrect:false,tau:SETTINGS.originalTau};
const cards=[
 {id:'weight',title:'Weight',detail:'Synthetic record · 15 Sep 2026',value:'70.0 kg',bin:'record',explanation:'Keep the value, unit and date together so the record has a clear meaning.'},
 {id:'sleep',title:'Daily sleep?',detail:'Not recorded in this example',value:'Not provided',bin:'unknown',explanation:'Keep missing information unknown and collect it later. Do not fill in a default of 8 hours.'},
 {id:'prediction',title:'Definitely ill in ten years?',detail:'No evidence for this claim',value:'Unsupported',bin:'guess',explanation:'Confident wording is not evidence. This report does not support that prediction.'}
];
const captions=[
 'This record is dated 15 September 2026. Keep the date, values and units together.',
 'Extract the report into data cards. Reorganising information does not remove the need to check for transcription errors.',
 'A person checks values and units against the source. Next, you will correct one deliberately staged entry error.',
 'Checked records enter the initial profile. Missing sleep information stays unknown. No health prediction has been produced.'
];
function feedback(id,message,kind=''){
 const el=$(id);el.textContent=message;el.classList.remove('success','error');if(kind)el.classList.add(kind);
}
function updateProgress(){
 const total=Object.values(completed).filter(Boolean).length;
 $('#completed-count').textContent=`Completed ${total} / 3`;
 $$('[data-chapter]').forEach(button=>{const done=completed[button.dataset.chapter];button.classList.toggle('complete',done);button.querySelector('.chapter-check').textContent=done?'✓':'';button.setAttribute('aria-label',`${button.querySelector('strong').textContent}${done?', completed':''}`);});
 $('#to-parallel').disabled=!completed.create;$('#to-trust').disabled=!completed.parallel;
 $('#create-progress').textContent=completed.create?'Profile checked: keep the sources and the unknowns.':'Classify all three cards and check the weight to continue.';
 $('#trust-progress').textContent=completed.trust?'Chapter 3 complete. Your exploration summary is below.':'Update, check and answer to complete this chapter.';
 $('#journey-receipt').hidden=!completed.trust;
 if(completed.trust){
  $('#receipt-progress').textContent=total===3?'All three chapters complete. You have connected data, assumptions and evidence.':`Completed ${total} / 3. Use the chapter navigation to finish the remaining activities.`;
  const summaries={create:'Build a profile: preserve sources, units, dates and missing information.',parallel:'Explore parallel paths: changing an assumption changes the calculated output.',trust:'Check credibility: update a parameter, then check against held-out points.'};
  $('#receipt-list').replaceChildren(...Object.entries(summaries).map(([name,text])=>{const li=document.createElement('li');li.textContent=`${completed[name]?'✓':'To do ·'} ${text}`;return li;}));
 }
}
function showChapter(name,{focus=true,navigate=true}={}){
 const aliases={'journey-title':'create',audit:'create','chapter-summary':'create'};
 name=aliases[name]||name;if(!Object.hasOwn(completed,name))name='create';
 state.chapter=name;if(name!=='create')pauseProcess();if(name!=='parallel')pauseSimulation();
 $$('.chapter').forEach(section=>section.hidden=section.id!==name);
 $$('[data-chapter]').forEach(button=>{if(button.dataset.chapter===name)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
 if(navigate)history.replaceState(null,'',`#${name}`);
 if(focus){$(`#${name}-title`).focus({preventScroll:true});$('.chapter-nav').scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});}
}
$$('[data-chapter]').forEach(button=>button.addEventListener('click',()=>showChapter(button.dataset.chapter)));
$$('[data-go]').forEach(button=>button.addEventListener('click',()=>showChapter(button.dataset.go)));
$('#to-parallel').addEventListener('click',()=>{if(completed.create)showChapter('parallel');});
$('#to-trust').addEventListener('click',()=>{if(completed.parallel)showChapter('trust');});
window.addEventListener('hashchange',()=>showChapter(location.hash.slice(1),{navigate:false}));
function renderPhase(){
 $('#data-scene').dataset.phase=state.phase;$('#process-caption').textContent=captions[state.phase];
 $$('button[data-phase]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.phase)===state.phase)));
}
function pauseProcess(){clearTimeout(state.processTimer);state.processTimer=0;state.processPlaying=false;$('#process-play').textContent=reduced.matches?'Show the final step':'Play the process ▶';$('#data-scene').classList.add('paused');}
function scheduleProcess(){state.processTimer=setTimeout(()=>{state.phase=Math.min(3,state.phase+1);renderPhase();if(state.phase<3)scheduleProcess();else pauseProcess();},1800);}
$('#process-play').addEventListener('click',()=>{
 if(state.processPlaying){pauseProcess();return;}
 if(reduced.matches){state.phase=3;renderPhase();return;}
 if(state.phase===3)state.phase=0;
 state.processPlaying=true;$('#process-play').textContent='Pause the process Ⅱ';$('#data-scene').classList.remove('paused');renderPhase();scheduleProcess();
});
$('#process-reset').addEventListener('click',()=>{pauseProcess();state.phase=0;renderPhase();});
$$('button[data-phase]').forEach(button=>button.addEventListener('click',()=>{pauseProcess();state.phase=Number(button.dataset.phase);renderPhase();}));
function renderCards(){
 $('.card-bank').replaceChildren(...cards.map(card=>{
  const button=document.createElement('button');button.type='button';button.className=`data-card${state.placed.has(card.id)?' done':''}${state.selected===card.id?' selected':''}`;button.dataset.card=card.id;button.draggable=!state.placed.has(card.id);button.disabled=state.placed.has(card.id);button.setAttribute('aria-pressed',String(state.selected===card.id));
  const copy=document.createElement('span'),title=document.createElement('strong'),detail=document.createElement('small'),value=document.createElement('b');title.textContent=card.title;detail.textContent=card.detail;value.textContent=state.placed.has(card.id)?'✓':card.value;copy.append(title,detail);button.append(copy,value);
  button.addEventListener('click',()=>{state.selected=card.id;$$('[data-card]').forEach(el=>{el.classList.toggle('selected',el.dataset.card===card.id);el.setAttribute('aria-pressed',String(el.dataset.card===card.id));});feedback('#sort-feedback',`Selected “${card.title}”. Now choose a category below.`);});
  button.addEventListener('dragstart',event=>{state.selected=card.id;event.dataTransfer.setData('text/plain',card.id);event.dataTransfer.effectAllowed='move';});return button;
 }));
}
function checkCreate(){completed.create=state.placed.size===cards.length&&state.weightChecked;updateProgress();}
function placeCard(bin,id=state.selected){
 const card=cards.find(item=>item.id===id);
 if(!card||state.placed.has(id)){feedback('#sort-feedback','Select a card that has not been placed yet.');return;}
 if(bin!==card.bin){feedback('#sort-feedback',card.id==='sleep'?'No sleep record is available. Try “To collect”.':card.id==='prediction'?'This claim has no supporting evidence. Try “Unsupported”.':'You can find this in the report extract. Try “Recorded”.','error');return;}
 state.placed.add(id);state.selected=null;const item=document.createElement('i');item.textContent=card.title;$(`[data-bin="${bin}"] .placed-items`).append(item);
 $('#sort-count').textContent=`${state.placed.size} / 3 cards placed`;feedback('#sort-feedback',state.placed.size===cards.length?'All three cards are in place. Now check the draft weight below.':card.explanation,'success');renderCards();checkCreate();
}
$$('[data-bin]').forEach(button=>{
 button.addEventListener('click',()=>placeCard(button.dataset.bin));
 button.addEventListener('dragover',event=>{event.preventDefault();button.classList.add('drag-over');});
 button.addEventListener('dragleave',()=>button.classList.remove('drag-over'));
 button.addEventListener('drop',event=>{event.preventDefault();button.classList.remove('drag-over');placeCard(button.dataset.bin,event.dataTransfer.getData('text/plain'));});
});
$('#weight-input').addEventListener('input',()=>{state.weightChecked=false;feedback('#audit-feedback','The value has changed. Please check it again.');checkCreate();});
$('#verify-weight').addEventListener('click',()=>{
 const raw=$('#weight-input').value.trim();state.weightChecked=raw!==''&&Math.abs(Number(raw)-70.0)<.00001;
 feedback('#audit-feedback',state.weightChecked?'Checked: 70.0 kg. Keep the examination date as 2026-09-15, not today.':'Check the extract again: the weight is 70.0 kg. Watch the decimal point and unit.',state.weightChecked?'success':'error');
 if(state.weightChecked){$('#create-takeaway').textContent='You checked the transcription. 70.0 ÷ (1.76 × 1.76) ≈ 22.60 agrees with the reported BMI. This checks units and arithmetic, not predictive capability.';}
 checkCreate();
});
const chartX=t=>54+t/120*558,chartY=value=>30+(140-value)/70*165;
function modelPath(tau,end=120){
 const times=[];for(let t=0;t<end;t+=2)times.push(t);times.push(end);
 return times.map((t,i)=>`${i?'L':'M'}${chartX(t).toFixed(2)},${chartY(heartRate(t,tau)).toFixed(2)}`).join(' ');
}
function renderSimulation(){
 const a=heartRate(state.time,45),b=heartRate(state.time,state.scenario);
 $('#heart-a').textContent=Math.round(a);$('#heart-b').textContent=Math.round(b);$('#model-time').textContent=`${Math.round(state.time)} / 120 s`;$('#time-slider').value=Math.round(state.time);
 $('#branch-path-a').setAttribute('d',modelPath(45,state.time));$('#branch-path-b').setAttribute('d',modelPath(state.scenario,state.time));
 for(const [name,value] of [['a',a],['b',b]]){const dot=$(`#branch-dot-${name}`);dot.setAttribute('cx',chartX(state.time));dot.setAttribute('cy',chartY(value));$(`.route-${name}`).style.setProperty('--beat',`${60/value}s`);}
 $('#time-cursor').setAttribute('x1',chartX(state.time));$('#time-cursor').setAttribute('x2',chartX(state.time));
 $('#branch-chart-desc').textContent=`At model time ${Math.round(state.time)} s, Path A is approximately ${Math.round(a)} bpm and Path B ${Math.round(b)} bpm. Starting and reference resting rates are the same; recovery parameters differ.`;
 if(state.time>=120){state.hasRun=true;if(!state.branchCorrect)feedback('#branch-feedback',`At 120 s, A is about ${Math.round(a)} bpm and B ${Math.round(b)} bpm. These are model outputs. Why are they different?`);}
}
function pauseSimulation(){
 if(state.simulationFrame)cancelAnimationFrame(state.simulationFrame);state.simulationFrame=0;state.simulationPlaying=false;state.lastFrame=0;$('#twins-stage').classList.remove('simulation-running');$('#simulation-play').textContent=reduced.matches?'Show both outcomes':state.time>=120?'Play again ↺':'Play both paths ▶';
}
function tick(now){
 state.simulationFrame=0;if(!state.simulationPlaying)return;
 if(state.lastFrame)state.time=Math.min(120,state.time+(now-state.lastFrame)/8000*120);
 state.lastFrame=now;renderSimulation();if(state.time>=120)pauseSimulation();else state.simulationFrame=requestAnimationFrame(tick);
}
$('#simulation-play').addEventListener('click',()=>{
 if(state.simulationPlaying){pauseSimulation();return;}
 if(reduced.matches){state.time=120;renderSimulation();pauseSimulation();return;}
 if(state.time>=120)state.time=0;
 state.simulationPlaying=true;state.lastFrame=0;$('#twins-stage').classList.add('simulation-running');$('#simulation-play').textContent='Pause the paths Ⅱ';state.simulationFrame=requestAnimationFrame(tick);
});
$('#simulation-reset').addEventListener('click',()=>{pauseSimulation();state.time=0;renderSimulation();});
$('#time-slider').addEventListener('input',()=>{pauseSimulation();state.time=Number($('#time-slider').value);renderSimulation();if(state.time>=120)pauseSimulation();});
$$('input[name="scenario"]').forEach(input=>input.addEventListener('change',()=>{
 pauseSimulation();state.scenario=Number(input.value);state.time=0;state.hasRun=false;state.branchCorrect=false;completed.parallel=false;
 $('#b-assumption').textContent=`${state.scenario===75?'Slower':'Faster'} recovery · τ = ${state.scenario} s`;
 $$('[data-branch-answer]').forEach(button=>{button.classList.remove('correct','incorrect');button.removeAttribute('aria-pressed');});
 feedback('#branch-feedback','The assumption has changed. Play again or scrub to 120 s to see the new result.');renderSimulation();updateProgress();
}));
$$('[data-branch-answer]').forEach(button=>button.addEventListener('click',()=>{
 if(!state.hasRun){feedback('#branch-feedback','First run the model to 120 s and observe both outputs.','error');return;}
 const correct=button.dataset.branchAnswer==='assumption';state.branchCorrect=correct;completed.parallel=correct;
 $$('[data-branch-answer]').forEach(el=>{el.classList.remove('correct','incorrect');el.setAttribute('aria-pressed',String(el===button));});button.classList.add(correct?'correct':'incorrect');
 feedback('#branch-feedback',correct?'Correct. Only the recovery parameter differs. These curves do not establish real health or treatment effects.':'These curves come from hypothetical assumptions, without a real intervention or supporting clinical evidence. That conclusion is not justified.',correct?'success':'error');updateProgress();
}));
$$('[data-evidence]').forEach(button=>button.addEventListener('click',()=>{
 const open=button.getAttribute('aria-expanded')!=='true';button.setAttribute('aria-expanded',String(open));button.querySelector('.evidence-answer').hidden=!open;button.querySelector('.card-prompt').textContent=open?'Hide the evidence ↑':'Reveal the evidence ↗';
}));
const svgNS='http://www.w3.org/2000/svg';
function observationMarker(point,kind){
 const node=document.createElementNS(svgNS,kind==='check'?'path':'circle'),x=chartX(point.t),y=chartY(point.value);node.setAttribute('class',kind==='check'?'check-point':'calibration-point');
 if(kind==='check')node.setAttribute('d',`M${x},${y-6}L${x+6},${y}L${x},${y+6}L${x-6},${y}Z`);else{node.setAttribute('cx',x);node.setAttribute('cy',y);node.setAttribute('r',5);}
 const title=document.createElementNS(svgNS,'title');title.textContent=`${point.t} s: synthetic observation ${point.value} bpm`;node.append(title);return node;
}
$('#original-path').setAttribute('d',modelPath(45));
$('#update-model').addEventListener('click',()=>{
 if(state.updated)return;
 state.tau=fitTau(CALIBRATION);state.updated=true;
 $('#updated-path').setAttribute('d',modelPath(state.tau));$('#calibration-points').replaceChildren(...CALIBRATION.map(point=>observationMarker(point,'calibration')));
 $('.observation-tray').classList.add('updated');$('#model-version').textContent=`v2 · τ = ${state.tau.toFixed(1)} s`;
 $('#update-model').textContent='1. Two observations connected ✓';$('#update-model').disabled=true;$('#reveal-check').disabled=false;
 feedback('#update-feedback',`Using only the 30- and 60-second points, the recovery parameter changes from 45 to ${state.tau.toFixed(1)} s. Now reveal the held-out points to check it.`,'success');
 $('#update-chart-desc').textContent=`The original recovery parameter is 45 s; the updated value is ${state.tau.toFixed(1)} s. Green circles are synthetic calibration points at 30 and 60 s. The 90- and 120-second points remain hidden.`;
 if(!reduced.matches)$('#updated-path').animate([{opacity:0},{opacity:1}],{duration:700,easing:'ease-out'});
});
$('#reveal-check').addEventListener('click',()=>{
 if(!state.updated||state.checkRevealed)return;
 state.checkRevealed=true;$('#check-points').replaceChildren(...HOLDOUT.map(point=>observationMarker(point,'check')));
 const before=meanAbsoluteError(HOLDOUT,45),after=meanAbsoluteError(HOLDOUT,state.tau);
 $('#error-comparison').textContent=`Mean absolute error on held-out points: original ${before.toFixed(1)} → updated ${after.toFixed(1)} bpm.`;
 $('#validation-rows').replaceChildren(...HOLDOUT.map(point=>{const tr=document.createElement('tr');for(const text of [`${point.t} s`,point.value.toFixed(1),heartRate(point.t,45).toFixed(1),heartRate(point.t,state.tau).toFixed(1)]){const td=document.createElement('td');td.textContent=text;tr.append(td);}return tr;}));
 $('#update-result').hidden=false;$('#reveal-check').disabled=true;$('#reveal-check').textContent='2. Held-out points revealed ✓';
 feedback('#update-feedback','These two points did not influence the parameter update. They check performance beyond the calibration points.','success');
 feedback('#trust-feedback','The check points are revealed. What does the lower error tell you?');
 $('#update-chart-desc').textContent=`Held-out points: 86 bpm at 90 s and 80 bpm at 120 s. They were not used for calibration. Mean absolute error is ${before.toFixed(1)} bpm before updating and ${after.toFixed(1)} bpm afterwards.`;
});
$$('[data-trust-answer]').forEach(button=>button.addEventListener('click',()=>{
 if(!state.checkRevealed){feedback('#trust-feedback','Connect the calibration data first, then reveal the held-out points.','error');return;}
 const correct=button.dataset.trustAnswer==='limited';state.trustCorrect=correct;completed.trust=correct;
 $$('[data-trust-answer]').forEach(el=>{el.classList.remove('correct','incorrect');el.setAttribute('aria-pressed',String(el===button));});button.classList.add(correct?'correct':'incorrect');
 feedback('#trust-feedback',correct?'Correct. Error is lower on these held-out points. Synthetic data, few observations and a simplified model limit the conclusion.':'This is a check with synthetic teaching points, not real-person personalisation or clinical validation. It does not support a personal health conclusion.',correct?'success':'error');updateProgress();
}));
$('#restart-journey').addEventListener('click',()=>{history.replaceState(null,'','#create');location.reload();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pauseProcess();pauseSimulation();}});
reduced.addEventListener('change',()=>{pauseProcess();pauseSimulation();});
renderCards();renderPhase();renderSimulation();updateProgress();pauseProcess();pauseSimulation();
history.scrollRestoration='manual';
const initialChapter=location.hash.slice(1)||'create';showChapter(initialChapter,{focus:false,navigate:true});
window.scrollTo({top:0,behavior:'instant'});
window.addEventListener('pageshow',event=>{if(!event.persisted)window.scrollTo({top:0,behavior:'instant'});});
