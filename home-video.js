(()=>{'use strict';
const trigger=document.querySelector('#watch-intro'),dialog=document.querySelector('#intro-video-dialog'),video=document.querySelector('#intro-video');
if(!trigger||!dialog||!video)return;
trigger.hidden=false;
const fallback=document.querySelector('#intro-video-fallback');if(fallback)fallback.hidden=true;
trigger.addEventListener('click',()=>{
 dialog.showModal();
 // Playback starts only after the viewer explicitly requests the introduction.
 const playback=video.play();if(playback)playback.catch(()=>{});
});
dialog.querySelector('.intro-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{
 if(event.target!==dialog)return;
 const bounds=dialog.getBoundingClientRect();
 if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)dialog.close();
});
dialog.addEventListener('close',()=>{video.pause();trigger.focus({preventScroll:true});});
video.addEventListener('ended',()=>dialog.querySelector('[data-intro-next]').focus({preventScroll:true}));
})();
