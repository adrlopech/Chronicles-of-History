// The Chronicles of History, site v3. Reads data/schedule.json (the new season, one entry per video) and data/videos.json (season 1).
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const YT = (id) => `https://youtu.be/${id}`, TT = 'https://www.tiktok.com/@chroniclesofhistorytv';
  const now = () => Date.now();
  const fmtDay = new Intl.DateTimeFormat('en-GB', { weekday: 'long' });
  const fmtDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
  const fmtTime = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
  const fmtFull = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'your time';
  const KIND = { horse: 'a horse', batwings: 'a bat-man', fairy: 'a fairy', reindeer: 'a reindeer', ghost: 'a ghost', rocket: 'a rocket' };

  // ---- header: burger, progress bar, active link ----
  const burger = $('.burger'), menu = $('#menu');
  burger.addEventListener('click', () => { const o = menu.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
  $$('#menu a').forEach((a) => a.addEventListener('click', () => { menu.classList.remove('open'); burger.setAttribute('aria-expanded', false); }));
  const bar = $('#progress');
  addEventListener('scroll', () => { const h = document.documentElement; bar.style.width = (100 * h.scrollTop / (h.scrollHeight - h.clientHeight)) + '%'; }, { passive: true });
  const secs = $$('main section[id]');
  const spy = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) $$('#menu a').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach((s) => spy.observe(s));
  const rv = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } }), { threshold: .12 });
  const watchRv = () => $$('.rv:not(.in)').forEach((el) => rv.observe(el));
  watchRv();
  $('#year').textContent = new Date().getFullYear();

  // ---- modal ----
  const modal = $('#modal');
  let lastFocus = null;
  function openStory(v) {
    lastFocus = document.activeElement;
    const t = Date.parse(v.publish_at), out = t <= now();
    modal.style.setProperty('--bc', v.theme);
    $('#m-cover').src = v.cover; $('#m-cover').alt = v.title;
    $('#m-top').textContent = v.top; $('#m-big').textContent = v.big; $('#m-sub').textContent = v.sub;
    $('#m-stamp').textContent = v.year; $('#m-title').textContent = v.title; $('#m-desc').textContent = v.desc;
    $('#m-when').textContent = out ? `Out now · premiered ${fmtFull.format(t)}` : `Premieres ${fmtFull.format(t)} (${tz})`;
    const w = $('#m-watch'); w.href = out ? YT(v.id) : 'https://www.youtube.com/@chroniclesofhistorytv?sub_confirmation=1';
    w.textContent = out ? '▶ Watch on YouTube' : '🔔 Subscribe to catch it';
    modal.classList.add('open'); document.body.style.overflow = 'hidden'; $('.modal-close').focus();
  }
  function closeStory() { modal.classList.remove('open'); document.body.style.overflow = ''; lastFocus?.focus(); }
  $('.modal-close').addEventListener('click', closeStory);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeStory(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.classList.contains('open')) closeStory(); });

  // ---- data ----
  Promise.all([fetch('data/schedule.json', { cache: 'no-cache' }).then((r) => r.json()), fetch('data/videos.json', { cache: 'no-cache' }).then((r) => r.json()).catch(() => [])]).then(([V2, S1]) => {
    V2.sort((a, b) => Date.parse(a.publish_at) - Date.parse(b.publish_at));
    const bySlug = Object.fromEntries(V2.map((v) => [v.slug, v]));

    // hero: next premiere (or the latest if the season is all out)
    const upcoming = V2.filter((v) => Date.parse(v.publish_at) > now());
    const next = upcoming[0] || V2[V2.length - 1];
    document.documentElement.style.setProperty('--hero', next.theme);
    $('#next-cover').href = Date.parse(next.publish_at) <= now() ? YT(next.id) : '#coming';
    $('#next-cover').addEventListener('click', (e) => { e.preventDefault(); openStory(next); });
    $('#next-img').src = next.cover; $('#next-img').alt = next.title;
    $('#next-label-t').textContent = upcoming.length ? 'Next premiere' : 'Latest story';
    $('#next-when').textContent = `${next.title} · ${fmtFull.format(Date.parse(next.publish_at))}`;
    const cd = $('#countdown');
    const tick = () => {
      let s = Math.max(0, Math.floor((Date.parse(next.publish_at) - now()) / 1000));
      const parts = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
      $$('b', cd).forEach((b, i) => { b.textContent = String(parts[i]).padStart(2, '0'); });
    };
    if (upcoming.length) { tick(); setInterval(tick, 1000); } else cd.hidden = true;
    // today's rhythm highlight (Mon=1, Wed=3, Fri=5)
    const wd = new Date().getDay(); $$('.rhythm span[data-d]').forEach((s) => s.classList.toggle('on', +s.dataset.d === wd));

    // parade: every story's character on the skyline (non-human ones a bit bigger)
    const parade = $('#parade');
    const order = [...V2].sort((a, b) => a.slug.localeCompare(b.slug));
    parade.innerHTML = order.map((v, i) => `<button type="button" data-slug="${v.slug}" style="--h:${v.kind === 'rick' ? 128 + (i % 3) * 14 : 150}px;--d:${(i * .23) % 2.6}s" aria-label="${esc(v.title)}">
      <span class="tip">${esc(v.year)} · ${esc(v.big)}</span><img class="sticker" src="${v.cast}" alt="" loading="lazy"></button>`).join('');
    parade.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) openStory(bySlug[b.dataset.slug]); });

    // ribbon of hooks
    const hooks = V2.map((v) => `<b>★</b>${esc(v.year)} · ${esc(v.top)} ${esc(v.big)}`).join(' ');
    $('#ribbon').innerHTML = `<span>${hooks}</span><span aria-hidden="true">${hooks}</span>`;

    // coming up: weeks (Monday of each publishing week)
    const monday = (t) => { const d = new Date(t); const k = (d.getUTCDay() + 6) % 7; d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - k); return d.getTime(); };
    const weeks = {}; V2.forEach((v) => { const m = monday(Date.parse(v.publish_at)); (weeks[m] ||= []).push(v); });
    const keys = Object.keys(weeks).map(Number).sort((a, b) => a - b);
    const cur = monday(now());
    let sel = upcoming.length ? monday(Date.parse(upcoming[0].publish_at)) : keys[keys.length - 1];   // open on the week of the next premiere
    const label = (k) => k === cur ? 'This week' : k === cur + 7 * 864e5 ? 'Next week' : k === cur - 7 * 864e5 ? 'Last week' : 'Week of';
    const THEME = (list) => list.every((v) => v.tags.includes('christmas')) ? '🎄 Christmas week: six true stories behind the holiday' : list.filter((v) => v.tags.includes('hoax')).length >= 4 ? '🕵️ Cons, hoaxes and impostors' : '';
    const tabs = $('#week-tabs');
    function renderWeek() {
      tabs.innerHTML = keys.map((k) => `<button role="tab" type="button" aria-selected="${k === sel}" data-k="${k}">${label(k)} <small>${fmtDate.format(k)}</small></button>`).join('');
      const list = weeks[sel]; $('#week-theme').textContent = THEME(list);
      const days = {}; list.forEach((v) => { const d = new Date(Date.parse(v.publish_at)); const key = d.toDateString(); (days[key] ||= []).push(v); });
      $('#days').innerHTML = Object.values(days).map((vs) => {
        const t0 = Date.parse(vs[0].publish_at);
        return `<article class="day"><h3>${fmtDay.format(t0)} <small>${fmtDate.format(t0)}</small></h3><div class="slots">${vs.map((v) => {
          const t = Date.parse(v.publish_at), dt = t - now(), out = dt <= 0;
          const badge = out ? (dt > -36e5 * 3 ? '<span class="badge live">New</span>' : '<span class="badge out">Out now</span>') : `<span class="badge soon">${dt < 864e5 ? 'In ' + Math.ceil(dt / 36e5) + ' h' : 'In ' + Math.ceil(dt / 864e5) + ' d'}</span>`;
          return `<button class="slot" type="button" data-slug="${v.slug}" aria-label="${esc(v.title)}"><img src="${v.cover}" alt="" loading="lazy"><span class="when">${badge}<em>${fmtTime.format(t)}</em>${esc(v.title)}</span></button>`;
        }).join('')}</div></article>`;
      }).join('');
    }
    renderWeek();
    tabs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { sel = +b.dataset.k; renderWeek(); } });
    $('#days').addEventListener('click', (e) => { const b = e.target.closest('.slot'); if (b) openStory(bySlug[b.dataset.slug]); });
    $('#tz').textContent = tz;

    // the formula: three beats illustrated by three different stories
    const pick = (s) => bySlug[s] || V2[0];
    [['koepenick', 'beat1'], ['poyais', 'beat2'], ['rudolph', 'beat3']].forEach(([s, id]) => { const v = pick(s), el = $('#' + id); el.querySelector('img').src = v.cast; el.querySelector('.ex').textContent = `${v.year} · ${v.title}`; });

    // cast wall
    $('#castwall').innerHTML = order.map((v) => `<button class="tile" type="button" data-slug="${v.slug}" style="--bc:${v.theme}" aria-label="${esc(v.title)}">
      <span class="burst" aria-hidden="true"></span><img class="sticker" src="${v.cast}" alt="" loading="lazy"><span class="stamp">${esc(v.year)}</span><span class="nm">${esc(v.big)}</span></button>`).join('');
    $('#castwall').addEventListener('click', (e) => { const b = e.target.closest('.tile'); if (b) openStory(bySlug[b.dataset.slug]); });
    $('#cast-count').textContent = `${V2.length} stories, ${V2.filter((v) => v.kind !== 'rick').length} of them starring ${[...new Set(V2.filter((v) => v.kind !== 'rick').map((v) => KIND[v.kind]))].join(', ')}.`;

    // library
    const isOut = (v) => Date.parse(v.publish_at) <= now();
    const lib = [...V2.filter(isOut).reverse().map((v) => ({ ...v, src: 'v2' })),   // out now (newest first), then season 1, then the upcoming ones in date order
      ...S1.map((s) => ({ id: s.id, title: s.title, cover: s.cover, publish_at: s.published, series: s.series, src: 's1', tags: ['s1'] })),
      ...V2.filter((v) => !isOut(v)).map((v) => ({ ...v, src: 'v2' }))];
    const F = [['all', 'All stories', () => true], ['out', 'Out now', (x) => Date.parse(x.publish_at) <= now()], ['v2', 'New season', (x) => x.src === 'v2'],
      ['christmas', 'Christmas', (x) => x.tags.includes('christmas')], ['hoax', 'Cons & hoaxes', (x) => x.tags.includes('hoax')], ['s1', 'Season 1', (x) => x.src === 's1']];
    let filt = 'all', q = '';
    const chips = $('#chips');
    chips.innerHTML = F.map(([k, n, f]) => `<button type="button" data-f="${k}" aria-pressed="${k === filt}">${n}<span>${lib.filter(f).length}</span></button>`).join('');
    function renderLib() {
      const f = F.find((x) => x[0] === filt)[2];
      const items = lib.filter(f).filter((x) => !q || x.title.toLowerCase().includes(q) || (x.series || '').toLowerCase().includes(q) || (x.year || '').includes(q));
      $('#lib').innerHTML = items.length ? items.map((x) => {
        const t = Date.parse(x.publish_at), out = t <= now();
        const sub = x.src === 's1' ? `Season 1 · ${esc(x.series)}` : out ? `${esc(x.year)} · out ${fmtDate.format(t)}` : `${esc(x.year)} · premieres ${fmtDate.format(t)}`;
        const inner = `<img src="${x.cover}" alt="" loading="lazy">${x.src === 'v2' && !out ? '<span class="badge soon">Soon</span>' : ''}<span class="meta"><b>${esc(x.title)}</b><small>${sub}</small></span>`;
        return x.src === 's1' ? `<a class="card" href="${YT(x.id)}" target="_blank" rel="noopener">${inner}</a>` : `<button class="card" type="button" data-slug="${x.slug}">${inner}</button>`;
      }).join('') : '<p class="empty">No story matches that search. Yet.</p>';
    }
    renderLib();
    chips.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; filt = b.dataset.f; $$('button', chips).forEach((c) => c.setAttribute('aria-pressed', c === b)); renderLib(); });
    $('#q').addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); renderLib(); });
    $('#lib').addEventListener('click', (e) => { const b = e.target.closest('button.card'); if (b) openStory(bySlug[b.dataset.slug]); });

    // subscribe band: two characters peeking from the sides
    const pals = V2.filter((v) => v.kind === 'rick');
    $('#pal-l').src = (pals[3] || V2[0]).cast; $('#pal-r').src = (bySlug.rudolph || pals[5] || V2[1]).cast;
    watchRv();
  }).catch(() => { $('#next-when').textContent = 'New stories every Monday, Wednesday and Friday.'; });
})();
