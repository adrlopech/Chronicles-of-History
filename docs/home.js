/* The home page: the scroll scenes, and the schedule. No dependencies, nothing stored, nothing from third parties.
   Every movement is a function of the scroll position (eased a little), so it plays forwards, backwards and stops with the finger.
   One loop, and it sleeps while nothing moves. With reduced motion only the data part runs. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const FX = document.documentElement.classList.contains('fx');
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (t) => t * t * (3 - 2 * t), part = (v, a, b) => clamp((v - a) / (b - a));
  const small = matchMedia('(max-width: 700px)'), CHANNEL = 'https://www.youtube.com/@chroniclesofhistorytv/shorts';

  /* ---- the scroll loop ---- */
  let y = scrollY, vh = innerHeight, vw = innerWidth, running = false, dirty = true;
  const scenes = [];   // {el, paint(p, seen)}: p 0..1 while the pinned scene is held, seen 0..1 from entering the window at the bottom to leaving it at the top
  const pageTop = (el) => { let t = 0; while (el) { t += el.offsetTop; el = el.offsetParent; } return t; };
  function measure() { vh = innerHeight; vw = innerWidth; scenes.forEach((s) => s.size?.()); scenes.forEach((s) => { s.t = pageTop(s.el); s.h = s.el.offsetHeight; }); gate.size(); dirty = true; kick(); }
  function frame() {
    const d = scrollY - y; y = Math.abs(d) < .5 || Math.abs(d) > vh * 2.5 ? scrollY : y + d * .22;
    if (!dirty && d === 0) { running = false; return; }
    dirty = false; requestAnimationFrame(frame);
    for (const s of scenes) if (y + vh * 1.6 > s.t && y < s.t + s.h + vh * .3) s.paint(clamp((y - s.t) / Math.max(1, s.h - vh)), clamp((y + vh - s.t) / (s.h + vh)));
  }
  /* the change of scene between the planet and the comic strip: the strip lies under the planet and stands still for the length of D, while time runs backwards on the planet */
  const gate = { el: $('.time'), t: 0, D: 0, size() { this.t = pageTop(this.el); this.D = $('#time').offsetTop; }, q(y) { return part(y, this.t, this.t + this.D); } };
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
  const cast = [], ptr = { x: 0, y: 0, on: 0 }, stage = { walk: 0, phase: 0, dir: 1, leap: 0 }; let drawWho = null, acting = false, lastAct = 0;
  if (FX && watch && matchMedia('(pointer: fine)').matches) addEventListener('pointermove', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = 1; }, { passive: true });
  const seenWho = watch && new IntersectionObserver((l) => { l.forEach((e) => { e.target.act.vis = e.isIntersecting; }); goAct(); }, { rootMargin: '10%' });
  /** el: the box that holds the picture; the canvas stands on the same ground, with room above for jumps */
  const enact = (el, id, o = {}) => { if (!FX || !watch || !el) return; const cv = document.createElement('canvas'); cv.className = 'act'; cv.setAttribute('aria-hidden', 'true'); const a = { el, cv, id, g: null, vis: false, seed: (cast.length * .37) % 1, look: 0, ...o }; cv.act = a; el.append(cv); cast.push(a); seenWho.observe(cv); if (!drawWho && cast.length === 1) import('./cast.js?v=11').then((m) => { drawWho = m.draw; goAct(); }).catch(() => {}); };
  const goAct = () => { if (!acting && drawWho && cast.some((a) => a.vis)) { acting = true; requestAnimationFrame(act); } };
  function act(now) { if (!cast.some((a) => a.vis)) { acting = false; return; } requestAnimationFrame(act); if (now - lastAct < 28) return; const dt = Math.min(.1, (now - lastAct) / 1000); lastAct = now; stage.walk = clamp(stage.walk - dt * 3.2);
    for (const a of cast) { if (!a.vis) continue; const h = a.cv.clientHeight; if (!h) continue; const q = Math.min(1.6, devicePixelRatio || 1), H = Math.round(h * q); if (a.cv.height !== H) { a.cv.width = a.cv.height = H; a.g = a.cv.getContext('2d'); }
      let want = 0; if (ptr.on) { const b = a.cv.getBoundingClientRect(); want = clamp((ptr.x - (b.left + b.width / 2)) / 380, -1, 1); } a.look += (want - a.look) * .16;
      const g = a.g, k = H / 1010; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, H, H); g.setTransform(k, 0, 0, k, H / 2, H - 14 * k); if (a.chron && stage.dir < 0) g.scale(-1, 1);
      drawWho(g, a.id, (now / 6000 + a.seed) % 1, a.look * (a.chron ? stage.dir : 1), a.chron ? { walk: stage.walk * (1 - stage.leap), phase: stage.phase, leap: stage.leap } : undefined); if (!a.on) { a.on = 1; a.el.classList.add('acted'); } } }

  /* ---- 1 the planet, and time running backwards ---- */
  const NOW = new Date().getFullYear(), BACK = [[.03, NOW - 1671], [.14, NOW], [.24, 12000], [.36, 3e5], [.48, 66e6], [.58, 52e7], [.7, 45e8]];   // [q, years ago]
  const ago = (q) => { let k = 0; while (k < BACK.length - 2 && BACK[k + 1][0] < q) k++; const [a, m] = BACK[k], [b, n] = BACK[k + 1]; return m * (n / m) ** part(q, a, b); };
  const say = (n) => (n < NOW ? [Math.round(NOW - n), n < NOW - 1000 ? '' : 'AD'] : n < 11000 ? [Math.round((n - NOW) / 10) * 10, 'BC'] : n < 1e6 ? [`${Math.round(n / 1e3)},000`, 'years ago'] : n < 1e9 ? [Math.round(n / 1e6), 'million years ago'] : [(n / 1e9).toFixed(1), 'billion years ago']);
  const STAR = Array.from({ length: 32 }, (_, i) => { const a = i / 32 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? .72 : i % 4 ? .92 : 1.08; return [Math.cos(a) * r, Math.sin(a) * r]; });
  if (FX) {
    const root = $('.planet'), world = $('.world'), sky = $('.sky', root), stars = $('.stars', root), rays = $('.burst', root), orb = $('.orb', root), clouds = $$('.cloud', root), globe = $('.globe', root), lens = $('.lens'), pic = $('.ball', root), lava = $('.lava'), year = $('.rewind'), yb = $('b', year), ys = $('span', year), boom = $('.boom'), rings = $$('polygon', boom), VOID = [rgb('#04020c'), rgb('#1c0a24')], rgbOf = (c) => `rgb(${c.map(Math.round).join()})`, ball = {}, chron = $('.chron'), copy = $('.hero-copy'), foot = $('.hero-foot'), eras = $$('.eras .lock'); $$('.who').forEach((q) => enact(q, $('img', q).getAttribute('src').match(/(\w+)\.webp/)[1])); enact(chron, 'chron', { chron: 1 }); let w0 = 0;
    // the sky of each place: [degrees, top, horizon, stars]
    const SKY = [[15, '#3d9be0', '#c6ebf9', 0], [60, '#3f8fd8', '#ffe2a8', 0], [90, '#e8862f', '#ffdf8f', 0], [122, '#2aa3c9', '#c9f3ee', 0], [150, '#3a5fae', '#ff9f7a', .1], [178, '#080a24', '#3a2f78', 1], [210, '#0f1f52', '#5f8fc8', .9], [240, '#23285f', '#c07ab8', .7], [270, '#1f9a8a', '#ffe08a', 0], [300, '#c2447a', '#ffc27a', 0], [330, '#4aa6e6', '#ffe9c0', 0], [360, '#3d9be0', '#d6f0fa', 0]].map(([a, t, b, s]) => [a, rgb(t), rgb(b), s]);
    const BALL = [.1297, -.0041];   // the ball of lava in the picture of the first panel: radius and height over the middle, in widths of the picture
    const near = life(globe); let era = -2, step = -1;
    scenes.push({ el: root, size() { ball.g = chron.offsetTop; ball.y0 = globe.offsetTop; ball.R = ball.y0 - ball.g; const st = $('.st.wide'), bg = $('.st-bg', st), b = Math.max(bg.offsetWidth, bg.offsetHeight * 16 / 9), top = $('.walk').offsetTop; ball.x = st.offsetWidth / 2; ball.y = top + bg.offsetHeight / 2 + BALL[1] * b; ball.s = BALL[0] * b / ball.R; }, paint() {
      const w = part(y, 0, gate.t), q = gate.q(y), back = part(q, 0, .72), spin = back * back * (1.6 - .6 * back), deg = mix(15, 360, w) - spin * 1150; root.style.visibility = q >= 1 ? 'hidden' : ''; if (q >= 1) return;
      const dark = smooth(part(q, .1, .4)), d = ((deg % 360) + 360) % 360, sd = d < 15 ? d + 345 : d;
      globe.style.transform = `rotate(${-deg}deg)`; if (q < .4) near(d); let k = 0; while (k < SKY.length - 2 && SKY[k + 1][0] < sd) k++; const [a0, t0, b0, s0] = SKY[k], [a1, t1, b1, s1] = SKY[k + 1], t = smooth(part(sd, a0, a1)), mx = (a, b, c) => a.map((v, i) => mix(mix(v, b[i], t), c[i], dark));
      sky.style.setProperty('--a', rgbOf(mx(t0, t1, VOID[0]))); sky.style.setProperty('--b', rgbOf(mx(b0, b1, VOID[1]))); stars.style.opacity = Math.max(mix(s0, s1, t), dark); stars.style.backgroundPositionX = `${-deg * 1.2}px, ${60 - deg * 2}px, ${110 - deg}px`; rays.style.transform = `rotate(${-deg * .35}deg)`; rays.style.opacity = 1 - dark;
      const o = (((deg - 15) / 150 + .28) % 1 + 1) % 1; orb.style.transform = `translate(${(o - .5) * 125}vw, ${22 + (o - .5) ** 2 * 190}vh)`; orb.style.backgroundColor = mix(s0, s1, t) > .4 ? '#f3efe0' : '#ffe36a'; orb.style.opacity = 1 - dark;
      clouds.forEach((c, i) => { const x = ((i * .29 + .06 - deg * (.0022 + i * .0009)) % 1 + 2) % 1; c.style.transform = `translate(${x * 135 - 22}vw, ${[30, 14, 44, 24][i]}vh)`; c.style.opacity = 1 - dark; });
      const out = part(w, .008, .045); copy.style.transform = `translateY(${-out * out * 70}vh)`; foot.style.transform = `translateY(${out * out * 40}vh)`; copy.style.visibility = foot.style.visibility = out >= 1 ? 'hidden' : '';
      const n = q > .02 || w > .999 || deg < 24 ? -1 : clamp(Math.round((deg - 30) / 30), 0, 11); if (n !== era) { era = n; eras.forEach((el, i) => el.classList.toggle('on', i === n)); }

      // back to the ball of lava: the camera moves off until the planet has the size and the place of the one in the first panel; everybody on it goes, the ground melts
      const far = smooth(part(q, .06, .66)), sc = ball.s ** far, cy = mix(ball.y0, ball.y, far), hot = smooth(part(q, .46, .64)), shake = hot * (1 - part(q, .8, .9)) * vh * .006, sx = shake * Math.sin(y * .31), sy = shake * Math.cos(y * .47), top = cy - ball.R * sc;
      lens.style.transform = q ? `translate(${far * (ball.x - vw / 2) + sx}px, ${cy - ball.y0 + sy}px) scale(${sc})` : ''; globe.classList.toggle('gone', q > .3); globe.style.setProperty('--q', 1 - smooth(part(q, .1, .28))); pic.style.opacity = 1 - part(q, .58, .68); lava.style.opacity = hot; lava.style.transform = `rotate(${(1 - back) * 260}deg)`;
      const yr = part(q, .02, .05) * (1 - part(q, .84, .88)); year.style.opacity = yr; if (yr) { const [a, b] = say(ago(q)); if (yb.textContent !== `${a}`) yb.textContent = a; if (ys.textContent !== b) ys.textContent = b; year.style.transform = `scale(${1 + .25 * part(q, .7, .76) * (1 - part(q, .76, .82))}) rotate(${-4 * part(q, .7, .78)}deg)`; }

      // the Chronicler runs backwards on it, smaller and smaller, until the ground burns his feet: he jumps off and tumbles past the reader
      const way = w * 31 - back * 15, s = ((Math.floor(way * 2 % 1 * 10) % 10) + 10) % 10, gone = way - w0; if (Math.abs(gone) > 1e-4) { w0 += gone; stage.phase = w0; stage.walk = Math.min(1, stage.walk + .16); stage.dir = gone > 0 ? 1 : -1; } if (s !== step) { step = s; chron.style.backgroundPositionX = `${s / 9 * 100}%`; }   // his steps follow the ground
      const f = part(q, .54, .8), size = Math.max(sc, .34); stage.leap = smooth(clamp(f * 9)); chron.style.visibility = f >= 1 ? 'hidden' : '';
      chron.style.transform = q ? `translate(${far * (ball.x - vw / 2) + f * vw * .22}px, ${top - ball.g + (1.75 * f * f - .5 * f) * vh}px) translateY(-46%) rotate(${f * 430}deg) scale(${size * (1 + f * 2 + f * f * 6)}) translateY(46%)` : '';

      // the burst: a star opens on the lava, and the lava of the first panel is under it
      const e = part(q, .8, 1), r = e ** 2.3 * Math.hypot(vw, vh) * .95 + e * vh * .05, pts = (k) => STAR.map(([a, b]) => `${(ball.x + a * r * k).toFixed(1)}px ${(ball.y + b * r * k).toFixed(1)}px`); world.style.clipPath = e ? `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${pts(1).join()}, ${pts(1)[0]}, 0 0)` : ''; boom.style.visibility = e ? 'visible' : 'hidden';
      if (e) { const u = Math.min(r * .14, vh * .05); rings.forEach((g, i) => { g.setAttribute('points', pts(1 + [0, .0, .2][i]).join(' ').replace(/px/g, '').replace(/(\S+) (\S+)/g, '$1,$2')); g.style.strokeWidth = u * [2.4, 1.3, .7][i]; }); }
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

    /* ---- 4 premiere, 5 bow ---- */
    const prem = $('.prem'), pbg = $('.prem-bg'), pw = $('.prem-who'), ptx = $('.prem-tx');
    scenes.push({ el: prem, paint(_, s) { const e = 1 - (1 - part(s, .08, .5)) ** 3; pbg.style.transform = `translateY(${(s - .5) * 12}%)`; pw.style.transform = `translateX(${(1 - e) * 60}vw) rotate(${(1 - e) * 24}deg)`; ptx.style.transform = `translateX(${(1 - e) * -50}vw)`; } });
    const bow = $('.bow'), bg = $('.globe', bow), bs = $('.stars', bow), bc = $('.bow-chron'), bh = $('h2', bow), bnear = life(bg); enact(bc, 'chron');
    scenes.push({ el: bow, paint(_, s) { const e = part(s, .1, .62); bg.style.transform = `rotate(${345 - s * 130}deg)`; bnear(s * 130 - 345); bs.style.backgroundPositionX = `${-s * 200}px, ${60 - s * 320}px, ${110 - s * 140}px`; bh.style.transform = `scale(${mix(.5, 1, 1 - (1 - e) ** 3)}) rotate(${(1 - e) * -10}deg)`; } });
  }

  /* ---- 2 the comic strip: the history of the planet. The panels are in the page; here they move ---- */
  { const time = $('.time'), walk = $('.walk'), track = $('.track'), jumps = $('.jumps'), sts = $$('.st', track), tabs = $$('button', jumps), from = tabs.map((b) => +b.dataset.i); let X = [], W = [], len = 1, cur = -1, eager = false;
    sts.forEach((el) => { $('.st-bg', el).insertAdjacentHTML('beforeend', loopOf(el.dataset.w)); const q = $('.st-who', el); if (q) enact(q, q.dataset.who); }); roll(track);
    const bgs = sts.map((s) => $('.st-bg', s)), figs = sts.map((s) => $('.st-who', s)), locks = sts.map((s) => $('.lock', s)), stars = sts.map((s) => $('.star', s));
    const size = () => { X = sts.map((s) => s.offsetLeft); W = sts.map((s) => s.offsetWidth); len = Math.max(1, track.scrollWidth - vw); };
    const mark = (x) => { let n = 0; while (n < sts.length - 1 && X[n + 1] < x + vw * .5) n++; let c = 0; while (c < from.length - 1 && from[c + 1] <= n) c++; if (c === cur) return; cur = c; tabs.forEach((b, i) => { b.classList.toggle('on', i === c); b.setAttribute('aria-pressed', i === c); }); const b = tabs[c]; jumps.scrollTo({ left: b.offsetLeft - (jumps.clientWidth - b.offsetWidth) / 2, behavior: FX ? 'smooth' : 'auto' }); };
    if (FX) {
      walk.style.overflow = 'visible'; const s = { el: time, size() { size(); time.style.height = `${Math.round(len * (small.matches ? 1 : .72) + vh + $('#time').offsetTop)}px`; },
        paint() { const x = clamp((y - s.t - gate.D) / Math.max(1, s.h - gate.D - vh)) * len; if (!eager) { eager = true; $$('img[loading]', track).forEach((q) => q.removeAttribute('loading')); } track.style.transform = `translate3d(${-x}px,0,0)`; mark(x);
          sts.forEach((el, i) => { const c = (X[i] + W[i] / 2 - x - (i ? vw / 2 : W[0] / 2)) / vw; if (Math.abs(c) < 3 && !el.ready) { el.ready = 1; $$('img', el).forEach((q) => { q.decoding = 'sync'; q.decode().catch(() => {}); }); } if (Math.abs(c) < 1.6 && !el.film) { el.film = 1; $$('video', el).forEach((v) => { v.preload = 'auto'; fetchLoop(v); }); } if (Math.abs(c) > 1.3) return;   // pictures are decoded before their panel comes in; c: distance of the panel from the middle of the window
            bgs[i].style.transform = `translateX(${-c * 11}%)`; locks[i].style.transform = `translateX(${c * 13}vw) rotate(${c * 5}deg)`; stars[i].style.transform = `rotate(${c * 90}deg)`; if (figs[i]) figs[i].style.transform = `translateX(${c * 24}vw) rotate(${c * 5}deg)`; }); } };
      scenes.push(s); jumps.addEventListener('click', (e) => { const b = e.target.closest('button'), i = b && +b.dataset.i; if (b) jump(s.t + gate.D + clamp((X[i] + W[i] / 2 - vw / 2) / len) * (s.h - gate.D - vh)); });
    } else { const follow = () => { size(); mark(walk.scrollLeft); }; walk.addEventListener('scroll', follow, { passive: true }); follow(); jumps.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) walk.scrollLeft = X[+b.dataset.i]; }); } }

  /* ---- data ---- */
  const json = (u) => fetch(u, { cache: 'no-cache' }).then((r) => r.json());
  const link = (v) => (Date.parse(v.publish_at) > Date.now() ? CHANNEL : `https://youtu.be/${esc(v.id)}`);   // a scheduled video is still private: its link would be dead
  const day = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }), hm = (d) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const lock = (v, t = 'p') => `<span class="lock"><${t} class="l1">${esc(v.top)}</${t}> <${t} class="l2">${esc(v.big)}</${t}> <${t} class="l3">${esc(v.sub)}</${t}></span>`;

  json('data/schedule.json').then((all) => {
    all.sort((a, b) => Date.parse(a.publish_at) - Date.parse(b.publish_at)); const soon = (v) => Date.parse(v.publish_at) > Date.now();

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
  }).catch(() => {});

  if (FX) {
    addEventListener('scroll', kick, { passive: true }); addEventListener('load', measure);
    let wait, w = innerWidth; addEventListener('resize', () => { if (innerWidth === w && innerWidth < 900) return; w = innerWidth; clearTimeout(wait); wait = setTimeout(measure, 80); });   // a phone's address bar must not make the page jump
    measure();
  }
})();
