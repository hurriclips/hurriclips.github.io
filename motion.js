'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const root=document.documentElement;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const precise=matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)');
 const control='a[href],button:not(:disabled),[type="checkbox"]:not(:disabled),select:not(:disabled),.drop-zone:not(.busy),summary';
 const get=k=>{try{return localStorage.getItem('hc:'+k)}catch{return null}};
 const set=(k,v)=>{try{localStorage.setItem('hc:'+k,v)}catch{}};
 const sound=$('soundBtn');
 const Context=window.AudioContext||window.webkitAudioContext;
 let enabled=get('sounds')!=='off',ctx,bus,toneTime=-1;
 const unlocked=()=>ctx?.state==='running';
 function showSound(){
   if(!sound)return;
   if(!Context){sound.hidden=true;return}
   const on=!!(enabled&&unlocked());
   sound.setAttribute('aria-pressed',String(on));
   sound.title=on?'Couper les sons':'Activer les sons';
   sound.setAttribute('aria-label',sound.title);
 }
 function unlock(){
   if(!Context||!enabled)return;
   try{
     if(!ctx){
       ctx=new Context();
       bus=ctx.createGain();
       bus.gain.value=.46;
       bus.connect(ctx.destination);
       ctx.onstatechange=showSound;
     }
     if(!unlocked())ctx.resume().then(showSound).catch(showSound);
     showSound();
   }catch{showSound()}
 }
 function isPlaying(){
   return !!document.querySelector('dialog[open] iframe')||['sourceVideo','resultVideo'].some(id=>$(id)&&!$(id).paused);
 }
 // Short, harmonically related notes use a separate bus from the studio's video stream.
 function ping(kind='hover',index=0){
   if(!enabled||!unlocked()||document.hidden||isPlaying())return;
   const now=ctx.currentTime;
   if(kind==='hover'&&now-toneTime<.08)return;
   toneTime=now;
   const f=[523.25,659.26,783.99,987.77,1174.66][index%5]||659.26;
   function note(hz,duration,level,offset=0,end=hz,shape='sine'){
     const oscillator=ctx.createOscillator(),gain=ctx.createGain(),t=now+offset;
     oscillator.type=shape;
     oscillator.frequency.setValueAtTime(hz,t);
     oscillator.frequency.exponentialRampToValueAtTime(end,t+duration*.74);
     gain.gain.setValueAtTime(.0001,t);
     gain.gain.exponentialRampToValueAtTime(level,t+.006);
     gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
     oscillator.connect(gain);gain.connect(bus);
     oscillator.start(t);oscillator.stop(t+duration+.01);
     oscillator.onended=()=>{oscillator.disconnect();gain.disconnect()};
   }
   if(kind==='hover'){note(f*.84,.102,.091,0,f);note(f*2,.078,.024,.014,f*2.08)}
   else if(kind==='tap'){note(555,.095,.15,0,244,'triangle');note(996,.072,.062,.015,840)}
   else if(kind==='save'){note(660,.17,.13);note(988,.25,.115,.06)}
   else {note(523,.22,.11);note(659,.23,.1,.074);note(784,.34,.115,.144)}
 }
 showSound();
 function firstGesture(e){
   if(e.target.closest?.('#soundBtn'))return;
   if(enabled&&!unlocked())unlock();
 }
 document.addEventListener('pointerdown',firstGesture,{capture:true,passive:true});
 document.addEventListener('keydown',firstGesture,true);
 sound?.addEventListener('click',()=>{
   enabled=!(enabled&&unlocked());
   set('sounds',enabled?'on':'off');
   if(enabled)unlock();
   if(bus)bus.gain.setTargetAtTime(enabled ? .46 : 0,ctx.currentTime,.009);
   showSound();
   if(enabled&&ctx){if(unlocked())ping('save');else ctx.resume().then(()=>ping('save')).catch(()=>{})}
 });
 document.addEventListener('pointerover',e=>{
   if(e.pointerType!=='mouse'||!enabled)return;
   const el=e.target.closest(control);
   if(!el||el.contains(e.relatedTarget)||el===sound)return;
   if(!ctx&&get('sounds')==='on')unlock();
   let key=el.dataset.note;
   if(key==null)key=({home:0,trends:1,recent:2,favorites:3})[el.dataset.nav]??(el.matches('.primary')?3:1);
   ping('hover',Number(key));
 },{passive:true});
 document.addEventListener('click',e=>{
   const el=e.target.closest(control);
   if(el&&el!==sound)ping(['favorite','like'].includes(el.dataset.action)||el.id==='downloadBtn'?'save':'tap');
 },true);
 document.addEventListener('hc:exported',()=>ping('finish'));

 const menu=$('menuBtn'),nav=$('sidebar'),finder=document.querySelector('.find-wrap'),input=$('searchInput');
 function closeMenu(){nav?.classList.remove('open');menu?.setAttribute('aria-expanded','false')}
 function find(show){
   if(!finder)return;
   finder.classList.toggle('open',show);
   if(show){closeMenu();input.focus()}
   else input.blur();
 }
 menu?.addEventListener('click',()=>{
   find(false);
   setTimeout(()=>menu.setAttribute('aria-expanded',String(nav.classList.contains('open'))),0);
 });
 nav?.addEventListener('click',e=>{if(e.target.closest('.nav'))closeMenu()});
 $('findBtn')?.addEventListener('click',()=>find(!finder.classList.contains('open')));
 finder?.querySelector('.dismiss')?.addEventListener('click',()=>{
   input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));find(false);
 });
 document.addEventListener('click',e=>{
   if(!e.target.closest('#sidebar,#menuBtn'))closeMenu();
   if(!e.target.closest('.find-wrap'))finder?.classList.remove('open');
 });
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'){closeMenu();find(false)}
   if(!finder||document.querySelector('dialog[open]'))return;
   if(((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')||(e.key==='/'&&!e.target.matches('input,select,textarea,[contenteditable]'))){
     e.preventDefault();find(true);
   }
 });

 const halo=$('cursorHalo');
 let x=-100,y=-100,currentX=-100,currentY=-100,frame=0,last=null,nextTarget=null,dirty=false;
 // Coalesce high-frequency mouse input into one read and write per frame.
 function positionHighlight(){
     const target=nextTarget;
     if(last!==target){resetTarget();last=target}
     if(!target)return;
     const r=target.getBoundingClientRect();
     const dx=(x-r.left)/r.width,dy=(y-r.top)/r.height;
     target.style.setProperty('--mouse-x',dx*100+'%');target.style.setProperty('--mouse-y',dy*100+'%');
     if(target.classList.contains('hero')){
       target.style.setProperty('--hero-x',(dx-.5)*12+'px');
       target.style.setProperty('--hero-y',(dy-.5)*10+'px');
     }else if(target.classList.contains('creator')||target.classList.contains('clip-card')){
       target.style.setProperty('--tilt-x',(dy-.5)*-8+'deg');target.style.setProperty('--tilt-y',(dx-.5)*9+'deg');
     }
 }
 function paint(){
   if(dirty){dirty=false;positionHighlight()}
   currentX+=(x-currentX)*.32;currentY+=(y-currentY)*.32;
   halo.style.transform='translate3d('+currentX+'px,'+currentY+'px,0) translate(-50%,-50%)';
   frame=Math.abs(x-currentX)>.3||Math.abs(y-currentY)>.3?requestAnimationFrame(paint):0;
 }
 function resetTarget(){
   if(!last)return;
   ['--mouse-x','--mouse-y','--hero-x','--hero-y','--tilt-x','--tilt-y'].forEach(prop=>last.style.removeProperty(prop));
   last=null;
 }
 function hide(){cancelAnimationFrame(frame);frame=0;dirty=false;nextTarget=null;halo?.classList.remove('visible');resetTarget()}
 if(halo){
   document.addEventListener('pointermove',e=>{
     if(!precise.matches||e.pointerType!=='mouse'||root.classList.contains('still'))return;
     x=e.clientX;y=e.clientY;
     if(!halo.classList.contains('visible')){currentX=x;currentY=y}
     halo.classList.add('visible');
     halo.classList.toggle('hot',!!e.target.closest(control));
     if(!frame)frame=requestAnimationFrame(paint);
     nextTarget=e.target.closest('.hero,.creator,.clip-card,.login-page,.drop-zone');
     dirty=true;
   },{passive:true});
   root.addEventListener('pointerleave',hide,{passive:true});window.addEventListener('blur',hide);
   document.addEventListener('pointerdown',e=>{
     if(!precise.matches||root.classList.contains('still')||e.pointerType!=='mouse'||!e.target.closest(control))return;
     const r=document.createElement('span');r.className='click-ripple';r.setAttribute('aria-hidden','true');
     r.style.left=e.clientX+'px';r.style.top=e.clientY+'px';document.body.appendChild(r);
     setTimeout(()=>r.remove(),600);
   },{passive:true});
 }
 // Wind and sparks are confined to the banner. Stop drawing when offscreen.
 let scene=null,windFrame=0,visible=false,previous=0;
 const observer='IntersectionObserver' in window?new IntersectionObserver(([entry])=>{
   if(entry.target!==scene)return;
   visible=entry.isIntersecting;animate();
 }):null;
 let paused=get('paused')==='true';
 const motes=Array.from({length:48},()=>({x:Math.random(),y:Math.random(),z:Math.random(),p:Math.random()*6.28}));
 function animate(){
   cancelAnimationFrame(windFrame);
   if(!scene||!visible||paused||reduced.matches||document.hidden)return;
   const pen=scene.getContext('2d');
   if(!pen)return;
   function wind(now){
     if(!scene?.isConnected||paused||reduced.matches||document.hidden)return;
     windFrame=requestAnimationFrame(wind);

     const dt=Math.min(.06,(now-previous)/1000);previous=now;
     const w=scene.clientWidth,h=scene.clientHeight;
     if(!w||!h)return;
     if(scene.width!==w||scene.height!==h){scene.width=w;scene.height=h}
     pen.clearRect(0,0,w,h);
     for(const m of motes){
       m.x=(m.x+dt*(.03+.09*m.z))%1;
       m.y=(m.y+1-dt*(.018+.12*m.z))%1;
       const px=m.x*w,py=m.y*h+Math.sin(m.p+now*.0008)*13;
       const energy=(.45+.35*Math.sin(m.p+now*.002))*(m.x<.42 ? .32 : .85);
       pen.strokeStyle='rgba(121,208,255,'+energy+')';pen.lineWidth=.4+1.1*m.z;
       pen.beginPath();pen.moveTo(px,py);pen.lineTo(px+2+7*m.z,py-1-3*m.z);pen.stroke();
     }
   }
   windFrame=requestAnimationFrame(wind);
 }
 function setScene(){
   const next=document.querySelector('.wind');
   if(next!==scene){
     observer?.disconnect();scene=next;visible=!observer;
     if(scene)observer?.observe(scene);
   }
   root.classList.toggle('still',paused||reduced.matches);
   const button=document.querySelector('.pause-scene');
   if(button){
     button.title=paused?'Relancer les animations':'Mettre les animations en pause';
     button.setAttribute('aria-label',button.title);
   }
   if(paused||reduced.matches)hide();
   animate();
 }
 setScene();
 const content=$('content');
 if(content&&!$('sourceVideo'))new MutationObserver(setScene).observe(content,{childList:true});
 document.addEventListener('click',e=>{
   if(!e.target.closest('.pause-scene'))return;
   paused=!paused;set('paused',String(paused));setScene();
 });
 reduced.addEventListener?.('change',setScene);
 document.addEventListener('visibilitychange',animate);
 document.addEventListener('error',e=>{if(e.target instanceof HTMLImageElement&&e.target.closest('.thumb,.modal-content'))e.target.remove()},true);
})();
