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
