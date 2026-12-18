'use strict';
const $=id=>document.getElementById(id), storage={get(k,d){try{return JSON.parse(localStorage.getItem('hc:'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('hc:'+k,JSON.stringify(v))}catch{}}};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shapes={home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',flame:'<path d="M12 22c4 0 7-3 7-7 0-3-2-5-3-6 0 4-2 5-2 5 1-5-2-9-5-12 1 6-5 8-5 13 0 4 3 7 8 7z"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',bookmark:'<path d="M6 4h12v17l-6-4-6 4z"/>',twitch:'<path d="M4 3h17v12l-5 5h-4l-3 3v-3H4zM9 8v5m6-5v5"/>',sparkles:'<path d="m12 2 2.5 6.5L21 11l-6.5 2.5L12 20l-2.5-6.5L3 11l6.5-2.5zM19 3v4m-2-2h4M5 18v4m-2-2h4"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="8"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',plus:'<path d="M12 5v14M5 12h14"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',play:'<path d="m9 5 12 7-12 7z" fill="currentColor" stroke="none"/>',video:'<rect x="3" y="5" width="13" height="14" rx="2"/><path d="m16 9 5-3v12l-5-3"/>',eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',share:'<path d="M12 16V3m-5 5 5-5 5 5M4 13v7h16v-7"/>',activity:'<path d="M2 12h5l4-8 3 16 3-8h5"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',trash:'<path d="M3 6h18M8 6V3h8v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',check:'<path d="m4 12 5 5L20 6"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',users:'<circle cx="9" cy="8" r="3"/><path d="M2 20v-2a7 7 0 0 1 14 0v2m1-15a3 3 0 0 1 0 6m5 9v-2a5 5 0 0 0-4-5"/>',stop:'<rect x="5" y="5" width="14" height="14" rx="2"/>',external:'<path d="M13 3h8v8m0-8L10 14M10 4H4v16h16v-6"/>'};
Object.assign(shapes,{
  spotlight:'<path d="M13 2c1 6-5 7-3 12-2-1-3-2-3-5-7 7-1 13 5 13s13-8 1-20Z"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  people:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a6 6 0 0 1 6-5h2a6 6 0 0 1 6 5v1M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 4 5v1"/>',
  twitchMark:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M3 1h20v14l-6 6h-5l-3 3H6v-3H1V6Zm2 2v14h5v3l3-3h4l4-4V3Zm6 4h2v6h-2zm5 0h2v6h-2z"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  cut:'<circle cx="6" cy="6" r="3.3"/><circle cx="6" cy="18" r="3.3"/><path d="m8.4 8.4 12 12M8.4 15.6l12-12"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  sort:'<path d="M3 8h10m4 0h4M3 16h4m4 0h10"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>',
  chevron:'<path d="m6 9 6 6 6-6"/>',
  shuffle:'<path d="M3 6h3c6 0 6 12 12 12h3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3m0 6 3 3-3 3"/>'
});
const icon=n=>`<i data-icon="${n}"></i>`;function icons(){document.querySelectorAll('i[data-icon]:empty').forEach(el=>{el.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${shapes[el.dataset.icon]||''}</svg>`})}

Object.assign(shapes,{
  youtube:'<rect x="2" y="5" width="20" height="14" rx="4" fill="currentColor" stroke="none"/><path d="M10 9v6l5-3z" fill="#141728" stroke="none"/>',
  dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><path stroke-width="3" d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/>',
  link:'<path d="m9 15 6-6m-5-3 2-2a5.65 5.65 0 0 1 8 8l-2 2M6 10l-2 2a5.65 5.65 0 0 0 8 8l2-2"/>'
});
const routes={home:'Accueil',channels:'Chaînes',trends:'Tendances',recent:'Derniers clips',favorites:'Mes favoris'};
const readRoute=()=>Object.hasOwn(routes,location.hash.slice(1))?location.hash.slice(1):'home';
const savedSet=k=>new Set([storage.get(k,[])].flat().filter(id=>typeof id==='string'&&!/^d\d+$/.test(id)));
const likes=savedSet('likes'),favorites=savedSet('favorites');
const still=()=>document.documentElement.classList.contains('still');
const current=id=>collection.find(c=>c.id===id);
const external='target="_blank" rel="noopener noreferrer"';
let collection=[],route=readRoute(),sort=route==='trends'?'popular':'recent',search='',channel='';
let loading=true,loadError=false,toastTimer,randomTimer,lastPick,opened='',closeEffect;

function toast(message){
  $('toast').textContent=message;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3000);
}
function status(){
  $('favCount').textContent=collection.filter(c=>favorites.has(c.id)).length||'';
  icons();
}
function navigate(next){
  closePlayer(false);
  route=next;sort=route==='trends'?'popular':'recent';
  search=channel=$('searchInput').value='';
  location.hash=next;
  $('sidebar').classList.remove('open');
  renderPage();
}
function publicButtons(){
  return `<button class="btn primary" data-action="random" ${!collection.length?'disabled':''}>${icon('dice')} Clip au hasard</button>
    <button class="btn glass" data-action="explore">${icon('grid')} Voir les clips</button>`;
}
const fold=s=>rosterKey(s).normalize('NFD').replace(/\p{Diacritic}/gu,'');
const platformIcon=c=>c.platform==='Twitch'?'twitchMark':c.platform==='YouTube'?'youtube':'video';
function creator(c){
  return c.platform==='Twitch'?officialByLogin.get(c.login):null;
}
function channelMatch(c){
  const p=creator(c);
  return [c.channel,p?.label,p?.login,c.href.split('/').pop()].some(v=>v&&fold(v).includes(fold(search)));
}
function filtered(){
  const rows=collection.filter(c=>(route!=='favorites'||favorites.has(c.id))&&(!channel||channel===c.id)
    &&(!search||channelMatch(c)||fold(c.title).includes(fold(search))));
  if(sort==='popular') rows.sort((a,b)=>(b.views||0)-(a.views||0));
  if(sort==='short') rows.sort((a,b)=>ClipKit.seconds(a.duration)-ClipKit.seconds(b.duration));
  if(sort==='name') rows.sort((a,b)=>a.channel.localeCompare(b.channel,'fr'));
  return rows;
}
function action(c,name){
  const flag=name==='favorite'?favorites.has(c.id):likes.has(c.id);
  const [symbol,label]=name==='share'?['share','Partager le clip']:name==='favorite'?
    ['bookmark',flag?'Retirer des favoris':'Ajouter aux favoris']:['heart',flag?'Retirer le like':'Aimer'];
  return `<button class="card-action ${name}${name!=='share'&&flag?' on':''}" data-action="${name}" data-id="${esc(c.id)}"
    title="${label}" aria-label="${label}" ${name==='share'?'':'aria-pressed="'+flag+'"'}>${icon(symbol)}</button>`;
}
function card(c,i){
  return `<article class="clip-card" data-clip="${esc(c.id)}">
    <div class="tile-media">
      <button class="thumb" data-action="open" data-id="${esc(c.id)}" aria-label="Lire ${esc(c.title)}">
        <span class="placeholder-thumb">${icon(platformIcon(c))}</span>
        ${c.img?`<img loading="${i<3?'eager':'lazy'}" decoding="async" src="${esc(c.img)}" alt="" referrerpolicy="no-referrer">`:''}
        <span class="tag ${c.platform}">${icon(platformIcon(c))}${c.platform}</span>
        <span class="play-circle">${icon('play')}</span>
        ${c.duration?`<span class="duration">${esc(c.duration)}</span>`:''}
      </button>
    </div>
    <div class="clip-body">
      <button class="clip-title" data-action="open" data-id="${esc(c.id)}">${esc(c.title)}</button>
      <div class="clip-line">${credit(c)}<div class="clip-options">${action(c,'like')}${action(c,'favorite')}${action(c,'share')}</div></div>
    </div>
  </article>`;
}
function directory(rows){
  const extras=matchingCreators(search).filter(p=>!collection.some(c=>creator(c)===p));
  const links=rows.map(c=>`<article class="channel-row profile-entry">
    ${credit(c)}
    <button data-action="open" data-id="${esc(c.id)}" class="associated">
     <span class="mini-still">${c.img?`<img src="${esc(c.img)}" alt="" loading="lazy">`:''}${icon('play')}</span>
     <span>${esc(c.title)}<small>${c.platform} · ${esc(c.duration)}</small></span>
    </button>
  </article>`).join('');
  return `${links?`<div class="channel-grid">${links}</div>`:''}
    ${extras.length?`<section class="crew expanded other-crew" id="crew">
      <div class="section-top"><h2>${icon('twitchMark')}Autres chaînes Hurricane FA</h2></div>
      <div class="crew-list">${extras.map(p=>`<a class="creator" href="https://www.twitch.tv/${p.login}" ${external}>
          <span class="profile-ring">${portrait(p)}<span class="platform">${icon('twitchMark')}</span></span>
          <strong>${esc(p.label)}</strong><small>@${esc(p.login)}</small></a>`).join('')}</div>
    </section>`:''}
    ${!links&&!extras.length?empty('Aucune chaîne trouvée','Essaie un autre nom.',clearButton()):''}`;
}
function clearButton(){return `<button class="btn secondary" data-action="clear">Effacer les filtres</button>`}
function filters(){
  const choices=collection.filter(c=>route!=='favorites'||favorites.has(c.id)).sort((a,b)=>a.channel.localeCompare(b.channel,'fr'));
  if(!choices.length||route==='channels')return '';
  return `<div class="feed-tools">
    <label class="sorting">${icon('people')}<select id="channelFilter" class="sort" aria-label="Filtrer par chaîne">
      <option value="">Toutes les chaînes</option>
      ${choices.map(c=>`<option value="${esc(c.id)}" ${channel===c.id?'selected':''}>${esc(creator(c)?.label||c.channel)}</option>`).join('')}
    </select>${icon('chevron')}</label>
    <label class="sorting">${icon('sort')}<select class="sort" id="sortSelect" aria-label="Trier les clips">
      ${Object.entries({recent:'Derniers ajouts',popular:'Populaires',short:'Plus courts',name:'Chaîne A–Z'}).map(([v,t])=>`<option value="${v}" ${sort===v?'selected':''}>${t}</option>`).join('')}
    </select>${icon('chevron')}</label>
  </div>`;
}
function feed(){
  const rows=filtered(),isDirectory=route==='channels',query=!!(search||channel),saved=route==='favorites';
  const heading=isDirectory?'Chaînes à la une':query?'Résultats':saved?'Clips sauvegardés':route==='home'?'La sélection':'Clips';
  const none=query?empty('Aucun clip trouvé','Essaie une autre chaîne ou un autre titre.',clearButton()):
    saved?empty('Aucun favori pour le moment','Clique sur le marque-page d’un clip pour le retrouver ici.','<button class="btn secondary" data-nav="home">Explorer les clips</button>'):
    empty('Aucun clip pour le moment','La sélection arrive bientôt.');
  return `<section id="feed">
    <div class="section-top">
      <h2 aria-live="polite">${icon(isDirectory?'people':saved?'bookmark':'spotlight')}${heading}
        <span class="crew-count">${rows.length}</span></h2>
      ${filters()}
    </div>
    ${search?`<button class="query-clear" data-action="clear">« ${esc(search)} » ${icon('x')}</button>`:''}
    ${loading?'<div role="status" class="shimmer">Chargement des clips…</div>':
    loadError&&!collection.length?empty('Sélection indisponible','La connexion a été interrompue.','<button class="btn primary" data-action="retry">Réessayer</button>'):
    isDirectory?directory(rows):`<div class="clips">${rows.length?rows.map(card).join(''):none}</div>`}
  </section>`;
}
function publicFeed(){
  return feed()+`<div class="home-crew">${gallery()}</div>`;
}
function render(){
  stopPreview();
  clearTimeout(randomTimer);
  $('content').classList.toggle('searching',!!search);
  $('content').setAttribute?.('data-route',route);
  document.querySelectorAll('.nav').forEach(n=>{
    const active=n.dataset.nav===route;
    n.classList.toggle('active',active);
    if(active)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current');
  });
  const intro={channels:'Retrouve chaque créateur et son moment le plus drôle.',recent:'Les derniers coups de cœur de la sélection.',trends:'Les extraits les plus vus lors de leur sélection.',favorites:'Tes clips préférés, enregistrés sur cet appareil.'};
  $('content').innerHTML=route==='home'?home():title(routes[route],intro[route])+feed();
  status();
}
function refreshFeed(restore=''){
  stopPreview();
  $('content').classList.toggle('searching',!!search);
  $('feed').outerHTML=feed();
  status();
  if(restore)$(restore)?.focus({preventScroll:true});
  if(!still())$('feed').querySelector('.clips,.channel-grid')?.animate?.([{opacity:.3,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});
}

// Only one official preview is mounted. A quick pointer pass never starts a player.
let hovered=null, previewTimer=0, preview=null;
function stopPreview(){
  clearTimeout(previewTimer);
  preview?.remove();
  hovered?.classList.remove('previewing');
  hovered=null;preview=null;
}
function previewClip(thumb){
  stopPreview();
  const c=current(thumb.dataset.id);
  if(!c||opened||still())return;
  hovered=thumb;
  previewTimer=setTimeout(()=>{
    if(hovered!==thumb||!thumb.isConnected||!thumb.matches(':hover')||opened||still())return;
    const frame=document.createElement('iframe');
    frame.className='silent-preview '+c.platform;
    frame.title='Aperçu muet sur '+c.platform;
    frame.tabIndex=-1;
    frame.setAttribute('aria-hidden','true');
    frame.allow='autoplay; encrypted-media';
    frame.referrerPolicy='strict-origin-when-cross-origin';
    frame.addEventListener('load',()=>{
      if(frame!==preview)return;
      frame.classList.add('visible');
      thumb.classList.add('previewing');
    },{once:true});
    frame.src=ClipKit.embed(c,true,location.hostname);
    preview=frame;
    thumb.parentElement.append(frame);
  },360);
}
document.addEventListener('pointerover',e=>{
  if(e.pointerType!=='mouse'||!window.matchMedia?.('(hover:hover) and (pointer:fine)').matches)return;
  const thumb=e.target.closest('.thumb');
  if(thumb&&!thumb.contains(e.relatedTarget))previewClip(thumb);
});
document.addEventListener('pointerout',e=>{
  if(hovered?.contains(e.target)&&!hovered.contains(e.relatedTarget))stopPreview();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPreview()});
window.addEventListener('blur',stopPreview);
window.addEventListener('pagehide',stopPreview);
if(window.MutationObserver)new MutationObserver(()=>{if(still())stopPreview()})
  .observe(document.documentElement,{attributes:true,attributeFilter:['class']});

// Each shared URL opens the same clip, including after a page reload.
const sharedURL=c=>location.origin+'/?clip='+encodeURIComponent(c.id);
const playerID=()=>new URLSearchParams(location.search).get('clip');
function openClip(id,link=true){
  const c=current(id);
  if(!c){toast('Ce clip ne fait plus partie de la sélection.');return}
  stopPreview();
  closeEffect?.cancel();
  opened=lastPick=id;
  const src=ClipKit.embed(c,false,location.hostname);
  $('modalBody').innerHTML=`<h2 id="playerTitle">${esc(c.title)}</h2>
    <div class="player-credit">${credit(c)}<span>${GTA_CATEGORY} · ${esc(c.duration||c.platform)}</span></div>
    <iframe class="modal-video ${c.platform}" src="${src}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" title="Lecteur ${c.platform} — ${esc(c.title)}"></iframe>
    <div class="player-tools"><a href="${esc(c.video)}" ${external} class="source-link">${icon(platformIcon(c))} Voir sur ${c.platform}</a>
      <button class="btn secondary" data-action="share" data-id="${esc(id)}">${icon('share')} Partager</button>
      ${collection.length>1?`<button class="btn primary" data-action="random">${icon('dice')} Clip au hasard</button>`:''}
    </div><div id="shareStatus" role="status" aria-live="polite"></div>`;
  icons();
  if(!$('modal').open)$('modal').showModal();
  if(!still())$('modalBody').animate?.([{opacity:0,transform:'scale(.965) translateY(14px)'},{opacity:1,transform:'none'}],{duration:380,easing:'cubic-bezier(.22,.74,.19,1)'});
  if(link&&window.history){
    const u=new URL(location.href);
    u.searchParams.set('clip',id);
    if(window.history.state?.player || playerID())window.history.replaceState(window.history.state,'',u);
    else window.history.pushState({player:true},'',u);
  }
}
function closePlayer(animate=true,historyChange=false){
  if(!$('modal').open)return;
  clearTimeout(randomTimer);
  opened='';
  stopPreview();
  const finish=()=>{
    $('modal').close();
    $('modalBody').innerHTML='';
    closeEffect=null;
  };
  if(!historyChange&&playerID()){
    const u=new URL(location.href);u.searchParams.delete('clip');
    window.history.replaceState(null,'',u);
  }
  closeEffect?.cancel();
  const target=$('modalBody');
  if(!animate||still()||!target.animate)return finish();
  target.querySelector('iframe')?.removeAttribute('src');
  closeEffect=target.animate([{opacity:1},{opacity:0,transform:'scale(.96) translateY(9px)'}],{duration:300,easing:'ease-in',fill:'forwards'});
  closeEffect.onfinish=()=>{closeEffect.cancel();finish()};
}
function reportShare(message){
  if($('modal').open)$('shareStatus').textContent=message;
  else toast(message);
}
async function share(c){
  const url=sharedURL(c);
  if(navigator.share){
    try{await navigator.share({title:c.title+' · Hurriclips',url});return}
    catch(e){if(e.name==='AbortError')return}
  }
  try{await navigator.clipboard.writeText(url);reportShare('Lien du clip copié !')}
  catch{window.prompt('Copie le lien de ce clip',url)}
}
function drawClip(button){
  if(!collection.length)return;
  clearTimeout(randomTimer);
  const pool=collection.filter(c=>c.id!==lastPick);
  const chosen=pool[Math.floor(Math.random()*pool.length)]||collection[0];
  const draw=()=>{button.classList?.remove('rolling');openClip(chosen.id)};
  if(still()||!button.classList)return draw();
  button.classList.add('rolling');
  randomTimer=setTimeout(draw,430);
}
function toggleMark(c,name,button){
  const set=name==='favorite'?favorites:likes;
  if(set.has(c.id))set.delete(c.id);else set.add(c.id);
  storage.set(name==='favorite'?'favorites':'likes',[...set]);
  if(name==='favorite')toast(set.has(c.id)?'Ajouté aux favoris.':'Retiré des favoris.');
  if(route==='favorites'&&name==='favorite'){
    if(channel===c.id)channel='';
    refreshFeed();
  }else{
    const active=button===document.activeElement;
    button.outerHTML=action(c,name);
    status();
    if(active)document.querySelector(`[data-clip="${c.id}"] .${name}`)?.focus({preventScroll:true});
  }
}
window.addEventListener('popstate',()=>{
  const id=playerID();
  if(id&&current(id))openClip(id,false);else closePlayer(false,true);
});
window.addEventListener('hashchange',()=>{if(readRoute()!==route)navigate(readRoute())});
$('menuBtn').onclick=()=>$('sidebar').classList.toggle('open');
$('closeModal').onclick=()=>closePlayer();
$('modal').addEventListener('cancel',e=>{e.preventDefault();closePlayer()});
$('modal').addEventListener('click',e=>{if(e.target===$('modal'))closePlayer()});
$('modal').addEventListener('close',()=>{if(!$('modal').open)$('modalBody').innerHTML=''});
$('searchInput').addEventListener('input',e=>{
  search=e.target.value.trim();channel='';
  window.scrollTo(0,0);
  refreshFeed();
});
document.addEventListener('change',e=>{
  const id=e.target.id;
  if(id==='sortSelect')sort=e.target.value;
  else if(id==='channelFilter')channel=e.target.value;
  else return;
  refreshFeed(id);
});
document.addEventListener('click',async e=>{
  if(e.target.closest('a.byline'))return;
  const button=e.target.closest('[data-nav],[data-action]');
  if(!button)return;
  const {nav,action:name,id}=button.dataset;
  if(nav&&Object.hasOwn(routes,nav)){e.preventDefault();navigate(nav);return}
  const c=current(id);
  switch(name){
    case 'expandCrew':toggleCrew();break;
    case 'prevCrew':moveCrew(-1);break;
    case 'nextCrew':moveCrew(1);break;
    case 'clear':channel=search=$('searchInput').value='';refreshFeed();break;
    case 'random':drawClip(button);break;
    case 'explore':$('feed').scrollIntoView({block:'start'});break;
    case 'open':openClip(id);break;
    case 'like':case 'favorite':if(c)toggleMark(c,name,button);break;
    case 'share':if(c)await share(c);break;
    case 'retry':loadClips();break;
  }
});
async function loadClips(){
  loading=true;
  render();
  const get=async path=>{const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error();return r.json()};
  const server='https://hurriclips.gigglyavocet130.chatgpt.site';
  const [file,live]=await Promise.allSettled([
    get(server+'/clips.json').catch(()=>get('/clips.json')),
    get(server+'/api/clips')
  ]);
  const rows=[];
  for(const entry of (Array.isArray(file.value)?file.value:[]).slice().reverse()){
    try{rows.push(ClipKit.present(entry))}catch{/* Ignore malformed legacy entries individually. */}
  }
  const imports=(live.value?.clips||[]).filter(c=>c&&!c.auto&&!c.demo&&/^[\w-]{1,140}$/.test(c.slug||'')
    &&/^@?\w{2,25}$/.test(c.channel||'')&&(!c.duration||ClipKit.seconds(c.duration)>0&&ClipKit.seconds(c.duration)<=60));
  collection=ClipKit.unique([...imports.map(c=>{
    const login=creatorByName.get(rosterKey(c.channel))?.login||c.channel;
    return ClipKit.fromImport({...c,channel:login});
  }),...rows]);
  loadError=file.status==='rejected';
  loading=false;
  render();
  if(loadError&&collection.length)toast('Une partie de la sélection est indisponible.');
  if(playerID())openClip(playerID(),false);
}
loadClips();
