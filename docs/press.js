/* The press kit: every movement is a function of the scroll (eased a little), like on the home page. Copy buttons work without it. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], FX = document.documentElement.classList.contains('fx');
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (t) => t * t * (3 - 2 * t), part = (v, a, b) => clamp((v - a) / (b - a)), out = (t) => 1 - (1 - t) ** 3;

  /* copy: a text of the page or a colour */
  const said = $('.said'); let hush; document.addEventListener('click', async (e) => { const b = e.target.closest('[data-copy]'); if (!b) return; const c = b.dataset.copy, hex = /^#[0-9A-F]{6}$/.test(c), t = hex ? c : $(c).textContent.trim(); let ok = true; try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); ok = document.execCommand('copy'); a.remove(); b.focus({ preventScroll: true }); }
    said.textContent = ok ? (hex ? `${c} copied` : 'Text copied') : 'Could not copy, select it by hand'; said.style.background = hex ? c : ''; said.style.color = hex ? getComputedStyle(b).color : ''; said.classList.add('on'); clearTimeout(hush); hush = setTimeout(() => said.classList.remove('on'), 1800); });
  if (!FX) return;

  let y = scrollY, vh = innerHeight, vw = innerWidth, running = false, dirty = true; const scenes = [], top = (el) => { let t = 0; while (el) { t += el.offsetTop; el = el.offsetParent; } return t; };
  const kick = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
  const measure = () => { vh = innerHeight; vw = innerWidth; scenes.forEach((s) => { s.t = top(s.el); s.h = s.el.offsetHeight; s.size?.(); }); dirty = true; kick(); };
  // p 0..1 while a pinned scene is held; s 0..1 from entering at the bottom to leaving at the top
  function frame() { const d = scrollY - y; y = Math.abs(d) < .5 || Math.abs(d) > vh * 2.5 ? scrollY : y + d * .22; if (!dirty && d === 0) { running = false; return; } dirty = false; requestAnimationFrame(frame); for (const s of scenes) if (y + vh * 1.3 > s.t && y < s.t + s.h + vh * .3) s.paint(clamp((y - s.t) / Math.max(1, s.h - vh)), clamp((y + vh - s.t) / (s.h + vh))); }

  /* the people, drawn live by cast.js */
  const cast = []; let draw = null, acting = false, last = 0; const eye = new IntersectionObserver((l) => { l.forEach((e) => { e.target.a.vis = e.isIntersecting; }); go(); });
  const go = () => { if (!acting && draw && cast.some((a) => a.vis)) { acting = true; requestAnimationFrame(act); } }, enact = (el, id, o) => { const cv = document.createElement('canvas'); cv.className = 'act'; cv.setAttribute('aria-hidden', 'true'); const a = { el, cv, id, o, vis: false, seed: cast.length * .37 % 1 }; cv.a = a; el.append(cv); cast.push(a); eye.observe(cv); };
  function act(now) { if (!cast.some((a) => a.vis)) { acting = false; return; } requestAnimationFrame(act); if (now - last < 28) return; last = now; for (const a of cast) { if (!a.vis || a.off) continue; const h = a.cv.clientHeight; if (!h) continue; const H = Math.round(h * Math.min(1.6, devicePixelRatio || 1)), k = H / 1010; if (a.cv.height !== H) { a.cv.width = a.cv.height = H; a.g = a.cv.getContext('2d'); } const g = a.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, H, H); g.setTransform(k, 0, 0, k, H / 2, H - 14 * k); draw(g, a.id, (now / 6000 + a.seed) % 1, 0, a.o); a.el.classList.add('acted'); } }

  /* 1 the newsroom and the front page */
  { const el = $('.pk-hero'), room = $('.pk-room'), title = $('.pk-title'), host = $('.pk-host'), box = $('.paper-box'), paper = $('.paper'); let over = 0, rest = 0; enact(host, 'chron', { walk: 0, phase: 0, leap: 0 });
    if (!navigator.connection?.saveData) { room.insertAdjacentHTML('beforeend', '<video muted loop playsinline disablepictureinpicture preload="auto" tabindex="-1" src="assets/world/press_room.mp4"></video>'); const v = $('video', room); v.muted = true; v.addEventListener('playing', () => v.classList.add('on'), { once: true }); new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause())).observe(room); }
    paper.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) scrollTo({ top: top(el) + (el.offsetHeight - vh) * .96, behavior: 'instant' }); });
    scenes.push({ el, size() { const a = vh - 60, h = paper.offsetHeight; over = Math.max(0, h - a + 24); rest = Math.max(12, (a - h) / 2); }, paint(p) {
      const go = part(p, .14, .5), e = out(go), a = part(p, .02, .2), pan = part(p, .58, .96); room.style.transform = `scale(${1.02 + p * .5})`; title.style.transform = `translateY(${-a * a * 60}vh) rotate(${-a * 5}deg)`; host.style.transform = `translateY(${smooth(part(p, .2, .42)) * 90}vh)`;
      box.style.visibility = go > 0 ? 'visible' : ''; paper.style.transform = go < 1 || pan < 1 || over ? `translateY(${mix(vh * .3, rest - pan * over, e)}px) rotate(${(1 - e) * -1080 - .6}deg) scale(${mix(.03, 1, e ** 1.5)})` : `translateY(${rest - over}px) rotate(-.6deg)`; } }); }

  /* 2 facts: the next panel cuts over the last one, its number comes forward */
  { const el = $('.pk-facts'), F = $$('.fact', el), B = F.map((f) => $('.big', f)), L = F.map((f) => $('.lock', f)), R = F.map((f) => $('.rays', f)), W = F.map((f) => $('.st-who', f)), n = F.length; W.forEach((w) => enact(w, w.dataset.who)); const A = cast.slice(-n);
    scenes.push({ el, paint(p, s) { const u = p * (n - .45), lead = part(s, .02, 1 / (el.offsetHeight / vh + 1)); F.forEach((f, i) => { const k = i ? smooth(part(u, i - .5, i)) : 1, gone = i < n - 1 && u > i + 1, x = (1 - k) * 124; f.style.visibility = k <= 0 || gone ? 'hidden' : 'visible'; A[i].off = k <= 0 || gone; if (k <= 0 || gone) return; f.style.clipPath = k < 1 ? `polygon(${x}% 0, 100% 0, 100% 100%, ${x - 16}% 100%)` : '';
        const q = i ? k : lead, d = u - i; B[i].style.transform = `translateY(${d * -3}vh) scale(${mix(1.7, 1, out(q))}) rotate(${(1 - q) * 9}deg)`; L[i].style.transform = `translateX(${(1 - out(q)) * 60}vw)`; W[i].style.transform = `translateX(${(1 - out(q)) * 46 - Math.max(0, d) * 5}vw) rotate(${(1 - q) * 12}deg)`; R[i].style.transform = `rotate(${d * 18}deg)`; }); } }); }

  /* 3 the seal: it rolls as far as it travels */
  { const el = $('.pk-seal'), coin = $('.coin'), half = $('.half'), l = $('.lock', el), b = $('.btns', el); scenes.push({ el, paint(p, s) { const k = out(part(s, .1, .6)), x = (1 - k) * -(vw / 2 + coin.offsetWidth), h = mix(118, 50, smooth(part(s, .2, .62))); coin.style.transform = `translateX(${x}px) rotate(${x / (coin.offsetWidth / 2) * 57.3}deg)`; half.style.clipPath = `polygon(0 0, ${h + 7}% 0, ${h - 7}% 100%, 0 100%)`; const a = out(part(p, .5, .74)); l.style.transform = `translateY(${(1 - a) * 50}vh) rotate(${(1 - a) * -8}deg)`; b.style.transform = `translateY(${(1 - out(part(p, .6, .82))) * 40}vh)`; } }); }

  /* 4 the inks rise one after another */
  { const el = $('.pk-inks'), I = $$('li', el), l = $('.lock', el), phone = matchMedia('(max-width: 700px)'); scenes.push({ el, paint(p, s) { const w = part(s, .12, .66); I.forEach((li, i) => { const e = 1 - out(part(w, i * .06, .42 + i * .06)); li.style.transform = phone.matches ? `translateX(${e * (i % 2 ? 110 : -110)}%)` : `translateY(${e * 104}%)`; }); l.style.transform = `scale(${mix(.4, 1, out(part(s, .22, .5)))}) rotate(${(1 - part(s, .22, .5)) * 10}deg)`; } }); }

  /* 5 the banner: from the whole window to the wall */
  { const el = $('.pk-banner'), ban = $('.ban'), card = $('.card'), l = $('.lock', el), b = $('.btns', el), sun = $('.burst', el); let k0 = 2, dy = 0; scenes.push({ el, size() { k0 = Math.max(vw / ban.offsetWidth, (vh - 60) / ban.offsetHeight) * 1.04; dy = 60 + (vh - 60) / 2 - (ban.offsetTop + ban.offsetHeight * .46) + ban.offsetHeight * k0 * -.04; }, paint(p) { const a = smooth(part(p, .12, .56)); ban.style.transform = `translateY(${(1 - a) * dy}px) scale(${mix(k0, 1, a)}) rotate(${a * -2.5}deg)`; card.style.transform = `translateX(${(1 - out(part(p, .44, .74))) * 90}vw) rotate(${(1 - part(p, .44, .74)) * 50}deg)`; const t = out(part(p, .56, .8)); l.style.transform = `translateY(${(1 - t) * 50}vh)`; b.style.transform = `translateY(${(1 - t) * 30}vh)`; sun.style.transform = `rotate(${p * 40}deg)`; } }); }

  /* 6 rules: from both sides; the mark is drawn when its rule arrives */
  $$('.pk-rules li').forEach((li, i) => { const m = $('path', li), i0 = $('i', li), n = m.getTotalLength(); m.style.strokeDasharray = n; const s = { el: li, paint(_, s) { const e = out(part(s, .02, .42)); li.style.transform = `translateX(${(1 - e) * (i % 2 ? 100 : -100)}vw)`; m.style.strokeDashoffset = n * (1 - part(s, .34, .52)); i0.style.transform = `rotate(${(1 - e) * -200}deg)`; } }; scenes.push(s); });
  { const h = $('.pk-rules h2'); scenes.push({ el: h, paint(_, s) { const e = out(part(s, .05, .5)); h.style.transform = `scale(${mix(.5, 1, e)}) rotate(${(1 - e) * 8}deg)`; } }); }

  /* 7 good bye */
  { const el = $('.pk-end'), g = $('.globe', el), h = $('h2', el), st = $('.stars', el); enact($('.bow-chron', el), 'chron', { walk: 0, phase: 0, leap: 0 }); scenes.push({ el, paint(_, s) { const e = part(s, .1, .62); g.style.transform = `rotate(${345 - s * 130}deg)`; st.style.backgroundPositionX = `${-s * 200}px, ${60 - s * 320}px, ${110 - s * 140}px`; h.style.transform = `scale(${mix(.5, 1, out(e))}) rotate(${(1 - e) * -10}deg)`; } }); }

  import('./cast.js?v=11').then((m) => { draw = m.draw; go(); }).catch(() => {});
  addEventListener('scroll', kick, { passive: true }); addEventListener('load', measure); document.fonts?.ready.then(measure); let wait, w = innerWidth; addEventListener('resize', () => { if (innerWidth === w && innerWidth < 900) return; w = innerWidth; clearTimeout(wait); wait = setTimeout(measure, 80); }); measure();
})();
