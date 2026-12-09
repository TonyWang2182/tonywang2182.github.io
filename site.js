const isChinese = document.documentElement.lang.startsWith('zh');

// A paper-strip projection lets the whole sheet curve toward the note without
// a bitmap capture, a canvas, or a dependency. The real links stay native HTML.
const portfolioPaper = document.querySelector('#portfolio-sheet');
if (portfolioPaper) {
  const layer = document.querySelector('.portfolio-layer');
  const home = document.querySelector('.personal-home');
  const toggle = document.querySelector('.portfolio-toggle');
  const skip = document.querySelector('.skip-link');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let open = true, wantedOpen = true, motion = null;
  home.inert = true;
  toggle.hidden = false;

  function label() {
    const text = wantedOpen
      ? (isChinese ? '前往个人主页' : 'Go to personal homepage')
      : (isChinese ? '查看作品陈述' : 'View project statements');
    toggle.setAttribute('aria-label', text);
    toggle.title = text;
    toggle.setAttribute('aria-expanded', String(wantedOpen));
  }

  function settle() {
    if (motion) {
      cancelAnimationFrame(motion.frame);
      motion.element.remove();
      motion = null;
    }
    open = wantedOpen;
    portfolioPaper.style.visibility = '';
    layer.hidden = !open;
    home.inert = open;
    document.body.dataset.portfolioView = open ? 'portfolio' : 'home';
    skip.href = open ? '#portfolio-title' : '#main';
    label();
  }

  // Project a rectangle to a trapezoid, sharing edges with the next strip.
  function project(width, height, top, bottom) {
    const [x0, x1, y0] = top, [x3, x2, y3] = bottom;
    const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
    const dy1 = y0 - y3, dy2 = 0;
    const determinant = dx1 * dy2 - dx2 * dy1;
    const g = 0;
    const h = Math.abs(determinant) > 1e-8 ? -dx3 * dy1 / determinant : 0;
    return `matrix3d(${(x1-x0)/width},0,0,${g},${(x3-x0+h*x3)/height},${(y3-y0+h*y3)/height},0,${h/height},0,0,1,0,${x0},${y0},0,1)`;
  }

  function startMotion() {
    layer.hidden = false;
    // On a short phone screen, bring the paper's top into view before opening.
    if (!open) layer.scrollTop = 0;
    const paperRect = portfolioPaper.getBoundingClientRect();
    const note = toggle.getBoundingClientRect();
    const count = 24, height = paperRect.height / count;
    const element = document.createElement('div');
    element.className = 'portfolio-genie'; element.setAttribute('aria-hidden', 'true'); element.inert = true;
    const strips = [];
    for (let i = 0; i < count; i++) {
      const strip = document.createElement('div');
      strip.className = 'portfolio-genie-strip';
      strip.style.width = `${paperRect.width}px`;
      strip.style.height = `${height + .5}px`;
      const copy = portfolioPaper.cloneNode(true);
      copy.removeAttribute('id'); copy.removeAttribute('aria-labelledby'); copy.removeAttribute('tabindex');
      copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
      copy.style.width = `${paperRect.width}px`; copy.style.height = `${paperRect.height}px`;
      copy.style.top = `${-i * height}px`; copy.style.visibility = 'visible';
      strip.append(copy); element.append(strip); strips.push(strip);
    }
    document.body.append(element);
    document.body.dataset.portfolioView = 'transition';
    home.inert = true;
    portfolioPaper.style.visibility = 'hidden';
    motion = { element, strips, progress: open ? 0 : 1, previous: performance.now(), frame: 0, rect: paperRect, height, note };
    draw();
  }

  function draw(now = performance.now()) {
    if (!motion) return;
    const m = motion;
    const elapsed = Math.min(now - m.previous, 40); m.previous = now;
    m.progress = Math.max(0, Math.min(1, m.progress + (wantedOpen ? -1 : 1) * elapsed / (wantedOpen ? 640 : 520)));
    const p = m.progress, r = m.rect, targetX = m.note.left + m.note.width / 2, targetY = m.note.top + m.note.height / 2;
    function edge(row) {
      const u = row / m.strips.length;
      const phase = Math.max(0, Math.min(1, (p - u * .2) / .8));
      const amount = phase * phase * (3 - 2 * phase);
      return [r.left + (targetX - 3 - r.left) * amount,
        r.right + (targetX + 3 - r.right) * amount,
        r.top + u * r.height + (targetY + u * 6 - r.top - u * r.height) * amount];
    }
    for (let i = 0; i < m.strips.length; i++) {
      m.strips[i].style.transform = project(r.width, m.height, edge(i), edge(i + 1));
    }
    m.element.style.opacity = String(Math.min(1, (1 - p) / .12));
    if ((wantedOpen && p === 0) || (!wantedOpen && p === 1)) settle();
    else m.frame = requestAnimationFrame(draw);
  }

  function setOpen(value) {
    toggle.dataset.hintDismissed = 'true';
    wantedOpen = value; label();
    if (reducedMotion.matches || !Element.prototype.animate) { settle(); return; }
    if (!motion) startMotion();
  }
  toggle.addEventListener('click', () => setOpen(!wantedOpen));
  document.addEventListener('visibilitychange', () => {
    toggle.classList.toggle('guidance-paused', document.hidden);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && wantedOpen) { setOpen(false); toggle.focus({preventScroll:true}); }
  });
  reducedMotion.addEventListener('change', () => { if (motion) settle(); });
  window.addEventListener('resize', () => { if (motion) settle(); });
  window.addEventListener('pagehide', () => { if (motion) settle(); });
  label();
}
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
  const slider = wrap.querySelector('.rail-position');
  if (slider) {
    const syncSlider = () => {
      const extent = Math.max(0, rail.scrollWidth - rail.clientWidth);
      slider.hidden = !extent;
      slider.value = extent ? Math.round(rail.scrollLeft / extent * 1000) : 0;
      slider.setAttribute('aria-valuetext', `${Math.round(Number(slider.value)/10)}%`);
    };
    wrap.classList.add('rail-with-slider');
    slider.addEventListener('input', () => { rail.scrollLeft = Number(slider.value)/1000 * (rail.scrollWidth - rail.clientWidth); });
    rail.addEventListener('scroll', syncSlider, {passive:true});
    new ResizeObserver(syncSlider).observe(rail);
    syncSlider();
  }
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
    player.querySelector('.track-artist').textContent = artist;
    player.querySelector('.track-count').textContent = `${index+1} / ${tracks.length}`;
    const play = player.querySelector('.track-play');
    play.href = track.url; play.setAttribute('aria-label', isChinese ? `在${track.platform || '音乐平台'}播放` : `Open recording on ${track.platform || 'music platform'}`);
    const cover = player.querySelector('.player-cover');
    if (track.cover) { const image = document.createElement('img'); image.className='track-cover'; image.src=track.cover; image.alt=isChinese ? `${track.title} 封面` : `${track.title} artwork`; cover.replaceChildren(image); }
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
// Mouse hover lowers the microphone; touch and keyboard retain a toggle.
const dock = document.querySelector('.social-dock');
const trigger = dock?.querySelector('summary');
if (dock && trigger) {
  let closeTimer, restoringFocus = false;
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
    if (event.pointerType === 'mouse') closeTimer = setTimeout(() => setOpen(false), 80);
  });
  trigger.addEventListener('click', event => {
    event.preventDefault();
    setOpen(event.pointerType === 'mouse' ? true : !dock.open);
  });
  dock.addEventListener('focusin', event => {
    if (!restoringFocus && event.target.matches(':focus-visible')) setOpen(true);
  });
  dock.addEventListener('focusout', () => {
    setTimeout(() => { if (!dock.contains(document.activeElement) && !dock.matches(':hover')) setOpen(false); }, 0);
  });
  document.addEventListener('pointerdown', event => {
    if (!dock.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && dock.open) {
      setOpen(false); restoringFocus = true; trigger.focus(); restoringFocus = false;
    }
  });
}

// Native PDF controls keep zoom and page navigation available in each preview.
const reportDialog = document.querySelector('.report-dialog');
if (reportDialog) {
  let reportTrigger;
  const frame = reportDialog.querySelector('iframe');
  document.querySelectorAll('[data-expand-report]').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => {
      reportTrigger = button;
      const title = button.dataset.reportTitle;
      reportDialog.querySelector('h2').textContent = title;
      frame.title = title;
      frame.src = button.dataset.expandReport + '#view=FitH';
      reportDialog.showModal();
    });
  });
  reportDialog.querySelector('.report-dialog-close').addEventListener('click', () => reportDialog.close());
  reportDialog.addEventListener('click', event => { if (event.target === reportDialog) reportDialog.close(); });
  reportDialog.addEventListener('close', () => { frame.removeAttribute('src'); reportTrigger?.focus(); });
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
    const label = isChinese ? (playing ? '暂停架构动画' : '播放架构动画') : (playing ? 'Pause architecture animation' : 'Play architecture animation');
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
