import {clamp,fmtTime,timestamp,normalizeName,clipLength,speechCues,monoPcm,planMontage,motionScore,combineScores,renderFrame} from '/studio-core.js?v=7';
const $=id=>document.getElementById(id), video=$('sourceVideo'),canvas=$('previewCanvas');
let file=null,fileURL='',resultURL='',total=0,plan={start:0,duration:0,peaks:[],analyzed:false},face=null,manualStart=false,busy='',job=0,cancelled=false,raf=0,recorder=null,audioCtx=null,audioSource=null,audioDest=null,monitor=null,loaded=false;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function notice(message='',error=false){const el=$('studioNotice');el.textContent=message;el.classList.toggle('hidden',!message);el.classList.toggle('error',error)}
function analysisStatus(message=''){$('analysisStatus').textContent=message}
function showProgress(message,percent){$('progressWrap').classList.remove('hidden');$('progressText').textContent=message;$('progressPercent').textContent=`${Math.round(clamp(percent,0,100))} %`;$('progressBar').setAttribute?.('aria-valuenow',String(Math.round(clamp(percent,0,100))));$('progressBar').style.width=`${clamp(percent,0,100)}%`}
function hideProgress(){$('progressWrap').classList.add('hidden')}
function ensureActive(seq){if(seq!==job||cancelled)throw Error('ANNULÉ')}
function startJob(mode){if(busy)throw Error('Une opération est déjà en cours.');stopPlayback();busy=mode;cancelled=false;const seq=++job;notice('');updateControls();return seq}
function finishJob(seq){if(seq!==job)return;busy='';cancelled=false;recorder=null;hideProgress();updateControls();draw()}
function updateControls(){const name=normalizeName($('twitchName').value),has=loaded&&!!file;const disabled=!!busy;['videoFile','twitchName','headline','cameraMode','gameMode','camSize','gameFocus','length','resolution','startAt','effects','autoCaptions','retryCaptions','testEncoder','removeFile'].forEach(id=>$(id).disabled=disabled);$('dropZone').classList.toggle('busy',disabled);$('analyseBtn').disabled=!has||disabled;const blocked=captionsEnabled()&&!['ready','silent'].includes(captionState);
$('exportBtn').disabled=!has||!name||disabled||!canExport()||blocked;
$('exportLabel').textContent=has&&captionState==='working'?'Sous-titres en cours…':'Générer la vidéo';
$('lastResult').disabled=disabled;
statusText('exportHelp',!has?'':!name?'Renseigne ton pseudo Twitch pour générer la vidéo (2 à 25 lettres, chiffres ou _).':!canExport()?'Ce navigateur ne prend pas en charge l’export vidéo.':'');
$('captionRows').inert=disabled;$('previewPlay').disabled=!has||disabled;$('seek').disabled=!has||disabled;$('trimControls').classList.toggle('hidden',!has);$('camSize').disabled=disabled||$('cameraMode').value==='none'||$('cameraMode').value==='auto'&&!!face;}
function canExport(){return typeof MediaRecorder!=='undefined'&&typeof canvas.captureStream==='function'&&(window.AudioContext||window.webkitAudioContext)}
function currentOpts(t=video.currentTime||plan.start||0){return{t,start:plan.start,peaks:plan.peaks,name:normalizeName($('twitchName').value),headline:$('headline').value.trim(),camera:$('cameraMode').value,camSize:Number($('camSize').value),gameFocus:Number($('gameFocus').value),gameMode:$('gameMode').value,effects:$('effects').checked,face,captions:captionsEnabled()?cues:[]}}
function draw(){renderFrame(canvas,loaded?video:null,currentOpts(loaded?video.currentTime:0));const t=loaded?clamp(video.currentTime-plan.start,0,plan.duration):0;$('seek').value=String(t);$('timeReadout').textContent=`${fmtTime(t)} / ${fmtTime(plan.duration)}`;const playing=loaded&&!video.paused&&!busy;
  $('previewPlay').classList.toggle('is-playing',!!playing);
  $('previewPlay').setAttribute?.('aria-label',playing?'Mettre en pause':'Lire l’aperçu');}
