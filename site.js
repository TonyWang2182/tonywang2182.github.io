// Performance details stay within their logo rail; native details are the
// complete reading fallback when JavaScript is unavailable.
for (const browser of document.querySelectorAll('[data-event-browser]')) {
  const fallback = browser.querySelector('.event-fallbacks');
  const entries = [...fallback.querySelectorAll('.event-fallback')];
  const rail = browser.querySelector('[data-event-rail]');
  const panel = browser.querySelector('.event-panel');
  const slot = panel.querySelector('[data-event-panel-content]');
  const closeButton = panel.querySelector('.event-panel-close');
  const originals = new Map();
  let activeEntry = null;
  for (const entry of entries) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'event-trigger';
    button.dataset.eventOpen = entry.id;
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-controls', panel.id);
    button.setAttribute('aria-expanded', 'false');
    button.append(entry.querySelector('.event-logos').cloneNode(true));
    const title = document.createElement('span');
    title.className = 'event-title'; title.textContent = entry.dataset.eventTitle;
    button.append(title); rail.append(button); originals.set(entry.id, button);
  }
  function setExpanded(id, expanded) {
    rail.querySelectorAll('[data-event-open]').forEach(button => {
      if (button.dataset.eventOpen === id) button.setAttribute('aria-expanded', String(expanded));
    });
  }
  function close(restore = true) {
    if (!activeEntry) return;
    const entry = activeEntry, trigger = originals.get(entry.id);
    entry.append(...slot.childNodes);
    activeEntry = null; panel.hidden = true; rail.inert = false;
    browser.classList.remove('has-open-event'); setExpanded(entry.id, false);
    if (restore) {
      const rect = trigger.getBoundingClientRect(), bounds = rail.getBoundingClientRect();
      if (rect.left < bounds.left || rect.right > bounds.right) rail.scrollLeft += rect.left - bounds.left - 8;
      trigger.focus({preventScroll: true});
    }
    rail.dispatchEvent(new Event('railstatechange'));
  }
  function open(id) {
    const entry = entries.find(item => item.id === id);
    if (!entry) return;
    close(false); activeEntry = entry;
    panel.querySelector('#performance-event-title').textContent = entry.dataset.eventTitle;
    const date = panel.querySelector('[data-event-panel-date]');
    date.textContent = entry.dataset.eventDate; date.hidden = !entry.dataset.eventDate;
    // Moving the original player preserves its listeners and selected track.
    slot.append(entry.querySelector('[data-event-content]'));
    rail.inert = true; panel.hidden = false;
    browser.classList.add('has-open-event'); setExpanded(id, true);
    closeButton.focus({preventScroll: true});
    rail.dispatchEvent(new Event('railstatechange'));
  }
  rail.addEventListener('click', event => {
    const trigger = event.target.closest('[data-event-open]');
    if (trigger && !rail.inert) open(trigger.dataset.eventOpen);
  });
  closeButton.addEventListener('click', () => close());
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && activeEntry) { event.preventDefault(); close(); }
  });
  function openHash() {
    let id; try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    if (originals.has(id)) {
      open(id); browser.scrollIntoView({block: 'center', behavior: 'instant'});
    }
  }
  browser.classList.add('is-enhanced'); fallback.hidden = true;
  rail.closest('[data-rail-wrap]').hidden = false;
  window.addEventListener('hashchange', openHash);
  queueMicrotask(openHash);
}

