/* The home page: the schedule, the season wall and the scroll scenes. No dependencies, nothing stored, nothing from third parties.
   Every movement is a function of the scroll position (eased a little), so it plays forwards, backwards and stops with the finger.
   One loop, and it sleeps while nothing moves. With reduced motion only the data part runs. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const FX = document.documentElement.classList.contains('fx');
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (t) => t * t * (3 - 2 * t), part = (v, a, b) => clamp((v - a) / (b - a));
  const small = matchMedia('(max-width: 700px)'), CHANNEL = 'https://www.youtube.com/@chroniclesofhistorytv/shorts';

  /* ---- menu ---- */
  const burger = $('.burger'), menu = $('#menu');
  const setMenu = (open) => { menu.classList.toggle('open', open); burger.setAttribute('aria-expanded', String(open)); };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); } });

  /* ---- the scroll loop ---- */
  let y = scrollY, vh = innerHeight, vw = innerWidth, running = false, dirty = true;
  const scenes = [];   // {el, paint(p, seen)}: p 0..1 while the pinned scene is held, seen 0..1 from entering the window at the bottom to leaving it at the top
  const pageTop = (el) => { let t = 0; while (el) { t += el.offsetTop; el = el.offsetParent; } return t; };
  function measure() { vh = innerHeight; vw = innerWidth; scenes.forEach((s) => s.size?.()); scenes.forEach((s) => { s.t = pageTop(s.el); s.h = s.el.offsetHeight; }); dirty = true; kick(); }
  function frame() {
    const d = scrollY - y; y = Math.abs(d) < .5 || Math.abs(d) > vh * 2.5 ? scrollY : y + d * .22;
    if (!dirty && d === 0) { running = false; return; }
    dirty = false; requestAnimationFrame(frame);
    for (const s of scenes) if (y + vh * 1.6 > s.t && y < s.t + s.h + vh * .3) s.paint(clamp((y - s.t) / Math.max(1, s.h - vh)), clamp((y + vh - s.t) / (s.h + vh)));
  }
  const kick = () => { if (FX && !running) { running = true; requestAnimationFrame(frame); } };
  const jump = (top) => scrollTo({ top, behavior: FX ? 'smooth' : 'auto' });
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), blend = (a, b, t) => `rgb(${a.map((c, i) => Math.round(mix(c, b[i], t))).join()})`;

  /* ---- life: small things that move by themselves on the planet, and the filmed worlds ---- */
  const saveData = !!navigator.connection?.saveData;
  // seen: a part of the page moves only while it is on screen
  const watch = 'IntersectionObserver' in window ? new IntersectionObserver((l) => l.forEach((e) => { const v = e.target; if (v.tagName !== 'VIDEO') return v.classList.toggle('live', e.isIntersecting);
    if (e.isIntersecting) { fetchLoop(v); v.play().catch(() => {}); } else v.pause(); })) : null;
  if (FX) $$('section').forEach((s) => (watch ? watch.observe(s) : s.classList.add('live')));
  const fetchLoop = (v) => { if (v.dataset.src) { v.src = v.dataset.src; v.removeAttribute('data-src'); } };
  // a world of the site: its picture, and over it the loop as soon as it can play (tools/site_loops.mjs)
  const loopOf = (slug) => (FX && watch && !saveData ? `<video muted loop playsinline disablepictureinpicture preload="none" tabindex="-1" data-src="assets/world/${esc(slug)}.mp4"></video>` : '');
  const roll = (box) => $$('video', box).forEach((v) => { v.muted = true; v.addEventListener('playing', () => v.classList.add('on'), { once: true }); watch.observe(v); });
  /** what lives at each place of the planet: [degrees, html]; x and y in radii from the ground of that place, y up */
  function life(globe) {
    const at = (x, y, w, cls, inner = '', st = '') => `<i class="${cls}" style="left:calc(var(--R)*${x});bottom:calc(var(--R)*${y});width:calc(var(--R)*${w});${st}">${inner}</i>`, many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''), svg = (box, d) => `<svg viewBox="${box}">${d}</svg>`;
    const smoke = (x, y, w = .05, c = '#efe9e2', n = 4, t = 4) => many(n, (i) => at(x, y, w, 'puff', '', `background:${c};--d:${-i * t / n}s;--t:${t}s`));
    const bird = (c = '#fff') => svg('0 0 60 40', `<g class="wl"><path d="M30 24Q20 2 3 9 14 14 26 28Z" fill="${c}"/></g><g class="wr"><path d="M30 24Q40 2 57 9 46 14 34 28Z" fill="${c}"/></g><ellipse cx="30" cy="26" rx="9" ry="6" fill="${c}"/>`);
    const flock = (n, y, c, w = .05, t = 13) => many(n, (i) => at(-.02, y + (i % 3) * .05, w, 'gull', bird(c), `--d:${-i * t / n}s;--t:${t}s;--b:${-i * .13}s`));
    const flag = (c) => svg('0 0 60 40', `<path d="M2 3Q16-3 30 5T58 4V34Q44 40 30 33T2 35Z" fill="${c}"/>`), star = svg('0 0 40 40', '<path d="M20 2l5 12 13 1-10 9 3 13-11-7-11 7 3-13L2 15l13-1Z" fill="#ffe36a"/>');
    const balloon = svg('0 0 100 150', '<path d="M50 4C16 4 4 32 8 54 12 78 34 94 40 106H60C66 94 88 78 92 54 96 32 84 4 50 4Z" fill="#e8402f"/><path d="M50 4C34 20 32 74 45 106H55C68 74 66 20 50 4Z" fill="#ffd84a"/><path d="M40 106L42 122M60 106L58 122"/><rect x="37" y="121" width="26" height="20" rx="4" fill="#a8703a"/>');
    const zep = svg('0 0 220 90', '<path d="M196 30L216 12V66L196 50Z" fill="#c8402e"/><ellipse cx="106" cy="40" rx="100" ry="30" fill="#f1dcae"/><path d="M8 40H204M24 24Q106 6 190 26M24 56Q106 74 190 54" fill="none"/><path d="M82 69H132L126 84H90Z" fill="#a8703a"/>');
    const sleigh = svg('0 0 300 90', '<path d="M8 40Q4 66 24 68H78Q94 62 92 40L70 48H34L22 22Z" fill="#d42a2a"/><path d="M4 78H92Q104 78 104 66" fill="none"/><circle cx="48" cy="34" r="17" fill="#a8703a"/>' + [130, 188, 246].map((x, i) => `<path d="M${x} 44H${x + 30}L${x + 38} 26 ${x + 50} 30 ${x + 42} 42 ${x + 34} 58H${x + 4}Z" fill="#b5733c"/><path d="M${x + 6} 56L${x - 4} 74M${x + 12} 56L${x + 18} 74M${x + 28} 56L${x + 38} 72M${x + 36} 26L${x + 30} 12M${x + 40} 26L${x + 46} 12" fill="none"/>${i === 2 ? `<circle cx="${x + 51}" cy="31" r="5" fill="#ff3322"/>` : ''}`).join('') + '<path d="M92 46H246" fill="none"/>');
    const sat = svg('0 0 160 80', '<rect x="4" y="22" width="48" height="36" fill="#3a7fd0"/><rect x="108" y="22" width="48" height="36" fill="#3a7fd0"/><path d="M20 22V58M36 22V58M124 22V58M140 22V58M52 40H108" fill="none"/><rect x="62" y="18" width="36" height="44" rx="6" fill="#f4efe2"/><path d="M80 18V4"/><circle cx="80" cy="5" r="4" fill="#ff4a3a"/>');
    const fish = svg('0 0 90 50', '<path d="M4 6Q22 14 24 25 22 36 4 44 10 25 4 6Z" fill="#ff9a3a"/><path d="M20 25Q44-4 84 22 88 26 84 29 44 52 20 25Z" fill="#ffb84a"/><circle cx="70" cy="21" r="3.4" fill="#1d1712"/>'), camel = svg('0 0 130 110', '<path d="M18 104V62Q20 42 36 40 42 18 54 36 62 44 66 34 76 16 86 40L98 34Q98 10 110 8L126 14 124 24 112 26Q112 56 92 62V104H84V68H34V104Z" fill="#d79a4a"/><path d="M42 40Q62 56 82 40L80 58H44Z" fill="#c8302e"/>');
    const P = [[0, at(.0, .385, .075, 'flg', flag('#e2282c')) + flock(4, .5, '#fff')], [30, smoke(-.148, .276) + smoke(-.014, .326) + smoke(.088, .257) + smoke(.205, .294) + flock(3, .42, '#d9dde6', .042, 15)], [60, at(-.1, .5, .3, 'drift', zep, '--t:9s')], [90, at(-.16, -.012, .1, 'walk', camel) + at(-.05, -.012, .085, 'walk', camel, '--d:-.4s') + flock(2, .42, '#6a4a34', .06, 17)],
      [120, flock(5, .46, '#fff', .055) + at(-.24, .1, .07, 'spout', many(5, (i) => `<b style="--k:${i - 2};--d:${-i * .3}s"></b>`))], [146, at(0, .315, .9, 'beam') + flock(4, .5, '#fff', .05, 11)], [180, at(-.2, .42, .17, 'drift', sat, '--t:8s') + smoke(-.05, .0, .07, '#fff', 4, 3) + smoke(.05, .0, .07, '#fff', 4, 3.4)], [210, many(3, (i) => at(0, .13, .2, 'ping', '', `--d:${-i}s`)) + at(.16, .46, .15, 'drift', sat, '--t:7s')],
      [240, smoke(.199, .204, .045) + smoke(-.134, .217, .045) + at(0, .265, .07, 'blink', star) + many(22, (i) => at(-.42 + (i * .381 % 1) * .84, .02, .012 + i % 3 * .004, 'flake', '', `--d:${-(i * 1.7 % 6)}s;--t:${5 + i % 3}s`)) + at(-.55, .5, .36, 'cross', sleigh)], [270, smoke(.038, .29, .1, '#d8d0c8', 6, 5) + many(7, (i) => at(.038, .24, .018, 'lava', '', `--k:${i % 2 ? i - 3 : 3 - i};--d:${-i * .31}s`)) + flock(3, .5, '#ff5a3a', .05, 12)],
      [302, at(-.22, .42, .17, 'drift', balloon, '--t:6s') + many(7, (i) => at(-.12 + i * .045, .12, .032, 'toy', svg('0 0 30 60', `<path d="M15 34V58" fill="none"/><ellipse cx="15" cy="18" rx="13" ry="16" fill="${['#e8402f', '#ffd84a', '#3a8fe0', '#58b84a'][i % 4]}"/>`), `--d:${-i * 1.3}s`))], [333, flock(5, .4, '#e6e2da', .045, 12) + at(.12, .46, .11, 'drift', balloon, '--t:7s')]];
    const sea = document.createElement('div'); sea.className = 'life'; sea.innerHTML = `<div class="spot" style="--a:134deg">${many(3, (i) => at(-.2 + i * .15, -.12, .085, 'fish', fish, `--d:${-i * 1.1}s`))}</div>`; globe.prepend(sea);
    const box = document.createElement('div'); box.className = 'life'; box.innerHTML = P.map(([a, h]) => `<div class="spot" style="--a:${a}deg" data-a="${a}">${h}</div>`).join(''); globe.append(box); globe.classList.add('alive');
    const spots = $$('.spot', globe).map((el) => [el, parseFloat(el.style.getPropertyValue('--a'))]); let last = 1e9;
    return (deg) => { if (Math.abs(deg - last) < 1.5) return; last = deg; for (const [el, a] of spots) el.classList.toggle('far', Math.abs(((a - deg) % 360 + 540) % 360 - 180) > 64); };   // places on the other side do not work
  }

  /* ---- the people: drawn live from cast.js, each with a scene of his own; their eyes follow the pointer. Until it loads, or without it, their pictures stay ---- */
  const cast = [], ptr = { x: 0, y: 0, on: 0 }, stage = { walk: 0, phase: 0, dir: 1 }; let drawWho = null, acting = false, lastAct = 0;
  if (FX && watch && matchMedia('(pointer: fine)').matches) addEventListener('pointermove', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = 1; }, { passive: true });
  const seenWho = watch && new IntersectionObserver((l) => { l.forEach((e) => { e.target.act.vis = e.isIntersecting; }); goAct(); }, { rootMargin: '10%' });
  /** el: the box that holds the picture; the canvas stands on the same ground, with room above for jumps */
  const enact = (el, id, o = {}) => { if (!FX || !watch || !el) return; const cv = document.createElement('canvas'); cv.className = 'act'; cv.setAttribute('aria-hidden', 'true'); const a = { el, cv, id, g: null, vis: false, seed: (cast.length * .37) % 1, look: 0, ...o }; cv.act = a; el.append(cv); cast.push(a); seenWho.observe(cv); if (!drawWho && cast.length === 1) import('./cast.js?v=8').then((m) => { drawWho = m.draw; goAct(); }).catch(() => {}); };
  const goAct = () => { if (!acting && drawWho && cast.some((a) => a.vis)) { acting = true; requestAnimationFrame(act); } };
  function act(now) { if (!cast.some((a) => a.vis)) { acting = false; return; } requestAnimationFrame(act); if (now - lastAct < 28) return; const dt = Math.min(.1, (now - lastAct) / 1000); lastAct = now; stage.walk = clamp(stage.walk - dt * 3.2);
    for (const a of cast) { if (!a.vis) continue; const h = a.cv.clientHeight; if (!h) continue; const q = Math.min(1.6, devicePixelRatio || 1), H = Math.round(h * q); if (a.cv.height !== H) { a.cv.width = a.cv.height = H; a.g = a.cv.getContext('2d'); }
      let want = 0; if (ptr.on) { const b = a.cv.getBoundingClientRect(); want = clamp((ptr.x - (b.left + b.width / 2)) / 380, -1, 1); } a.look += (want - a.look) * .16;
      const g = a.g, k = H / 1010; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, H, H); g.setTransform(k, 0, 0, k, H / 2, H - 14 * k); if (a.chron && stage.dir < 0) g.scale(-1, 1);
      drawWho(g, a.id, (now / 6000 + a.seed) % 1, a.look * (a.chron ? stage.dir : 1), a.chron ? { walk: stage.walk, phase: stage.phase } : undefined); if (!a.on) { a.on = 1; a.el.classList.add('acted'); } } }

  /* ---- 1 the planet, then the film ---- */
  if (FX) {
    const root = $('.planet'), sky = $('.sky', root), stars = $('.stars', root), rays = $('.burst', root), orb = $('.orb', root), clouds = $$('.cloud', root), globe = $('.globe', root), lens = $('.lens'), chron = $('.chron'), copy = $('.hero-copy'), foot = $('.hero-foot'), eras = $$('.eras .lock'); $$('.who').forEach((q) => enact(q, $('img', q).getAttribute('src').match(/(\w+)\.webp/)[1])); enact(chron, 'chron', { chron: 1 }); let w0 = 0;
    // the sky of each place: [degrees, top, horizon, stars]
    const SKY = [[15, '#3d9be0', '#c6ebf9', 0], [60, '#3f8fd8', '#ffe2a8', 0], [90, '#e8862f', '#ffdf8f', 0], [122, '#2aa3c9', '#c9f3ee', 0], [150, '#3a5fae', '#ff9f7a', .1], [178, '#080a24', '#3a2f78', 1], [210, '#0f1f52', '#5f8fc8', .9], [240, '#23285f', '#c07ab8', .7], [270, '#1f9a8a', '#ffe08a', 0], [300, '#c2447a', '#ffc27a', 0], [330, '#4aa6e6', '#ffe9c0', 0], [360, '#3d9be0', '#d6f0fa', 0]].map(([a, t, b, s]) => [a, rgb(t), rgb(b), s]);
    const W0 = .56, W1 = .635, F1 = .985;   // walk until W0, dive into the gate until W1, film until F1
    const near = life(globe); let era = -2, step = -1;
    /* the film: packs of stills, only the ones near the current one stay decoded */
    const film = $('.film'), cv = $('canvas', film), ctx = cv.getContext('2d', { alpha: false }), beats = $$('.beat'), reel = $$('.reel i'), kind = small.matches ? 'p' : 'w';
    [cv.width, cv.height] = kind === 'p' ? [540, 960] : [1280, 720];
    const B = beats.length, PER = 18, N = B * PER, blobs = [], maps = [], busy = {}, packs = {}, saver = !!navigator.connection?.saveData; let want = 0, drawn = -1, now = -1;
    async function pack(b) {
      if (b < 0 || b >= B || packs[b]) return; packs[b] = 1;
      try {
        if (saver) blobs[b * PER + 9] = await (await fetch(`assets/film/${kind}${b}.webp`)).blob();
        else { const r = await fetch(`assets/film/${kind}${b}.bin`); if (!r.ok) throw 0; const buf = await r.arrayBuffer(), dv = new DataView(buf); let at = PER * 4;
          for (let i = 0; i < PER; i++) { const l = dv.getUint32(i * 4, true); blobs[b * PER + i] = new Blob([new Uint8Array(buf, at, l)], { type: 'image/webp' }); at += l; } }
        decode();
      } catch { packs[b] = 0; }
    }
    function decode() { const R = saver ? PER : 9;
      for (let i = 0; i < N; i++) { const d = Math.abs(i - want);
        if (maps[i] && d > R + 5) { maps[i].close(); maps[i] = null; }
        else if (d <= R && blobs[i] && !maps[i] && !busy[i]) { busy[i] = 1; createImageBitmap(blobs[i]).then((m) => { busy[i] = 0; maps[i] = m; draw(); }, () => { busy[i] = 0; }); } } }
    function draw() { let k = -1; for (let d = 0; d < N && k < 0; d++) k = maps[want - d] ? want - d : maps[want + d] ? want + d : -1; if (k < 0 || k === drawn) return; ctx.drawImage(maps[k], 0, 0, cv.width, cv.height); drawn = k; }

    scenes.push({ el: root, paint(p) {
      const w = part(p, 0, W0), deg = mix(15, 360, w), zoom = part(p, W0, W1), z = zoom * zoom;
      if (zoom < 1) {
        globe.style.transform = `rotate(${-deg}deg)`; near(deg); let k = 0; while (k < SKY.length - 2 && SKY[k + 1][0] < deg) k++; const [a0, t0, b0, s0] = SKY[k], [a1, t1, b1, s1] = SKY[k + 1], t = smooth(part(deg, a0, a1));
        sky.style.setProperty('--a', blend(t0, t1, t)); sky.style.setProperty('--b', blend(b0, b1, t)); stars.style.opacity = mix(s0, s1, t); stars.style.backgroundPositionX = `${-deg * 1.2}px, ${60 - deg * 2}px, ${110 - deg}px`; rays.style.transform = `rotate(${-deg * .35}deg)`;
        const o = ((deg - 15) / 150 + .28) % 1; orb.style.transform = `translate(${(o - .5) * 125}vw, ${22 + (o - .5) ** 2 * 190}vh)`; orb.style.backgroundColor = mix(s0, s1, t) > .4 ? '#f3efe0' : '#ffe36a';
        clouds.forEach((c, i) => { const x = ((i * .29 + .06 - deg * (.0022 + i * .0009)) % 1 + 2) % 1; c.style.transform = `translate(${x * 135 - 22}vw, ${[30, 14, 44, 24][i]}vh)`; });
        const f = (w * 62 + zoom * 5) % 1, s = Math.floor(f * 10); const gone = w * 31 + zoom * 2.5 - w0; if (Math.abs(gone) > 1e-4) { w0 += gone; stage.phase = w0; stage.walk = Math.min(1, stage.walk + .16); stage.dir = gone > 0 ? 1 : -1; } if (s !== step) { step = s; chron.style.backgroundPositionX = `${s / 9 * 100}%`; }   // his steps follow the ground
        const out = part(w, .008, .045); copy.style.transform = `translateY(${-out * out * 70}vh)`; foot.style.transform = `translateY(${out * out * 40}vh)`; copy.style.visibility = foot.style.visibility = out >= 1 ? 'hidden' : '';
        const n = zoom > .25 || deg < 24 ? -1 : clamp(Math.round((deg - 30) / 30), 0, 11); if (n !== era) { era = n; eras.forEach((el, i) => el.classList.toggle('on', i === n)); }
      }
      chron.style.transform = `scale(${1 - part(zoom, 0, .42) * .88})`;   // he walks in through the gate
      lens.style.transform = z ? `scale(${1 + z * 13})` : '';
      const open = part(zoom, .35, 1); film.classList.toggle('on', open > 0); film.style.clipPath = open < 1 ? `circle(${smooth(open) * 78}% at 50% 67%)` : '';
      const b = part(p, W1, F1) * B, n = Math.min(B - 1, Math.floor(b)), key = zoom >= .8 ? n : -1;
      if (key !== now) { now = key; beats.forEach((el, i) => el.classList.toggle('on', i === key)); }
      reel.forEach((el, i) => el.style.setProperty('--f', clamp(b - i).toFixed(3)));
      want = n * PER + Math.round(clamp((b - n) / .94) * (PER - 1));
      if (p > .3) { pack(n); pack(n + 1); if (b > .3) pack(n + 2); decode(); draw(); }
    } });

    /* ---- 3 a frame is made ---- */
    const made = $('.made'), shot = $('.shot'), set = $('.s-set'), full = $('.s-full'), edge = $('.edge'), fr = $('.frame'), steps = $$('.steps .lock'); let on = -1;
    scenes.push({ el: made, paint(p) {
      const a = smooth(part(p, .14, .34)), b = smooth(part(p, .42, .6)), c = smooth(part(p, .7, .86)), slant = (k) => { const x = k * 116 - 8; return `polygon(0 0, ${x + 8}% 0, ${x}% 100%, 0 100%)`; };
      set.style.clipPath = slant(a); full.style.clipPath = slant(b); const e = b > 0 ? b : a; edge.style.visibility = e > 0 && e < 1 ? 'visible' : 'hidden'; edge.style.transform = `translateX(${(e * 116 - 4) / 100 * vw}px) rotate(${Math.atan(.08 * vw / vh) * 57.3}deg)`;
      const fh = fr.offsetHeight, fw = fr.offsetWidth, top = fr.offsetTop - fh / 2, x = (vw - fw) / 2 + 6; shot.style.clipPath = c ? `inset(${c * (top + 6)}px ${c * x}px ${c * (vh - top - fh + 6)}px ${c * x}px round ${c * 34}px)` : '';
      fr.style.opacity = part(c, .7, 1); fr.style.transform = `scale(${mix(1.25, 1, c)})`; shot.style.setProperty('scale', mix(1.08, 1, part(p, 0, .7)));
      const n = p < .16 ? 0 : p < .46 ? 1 : p < .74 ? 2 : 3; if (n !== on) { on = n; steps.forEach((el, i) => el.classList.toggle('on', i === n)); }
    } });

    /* ---- 4 premiere, 5 wall, 6 bow ---- */
    const prem = $('.prem'), pbg = $('.prem-bg'), pw = $('.prem-who'), ptx = $('.prem-tx');
    scenes.push({ el: prem, paint(_, s) { const e = 1 - (1 - part(s, .08, .5)) ** 3; pbg.style.transform = `translateY(${(s - .5) * 12}%)`; pw.style.transform = `translateX(${(1 - e) * 60}vw) rotate(${(1 - e) * 24}deg)`; ptx.style.transform = `translateX(${(1 - e) * -50}vw)`; } });
    const bow = $('.bow'), bg = $('.globe', bow), bs = $('.stars', bow), bc = $('.bow-chron'), bh = $('h2', bow), bnear = life(bg); enact(bc, 'chron');
    scenes.push({ el: bow, paint(_, s) { const e = part(s, .1, .62); bg.style.transform = `rotate(${345 - s * 130}deg)`; bnear(s * 130 - 345); bs.style.backgroundPositionX = `${-s * 200}px, ${60 - s * 320}px, ${110 - s * 140}px`; bh.style.transform = `scale(${mix(.5, 1, 1 - (1 - e) ** 3)}) rotate(${(1 - e) * -10}deg)`; } });
  }

  /* ---- data ---- */
  const json = (u) => fetch(u, { cache: 'no-cache' }).then((r) => r.json());
  const link = (v) => (Date.parse(v.publish_at) > Date.now() ? CHANNEL : `https://youtu.be/${esc(v.id)}`);   // a scheduled video is still private: its link would be dead
  const day = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }), hm = (d) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const lock = (v, t = 'p') => `<span class="lock"><${t} class="l1">${esc(v.top)}</${t}> <${t} class="l2">${esc(v.big)}</${t}> <${t} class="l3">${esc(v.sub)}</${t}></span>`;

  json('data/schedule.json').then((all) => {
    all.sort((a, b) => Date.parse(a.publish_at) - Date.parse(b.publish_at)); const soon = (v) => Date.parse(v.publish_at) > Date.now();

    /* 2 the comic strip */
    const time = $('.time'), walk = $('.walk'), track = $('.track'), jumps = $('.jumps'), old = [...all].sort((a, b) => a.year - b.year);
    const THERE = new Set(['chess_turk', 'clever_hans']), LOW = new Set(['moon_hoax', 'rudolph']);   // THERE: the hero already stands in the set
    track.innerHTML = old.map((v) => `<li class="st${soon(v) ? ' soon' : ''}${LOW.has(v.slug) ? ' small' : ''}" style="--t:${esc(v.theme)}"><a href="${link(v)}" target="_blank" rel="noopener"><span class="st-bg"><img src="assets/world/${esc(v.slug)}.webp" alt="" width="1600" height="900" loading="lazy" decoding="async">${loopOf(v.slug)}</span>${THERE.has(v.slug) ? '' : `<span class="st-who" data-who="${esc(v.slug)}"><img src="${esc(v.cast)}" alt="" loading="lazy" decoding="async"></span>`}${lock(v, 'span')}<span class="star"><b>${esc(v.year)}</b></span><em>${soon(v) ? `Out ${day(new Date(v.publish_at))}` : 'Watch'}</em></a></li>`).join('');
    const sts = $$('.st', track), bgs = sts.map((s) => $('.st-bg', s)), figs = sts.map((s) => $('.st-who', s)), locks = sts.map((s) => $('.lock', s)), stars = sts.map((s) => $('.star', s));
    const cents = [...new Set(old.map((v) => v.year.slice(0, 2)))]; jumps.innerHTML = cents.map((c) => `<button type="button" data-c="${c}">${c}00s</button>`).join('');
    roll(track); $$('.st-who', track).forEach((q) => enact(q, q.dataset.who)); let step = 1, len = 0, cur = '', eager = false;
    const mark = (n) => { const c = old[n].year.slice(0, 2); if (c !== cur) { cur = c; $$('button', jumps).forEach((b) => b.classList.toggle('on', b.dataset.c === c)); } };
    const size = () => { step = sts[1].offsetLeft - sts[0].offsetLeft; len = track.scrollWidth - vw; };
    const first = (c) => old.findIndex((v) => v.year.startsWith(c));
    if (FX) {
      walk.style.overflow = 'visible'; const s = { el: time, size() { size(); time.style.height = `${Math.round(len * (small.matches ? 1 : .72) + vh)}px`; },
        paint(p) { if (!eager) { eager = true; $$('img[loading]', track).forEach((q) => q.removeAttribute('loading')); }
          const x = p * len; track.style.transform = `translate3d(${-x}px,0,0)`; mark(clamp(Math.round((x + vw / 2 - step * .5) / step), 0, old.length - 1));
          sts.forEach((el, i) => { const c = (i * step + step / 2 - x - vw / 2) / vw; if (Math.abs(c) < 3 && !el.ready) { el.ready = 1; $$('img', el).forEach((q) => { q.decoding = 'sync'; q.decode().catch(() => {}); }); } if (Math.abs(c) < 1.6 && !el.film) { el.film = 1; $$('video', el).forEach((v) => { v.preload = 'auto'; fetchLoop(v); }); } if (Math.abs(c) > 1.2) return;   // pictures are decoded before their panel comes in; c: distance of the panel from the middle of the window
            bgs[i].style.transform = `translateX(${-c * 11}%)`; locks[i].style.transform = `translateX(${c * 13}vw) rotate(${c * 5}deg)`; stars[i].style.transform = `rotate(${c * 90}deg)`;
            if (figs[i]) figs[i].style.transform = `translateX(${c * 24}vw) rotate(${c * 5}deg)`; }); } };
      scenes.push(s); const goTo = (i) => s.t + clamp((i * step + step / 2 - vw / 2) / len) * (s.h - vh);
      jumps.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) jump(goTo(first(b.dataset.c))); });
      track.addEventListener('focusin', (e) => { if (!e.target.matches(':focus-visible')) return; walk.scrollLeft = 0; scrollTo({ top: goTo(sts.indexOf(e.target.closest('.st'))), behavior: 'instant' }); });
    } else { const follow = () => { size(); mark(clamp(Math.round(walk.scrollLeft / step), 0, old.length - 1)); }; walk.addEventListener('scroll', follow, { passive: true }); follow();
      jumps.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) walk.scrollLeft = first(b.dataset.c) * step; }); }

    /* 4 premiere and schedule */
    const monday = (iso) => { const d = new Date(iso); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return +d; };
    const weeks = [...new Set(all.map((v) => monday(v.publish_at)))], next = all.find(soon), tabs = $('.wk-tabs'), list = $('.wk-list'); let week = monday((next || all[all.length - 1]).publish_at);
    const label = (k) => { const c = monday(Date.now()); return k === c ? 'This week' : k === c + 6048e5 ? 'Next week' : new Date(k).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }); };
    const show = () => { tabs.innerHTML = weeks.map((k) => `<button type="button" data-k="${k}" class="${k === week ? 'on' : ''}" aria-pressed="${k === week}">${label(k)}</button>`).join('');
      list.innerHTML = all.filter((v) => monday(v.publish_at) === week).map((v) => { const d = new Date(v.publish_at); return `<li class="${v === next ? 'is-next' : ''}"><a href="${link(v)}" target="_blank" rel="noopener"><img src="${esc(v.cover)}" alt="${esc(v.title)}" width="540" height="960" loading="lazy" decoding="async"><em>${soon(v) ? `${day(d)}<br>${hm(d)}` : 'Out now'}</em></a></li>`; }).join(''); if (FX) measure(); };
    if (FX) scenes.push({ el: list, paint(_, s) { const e = 1 - (1 - part(s, .02, .42)) ** 3; $$('li', list).forEach((li, i, a) => { const o = i - (a.length - 1) / 2; li.style.transform = small.matches ? `translateY(${(1 - e) * 90}px) rotate(${(1 - e) * (i % 2 ? 12 : -12)}deg)` : `translate(${-o * (1 - e) * 82}%, ${(1 - e) * (60 + Math.abs(o) * 34)}px) rotate(${o * (1 - e) * 11}deg)`; }); } });   // dealt like a hand of cards
    tabs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { week = +b.dataset.k; show(); $(`[data-k="${week}"]`, tabs).focus({ preventScroll: true }); } });
    const slot = () => { const n = new Date(); for (let d = 0; d < 8; d++) for (const h of [16, 22]) { const t = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + d, h); if ([1, 3, 5].includes(new Date(t).getUTCDay()) && t > n) return t; } };
    const at = next ? Date.parse(next.publish_at) : slot(), prem = $('.prem'), when = new Date(at);
    if (next) { prem.href = link(next); $('.prem-bg').innerHTML = `<img src="assets/world/${esc(next.slug)}.webp" alt="" width="1600" height="900" loading="lazy" decoding="async">${loopOf(next.slug)}`; roll($('.prem-bg')); $('.prem-who img').src = next.cast; enact($('.prem-who'), next.slug); $('.prem .lock').outerHTML = lock(next, 'span'); } $('.wk-when').textContent = `${day(when)}, ${hm(when)}`;
    const tick = () => { const m = Math.max(0, Math.ceil((at - Date.now()) / 6e4)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), U = { d, h, m: m % 60 }; $$('[data-u]').forEach((el) => { el.textContent = U[el.dataset.u]; }); $('[data-next]').textContent = `Next story in ${d ? `${d}d ` : ''}${h}h ${m % 60}m`; };
    tick(); setInterval(tick, 15e3); show();
  }).catch(() => { $('.time').style.display = 'none'; });

  /* 5 the wall: two rows that slide against each other */
  json('data/videos.json').then((l) => {
    const wall = $('.wall'), half = Math.ceil(l.length / 2), card = (v) => `<a href="https://youtu.be/${esc(v.id)}" target="_blank" rel="noopener"><img src="${esc(v.cover)}" alt="${esc(v.title)}" width="540" height="960" loading="lazy" decoding="async"></a>`;
    wall.innerHTML = [l.slice(0, half), l.slice(half)].map((r) => `<div class="row">${r.map(card).join('')}</div>`).join('');
    if (FX) { const rows = $$('.row', wall); let span = 0; scenes.push({ el: wall, size() { span = Math.max(vw * .16, (rows[0].children.length * (rows[0].children[0].offsetWidth + 18) - vw * 1.05) / 2); }, paint(_, s) { const x = (part(s, .12, .88) - .5) * 2 * span; rows.forEach((r, i) => { r.style.transform = `translateX(${i ? x : -x}px)`; }); } });
      wall.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) e.target.scrollIntoView({ block: 'center', inline: 'nearest' }); }); measure(); }
  }).catch(() => { $('.season').style.display = 'none'; });

  if (FX) {
    addEventListener('scroll', kick, { passive: true }); addEventListener('load', measure);
    let wait, w = innerWidth; addEventListener('resize', () => { if (innerWidth === w && innerWidth < 900) return; w = innerWidth; clearTimeout(wait); wait = setTimeout(measure, 80); });   // a phone's address bar must not make the page jump
    measure();
  }
})();
