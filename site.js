import './assets/vendor/contour/contour-map.js';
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