function playbackLoop(){raf=0;draw();if(!video.paused&&!video.ended){if(!busy&&video.currentTime>=plan.start+plan.duration){stopPlayback();draw();return}raf=requestAnimationFrame(playbackLoop)}}
function startLoop(){if(!raf)raf=requestAnimationFrame(playbackLoop)}
function stopPlayback(){video.pause();if(raf){cancelAnimationFrame(raf);raf=0}if(monitor)monitor.gain.value=0}
video.addEventListener('play',startLoop);video.addEventListener('pause',()=>{if(raf){cancelAnimationFrame(raf);raf=0}draw()});video.addEventListener('seeked',draw);video.addEventListener('loadeddata',draw);
let resultFile=null;
function statusText(id,message='',error=false){
  const node=$(id);
  node.textContent=message;
  node.classList.toggle('hidden',!message);
  node.classList.toggle('error',error);
}
function showEditor(){
  $('resultVideo').pause();
  $('previewEditor').classList.remove('hidden');
  $('resultWrap').classList.add('hidden');
  $('lastResult').classList.toggle('hidden',!resultFile);
}
function showResult(){
  if(!resultFile)return;
  stopPlayback();
  $('previewEditor').classList.add('hidden');
  $('resultWrap').classList.remove('hidden');
  $('resultHeading').focus({preventScroll:true});
  $('resultWrap').scrollIntoView({block:'nearest'});
}
function clearResult(){
  if(resultURL)URL.revokeObjectURL(resultURL);
  resultFile=null;resultURL='';
  showEditor();
  $('resultVideo').removeAttribute('src');$('resultVideo').load();
  $('downloadBtn').removeAttribute('href');
  $('openResult').removeAttribute('href');
  statusText('saveStatus');
}
function presentResult(blob,name,width,height){
  const ext=blob.type.toLowerCase().includes('mp4')?'mp4':'webm';
  const filename='HurricaneFA_'+name+'_'+Date.now()+'.'+ext;
  const output=new File([blob],filename,{type:'video/'+ext});
  const nextURL=URL.createObjectURL(output);
  clearResult();
  resultFile=output;resultURL=nextURL;
  $('resultVideo').src=resultURL;
  $('openResult').href=resultURL;
  $('downloadBtn').href=resultURL;
  $('downloadBtn').download=filename;
  $('downloadBtn').textContent='Télécharger la vidéo ('+ext.toUpperCase()+')';
  $('resultMeta').textContent=width+' × '+height+' · '+(output.size/1024/1024).toFixed(1).replace('.',',')+' Mo';
  $('saveAsBtn').classList.toggle('hidden',typeof window.showSaveFilePicker!=='function'||window.self!==window.top);
  let shareable=false;
  try {shareable=typeof navigator.share==='function'&&navigator.canShare({files:[output]})}catch{}
  $('shareBtn').classList.toggle('hidden',!shareable);
  showResult();
}
$('downloadBtn').addEventListener('click',()=>{
  if(resultFile)statusText('saveStatus','Cherche « '+resultFile.name+' » dans tes téléchargements. Si rien ne se passe, ouvre la vidéo dans un nouvel onglet pour l’enregistrer.');
});
$('saveAsBtn').addEventListener('click',async()=>{
  const output=resultFile;
  if(!output)return;
  let writer;
  try{
    const handle=await window.showSaveFilePicker({
      suggestedName:output.name,
      types:[{description:'Vidéo Hurricane FA',accept:{[output.type]:[output.type==='video/mp4'?'.mp4':'.webm']}}]
    });
    writer=await handle.createWritable();
    await writer.write(output);
    await writer.close();
    if(resultFile===output)statusText('saveStatus','Vidéo enregistrée sous « '+handle.name+' ».');
  }catch(error){
    if(writer)try{await writer.abort()}catch{}
    if(resultFile===output)statusText('saveStatus',error.name==='AbortError'?'Enregistrement annulé. Ton montage reste disponible.':'Enregistrement impossible. Essaie « Télécharger la vidéo » ou ouvre la vidéo dans un nouvel onglet.',error.name!=='AbortError');
  }
});
$('shareBtn').addEventListener('click',async()=>{
  const output=resultFile;
  if(!output)return;
  try{
    await navigator.share({files:[output]});
    if(resultFile===output)statusText('saveStatus');
  }catch(error){
    if(resultFile===output)statusText('saveStatus',error.name==='AbortError'?'Partage annulé. Ton montage reste disponible.':'Partage indisponible. Utilise « Télécharger la vidéo ».',error.name!=='AbortError');
  }
});
$('backToEdit').addEventListener('click',()=>{showEditor();$('previewEditor').scrollIntoView({block:'nearest'})});
$('lastResult').addEventListener('click',showResult);
function resetSource(){statusText('fileStatus');stopPlayback();loaded=false;file=null;resetCaptions();total=0;plan={start:0,duration:0,peaks:[],analyzed:false};face=null;manualStart=false;if(fileURL){URL.revokeObjectURL(fileURL);fileURL=''}video.removeAttribute('src');video.load();$('videoFile').value='';$('fileInfo').classList.add('hidden');$('dropZone').classList.remove('hidden');clearResult();analysisStatus('');updateTrim();updateControls();draw()}
function waitForMedia(event,condition,timeout=12000){if(condition?.())return Promise.resolve();return new Promise((resolve,reject)=>{let timer;const clean=()=>{clearTimeout(timer);video.removeEventListener(event,on);video.removeEventListener('error',err)};const on=()=>{clean();resolve()};const err=()=>{clean();reject(Error('Le navigateur ne peut pas lire cette vidéo. Essaie un fichier MP4 ou WebM.'))};timer=setTimeout(()=>{clean();reject(Error('La vidéo n’a pas pu être lue.'))},timeout);video.addEventListener(event,on,{once:true});video.addEventListener('error',err,{once:true})})}
async function seekTo(t,timeout=2500){if(!loaded&&video.readyState<1)throw Error('Charge d’abord un clip.');t=clamp(t,0,Math.max(0,video.duration-.01));if(Math.abs(video.currentTime-t)<.035&&video.readyState>=2)return;const p=waitForMedia('seeked',null,timeout);video.currentTime=t;await p}
function updateTrim(){if(loaded){const duration=clipLength(total,$('length').value);plan.duration=duration;plan.start=clamp(plan.start,0,Math.max(0,total-duration));$('startAt').max=String(Math.max(0,total-duration));$('startAt').value=String(plan.start);$('startAt').disabled=!!busy||total-duration<.05;$('startLabel').textContent=fmtTime(plan.start);$('durationLabel').textContent=`${fmtTime(plan.duration)} · fin à ${fmtTime(plan.start+plan.duration)}`;$('seek').max=String(plan.duration)}else{$('seek').max='0';$('startLabel').textContent='00:00';$('durationLabel').textContent=''}draw()}
async function loadFile(next){
  if(!next||busy)return;
  notice('');
  $('videoFile').value='';
  if(!(next.type.startsWith('video/')||/\.(mp4|mov|webm|m4v|avi|mkv)$/i.test(next.name))){
    statusText('fileStatus','Sélectionne un fichier vidéo MP4, MOV ou WebM.',true);
    return;
  }
  if(!next.size||next.size>200*1024*1024){
    statusText('fileStatus',!next.size?'Ce fichier est vide. Choisis une autre vidéo.':'Ce fichier dépasse 200 Mo. Coupe le clip ou exporte-le en 720p avant de réessayer.',true);
    return;
  }
  resetSource();
  const seq=startJob('load');
  statusText('fileStatus','Ouverture du clip…');
  try{
    file=next;fileURL=URL.createObjectURL(next);
    video.muted=true;video.preload='auto';video.src=fileURL;video.load();
    await waitForMedia('loadedmetadata',()=>video.readyState>=1);
    ensureActive(seq);
    if(!video.videoWidth||!video.videoHeight)throw Error('Aucune image lisible. Essaie un MP4 encodé en H.264.');
    if(!Number.isFinite(video.duration)||video.duration<1||video.duration>180)
      throw Error('Choisis un clip de 1 seconde à 3 minutes.');
    total=video.duration;loaded=true;
    await waitForMedia('loadeddata',()=>video.readyState>=2,15000);
    ensureActive(seq);
    plan={start:0,duration:clipLength(total,$('length').value),peaks:[],analyzed:false};
    $('fileName').textContent=next.name;
    $('fileMeta').textContent=video.videoWidth+' × '+video.videoHeight+' · '+fmtTime(total)+' · '+(next.size/1024/1024).toFixed(1)+' Mo';
    $('fileInfo').classList.remove('hidden');$('dropZone').classList.add('hidden');
    statusText('fileStatus');
    updateTrim();
    if(captionsEnabled())transcribe();
    analysisStatus('Clip chargé.');
    if(!canExport())statusText('fileStatus','Ce navigateur ne permet pas de générer la vidéo. Ouvre le studio directement dans Chrome, Edge ou Safari à jour.',true);
  }catch(e){
    if(e.message!=='ANNULÉ'){
      resetSource();
      statusText('fileStatus',e.message,true);
    }
  }finally{finishJob(seq)}
}
async function ensureAudio(){const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error('La capture audio n’est pas disponible dans ce navigateur.');if(!audioCtx){try{audioCtx=new C({sampleRate:48000})}catch{audioCtx=new C()}audioSource=audioCtx.createMediaElementSource(video);audioDest=audioCtx.createMediaStreamDestination();monitor=audioCtx.createGain();monitor.gain.value=0;audioSource.connect(audioDest);audioSource.connect(monitor);monitor.connect(audioCtx.destination)}if(audioCtx.state==='suspended')await audioCtx.resume();video.muted=false;return audioDest.stream.getAudioTracks()[0]}
async function tryFace(){if(typeof window.FaceDetector!=='function'||video.videoWidth/video.videoHeight<.82)return null;try{const c=document.createElement('canvas'),scale=Math.min(1,480/video.videoWidth);c.width=Math.round(video.videoWidth*scale);c.height=Math.round(video.videoHeight*scale);c.getContext('2d').drawImage(video,0,0,c.width,c.height);const detector=new window.FaceDetector({fastMode:true,maxDetectedFaces:3});const found=await Promise.race([detector.detect(c),wait(1200).then(()=>[])]);const candidates=found.map(f=>f.boundingBox).filter(b=>b&&(b.x+b.width/2<c.width*.40||b.x+b.width/2>c.width*.60)).sort((a,b)=>b.width*b.height-a.width*a.height);const b=candidates[0];return b?{x:b.x/scale,y:b.y/scale,w:b.width/scale,h:b.height/scale}:null}catch{return null}}
async function audioPeaks(){
  if(!file||needsPlayback||(!decoded&&(file.size>45*1024*1024||total>120)))return [];
  try {
    const data=await Promise.race([pcmForClip(),wait(6500).then(()=>null)]);
    if(!data)return [];
    const sr=16000, out=[];
    for(let t=.25;t<Math.min(data.length/sr,total);t+=.5){
      let sum=0,n=0;
      const lo=Math.max(0,Math.floor((t-.2)*sr)),hi=Math.min(data.length,Math.floor((t+.2)*sr));
      for(let i=lo;i<hi;i+=4){sum+=data[i]*data[i];n++}
      out.push({t,rms:n?Math.sqrt(sum/n):0});
    }
    return out;
  }catch{return []}
}
async function analyzeCore(seq){if(!loaded)throw Error('Importe un clip vidéo.');showProgress('Analyse du mouvement…',0);const audioPromise=audioPeaks(),scratch=document.createElement('canvas');scratch.width=96;scratch.height=54;const ctx=scratch.getContext('2d',{willReadFrequently:true});const list=[];let previous=null;const count=clamp(Math.ceil(total/.7),8,30);for(let i=0;i<count;i++){ensureActive(seq);const t=clamp((i+.3)/count*total,0,Math.max(0,total-.05));try{await seekTo(t,1800);ensureActive(seq);ctx.drawImage(video,0,0,96,54);const img=ctx.getImageData(0,0,96,54).data;list.push({t,motion:motionScore(previous,img)});previous=new Uint8ClampedArray(img);if(i===Math.min(3,count-1)&&$('cameraMode').value==='auto')face=await tryFace()}catch(e){if(e.message==='ANNULÉ')throw e}showProgress(`Analyse des images (${i+1}/${count})`,(i+1)/count*85)}ensureActive(seq);showProgress('Recherche des moments forts…',90);const audio=await audioPromise;ensureActive(seq);const length=clipLength(total,$('length').value),computed=planMontage(total,length,combineScores(list,audio));if(manualStart)computed.start=clamp(plan.start,0,Math.max(0,total-length));if(!list.length){computed.start=manualStart?plan.start:0;computed.analyzed=false}plan=computed;updateTrim();try{await seekTo(plan.start)}catch{}showProgress('Analyse terminée',100);analysisStatus(list.length?`Montage préparé : ${fmtTime(plan.start)} à ${fmtTime(plan.start+plan.duration)}${audio.length?' · analyse image + son':' · analyse des images'}${face?' · facecam repérée':''}.`:'Recadrage prêt ; l’analyse automatique n’a pas pu lire toutes les images.');draw()}
async function runAnalysis(){if(!loaded||busy)return;const seq=startJob('analysis');try{await analyzeCore(seq);notice('Montage prêt à prévisualiser. Ajuste le cadrage si nécessaire.')}catch(e){notice(e.message==='ANNULÉ'?'Analyse annulée.':e.message,e.message!=='ANNULÉ')}finally{finishJob(seq)}}
// Some browsers advertise MP4 support and reject the codec only on the
// first encoded frame. Negotiate with real frames, not just isTypeSupported().
class EncoderFault extends Error {}
const verifiedFormats=new Map();
function encodingOptions(width){
  const formats=['video/mp4','video/webm;codecs=vp8,opus','', 'video/webm;codecs=vp9,opus','video/webm'];
  const sizes=[width,...(width===1080?[720]:[]),540];
  const options=[];
  for(const w of sizes){
    for(const mime of formats){
      if(mime&&typeof MediaRecorder.isTypeSupported==='function'){
        try{if(!MediaRecorder.isTypeSupported(mime))continue}catch{continue}
      }
      options.push({width:w,height:Math.round(w*16/9),fps:w===width?30:24,mime});
    }
  }
  const known=verifiedFormats.get(width);
  if(!known)return options;
  return [known,...options.filter(opt=>opt.mime!==known.mime||opt.width!==known.width)];
}

