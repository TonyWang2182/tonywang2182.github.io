import {mount} from './assets/vendor/ascii/mount.js';
import * as mistyForest from './assets/vendor/ascii/pieces/misty-forest.js';

const canvas = document.querySelector('#forest');
const button = document.querySelector('#scene-toggle');
const label = button?.querySelector('span');
const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
let stop = () => {};
let playing = false;
let userPaused = false;
let userMotionOverride = false;
try { userPaused = localStorage.getItem('dongning-forest-paused') === 'true'; } catch {}

function showFrame(animate, explicit = false) {
  stop();
  stop = mount(canvas, mistyForest, {fps: animate ? 15 : 0, motion: explicit});
  playing = animate;
  button.setAttribute('aria-pressed', String(!animate));
  label.textContent = animate ? 'Pause forest' : 'Play forest';
  button.hidden = false;
}
if (canvas && button) {
  try {
    showFrame(!preference.matches && !userPaused);
    button.addEventListener('click', () => {
      userPaused = playing;
      if (playing) {
        stop(); playing = false;
        label.textContent = 'Play forest';
        button.setAttribute('aria-pressed', 'true');
      } else {
        userMotionOverride = true;
        showFrame(true, true);
      }
      try { localStorage.setItem('dongning-forest-paused', String(userPaused)); } catch {}
    });
    preference.addEventListener('change', e => {
      userMotionOverride = false;
      showFrame(!e.matches && !userPaused);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else if (playing) showFrame(true, userMotionOverride);
    });
    window.addEventListener('pagehide', () => stop());
    window.addEventListener('pageshow', e => {if(e.persisted && playing) showFrame(true, userMotionOverride);});
  } catch {
    // Reading and navigation remain available when the decorative artwork cannot render.
    button.hidden = true;
  }
}