// Quiet, control-free horizontal collections. Native touch/trackpad scrolling,
// mouse drag and keyboard navigation remain available without a visible bar.
for (const wrap of document.querySelectorAll('[data-rail-wrap]')) {
  const rail = wrap.querySelector('.horizontal-rail');
  const pref = matchMedia('(prefers-reduced-motion: reduce)');
  let hovering = false, visible = false, frame = 0, last = 0, position = 0, touching = false, resumeTimer;
  let dragging=false,dragged=false,originX=0,originScroll=0;
  const loop = rail.hasAttribute('data-loop-rail');
  let span = 0;
  rail.querySelectorAll('img').forEach(img=>img.draggable=false);
  rail.addEventListener('dragstart',event=>event.preventDefault());
  rail.addEventListener('pointerdown',event=>{
    touching=true;clearTimeout(resumeTimer);
    if(event.pointerType==='mouse'&&event.button===0){dragging=true;dragged=false;originX=event.clientX;originScroll=rail.scrollLeft;}
    sync();
  });
  rail.addEventListener('pointermove',event=>{
    if(!dragging)return;
    const distance=event.clientX-originX;
    if(!dragged&&Math.abs(distance)>6){dragged=true;rail.setPointerCapture(event.pointerId);rail.classList.add('is-dragging');}
    if(dragged){event.preventDefault();rail.scrollLeft=originScroll-distance;}
  });
  const release=()=>{dragging=false;rail.classList.remove('is-dragging');clearTimeout(resumeTimer);resumeTimer=setTimeout(()=>{touching=false;sync();},1800);};
  const releaseActive=()=>{if(touching||dragging)release();};
  window.addEventListener('pointerup',releaseActive);window.addEventListener('pointercancel',releaseActive);window.addEventListener('blur',releaseActive);
  rail.addEventListener('lostpointercapture',()=>{dragging=false;rail.classList.remove('is-dragging');});
  rail.addEventListener('click',event=>{if(dragged){event.preventDefault();event.stopPropagation();dragged=false;}},true);
  rail.addEventListener('wheel',()=>{touching=true;clearTimeout(resumeTimer);resumeTimer=setTimeout(()=>{touching=false;sync();},1800);sync();},{passive:true});
  function allowed(){
    const focused = rail.hasAttribute('data-event-rail')
      ? wrap.contains(document.activeElement) && document.activeElement.matches(':focus-visible')
      : wrap.contains(document.activeElement);
    return loop&&span&&!rail.inert&&!pref.matches&&!hovering&&!touching&&!focused&&visible&&!document.hidden;
  }
  function tick(time){
    frame=0;if(!allowed())return;
    position-=Math.min(time-last||0,50)*.018;
    if(position<=0)position+=span;
    rail.scrollLeft=position;last=time;frame=requestAnimationFrame(tick);
  }
  function sync(){cancelAnimationFrame(frame);frame=0;last=0;position=rail.scrollLeft;if(allowed())frame=requestAnimationFrame(tick);}
  rail.addEventListener('railstatechange',sync);
  if (loop) {
    const originals = [...rail.children];
    for (const item of originals) {
      const clone = item.cloneNode(true);
      clone.removeAttribute('id');
      clone.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
      clone.querySelectorAll('a,button,input,select,textarea,[tabindex]').forEach(node=>node.setAttribute('tabindex','-1'));
      clone.setAttribute('aria-hidden', 'true'); clone.setAttribute('tabindex', '-1');
      clone.dataset.duplicate = 'true'; rail.appendChild(clone);
    }
    const measure = () => { span = rail.children[originals.length].offsetLeft - rail.children[0].offsetLeft; position = span; rail.scrollLeft = position; sync(); };
    new ResizeObserver(measure).observe(rail);
    wrap.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){hovering=true;sync();}});
    wrap.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse'){hovering=false;touching=false;sync();}});
    wrap.addEventListener('focusin',sync);wrap.addEventListener('focusout',()=>setTimeout(sync,0));
    pref.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(rail);
    window.addEventListener('pagehide',()=>{cancelAnimationFrame(frame);clearTimeout(resumeTimer);});
    window.addEventListener('pageshow',event=>{if(event.persisted)sync();});
  }
}

for (const player of document.querySelectorAll('[data-player]')) {
  const tracks = JSON.parse(player.querySelector('.track-data').textContent);
  let index = 0;
  player.querySelectorAll('[data-track-step]').forEach(button => button.addEventListener('click', () => {
    if (!tracks.length) return;
    index = (index + Number(button.dataset.trackStep) + tracks.length) % tracks.length;
    const track = tracks[index];
    player.querySelector('.track-title').textContent = track.title;
    const artist = track.artist || '';
    player.querySelector('.track-artist').textContent = track.kind === 'reference_recording' && !artist.startsWith('Reference recording') ? `Reference recording · ${artist}` : artist;
    player.querySelector('.track-count').textContent = `${index+1} / ${tracks.length}`;
    const play = player.querySelector('.track-play');
    play.href = track.url; play.setAttribute('aria-label', `Open recording on ${track.platform || 'music platform'}`);
    const cover = player.querySelector('.player-cover');
    if (track.cover) { const image = document.createElement('img'); image.className='track-cover'; image.src=track.cover; image.alt=`${track.title} artwork`; cover.replaceChildren(image); }
    else { const blank = document.createElement('span'); blank.className='track-cover empty-cover'; cover.replaceChildren(blank); }
  }));
}