function recordFrames(seq,source,audioTrack,format,probe){
  return new Promise((resolve,reject)=>{
    let output,rec,interval,deadline,stopping=false,settled=false,started=Date.now(),lastMove=started,lastTime=0;
    const chunks=[];
    const done=(error,result)=>{
      if(settled)return;
      settled=true;
      clearInterval(interval);
      clearTimeout(deadline);
      if(rec){
        rec.onerror=rec.ondataavailable=rec.onstop=null;
        if(rec.state!=='inactive')try{rec.stop()}catch{}
      }
      if(recorder===rec)recorder=null;
      if(!probe)stopPlayback();
      output?.getVideoTracks().forEach(t=>t.stop());
      if(error)reject(error);else resolve(result);
    };
    const fail=()=>done(new EncoderFault('Encodeur non compatible'));
    const stop=()=>{
      if(stopping||settled)return;
      stopping=true;
      clearInterval(interval);
      deadline=setTimeout(fail,6000);
      try{rec.stop()}catch{fail()}
    };
    const tick=()=>{
      if(settled||stopping)return;
      if(cancelled||job!==seq)return done(Error('ANNULÉ'));
      const now=Date.now();
      if(probe){
        const pen=source.getContext('2d');
        pen.fillStyle='#061127';pen.fillRect(0,0,source.width,source.height);
        pen.fillStyle='#37baff';pen.fillRect(0,0,source.width,Math.floor((now-started)*source.height/850));
        if(now-started>=850)stop();
        return;
      }
      const elapsed=clamp(video.currentTime-plan.start,0,plan.duration);
      if(elapsed>lastTime+.008){lastTime=elapsed;lastMove=now}
      showProgress('Génération du montage en '+format.width+'p…',elapsed/Math.max(.1,plan.duration)*99);
      if(video.ended||video.currentTime>=plan.start+plan.duration-.025){
        draw();stop();
      }else if(now-lastMove>12000){
        done(Error('La lecture du clip est bloquée. Garde le studio au premier plan et relance la génération.'));
      }
    };
    try{
      output=source.captureStream(format.fps);
      const tracks=[...output.getVideoTracks()];
      if(audioTrack)tracks.push(audioTrack);
      const stream=new MediaStream(tracks);
      // Let the browser select a supported profile, level and bitrate.
      rec=recorder=format.mime?new MediaRecorder(stream,{mimeType:format.mime}):new MediaRecorder(stream);
      rec.onerror=fail;
      rec.ondataavailable=event=>{if(event.data?.size)chunks.push(event.data)};
      rec.onstop=()=>{
        if(cancelled||job!==seq)return done(Error('ANNULÉ'));
        if(!stopping||!chunks.length)return fail();
        const type=(chunks[0]?.type||rec.mimeType||format.mime||'video/webm').split(';')[0];
        const blob=new Blob(chunks,{type});
        if(blob.size<1000)return fail();
        done(null,blob);
      };
      rec.start();
      if(settled)return;
      interval=setInterval(tick,probe?33:55);
      if(probe){tick();return}
      draw();
      Promise.resolve(video.play()).then(tick,()=>done(Error('Le navigateur a interrompu la lecture. Relance la génération en laissant cet onglet ouvert.')));
    }catch{fail()}
  });
}

