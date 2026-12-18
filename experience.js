'use strict';
// All motion is progressive enhancement. Navigation, forms and links also work
// when the animation APIs are unavailable or the operating system opts out.
(() => {
  const root = document.documentElement;
  const content = document.querySelector('#content, .login-wrap');
  const mast = document.querySelector('.mast');
  const line = document.querySelector('.scroll-line');
  const splash = document.getElementById('splash');
  const still = () => root.classList.contains('still');
  const easing = 'cubic-bezier(.22,.74,.19,1)';
  const running = new Set();
  const shown = new WeakSet();
  const candidate = '.crew .section-top, .creator, #feed > .section-top, .clip-card, .empty, .panel, .channel-row, .site-footer';
  let panorama, strip, thumb, topFrame = 0, stripFrame = 0;
  let revealObserver, countFrame = 0, countNode;
  let intro = false;

  // Show the short intro once in this tab. The screen never blocks input.
  try {
    intro = !sessionStorage.getItem('hc:intro') && !still();
    sessionStorage.setItem('hc:intro','1');
  } catch { intro = !still(); }
  if (splash) {
    if (intro) {
      splash.classList.add('starting');
      const dismiss = () => splash.remove();
      splash.addEventListener('animationend', event => {
        if (event.target === splash) dismiss();
      });
      window.addEventListener('pointerdown', dismiss, {once:true, passive:true});
      window.addEventListener('keydown', dismiss, {once:true});
      setTimeout(dismiss, 950);
    } else splash.remove();
  }
  if (!content) return;

  // Only transform layers, and group scroll reads before writes in one frame.
  function paintPage() {
    topFrame = 0;
    const y = Math.max(0,window.scrollY);
    const max = root.scrollHeight - window.innerHeight;
    const fraction = max > 0 ? Math.min(1,y/max) : 0;
    mast?.classList.toggle('scrolled',y > 12);
    if (line) line.style.transform = 'scaleX(' + fraction + ')';
    if (panorama) {
      const maxShift = root.clientWidth <= 700 ? 8 : 25;
      const offset = still() ? 0 : Math.min(y*.078,maxShift);
      panorama.style.transform = 'translate3d(0,'+offset+'px,0)';
    }
  }
  function queuePage() {
    if (!topFrame) topFrame = requestAnimationFrame(paintPage);
  }
  function paintStrip() {
    stripFrame = 0;
    if (!strip || !thumb) return;
    const width = strip.clientWidth;
    const length = Math.max(1,strip.scrollWidth);
    const progress = Math.max(0,Math.min(1,strip.scrollLeft / (length-width || 1)));
    const size = Math.max(.12,Math.min(1,width/length));
    thumb.style.transform = 'translateX('+progress*(1-size)*100+'%) scaleX('+size+')';
  }
  function queueStrip() {
    if (!stripFrame) stripFrame = requestAnimationFrame(paintStrip);
  }

  // Keep the real total available to screen readers while the visual count rolls.
  function settleCount() {
    cancelAnimationFrame(countFrame);
    if (countNode) countNode.textContent = countNode.dataset.count;
    countNode = null;
  }
  let counted = false;
  function showTotal(element, delay) {
    if (!element || counted || still()) return;
    const total = Number(element.dataset.count);
    if (!Number.isInteger(total) || total < 2) return;
    counted = true;
    countNode = element;
    const start = performance.now() + delay;
    element.setAttribute('aria-label',String(total));
    function tick(now) {
      if (!element.isConnected || still()) return settleCount();
      const f = Math.max(0,Math.min(1,(now-start)/490));
      const value = Math.round(total*(1-(1-f)**3));
      if (element.textContent !== String(value)) element.textContent = String(value);
      if (f < 1) countFrame = requestAnimationFrame(tick);
      else settleCount();
    }
    countFrame = requestAnimationFrame(tick);
  }
  function appear(element, delay) {
    if (!element.isConnected || shown.has(element)) return;
    shown.add(element);
    if (still() || !element.animate || element.matches(':focus-within')) return;
    const animation = element.animate([
      {opacity:0,translate:'0 15px',scale:'.987'},
      {opacity:1,translate:'0 0',scale:'1'}
    ],{duration:440,delay,easing,fill:'backwards'});
    running.add(animation);
    animation.onfinish = animation.oncancel = () => running.delete(animation);
    if (element.matches('#crew .section-top')) showTotal(element.querySelector('[data-count]'),delay);
  }
  if ('IntersectionObserver' in window) {
    revealObserver = new IntersectionObserver(entries=>{
      const siblings = new Map();
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        revealObserver.unobserve(el);
        const slot = siblings.get(el.parentElement) || 0;
        siblings.set(el.parentElement,slot+1);
        appear(el, Math.min(6,slot)*62+(intro && splash?.isConnected ? 240 : 0));
      }
    },{threshold:0,rootMargin:'0px 0px -2% 0px'});
  }
  function scan(scope) {
    if (!revealObserver || still()) return;
    const watch = el => { if (!shown.has(el)) revealObserver.observe(el); };
    if (scope.matches?.(candidate)) watch(scope);
    scope.querySelectorAll?.(candidate).forEach(watch);
  }
  function bindSurfaces() {
    panorama = content.querySelector('.backdrop');
    const next = content.querySelector('#crewList');
    if (next !== strip) {
      strip?.removeEventListener('scroll',queueStrip);
      strip = next;
      thumb = content.querySelector('.crew-track div');
      strip?.addEventListener('scroll',queueStrip,{passive:true});
    }
    queuePage();
    queueStrip();
  }
  new MutationObserver(records=>{
    let layoutChanged = false;
    for (const record of records) {
      for (const old of record.removedNodes) {
        if (old.nodeType!==1) continue;
        revealObserver?.unobserve(old);
        old.querySelectorAll(candidate).forEach(el=>revealObserver?.unobserve(el));
        layoutChanged = true;
      }
      for (const el of record.addedNodes) {
        if (el.nodeType!==1 || el.tagName==='svg') continue;
        scan(el);
        layoutChanged = true;
      }
    }
    if (layoutChanged) bindSurfaces();
  }).observe(content,{childList:true,subtree:true});

  // The hero pause button and OS preference share one switch on the root.
  new MutationObserver(()=>{
    if (still()) {
      splash?.remove();
      content.getAnimations?.().forEach(animation=>animation.cancel());
      revealObserver?.disconnect();
      for (const animation of running) animation.cancel();
      running.clear();
      settleCount();
    } else scan(document);
    queuePage();
  }).observe(root,{attributes:true,attributeFilter:['class']});
  if ('ResizeObserver' in window) {
    new ResizeObserver(()=>{queuePage();queueStrip()}).observe(content);
  }
  window.addEventListener('resize',()=>{queuePage();queueStrip()},{passive:true});
  window.addEventListener('scroll',queuePage,{passive:true});
  window.addEventListener('pageshow',bindSurfaces);
  document.addEventListener('focusin',event=>{
    for (const anim of running) {
      if (anim.effect?.target?.contains(event.target)) anim.finish();
    }
  });
  scan(document);
  bindSurfaces();
})();
