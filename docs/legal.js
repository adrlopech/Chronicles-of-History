/* Terms and privacy: the picture, the stamps and the ornaments follow the scroll. The text never depends on this file. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], FX = document.documentElement.classList.contains('fx');
  const clamp = (v) => Math.max(0, Math.min(1, v)), part = (v, a, b) => clamp((v - a) / (b - a)), out = (t) => 1 - (1 - t) ** 3;
  const hero = $('.lg-hero'), room = $('.lg-room'), title = $('.lg-title'), who = $('.lg-who'), stamps = $$('.stamps li'), rods = $$('.rod'), heads = $$('.cl h2'), stars = heads.map((h) => $('i', h)), wax = $('.wax'), links = $$('.lg-toc a'), list = $('.lg-toc ol'); let on = -1, due = false, vh = innerHeight;

  const paint = () => { due = false; const tops = heads.map((h) => h.getBoundingClientRect().top);
    // the clause being read
    let k = 0; tops.forEach((t, i) => { if (t < vh * .4) k = i; }); if (scrollY + vh > document.documentElement.scrollHeight - 200) k = heads.length - 1; if (k !== on) { links[on]?.classList.remove('on'); links[on]?.removeAttribute('aria-current'); on = k; links[k].classList.add('on'); links[k].setAttribute('aria-current', 'true'); if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: links[k].offsetLeft - 90, behavior: FX ? 'smooth' : 'auto' }); }
    if (!FX) return; const p = part(scrollY, 0, hero.offsetHeight - vh);
    if (scrollY < hero.offsetHeight) { room.style.transform = `scale(${1 + p * .22})`; title.style.transform = `translateY(${-part(p, .75, 1) * 6}vh)`; who.style.transform = `scale(${1 + p * .12})`; stamps.forEach((s, i) => { const e = part(p, .08 + i * .24, .24 + i * .24); s.style.opacity = e > 0 ? 1 : 0; s.style.transform = `scale(${1 + (1 - e * e) * 2.4}) rotate(${(1 - e) * (i % 2 ? 30 : -30)}deg)`; }); }
    rods.forEach((r, i) => { r.style.backgroundPositionY = `${(i ? -1 : .2) * scrollY * .5}px`; });
    heads.forEach((h, i) => { const t = tops[i]; if (t < -200 || t > vh * 1.2) return; const e = out(part(t, vh * 1.0, vh * .62)); h.style.transform = `translateX(${(1 - e) * -46}%)`; stars[i].style.transform = `rotate(${(1 - e) * -300}deg) scale(${.4 + e * .6})`; });
    const w = wax.parentElement.getBoundingClientRect().top; if (w < vh * 1.2) { const e = part(w, vh * .8, vh * .5); wax.style.opacity = Math.min(1, e * 4); wax.style.transform = `scale(${1 + (1 - e * e) * .8}) rotate(${-14 + (1 - e) * 60}deg)`; } };
  const kick = () => { if (!due) { due = true; requestAnimationFrame(paint); } }; addEventListener('scroll', kick, { passive: true }); addEventListener('resize', () => { vh = innerHeight; kick(); }); addEventListener('load', kick); paint(); if (!FX) return;

  /* the filmed world and the live drawing */
  if (!navigator.connection?.saveData) { room.insertAdjacentHTML('beforeend', `<video muted loop playsinline disablepictureinpicture preload="auto" tabindex="-1" src="assets/world/${room.dataset.w}.mp4"></video>`); const v = $('video', room); v.muted = true; v.addEventListener('playing', () => v.classList.add('on'), { once: true }); new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause())).observe(room); }
  import('./cast.js?v=11').then(({ draw }) => { const cv = document.createElement('canvas'); cv.className = 'act'; who.append(cv); const g = cv.getContext('2d'); let vis = false, last = 0; const act = (now) => { if (!vis) return; requestAnimationFrame(act); if (now - last < 28) return; last = now; const H = Math.round(cv.clientHeight * Math.min(1.6, devicePixelRatio || 1)), k = H / 1010; if (!H) return; if (cv.height !== H) cv.width = cv.height = H; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, H, H); g.setTransform(k, 0, 0, k, H / 2, H - 14 * k); draw(g, who.dataset.who, now / 6000 % 1, 0); who.classList.add('acted'); }; new IntersectionObserver(([e]) => { const was = vis; vis = e.isIntersecting; if (vis && !was) requestAnimationFrame(act); }).observe(who); }).catch(() => {});
})();
