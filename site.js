import './assets/vendor/contour/contour-map.js';
import { mountFishScene } from './assets/fish-scene.js';

const fishCanvas = document.querySelector('#fish');
if (fishCanvas) mountFishScene(fishCanvas, document.querySelector('.fish-toggle'));

// Horizontal collections also work as native touch/trackpad scrollers.
for (const wrap of document.querySelectorAll('[data-rail-wrap]')) {
  const rail = wrap.querySelector('.horizontal-rail');
  const pref = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = pref.matches, hovering = false, visible = false, frame, last = 0, position = 0;
  const toggle = wrap.querySelector('[data-rail-toggle]');
  const loop = rail.hasAttribute('data-loop-rail');
  let span = 0;
  if (loop) {
    const originals = [...rail.children];
    for (const item of originals) {
      const clone = item.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true'); clone.setAttribute('tabindex', '-1');
      clone.dataset.duplicate = 'true'; rail.appendChild(clone);
    }
    const measure = () => { span = rail.children[originals.length].offsetLeft - rail.children[0].offsetLeft; position = span; rail.scrollLeft = position; };
    new ResizeObserver(measure).observe(rail);
    const update = () => { toggle.setAttribute('aria-label', paused ? 'Play partner logo movement' : 'Pause partner logo movement'); toggle.setAttribute('aria-pressed', String(!paused)); };
    const tick = time => {
      if (!paused && !hovering && !wrap.contains(document.activeElement) && visible && !document.hidden && span) {
        position -= Math.min(time - last || 0, 50) * .018;
        if (position <= 0) position += span;
        rail.scrollLeft = position;
      } else position = rail.scrollLeft;
      last = time; frame = requestAnimationFrame(tick);
    };
    toggle.addEventListener('click', () => { paused = !paused; update(); });
    wrap.addEventListener('pointerenter', () => hovering = true);
    wrap.addEventListener('pointerleave', () => hovering = false);
    rail.addEventListener('pointerdown', () => { paused = true; update(); });
    rail.addEventListener('wheel', () => { paused = true; update(); }, {passive:true});
    pref.addEventListener('change', () => { paused = pref.matches; update(); });
    new IntersectionObserver(([entry]) => visible = entry.isIntersecting).observe(rail);
    update(); frame = requestAnimationFrame(tick);
    window.addEventListener('pagehide', () => cancelAnimationFrame(frame));
    window.addEventListener('pageshow', event => { if(event.persisted){last=0;frame=requestAnimationFrame(tick);} });
  }
  wrap.querySelectorAll('[data-rail-step]').forEach(button => button.addEventListener('click', () => {
    paused = true;
    toggle?.setAttribute('aria-label', 'Play partner logo movement');
    toggle?.setAttribute('aria-pressed', 'false');
    rail.scrollBy({left:Number(button.dataset.railStep)*rail.clientWidth*.75, behavior:pref.matches?'instant':'smooth'});
  }));
}

for (const player of document.querySelectorAll('[data-player]')) {
  const tracks = JSON.parse(player.querySelector('.track-data').textContent);
  let index = 0;
  player.querySelectorAll('[data-track-step]').forEach(button => button.addEventListener('click', () => {
    if (!tracks.length) return;
    index = (index + Number(button.dataset.trackStep) + tracks.length) % tracks.length;
    const track = tracks[index];
    player.querySelector('.track-title').textContent = track.title;
    player.querySelector('.track-artist').textContent = track.artist || '';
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
  const schedule = () => {closeTimer=setTimeout(()=>{if(!teacherPanel.matches(':hover')&&!teacherPanel.contains(document.activeElement))close();},180);};
  document.querySelectorAll('[data-teacher]').forEach(button=>{
    button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')open(button);});
    button.addEventListener('pointerleave',schedule);
    button.addEventListener('focus',()=>{if(!restoringFocus)open(button);});
    button.addEventListener('click',()=>open(button));
    button.addEventListener('blur',schedule);
  });
  teacherPanel.addEventListener('pointerenter',()=>clearTimeout(closeTimer));
  teacherPanel.addEventListener('pointerleave',schedule);
  teacherPanel.querySelector('.popover-close').addEventListener('click',()=>close(true));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!teacherPanel.hidden)close(true);});
  document.addEventListener('pointerdown',e=>{if(!teacherPanel.contains(e.target)&&!e.target.closest('[data-teacher]'))close();});
  document.addEventListener('focusin',e=>{if(!teacherPanel.contains(e.target)&&!e.target.closest('[data-teacher]'))close();});
  window.addEventListener('resize',()=>close());
  window.addEventListener('scroll',()=>close(),{passive:true});
}
const canvas = document.querySelector('#contour');
let scene;
function startScene() {
  if (!canvas) return;
  try {
    scene = window.mountContourMap(canvas, {
      color: '#809383', background: '#101c19',
      levels: 14, lineWidth: 1, speed: 0.45, fps: 30, maxDpr: 1.5
    });
  } catch {
    // The reading sheet remains usable if decorative WebGL is unavailable.
  }
}
startScene();
window.addEventListener('pagehide', () => scene?.destroy());
window.addEventListener('pageshow', event => {
  if (event.persisted) startScene();
});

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
