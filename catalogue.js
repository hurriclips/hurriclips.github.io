'use strict';
// A single schema for the source file, the private editor and the visitor UI.
// Embed origins and parameters are built here, never taken from pasted HTML.
const ClipKit = (() => {
  function https(value) {
    try {
      const url = new URL(value);
      if (url.protocol==='https:' && !url.username && !url.password && !url.port) return url;
    } catch {}
    return null;
  }
  function picture(value) {
    return /^\/assets\/[a-z0-9._-]+$/i.test(value) ? value : https(value)?.href || '';
  }
  function media(link) {
    const url = https(link);
    if (!url) return null;
    const host = url.hostname.replace(/^(www|m)\./,'');
    const parts = url.pathname.split('/').filter(Boolean);
    let code;
    if (host==='clips.twitch.tv' || host==='twitch.tv') {
      code = host==='clips.twitch.tv' && parts.length===1 ? parts[0] :
        host==='twitch.tv' && parts.length===3 && parts[1]==='clip' ? parts[2] : '';
      if (code!=='embed' && /^[a-zA-Z0-9_-]{1,140}$/.test(code))
        return {platform:'Twitch',code,origin:host==='twitch.tv'?parts[0].toLowerCase():''};
    }
    if (['youtu.be','youtube.com','youtube-nocookie.com'].includes(host)) {
      code = host==='youtu.be' ? parts[0] : parts[0]==='watch' ? url.searchParams.get('v') :
        ['shorts','embed'].includes(parts[0]) ? parts[1] : '';
      if (/^[A-Za-z0-9_-]{11}$/.test(code||'')) return {platform:'YouTube',code};
    }
    if (host==='vimeo.com'||host==='player.vimeo.com') {
      code = parts.at(-1);
      if (/^\d{1,15}$/.test(code||'')) return {platform:'Vimeo',code};
    }
    return null;
  }
  function seconds(time) {
    const m=/^(\d{1,2}):([0-5]\d)$/.exec(time);
    return m ? +m[1]*60 + +m[2] : 0;
  }
  function clean(raw) {
    const text = x=>typeof x==='string'?x.trim():'';
    const id=text(raw?.id), titre=text(raw?.titre), chaine=text(raw?.chaine||raw?.chaîne);
    const lienVideo=text(raw?.lienVideo||raw?.lienVidéo), chaineURL=https(raw?.lienChaine||raw?.lienChaîne);
    const video=media(lienVideo);
    if (!/^[\w-]{1,100}$/.test(id)) throw Error('Choisis un identifiant court avec des lettres, chiffres ou tirets.');
    if (!titre || !chaine || titre.length>150 || chaine.length>70) throw Error('Vérifie le titre et le nom de la chaîne.');
    if (!video) throw Error('Utilise un lien de clip Twitch, une vidéo YouTube, un Short ou une vidéo Vimeo.');
    if (!chaineURL) throw Error('Le lien de la chaîne doit commencer par https://');
    const host=chaineURL.hostname.replace(/^(www|m)\./,'');
    const base={Twitch:'twitch.tv', YouTube:'youtube.com', Vimeo:'vimeo.com'}[video.platform];
    const path=chaineURL.pathname.replace(/\/+$/,'');
    if (host!==base || !path || (video.platform==='Twitch' &&
      (!/^\/\w{2,25}$/.test(path) || (video.origin && path.toLowerCase()!=='/'+video.origin))))
      throw Error('Le lien de la chaîne doit correspondre à la chaîne de la vidéo.');
    if (video.platform==='YouTube' && !/^\/(?:@[^/]+|(?:channel|c|user)\/[^/]+|[\w-]+)$/.test(path))
      throw Error('Indique le lien de la chaîne YouTube.');
    const duree=text(raw?.duree||raw?.durée);
    if (!seconds(duree) || seconds(duree)>60) throw Error('Utilise une durée de 0:01 à 1:00 pour garder des clips courts.');
    const miniature=picture(raw?.miniature)||(video.platform==='YouTube'?'https://i.ytimg.com/vi/'+video.code+'/hqdefault.jpg':'');
    if (!miniature) throw Error('Ajoute une miniature en HTTPS.');
    const item={id,titre,chaine,lienChaine:'https://www.'+base+path,lienVideo,miniature,duree};
    if (picture(raw.logo)) item.logo=picture(raw.logo);
    if (Number.isSafeInteger(raw.vues)&&raw.vues>=0) item.vues=raw.vues;
    return item;
  }
  function present(raw) {
    const entry=clean(raw);
    const video=media(entry.lienVideo);
    return {id:entry.id, title:entry.titre, channel:entry.chaine, href:entry.lienChaine,
      login:video.platform==='Twitch'?new URL(entry.lienChaine).pathname.slice(1).toLowerCase():'',
      video:entry.lienVideo,img:entry.miniature,duration:entry.duree,logo:entry.logo,
      views:entry.vues, ...video};
  }
  function embed(clip,preview,hostname) {
    if (clip.platform==='Twitch') return 'https://clips.twitch.tv/embed?clip='+encodeURIComponent(clip.code)
      +'&parent='+encodeURIComponent(hostname)+'&autoplay=true&muted='+preview;
    if (clip.platform==='YouTube') return 'https://www.youtube-nocookie.com/embed/'+clip.code
      +'?playsinline=1&rel=0&autoplay=1&mute='+(preview?1:0)+'&controls='+(preview?0:1);
    if (clip.platform==='Vimeo') return 'https://player.vimeo.com/video/'+clip.code
      +'?dnt=1&autoplay=1&muted='+(preview?1:0)+'&controls='+(preview?0:1);
    throw Error('Lecteur inconnu.');
  }
  // Existing Twitch imports are kept separate from JSON edits.
  function fromImport(c) {
    const login=String(c.channel||'').replace(/^@/,'').toLowerCase();
    return {id:'t:'+c.slug,title:c.title,channel:c.channel,login,href:'https://www.twitch.tv/'+login,
      video:'https://clips.twitch.tv/'+c.slug,img:picture(c.img),duration:c.duration,
      views:c.views,platform:'Twitch',code:c.slug,slug:c.slug};
  }
  function unique(items) {
    const channels=new Set(), videos=new Set(), ids=new Set();
    return items.filter(c=>{
      const key=c.href.toLowerCase(), film=c.platform+':'+c.code;
      if (channels.has(key)||videos.has(film)||ids.has(c.id)) return false;
      channels.add(key); videos.add(film); ids.add(c.id);
      return true;
    });
  }
  return {media,seconds,clean,present,embed,fromImport,unique};
})();