const teacherPanel = document.querySelector('.teacher-popover');
if (teacherPanel) {
  let activeTeacher, closeTimer, restoringFocus=false;
  const close = (restore=false) => { clearTimeout(closeTimer); teacherPanel.hidden=true; activeTeacher?.setAttribute('aria-expanded','false'); if(restore){restoringFocus=true;activeTeacher?.focus();restoringFocus=false;} activeTeacher=null; };
  const open = button => {
    clearTimeout(closeTimer); activeTeacher?.setAttribute('aria-expanded','false'); activeTeacher=button;
    teacherPanel.querySelector('.teacher-popover-copy').replaceChildren(document.getElementById(button.dataset.teacher).content.cloneNode(true));
    teacherPanel.hidden=false;button.setAttribute('aria-expanded','true');
    const r=button.getBoundingClientRect(),box=teacherPanel.getBoundingClientRect();
    teacherPanel.style.left=`${Math.max(16,Math.min(r.left,innerWidth-box.width-16))}px`;
    teacherPanel.style.top=`${Math.max(16, Math.min(r.bottom+10,innerHeight-box.height-16))}px`;
  };
  const schedule = () => {clearTimeout(closeTimer);closeTimer=setTimeout(()=>{if(!teacherPanel.matches(':hover')&&!teacherPanel.contains(document.activeElement))close();},180);};
  document.querySelectorAll('[data-teacher]').forEach(button=>{
    button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')open(button);});
    button.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')schedule();});
    button.addEventListener('focus',()=>{if(!restoringFocus)open(button);});
    button.addEventListener('click',()=>open(button));
    button.addEventListener('blur',schedule);
  });
  teacherPanel.addEventListener('pointerenter',()=>clearTimeout(closeTimer));
  teacherPanel.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')schedule();});
  teacherPanel.querySelector('.popover-close').addEventListener('click',()=>close(true));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!teacherPanel.hidden)close(true);});
  document.addEventListener('pointerdown',e=>{if(!teacherPanel.contains(e.target)&&!e.target.closest('[data-teacher]'))close();});
  document.addEventListener('focusin',e=>{if(!teacherPanel.contains(e.target)&&!e.target.closest('[data-teacher]'))close();});
  window.addEventListener('resize',()=>close());
  window.addEventListener('scroll',()=>close(),{passive:true});
}
// Native details keeps the social links usable without JavaScript.
const dock = document.querySelector('.social-dock');
const trigger = dock?.querySelector('summary');
if (dock && trigger) {
  let pinned = false;
  let closeTimer;
  function setOpen(open) {
    clearTimeout(closeTimer);
    dock.open = open;
    trigger.setAttribute('aria-expanded', String(open));
  }
  setOpen(false);
  dock.addEventListener('toggle', () => trigger.setAttribute('aria-expanded', String(dock.open)));
  dock.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') setOpen(true);
  });
  dock.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return;
    closeTimer = setTimeout(() => {
      if (!pinned && !dock.contains(document.activeElement)) setOpen(false);
    }, 180);
  });
  trigger.addEventListener('click', event => {
    event.preventDefault();
    pinned = event.pointerType === 'mouse' ? !pinned : !dock.open;
    setOpen(pinned);
  });
  dock.addEventListener('focusout', () => {
    setTimeout(() => {
      if (!dock.contains(document.activeElement)) { pinned = false; setOpen(false); }
    }, 0);
  });
  document.addEventListener('pointerdown', event => {
    if (!dock.contains(event.target)) { pinned = false; setOpen(false); }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && dock.open) {
      pinned = false;
      setOpen(false);
      trigger.focus();
    }
  });
}

// The architecture film behaves like a quiet diagram. Reduced motion starts
// from its complete poster; a visitor may still choose to play it explicitly.
for (const video of document.querySelectorAll('.architecture-animation')) {
  const holder = video.closest('.motion-media');
  const toggle = holder.querySelector('.motion-toggle');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let userPaused = false;
  let explicitlyPlaying = false;
  toggle.hidden = false;
  video.muted = true;
  function updateControl() {
    const playing = !video.paused && !video.ended;
    holder.classList.toggle('is-playing', playing);
    const label = playing ? 'Pause architecture animation' : 'Play architecture animation';
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
  }
  function syncPlayback() {
    const shouldPlay = visible && !document.hidden && !userPaused && (!preference.matches || explicitlyPlaying);
    if (shouldPlay) {
      if (!video.hasAttribute('src')) video.src = video.dataset.src;
      video.play().catch(() => updateControl());
    } else {
      video.pause();
    }
    updateControl();
  }
  toggle.addEventListener('click', () => {
    if (!video.paused) {
      userPaused = true;
      explicitlyPlaying = false;
    } else {
      userPaused = false;
      explicitlyPlaying = true;
    }
    syncPlayback();
  });
  for (const event of ['play', 'playing', 'pause', 'ended', 'error']) video.addEventListener(event, updateControl);
  preference.addEventListener('change', () => {
    explicitlyPlaying = false;
    if (preference.matches) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    syncPlayback();
  });
  document.addEventListener('visibilitychange', syncPlayback);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    }, {threshold: 0.1});
    observer.observe(video);
  } else {
    visible = true;
    syncPlayback();
  }
}
