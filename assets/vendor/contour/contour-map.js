/*
 * Contour Map Background — vanilla adapter.
 * Shader and renderer adapted from Pixel Perfect, copyright (c) 2026 Vansh Nagar.
 * MIT License; retain the accompanying LICENSE when distributing this code.
 * Source: https://www.pixel-perfect.space/r/contour-map-background.json
 * React lifecycle replaced with a mount/destroy function; shader text unchanged.
 */
(() => {
  'use strict';
const VERTEX = `attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAGMENT = `
precision mediump float;
uniform vec2 uSize;
uniform float uTime;
uniform float uLevels;
uniform float uWidth;
uniform vec3 uInk;
uniform vec3 uPaper;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y);
}

// Three octaves; the landscape morphs by sliding each octave a different way.
float landscape(vec2 p, float t) {
  float v = 0.0;
  v += 0.55 * noise(p * 1.4 + vec2(t * 0.05, -t * 0.03));
  v += 0.30 * noise(p * 3.1 + vec2(-t * 0.04, t * 0.06) + 7.0);
  v += 0.15 * noise(p * 6.5 + vec2(t * 0.08, t * 0.02) + 19.0);
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  vec2 p = vec2(uv.x * uSize.x / uSize.y, uv.y);
  float h = landscape(p, uTime) * uLevels;
  // Distance to the nearest whole level, in levels. The field's gradient
  // converts a pixel width into level units, so lines stay the same width on
  // steep slopes and on flats.
  float grad = length(vec2(dFdx(h), dFdy(h))) + 1e-5;
  float f = fract(h);
  float d = min(f, 1.0 - f);
  // ("half" is reserved in GLSL ES, hence the longer name.)
  float halfWidth = uWidth * grad;
  float aa = grad;
  float line = 1.0 - smoothstep(halfWidth, halfWidth + aa, d);
  float thick = 1.0 - smoothstep(halfWidth * 2.2, halfWidth * 2.2 + aa, d);
  // Every fifth contour is an index line: thicker and fully opaque.
  float level = floor(h + 0.5);
  float isIndex = 1.0 - step(0.2, fract(level / 5.0));
  float ink = max(line * 0.55, thick * isIndex);
  gl_FragColor = vec4(mix(uPaper, uInk, ink), 1.0);
}
`;

  // Optional animateMs limits the visible animation duration; Infinity matches the reference.
  function mountContourMap(canvas, options = {}) {
    const host = options.sizeElement || canvas.parentElement;
    const color = options.color || '#c9d1c4';
    const background = options.background || '#0f1412';
    const levels = Number.isFinite(options.levels) ? Math.max(2, options.levels) : 14;
    const lineWidth = Number.isFinite(options.lineWidth) ? Math.max(0.25, options.lineWidth) : 1;
    const speed = Number.isFinite(options.speed) ? Math.max(0, options.speed) : 1;
    const animateMs = Number.isFinite(options.animateMs) ? Math.max(0, options.animateMs) : Infinity;
    const maxDpr = Number.isFinite(options.maxDpr) ? Math.max(1, options.maxDpr) : 2;
    const fps = Number.isFinite(options.fps) ? Math.min(60, Math.max(1, options.fps)) : 30;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.pointerEvents = 'none';
    canvas.style.background = background;
    if (host) host.style.backgroundColor = background;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
    const unavailable = () => {
      canvas.style.visibility = 'hidden';
      return { supported: false, destroy() {} };
    };
    if (!host || !gl || !gl.getExtension('OES_standard_derivatives')) return unavailable();
    const program = gl.createProgram();
    if (!program) return unavailable();
    const shaders = [];
    let buffer;
    const disposeGL = () => {
      if (buffer) gl.deleteBuffer(buffer);
      shaders.forEach(shader => gl.deleteShader(shader));
      gl.deleteProgram(program);
    };
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, '#extension GL_OES_standard_derivatives : enable\n' + FRAGMENT]]) {
      const shader = gl.createShader(type);
      if (!shader) { disposeGL(); return unavailable(); }
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { disposeGL(); return unavailable(); }
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { disposeGL(); return unavailable(); }
    gl.useProgram(program);
    buffer = gl.createBuffer();
    if (!buffer) { disposeGL(); return unavailable(); }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const uniform = name => gl.getUniformLocation(program, name);
    const sizeUniform = uniform('uSize');
    const timeUniform = uniform('uTime');
    const widthUniform = uniform('uWidth');
    const rgb = (value, fallback) => {
      const hex = /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
      return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    };
    gl.uniform3fv(uniform('uInk'), rgb(color, '#c9d1c4'));
    gl.uniform3fv(uniform('uPaper'), rgb(background, '#0f1412'));
    gl.uniform1f(uniform('uLevels'), levels);
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let elapsed = 0, activeMs = 0, previous = 0, lastDraw = 0, frame = 0;
    let visible = true, destroyed = false, lost = false;
    const draw = () => {
      if (destroyed || lost) return;
      gl.uniform1f(timeUniform, elapsed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const tick = now => {
      frame = 0;
      if (destroyed || lost) return;
      const delta = Math.min(now - previous, 100, animateMs - activeMs);
      activeMs += delta;
      elapsed += delta / 1000 * speed;
      previous = now;
      if (now - lastDraw >= 1000 / fps || activeMs >= animateMs) { draw(); lastDraw = now; }
      if (activeMs < animateMs) frame = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (reducedMotion.matches) elapsed = 0;
      draw();
      if (!destroyed && !lost && speed > 0 && activeMs < animateMs && visible && !document.hidden && !reducedMotion.matches) {
        previous = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    const resize = () => {
      if (destroyed || lost) return;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.max(1, Math.round(host.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(host.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(sizeUniform, canvas.width, canvas.height);
      gl.uniform1f(widthUniform, lineWidth * dpr * 0.5);
      draw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    intersection.observe(host);
    const contextLost = () => {
      lost = true;
      cancelAnimationFrame(frame);
      canvas.style.visibility = 'hidden';
    };
    canvas.addEventListener('webglcontextlost', contextLost);
    reducedMotion.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    window.addEventListener('resize', resize, { passive: true });
    resize();
    update();
    return {
      supported: true,
      destroy() {
        destroyed = true;
        cancelAnimationFrame(frame);
        observer.disconnect();
        intersection.disconnect();
        canvas.removeEventListener('webglcontextlost', contextLost);
        reducedMotion.removeEventListener('change', update);
        document.removeEventListener('visibilitychange', update);
        window.removeEventListener('resize', resize);
        disposeGL();
      }
    };
  }
  window.mountContourMap = mountContourMap;
})();
