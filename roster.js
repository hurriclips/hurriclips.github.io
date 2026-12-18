'use strict';
// The public profile cards at https://hurricanefa.github.io/studio/#createurs
// provide Twitch logins separately from creator names. Never infer one from the other.
const GTA_CATEGORY = 'GTA 5 Roleplay';
const hurricaneChannels = [
  ['JK22X','jk22x','00_jk22x'],
  ['BABELLE_TV','babelle_tv','01_babelle-tv'],
  ['SULLY','just_sullyy','02_sully'],
  ['TWENTY2','twenty2thefrenchkid','03_twenty2'],
  ['TRUNKS','trunksenpai','04_trunks'],
  ['IB','ib_ttv','05_ib'],
  ['72_SNOW','72snow_','06_72-snow'],
  ['Rektaa','rektaa944','07_rektaa'],
  ['MKZ','mkz_on','10_mkz'],
  ['dvmskr','dvmskr','11_dvmskr'],
  ['MEDZO','medzo230','12_medzo'],
  ['HANA','hana_hns','13_hana'],
  ['Liegeois','liegeois42','15_liegeois'],
  ['Takamouns','takafit95','16_takamouns'],
  ['EXO','exotiquealpha69','17_c17'],
  ['Fresh La Douille','freshladouille94200','18_fresh-la-douille'],
  ['BIZON','bizon_lacalle77','19_bizon'],
  ['BAROZE','barozee','20_baroze'],
  ['Vinstaz','vinstaz_off','21_vinstaz'],
  ['VESTY','vesty_226','23_vesty'],
  ['SERVAL','servalxgame','24_serval'],
  ['SKZZ','seiii59','26_skzz'],
  ['ADEUXTV','adeuxtv','27_adeuxtv'],
  ['BIG MO','bigmo_oh06','29_big-mo'],
  ['tanji78','tanjii78','30_tanji78'],
  ['Kaede','kaede4real','31_kaede'],
  ['Aly','thebigbinkss','32_c32']
].map(([label,login,photo])=>({label,login,photo:'https://hurricanefa.github.io/studio/img/cr/'+photo+'.webp'}));
const officialByLogin=new Map(hurricaneChannels.map(c=>[c.login,c]));
const rosterKey=s=>String(s).trim().toLowerCase().replace(/^@/,'');
const creatorByName=new Map(hurricaneChannels.flatMap(c=>[[c.login,c],[rosterKey(c.label),c]]));
let rosterExpanded=false;
function matchingCreators(query){
  const key=rosterKey(query);
  return hurricaneChannels.filter(c=>c.login.includes(key)||rosterKey(c.label).includes(key));
}
function matchesClip(clip,query){
  const creator=creatorByName.get(rosterKey(clip.channel));
  return [clip.title,clip.channel,GTA_CATEGORY,creator?.label,creator?.login].some(v=>v&&rosterKey(v).includes(rosterKey(query)));
}
function portrait(c){
  const photo=c.photo?`<img src="${esc(c.photo)}" loading="lazy" decoding="async" alt="" referrerpolicy="no-referrer">`:'';
  return `<span class="portrait"><span aria-hidden="true">${esc(c.label[0].toUpperCase())}</span>${photo}</span>`;
}

// Keep the channel anchor outside the independent playback buttons.
function credit(c){
  const platform=c.platform||'Twitch';
  const login=c.login||creatorByName.get(rosterKey(c.channel))?.login||rosterKey(c.channel);
  const twitch=platform==='Twitch';
  if(twitch&&!/^\w{2,25}$/.test(login))return esc(c.channel);
  const href=twitch?`https://www.twitch.tv/${login}`:c.href;
  const profile=twitch?officialByLogin.get(login):null;
  const label=profile?.label||c.channel;
  const handle=twitch&&rosterKey(label)!==login?`<small>@${esc(login)}</small>`:'';
  return `<a class="byline" href="${esc(href)}" target="_blank" rel="noopener noreferrer"
    aria-label="Voir ${esc(label)} sur ${platform} (nouvel onglet)">
    ${portrait({label,photo:c.logo||profile?.photo})}
    <span class="by-name">${esc(label)}${handle}</span>${icon('external')}
  </a>`;
}
document.addEventListener('load',event=>{
  if(event.target?.matches?.('.portrait img'))event.target.classList.add('ready');
},true);
document.addEventListener('error',event=>{
  if(event.target?.matches?.('.portrait img'))event.target.remove();
},true);
function gallery(query=''){
  const group=matchingCreators(query);
  if(!group.length)return '';
  const expanded=!!query||rosterExpanded;
  return `<section class="crew${expanded?' expanded':''}" id="${query?'matchedCrew':'crew'}" aria-label="Chaînes Twitch Hurricane FA">
    <div class="section-top">
      <h2>${icon('twitchMark')}Chaînes Twitch <span class="crew-count" data-count="${group.length}">${group.length}</span></h2>
      ${query?'':`<div class="crew-actions">
        <button class="view-all" data-action="expandCrew" aria-controls="crewList" aria-expanded="${expanded}">${expanded?'Réduire':'Voir tout'} ${icon('grid')}</button>
        ${expanded?'':`<button class="crew-prev" data-action="prevCrew" aria-label="Chaînes précédentes" aria-controls="crewList">${icon('chevron')}</button>
         <button class="crew-next" data-action="nextCrew" aria-label="Chaînes suivantes" aria-controls="crewList">${icon('chevron')}</button>`}
      </div>`}
    </div>
    <div class="crew-list" id="${query?'matchedList':'crewList'}">${group.map((c,i)=>`
      <a class="creator" data-sequence="${i}" data-note="${i%4}" href="https://www.twitch.tv/${c.login}" target="_blank" rel="noopener noreferrer"
        title="Voir @${c.login} sur Twitch" aria-label="${esc(c.label)} · @${c.login} sur Twitch (nouvel onglet)">
        <span class="profile-ring">${portrait(c)}<span class="platform">${icon('twitchMark')}</span></span>
        <strong>${esc(c.label)}</strong><small>@${c.login}</small>
      </a>`).join('')}</div>
    ${expanded?'':'<div class="crew-track" aria-hidden="true"><div></div></div>'}
  </section>`;
}
function moveCrew(dir){
  const list=$('crewList');
  if(!list)return;
  const max=list.scrollWidth-list.clientWidth;
  const to=dir>0&&list.scrollLeft>=max-2?0:dir<0&&list.scrollLeft<=2?max:list.scrollLeft+dir*list.clientWidth;
  list.scrollTo({left:to,behavior:document.documentElement.classList.contains('still')?'instant':'smooth'});
}
function toggleCrew(){
  rosterExpanded=!rosterExpanded;
  $('crew').outerHTML=gallery();
  icons();
  document.querySelector('[data-action="expandCrew"]')?.focus({preventScroll:true});
}