async function verifySample(blob,format){
  const test=document.createElement('video'),url=URL.createObjectURL(blob);
  try{
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new EncoderFault()),4000);
      test.onloadeddata=()=>{
        clearTimeout(timer);
        if(test.videoWidth===format.width&&test.videoHeight===format.height)resolve();
        else reject(new EncoderFault());
      };
      test.onerror=()=>{clearTimeout(timer);reject(new EncoderFault())};
      test.playsInline=true;test.muted=true;test.preload='auto';test.src=url;test.load();
    });
  }finally{
    test.onloadeddata=test.onerror=null;
    test.removeAttribute('src');test.load();URL.revokeObjectURL(url);
  }
}
async function encodeWithFallback(seq,track,width,probe=false){
  const source=probe?document.createElement('canvas'):canvas;
  const options=encodingOptions(width);
  for(const [index,format] of options.entries()){
    ensureActive(seq);
    if(index){
      showProgress('Essai d’un autre format…',0);
      await wait(100);
      ensureActive(seq);
    }
    source.width=format.width;source.height=format.height;
    if(!probe){
      stopPlayback();
      await seekTo(plan.start,5000);
      ensureActive(seq);draw();
    }
    try{
      const blob=await recordFrames(seq,source,track,format,probe);
      ensureActive(seq);
      if(probe)await verifySample(blob,format);
      ensureActive(seq);
      verifiedFormats.set(width,format);
      return {blob,format};
    }catch(error){
      ensureActive(seq);
      if(!(error instanceof EncoderFault))throw error;
      verifiedFormats.delete(width);
    }
  }
  throw Error('Aucun format vidéo compatible trouvé. Essaie le studio dans Chrome, Edge ou Safari à jour, hors du navigateur intégré. Ton clip est toujours chargé ici.');
}

