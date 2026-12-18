export const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
export const fmtTime=(s)=>{s=Math.max(0,Number(s)||0);return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(Math.floor(s%60)).padStart(2,'0')}`};
export function timestamp(s){const ms=Math.max(0,Math.round(s*1000));return `${String(Math.floor(ms/60000)).padStart(2,'0')}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}.${String(ms%1000).padStart(3,'0')}`}
export function normalizeName(s){s=String(s||'').trim().replace(/^@/,'');return /^[A-Za-z0-9_]{2,25}$/.test(s)?s:''}
export function clipLength(total,choice){const chosen=choice==='full'?60:Number(choice);return clamp(Number.isFinite(chosen)?chosen:60,0,Math.max(0,Math.min(60,total)))}
export function parseTime(s){const parts=String(s).trim().replace(',','.').split(':');if(!parts.length||parts.length>3||parts.some(v=>!/^\d+(?:\.\d+)?$/.test(v)))return NaN;return parts.reduce((a,v)=>a*60+Number(v),0)}
const cleanText=s=>String(s||'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim().slice(0,240);
export function parseCaptions(raw,start=0,length=0){raw=String(raw||'').trim().slice(0,22000).replace(/\r/g,'');if(!raw||length<=0)return [];const out=[];if(raw.includes('-->')){const blocks=raw.split(/\n\s*\n/);for(const block of blocks){const lines=block.split('\n'),idx=lines.findIndex(v=>v.includes('-->'));if(idx<0)continue;const [a,b]=lines[idx].split('-->');const t0=parseTime(a),t1=parseTime(b.trim().split(/\s+/)[0]),text=cleanText(lines.slice(idx+1).join(' '));if(Number.isFinite(t0)&&Number.isFinite(t1)&&t1>t0&&text)out.push({start:t0,end:t1,text})}}else{const lines=raw.split('\n').map(l=>l.trim()).filter(Boolean).slice(0,200);const timed=[];for(const line of lines){const match=line.match(/^\s*(\d{1,2}:\d{2}(?:[.,]\d{1,3})?|\d{1,2}:\d{2}:\d{2}(?:[.,]\d{1,3})?|\d+(?:[.,]\d+)?)\s*\|\s*(.+)$/);if(match){const t=parseTime(match[1]),text=cleanText(match[2]);if(Number.isFinite(t)&&text)timed.push({start:t,text})}}if(timed.length){timed.sort((a,b)=>a.start-b.start);timed.forEach((v,i)=>out.push({...v,end:Math.min(timed[i+1]?.start??start+length,v.start+Math.max(2,Math.min(7,v.text.split(' ').length*.62)))}))}else{const linesClean=lines.map(cleanText).filter(Boolean);const interval=length/Math.max(1,linesClean.length);linesClean.forEach((text,i)=>out.push({start:start+i*interval,end:start+(i+1)*interval,text}))}}
 return out.filter(c=>c.end>c.start&&c.end>start&&c.start<start+length).sort((a,b)=>a.start-b.start).slice(0,200)}
export function planMontage(total,length,samples=[]){length=clamp(length,0,total);const valid=samples.filter(s=>Number.isFinite(s.t)&&Number.isFinite(s.score)&&s.t>=0&&s.t<=total);const ranked=[...valid].sort((a,b)=>b.score-a.score);const best=ranked[0];const start=total>length&&best&&best.score>0?clamp(best.t-length*.34,0,total-length):0;const peaks=[];for(const s of ranked){if(s.t<start||s.t>start+length||s.score<=0||peaks.some(p=>Math.abs(p-s.t)<2.2))continue;peaks.push(s.t);if(peaks.length>=8)break}return {start,duration:length,peaks:peaks.sort((a,b)=>a-b),analyzed:valid.length>0,peakScore:best?.score||0}}
export function motionScore(a,b){if(!a||!b||a.length!==b.length||!a.length)return 0;let delta=0,count=0;for(let i=0;i<a.length;i+=4){const x=(a[i]*.299+a[i+1]*.587+a[i+2]*.114),y=(b[i]*.299+b[i+1]*.587+b[i+2]*.114);delta+=Math.abs(x-y);count++}return count?delta/(count*255):0}
export function combineScores(samples, audio=[]){const maxMotion=Math.max(.001,...samples.map(s=>s.motion||0));const maxAudio=Math.max(.001,...audio.map(a=>a.rms||0));return samples.map(s=>{let nearest=audio.length?audio.reduce((best,a)=>Math.abs(a.t-s.t)<Math.abs(best.t-s.t)?a:best):null;return {t:s.t,score:(s.motion||0)/maxMotion*(nearest?.rms!=null ? .6 : 1)+(nearest?nearest.rms/maxAudio*.4:0)}})}
export function cropLayout(vw,vh,camera='auto',size=28,face=null){const full={x:0,y:0,w:vw,h:vh};if(camera==='none')return{camera:null,game:full,split:false};if(vw/vh<.82&&camera==='auto'){const h=Math.round(vh*.31);return{camera:{x:0,y:0,w:vw,h},game:{x:0,y:h,w:vw,h:vh-h},split:true}}if(camera==='auto'&&face){let w=clamp(Math.max(face.w*2.7,vw*.17),vw*.14,vw*.55),h=Math.min(vh,w*9/16);return{camera:{x:clamp(face.x+face.w/2-w/2,0,vw-w),y:clamp(face.y+face.h/2-h*.45,0,vh-h),w,h},game:full,split:true}}const pos=camera==='auto'?'bl':camera,w=clamp(vw*size/100,Math.min(48,vw),vw),h=Math.min(vh,w*9/16),x=pos.endsWith('r')?vw-w:0,y=pos.startsWith('b')?vh-h:0;return{camera:{x,y,w,h},game:full,split:true}}
export function zoomAt(t,start,peaks=[],enabled=true){if(!enabled)return 1;const pulse=peaks.reduce((max,p)=>Math.max(max,Math.exp(-Math.pow((t-p)/.46,2))),0);return 1+.038*(.5+.5*Math.sin(Math.max(0,t-start)*1.32))+.075*pulse}
export function suggestHeadline(cues,peaks=[]){const candidates=cues.map(c=>({text:c.text.trim(),distance:peaks.length?Math.min(...peaks.map(p=>Math.abs(p-(c.start+c.end)/2))):c.start})).filter(c=>c.text.split(/\s+/).length>=3);candidates.sort((a,b)=>a.distance-b.distance);if(!candidates.length)return '';const phrase=candidates[0].text;const chosen=phrase.length<=65?phrase:phrase.slice(0,65).replace(/\s+\S*$/,'')+'…';return chosen.slice(0,66)}
export function activeCaption(cues,t){const cue=cues.find(c=>t>=c.start&&t<c.end);if(!cue)return null;const words=cue.text.split(/\s+/).filter(Boolean);if(!words.length)return null;const progress=clamp((t-cue.start)/(cue.end-cue.start),0,.99999),current=cue.times?.length===words.length?Math.max(0,cue.times.findLastIndex(time=>time<=t)):Math.floor(progress*words.length),group=Math.floor(current/7)*7;return{words:words.slice(group,group+7),highlight:current-group}}
function rr(ctx,x,y,w,h,r){r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function cover(ctx,media,src,dst,zoom=1,focus=.5,fit=false){if(!media||!src||src.w<=0||src.h<=0)return;const {x,y,w,h}=dst;ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();if(fit){const bg=Math.max(w/src.w,h/src.h);const bw=src.w*bg,bh=src.h*bg;ctx.filter='blur(20px) brightness(.42)';ctx.drawImage(media,src.x,src.y,src.w,src.h,x+(w-bw)/2,y+(h-bh)/2,bw,bh);ctx.filter='none';const f=Math.min(w/src.w,h/src.h);const dw=src.w*f,dh=src.h*f;ctx.drawImage(media,src.x,src.y,src.w,src.h,x+(w-dw)/2,y+(h-dh)/2,dw,dh)}else{const destRatio=w/h,srcRatio=src.w/src.h;let sw=src.w,sh=src.h;if(srcRatio>destRatio)sw=src.h*destRatio;else sh=src.w/destRatio;sw/=zoom;sh/=zoom;const sx=src.x+(src.w-sw)*clamp(focus,0,1),sy=src.y+(src.h-sh)/2;ctx.drawImage(media,sx,sy,sw,sh,x,y,w,h)}ctx.restore()}
function wordmark(ctx,x,y,size,center=true){ctx.save();ctx.textAlign=center?'center':'left';ctx.textBaseline='middle';ctx.font=`italic 950 ${size}px Arial, sans-serif`;ctx.shadowColor='#081932';ctx.shadowBlur=15;ctx.shadowOffsetY=3;const grad=ctx.createLinearGradient(x-160,y-30,x+160,y+24);grad.addColorStop(0,'#e6f4ff');grad.addColorStop(.55,'#8bd2ff');grad.addColorStop(1,'#43a5ff');ctx.fillStyle=grad;ctx.fillText('HURRICANE FA',x,y);ctx.restore()}
function wrapText(ctx,text,maxWidth,limit=2){const words=text.split(/\s+/).filter(Boolean);let lines=[],line='';for(const word of words){const test=line?line+' '+word:word;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word}else line=test}if(line)lines.push(line);if(lines.length>limit){lines=lines.slice(0,limit);let last=lines[limit-1];while(ctx.measureText(last+'…').width>maxWidth&&last.length)last=last.slice(0,-1);lines[limit-1]=last+'…'}return lines}
function banner(ctx,name,y){const user='@'+(name||'TON_PSEUDO').toUpperCase();ctx.save();ctx.translate(27,y-30);ctx.rotate(-.021);ctx.font='900 29px Arial, sans-serif';let uw=clamp(ctx.measureText(user).width+44,170,452);rr(ctx,0,0,uw,55,12);const gradient=ctx.createLinearGradient(0,0,uw,55);gradient.addColorStop(0,'#54c0ff');gradient.addColorStop(1,'#1878ef');ctx.fillStyle=gradient;ctx.fill();ctx.fillStyle='#f8fcff';ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillText(user,17,28,uw-29);const markw=190;rr(ctx,uw-4,0,markw,55,12);ctx.fillStyle='#f4f9ff';ctx.fill();ctx.fillStyle='#09254f';ctx.font='italic 900 18px Arial, sans-serif';ctx.textAlign='center';ctx.fillText('HURRICANE FA',uw-4+markw/2,28,markw-15);ctx.restore()}
function titleCard(ctx,title,y,alpha=1){if(!title)return;ctx.save();ctx.globalAlpha=alpha;ctx.translate(360,y);ctx.rotate(-.012);const w=642, fontSize=title.length>42?32:38;ctx.font=`900 ${fontSize}px Arial, sans-serif`;const lines=wrapText(ctx,title.toUpperCase(),w-55,2),h=lines.length*(fontSize+7)+38;rr(ctx,-w/2,-h/2+6,w,h,16);ctx.fillStyle='#2d9dff';ctx.fill();rr(ctx,-w/2,-h/2,w,h,16);ctx.fillStyle='#f6f9ff';ctx.shadowColor='#050e25';ctx.shadowBlur=16;ctx.shadowOffsetY=8;ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.fillStyle='#07162b';ctx.textAlign='center';ctx.textBaseline='middle';lines.forEach((line,i)=>ctx.fillText(line,0,(i-(lines.length-1)/2)*(fontSize+7),w-40));ctx.restore()}
function paintCaption(ctx,caption,y){if(!caption)return;const {words,highlight}=caption;let rows=[[]],total=0;ctx.save();ctx.font='900 37px Arial, sans-serif';for(let i=0;i<words.length;i++){const w=ctx.measureText(words[i].toUpperCase()).width,ww=Math.min(w,620);if(total+ww+12>620&&rows[rows.length-1].length){rows.push([]);total=0}rows[rows.length-1].push({word:words[i].toUpperCase(),w:ww,i});total+=ww+12}ctx.textBaseline='middle';ctx.textAlign='left';ctx.lineJoin='round';ctx.lineWidth=7;ctx.strokeStyle='#030810';ctx.shadowColor='#000';ctx.shadowBlur=8;const rowHeight=45;rows.forEach((row,idx)=>{const rowWidth=row.reduce((sum,w)=>sum+w.w+12,0)-12;let x=(720-rowWidth)/2;row.forEach(item=>{const py=y+idx*rowHeight;ctx.strokeText(item.word,x,py,item.w);ctx.fillStyle=item.i===highlight?'#ffeb57':'#ffffff';ctx.fillText(item.word,x,py,item.w);x+=item.w+12})});ctx.restore()}
function placeholder(ctx,split){const top=split?392:0;const bg=ctx.createLinearGradient(0,0,720,1280);bg.addColorStop(0,'#182d4e');bg.addColorStop(.6,'#0c182d');bg.addColorStop(1,'#071122');ctx.fillStyle=bg;ctx.fillRect(0,0,720,1280);ctx.strokeStyle='#4b78ac30';ctx.lineWidth=1;for(let i=-1280;i<720;i+=52){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+1280,1280);ctx.stroke()}ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 28px Arial';ctx.fillStyle='#8daed1';if(split){ctx.fillText('TA FACECAM',360,174);ctx.strokeStyle='#5e99cd55';rr(ctx,243,92,234,160,20);ctx.stroke()}ctx.fillText('TON GAMEPLAY',360,top+(1280-top)*.67);ctx.font='18px Arial';ctx.fillStyle='#6f90b8';ctx.fillText('Importe un clip pour voir le rendu',360,top+(1280-top)*.67+38)}
export function renderFrame(canvas,media,opts={}){const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)return;const W=canvas.width,H=canvas.height;ctx.setTransform(W/720,0,0,H/1280,0,0);ctx.clearRect(0,0,720,1280);ctx.fillStyle='#081222';ctx.fillRect(0,0,720,1280);const split=opts.camera!=='none';const top=split?392:0;const t=Number(opts.t)||0,start=Number(opts.start)||0,effects=opts.effects!==false;const ready=Boolean(media&&media.readyState>=2&&media.videoWidth>0);if(ready){const layout=cropLayout(media.videoWidth,media.videoHeight,opts.camera||'auto',Number(opts.camSize)||28,opts.face);const z=zoomAt(t,start,opts.peaks||[],effects);if(layout.camera)cover(ctx,media,layout.camera,{x:0,y:0,w:720,h:top},1+(z-1)*.52,.5);cover(ctx,media,layout.game,{x:0,y:top,w:720,h:1280-top},z,(Number(opts.gameFocus??50))/100,opts.gameMode==='fit');const shade=ctx.createLinearGradient(0,top,0,Math.min(1280,top+260));shade.addColorStop(0,'#06172e99');shade.addColorStop(1,'#06172e00');ctx.fillStyle=shade;ctx.fillRect(0,top,720,260)}else placeholder(ctx,split);if(split){ctx.fillStyle='#49b7ff';ctx.fillRect(0,top-3,720,6);ctx.fillStyle='#0c345c';ctx.fillRect(0,top+3,720,3)}banner(ctx,opts.name,split?top:66);wordmark(ctx,360,split?top+76:143,46);const since=t-start;const headline=opts.headline||'LE MEILLEUR DU LIVE';const titleAlpha=effects&&ready?clamp((6.2-since)/.7,0,1):1;if(titleAlpha>0)titleCard(ctx,headline,split?top+207:260,titleAlpha);paintCaption(ctx,activeCaption(opts.captions||[],t),split?top+360:425);const bottomGrad=ctx.createLinearGradient(0,1180,0,1280);bottomGrad.addColorStop(0,'#07112700');bottomGrad.addColorStop(1,'#07112770');ctx.fillStyle=bottomGrad;ctx.fillRect(0,1180,720,100);ctx.fillStyle='#65bfff';ctx.fillRect(0,1275,720,5);ctx.setTransform(1,0,0,1,0,0)}

// Absolute times in the original file keep subtitles aligned after recutting.
export function speechCues(sections,duration) {
  const cues=[];
  let group=[],last=0;
  function flush() {
    if (!group.length) return;
    cues.push({start:group[0].start,end:group.at(-1).end,
      text:group.map(w=>w.text).join(' '),times:group.map(w=>w.start)});
    group=[];
  }
  for(const section of sections) {
    const limit=Math.min(duration,section.end);
    const chunks=section.chunks?.length ? section.chunks : [{text:section.text,timestamp:[0,limit-section.start]}];
    for(const [index,chunk] of chunks.entries()) {
      const phrase=cleanText(chunk.text);
      if(!phrase) continue;
      const [a,b]=chunk.timestamp||[];
      const next=chunks[index+1]?.timestamp?.[0];
      const start=Math.max(last,section.start+(Number.isFinite(a)?a:0));
      const words=phrase.split(/\s+/);
      const stop=Number.isFinite(b)&&section.start+b>start ? section.start+b :
        Number.isFinite(next)&&section.start+next>start ? section.start+next : start+Math.max(.25,words.length*.35);
      const end=Math.min(limit, Math.max(start+.02,stop));
      if(end<=start) continue;
      const step=(end-start)/words.length;
      for(let i=0;i<words.length;i++) {
        const t=start+step*i;
        if(group.length && (t-last>.45 || group.length>=5 ||
          group.map(w=>w.text).join(' ').length+words[i].length>29)) flush();
        last=start+(i+1)*step;
        group.push({text:words[i],start:t,end:last});
        if(/[.!?…]$/.test(words[i])) flush();
      }
    }
    flush();
  }
  return cues;
}

export function monoPcm(buffer) {
  const n=buffer.length, mono=new Float32Array(n);
  for(let c=0;c<buffer.numberOfChannels;c++){
    const data=buffer.getChannelData(c);
    for(let i=0;i<n;i++)mono[i]+=data[i]/buffer.numberOfChannels;
  }
  return mono;
}
