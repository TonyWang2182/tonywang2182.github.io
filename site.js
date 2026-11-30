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