// Both public and owner views use the same presentation. Administrative
// controls are rendered separately by the protected script.
function title(t,description){
  return `<header class="page-title"><h1>${t}</h1><p>${description}</p></header>`;
}
function home(){
  const publicView=typeof publicFeed==="function";

  return `<section class="hero" aria-label="Hurriclips">
    <div class="backdrop" aria-hidden="true"><div class="sky"><img class="hurricane-art" src="/assets/hurricane-fa.jpeg" width="1179" height="375" fetchpriority="high" alt=""></div><div class="electric"></div></div>
    <canvas class="wind" aria-hidden="true"></canvas>
    <div class="hero-content">
      <div class="overline">${icon('twitchMark')}Hurricane FA<span class="separator" aria-hidden="true"></span>${GTA_CATEGORY}</div>
      <h1><span>Une tempête</span> <em>de fous rires.</em></h1>
      <p>${publicView?'Des fails, des répliques et des fous rires.<br class="wide-break"> Un seul clip par chaîne.':'Sélectionne les meilleurs moments de tes créateurs.'}</p>
      <div class="hero-buttons">
        ${publicView?publicButtons():`<button class="btn primary" data-action="manage">${icon('grid')} Gérer la sélection</button>
        <a class="btn glass" href="/?view=visitor">${icon('eye')} Vue visiteurs</a>`}

      </div>
    </div>
    <button class="pause-scene" type="button" aria-label="Mettre les animations en pause" title="Mettre les animations en pause">${icon('pause')}${icon('play')}</button>
  </section>
  ${publicView?publicFeed():`<div class="home-crew">${gallery()}</div>${feed()}`}`;
}
function empty(heading,description,action=''){
  return `<div class="empty">
    <div class="empty-art" aria-hidden="true">
      <svg viewBox="0 0 128 86" fill="none" stroke="currentColor">
        <g transform="rotate(-16 50 56)"><rect x="18" y="21" width="70" height="46" rx="10" fill="#15244d" stroke="#5169bd"/></g>
        <g transform="rotate(13 78 46)"><rect x="39" y="18" width="70" height="46" rx="10" fill="#231f50" stroke="#7961c8"/></g>
        <rect x="26" y="22" width="76" height="50" rx="11" fill="#19284e" stroke="#6597ff" stroke-width="1.5"/>
        <path d="M58 37q0-2 2-1l16 10q2 1 0 2l-16 10q-2 1-2-1z" fill="#94c2ff" stroke="none"/>
        <path d="M98 2q1 10 11 11-10 1-11 11-1-10-11-11 10-1 11-11M14 11v9m-4-4h8m94 44v9m-4-5h8" stroke="#baafff" stroke-linecap="round" stroke-width="1.8"/>
      </svg>
    </div>
    <h3>${heading}</h3><p>${description}</p>${action}
  </div>`;
}
// Replace the route synchronously. Only the main region animates, so the
// persistent menu stays clickable during a transition and never gets cloned.
let pageEntrance;
function renderPage(){
  pageEntrance?.cancel();
  render();
  window.scrollTo({top:0,behavior:'instant'});
  const heading=document.querySelector?.('#content h1');
  heading?.setAttribute('tabindex','-1');
  heading?.focus({preventScroll:true});
  if(document.documentElement.classList.contains('still'))return;
  const content=$('content');
  pageEntrance=content.animate?.([
    {opacity:.25,transform:'translateY(12px) scale(.992)'},
    {opacity:1,transform:'translateY(0) scale(1)'}
  ],{duration:380,easing:'cubic-bezier(.22,.74,.19,1)'});
}