async function testEncoder(){
  if(busy)return;
  if(!canExport()){notice('L’export vidéo est indisponible dans ce navigateur.',true);return}
  const seq=startJob('test');
  const width=Number($('resolution').value)||720;
  let tone;
  try{
    showProgress('Vérification de l’export…',0);
    const track=await ensureAudio();
    ensureActive(seq);
    // Silent test, no microphone, clip data, upload or downloaded sample.
    tone=audioCtx.createOscillator();
    const mute=audioCtx.createGain();mute.gain.value=0;
    tone.connect(mute);mute.connect(audioDest);tone.start();
    const {blob,format}=await encodeWithFallback(seq,track,width,true);
    const label=blob.type.includes('mp4')?'MP4':'WebM';
    notice('Test réussi. Le navigateur a créé et relu une vidéo '+label+' en '+format.width+' × '+format.height+'. Ce réglage sera utilisé pour ton prochain montage.');
  }catch(e){notice(e.message==='ANNULÉ'?'Test annulé.':e.message,true)}
  finally{
    if(tone){try{tone.stop();tone.disconnect()}catch{}}
    finishJob(seq);
  }
}
$('testEncoder').addEventListener('click',testEncoder);

async function exportMontage(){
  if(!loaded||busy||captionsEnabled()&&!['ready','silent'].includes(captionState))return;
  const name=normalizeName($('twitchName').value);
  if(!name){notice('Renseigne ton nom Twitch.',true);$('twitchName').focus();return}
  if(!canExport()){notice('L’export n’est pas compatible avec ce navigateur.',true);return}
  const seq=startJob('export');
  const width=Number($('resolution').value)||720;
  try{
    const track=await ensureAudio();ensureActive(seq);
    if(!plan.analyzed)await analyzeCore(seq);
    ensureActive(seq);
    monitor.gain.value=0;
    showProgress('Préparation de la vidéo…',0);
    const {blob,format}=await encodeWithFallback(seq,track,width);
    ensureActive(seq);
    presentResult(blob,name,format.width,format.height);
    if(format.width!==width)statusText('saveStatus','Résolution ajustée à '+format.width+' × '+format.height+' pour assurer la compatibilité avec cet appareil.');
    if(document.dispatchEvent)document.dispatchEvent(new Event('hc:exported'));
    showProgress('Montage terminé',100);
  }catch(e){
    notice(e.message==='ANNULÉ'?'Génération annulée.':e.message,true);
  }finally{
    stopPlayback();
    canvas.width=width;canvas.height=Math.round(width*16/9);
    if(loaded){try{await seekTo(plan.start)}catch{}}
    finishJob(seq);
  }
}
let captionWorker=null, captionGeneration=0, captionTimer=0, cues=[], captionState='idle', decoded=null;
const captionsEnabled=()=>$('autoCaptions').checked;
function captionStatus(state,label) {
  captionState=state;
  for (const id of ['speechStatus','speechHint']) {
    $(id).dataset.state=state;
    $(id).textContent=label;
  }
  $('speechHint').classList.toggle('hidden',!['working','error','silent'].includes(state));
  $('retryCaptions').classList.toggle('hidden',state!=='error');
  $('transcript').classList.toggle('hidden',state!=='ready');
  updateControls();
}
function cancelCaptions() {
  ++captionGeneration;
  stopCapture?.(); stopCapture=null;
  clearTimeout(captionTimer);
  if(captionWorker) captionWorker.terminate();
  captionWorker=null;
}
function resetCaptions() {
  cancelCaptions();
  cues=[]; decoded=null; needsPlayback=false;
  $('captionRows').replaceChildren();
  $('transcript').open=false;
  captionStatus('idle',captionsEnabled()?'La transcription commence à l’import. Le premier chargement du modèle peut prendre quelques minutes.':'Sous-titres désactivés.');
}
function showTranscript() {
  const rows=document.createDocumentFragment();
  for(const cue of cues) {
    const row=document.createElement('label'), input=document.createElement('input');
    row.textContent=fmtTime(cue.start);
    input.value=cue.text; input.maxLength=110;
    input.setAttribute('aria-label','Sous-titre à '+timestamp(cue.start));
    input.addEventListener('input',()=>{
      cue.text=input.value.trim();
      showEditor(); draw();
    });
    row.append(input); rows.append(row);
  }
  $('captionRows').replaceChildren(rows);
}
// Some browsers play a video container but do not expose its audio to
// decodeAudioData. Read the local media element silently in that case.
let stopCapture=null, needsPlayback=false;
async function pcmFromPlayback(seq) {
  const Audio=window.AudioContext||window.webkitAudioContext;
  const ctx=new Audio({sampleRate:16000});
  const media=document.createElement('video');
  const data=new Float32Array(Math.ceil(total*16000));
  media.playsInline=true;
  media.src=fileURL;
  const source=ctx.createMediaElementSource(media);
  let processor;
  try {
    if(ctx.state!=='running')await Promise.race([ctx.resume(),wait(1200)]);
    if(ctx.state!=='running'||seq!==captionGeneration)throw Error('playback');
    processor=ctx.createScriptProcessor(2048,1,1);
    source.connect(processor);
    processor.connect(ctx.destination);
    let pos=0,second=-1;
    return await new Promise((resolve,reject)=>{
      stopCapture=()=>reject(Error('stop'));
      media.onerror=()=>reject(Error('playback'));
      processor.onaudioprocess=e=>{
        if(media.paused||media.readyState<2||seq!==captionGeneration||pos>=data.length)return;
        const chunk=e.inputBuffer.getChannelData(0);
        data.set(chunk.subarray(0,data.length-pos),pos);
        pos+=chunk.length;
        if(Math.floor(media.currentTime)!==second){
          second=Math.floor(media.currentTime);
          captionStatus('working','Lecture du son… '+fmtTime(second)+' / '+fmtTime(total));
        }
      };
      media.onended=()=>resolve(data);
      media.play().catch(reject);
    });
  }finally{
    if(seq===captionGeneration)stopCapture=null;
    media.pause(); media.removeAttribute('src'); media.load();
    source.disconnect();processor?.disconnect();
    await ctx.close().catch(()=>{});
  }
}
async function pcmForClip() {
  if(decoded) return decoded;
  const source=file;
  decoded=(async()=>{
    const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    if(!Offline) throw Error('audio');
    const ctx=new Offline(1,1,16000);
    const audio=await ctx.decodeAudioData(await source.arrayBuffer());
    if(!audio.numberOfChannels||!audio.length) return new Float32Array();
    return monoPcm(audio);
  })();
  return decoded;
}
function captionFailure(seq,label) {
  if(seq!==captionGeneration)return;
  cancelCaptions();
  captionStatus('error',label+' Réessaie ou désactive les sous-titres pour exporter sans texte.');
}
async function transcribe() {
  if(!file||!loaded||!captionsEnabled())return;
  cancelCaptions();
  const seq=captionGeneration;
  const watchdog=()=>{
    clearTimeout(captionTimer);
    captionTimer=setTimeout(()=>captionFailure(seq,'La transcription a pris trop de temps.'),180000);
  };
  captionStatus('working','Extraction du son…');
  watchdog();
  let buffer;
  try {
    if(!needsPlayback) {
      try {buffer=await pcmForClip()} catch {
        if(seq!==captionGeneration)return;
        needsPlayback=true;
        decoded=null;
      }
    }
    if(!buffer) {
      clearTimeout(captionTimer);
      captionTimer=setTimeout(()=>captionFailure(seq,'Lecture interrompue.'),(total+20)*1000);
      buffer=await pcmFromPlayback(seq);
      if(seq!==captionGeneration)return;
      decoded=Promise.resolve(buffer);
      needsPlayback=false;
      watchdog();
    }
  } catch {
    if(seq!==captionGeneration)return;
    decoded=null;
    captionFailure(seq,'Piste audio illisible ou absente. Essaie un MP4 avec son AAC.');
    return;
  }
  if(seq!==captionGeneration)return;
  if(!buffer.some(x=>Math.abs(x)>.002)){
    clearTimeout(captionTimer);
    captionStatus('silent','Aucun son détecté. La vidéo sera générée sans sous-titres.');
    return;
  }
  const loadError='Impossible de charger Whisper. Vérifie ta connexion internet.';
  try {
    captionStatus('working','Préparation des sous-titres…');
    const worker=captionWorker=new Worker('/caption-worker.js?v=7',{type:'module'});
    worker.onerror=()=>captionFailure(seq,loadError);
    worker.onmessageerror=()=>captionFailure(seq,'La transcription a été interrompue.');
    worker.onmessage=({data})=>{
      if(seq!==captionGeneration)return;
      watchdog();
      if(data.type==='loading')captionStatus('working',data.label);
      if(data.type==='speech')captionStatus('working','Transcription en français… '+(data.seconds?fmtTime(data.seconds)+' / ':'')+fmtTime(data.total));
      if(data.type==='error')captionFailure(seq,data.phase==='loading'?loadError:'Impossible de transcrire le son de ce clip.');
      if(data.type!=='done')return;
      cancelCaptions();
      cues=speechCues(data.sections,total);
      if(cues.length){
        showTranscript();
        captionStatus('ready','Sous-titres prêts · '+cues.length+(cues.length===1?' passage':' passages'));
      }else captionStatus('silent','Aucune parole reconnue. La vidéo sera générée sans sous-titres.');
      draw();
    };
    const samples=buffer.slice();
    worker.postMessage({samples},[samples.buffer]);
  }catch{captionFailure(seq,loadError)}
}
$('autoCaptions').addEventListener('change',()=>{
  showEditor();
  if(!captionsEnabled()){
    cancelCaptions();captionStatus('off','Sous-titres désactivés.');
  }else if(cues.length)captionStatus('ready','Sous-titres prêts.');
  else if(loaded)transcribe();
  else resetCaptions();
  draw();
});
$('retryCaptions').addEventListener('click',()=>{if(!busy)transcribe()});
function cancel(){if(!busy)return;cancelled=true;stopPlayback();if(recorder&&recorder.state!=='inactive')try{recorder.stop()}catch{}showProgress('Annulation…',0)}
$('menuBtn').addEventListener('click',()=>$('sidebar').classList.toggle('open'));
$('videoFile').addEventListener('change',e=>loadFile(e.target.files?.[0]));$('removeFile').addEventListener('click',()=>{resetSource();notice('')});['dragenter','dragover'].forEach(type=>$('dropZone').addEventListener(type,e=>{e.preventDefault();if(!busy)$('dropZone').classList.add('dragging')}));['dragleave','drop'].forEach(type=>$('dropZone').addEventListener(type,e=>{e.preventDefault();$('dropZone').classList.remove('dragging');if(type==='drop'&&!busy)loadFile(e.dataTransfer.files?.[0])}));
for(const id of ['twitchName','headline','cameraMode','gameMode','camSize','gameFocus','length','resolution','startAt','effects']){
  $(id).addEventListener('input',()=>{if(resultFile)showEditor()});
}
$('twitchName').addEventListener('input',()=>{updateControls();draw()});['headline','effects','gameMode','cameraMode'].forEach(id=>$(id).addEventListener('input',()=>{updateControls();draw()}));$('camSize').addEventListener('input',()=>{$('camSizeLabel').textContent=$('camSize').value+' %';draw()});$('gameFocus').addEventListener('input',()=>{const v=Number($('gameFocus').value);$('gameFocusLabel').textContent=v===50?'Centre':v<50?'Gauche':'Droite';draw()});$('length').addEventListener('change',()=>{if(loaded){manualStart=false;plan.analyzed=false;updateTrim();seekTo(plan.start).catch(()=>{})}});$('resolution').addEventListener('change',()=>{if(!busy){const w=Number($('resolution').value);canvas.width=w;canvas.height=Math.round(w*16/9);draw()}});$('startAt').addEventListener('input',()=>{manualStart=true;plan.start=clamp(Number($('startAt').value),0,Math.max(0,total-plan.duration));updateTrim();seekTo(plan.start).catch(()=>{})});$('seek').addEventListener('input',()=>{if(loaded&&!busy){stopPlayback();seekTo(plan.start+Number($('seek').value)).catch(()=>{})}});$('previewPlay').addEventListener('click',async()=>{if(!loaded||busy)return;if(!video.paused){stopPlayback();draw();return}try{await ensureAudio();monitor.gain.value=1;if(video.currentTime<plan.start||video.currentTime>=plan.start+plan.duration-.05)await seekTo(plan.start);await video.play()}catch(e){notice(e.message,true)}});$('analyseBtn').addEventListener('click',runAnalysis);$('exportBtn').addEventListener('click',exportMontage);$('cancelBtn').addEventListener('click',cancel);document.addEventListener('visibilitychange',()=>{if(document.hidden&&(busy==='export'||busy==='test'))cancel()});window.addEventListener('pagehide',event=>{if(event.persisted){stopPlayback();return}cancelCaptions();cancel();if(fileURL)URL.revokeObjectURL(fileURL);if(resultURL)URL.revokeObjectURL(resultURL);audioCtx?.close().catch(()=>{})});updateControls();draw();
