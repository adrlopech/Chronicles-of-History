(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Exact 12-point jagged starburst polygon matching tools/cover.py
  const STAR_POINTS = (() => {
    const pts = [];
    for (let k = 0; k < 24; k++) {
      const r = k % 2 === 0 ? 48 : 37;
      const a = (Math.PI * k) / 12;
      pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`);
    }
    return pts.join(' ');
  })();

  const starburstHTML = (label, cls = '') =>
    `<span class="starburst ${cls}" aria-hidden="true"><svg viewBox="0 0 100 100"><polygon points="${STAR_POINTS}" fill="#ffe440" stroke="#120903" stroke-width="5" stroke-linejoin="round"/></svg><span>${esc(label)}</span></span>`;

  // Progressive metadata matching projects/*/video.json covers (graceful fallback for future slugs)
  const PALETTE = ['#e8443a', '#2f9be0', '#d4a017', '#8a4ae0', '#3fbf6a'];
  const STORY_META = {
    poyais: {
      year: '1822',
      theme: '#e8443a',
      actor: 'Gregor MacGregor',
      top: 'HE SOLD A',
      big: 'FAKE COUNTRY',
      sub: 'AND 250 PEOPLE SAILED THERE',
      desc: 'A Scottish adventurer invented the imaginary kingdom of Poyais, sold its government bonds in London, and sent 250 settlers sailing toward a paradise that did not exist.'
    },
    clever_hans: {
      year: '1904',
      theme: '#2f9be0',
      actor: 'Clever Hans',
      top: 'THE GENIUS',
      big: 'HORSE?',
      sub: "BERLIN'S EXPERTS WERE FOOLED",
      desc: 'A horse in Berlin appeared to solve math, spell words, and tell time—until a psychologist uncovered the subtle, involuntary human cues Hans was reading.'
    },
    chess_turk: {
      year: '1770',
      theme: '#d4a017',
      actor: 'The Mechanical Turk',
      top: 'THIS ROBOT BEAT',
      big: 'NAPOLEON',
      sub: '...BUT A MAN WAS INSIDE',
      desc: 'For 84 years a clockwork chess automaton toured Europe and America defeating grandmasters and statesmen—while concealing a human player inside its cabinet.'
    },
    moon_hoax: {
      year: '1835',
      theme: '#8a4ae0',
      actor: 'The Moon Bat-Man',
      top: 'NEWSPAPER FOUND',
      big: 'BAT-MEN',
      sub: '...ON THE MOON',
      desc: 'In 1835 the New York Sun ran six front-page dispatches claiming a giant telescope had spotted winged bat-people on the Moon—sending circulation through the roof.'
    },
    roulette_computer: {
      year: '1961',
      theme: '#e8443a',
      actor: 'Vegas Professors',
      top: 'A SECRET COMPUTER',
      big: 'VS ROULETTE',
      sub: '2 PROFESSORS, LAS VEGAS',
      desc: 'Two MIT professors built the first wearable computer, hid a toe switch inside a shoe, and quietly tested physics against Las Vegas roulette wheels in 1961.'
    },
    cottingley_fairies: {
      year: '1917',
      theme: '#3fbf6a',
      actor: 'Cottingley Cousins',
      top: 'TWO GIRLS PHOTOGRAPHED',
      big: 'FAIRIES',
      sub: "SHERLOCK'S CREATOR BELIEVED THEM",
      desc: 'Two Yorkshire cousins photographed paper cutouts by a stream in 1917—and convinced Sir Arthur Conan Doyle, creator of Sherlock Holmes, that fairies were real.'
    }
  };

  const metaFor = (v, idx) => {
    if (v.year && v.big) return { year: v.year, theme: v.theme || PALETTE[idx % PALETTE.length], actor: v.actor || v.title, top: v.top || '', big: v.big, sub: v.sub || '', desc: v.desc || '' };   // data/schedule.json carries the cover text
    const m = STORY_META[v.slug];
    if (m) return m;
    const yr = (v.title && v.title.match(/\b(1\d{3}|20\d{2})\b/)) ? v.title.match(/\b(1\d{3}|20\d{2})\b/)[1] : 'NEW';
    return {
      year: yr,
      theme: PALETTE[idx % PALETTE.length],
      actor: v.title,
      top: 'TRUE HISTORY',
      big: v.title,
      sub: 'ONE-MINUTE STORY',
      desc: 'One-minute true history story with 2D bean-headed characters acting inside an inked 3D set.'
    };
  };

  // Scroll progress bar & back-to-top
  const prog = $('#progress');
  const backtop = $('.backtop');
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = window.scrollY;
    const h = document.documentElement;
    if (prog) prog.style.width = `${(y / Math.max(1, h.scrollHeight - h.clientHeight)) * 100}%`;
    if (backtop) backtop.classList.toggle('show', y > 640);
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();

  if (backtop) {
    backtop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
  }

  // Mobile menu
  const burger = $('.burger');
  const menu = $('#menu');
  if (burger && menu) {
    burger.addEventListener('click', () => {
      const open = menu.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(open));
    });
    $$('a', menu).forEach((a) => a.addEventListener('click', () => {
      menu.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
    }));
  }

  // Scroll reveal
  const rvs = $$('.rv');
  if (rvs.length) {
    if ('IntersectionObserver' in window && !reduce) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        });
      }, { threshold: 0.1, rootMargin: '0px 0px -4% 0px' });
      rvs.forEach((el) => io.observe(el));
    } else {
      rvs.forEach((el) => el.classList.add('in'));
    }
  }

  // Nav scroll-spy (homepage) and TOC scroll-spy (legal pages)
  const navLinks = $$('#menu a[href^="#"]');
  if (navLinks.length && 'IntersectionObserver' in window) {
    const secs = navLinks.map((a) => $(a.getAttribute('href')));
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          navLinks.forEach((a, i) => a.classList.toggle('on', secs[i] === e.target));
        }
      });
    }, { rootMargin: '-40% 0px -52% 0px' });
    secs.forEach((s) => s && spy.observe(s));
  }

  const tocLinks = $$('.toc a[href^="#"]');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const heads = $$('.doc-card h2[id]');
    const tspy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          tocLinks.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === `#${e.target.id}`));
        }
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    heads.forEach((h) => tspy.observe(h));
  }

  // Press kit copy buttons
  $$('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ref = btn.dataset.copy;
      const text = ref.startsWith('#') && ref.length > 7
        ? ($(ref)?.innerText || ref)
        : ref;
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(text).then(() => {
        const old = btn.innerHTML;
        btn.classList.add('done');
        if (btn.classList.contains('swatch-btn')) {
          const sp = $('span', btn);
          if (sp) {
            const oldSp = sp.textContent;
            sp.textContent = 'Copied!';
            setTimeout(() => { btn.classList.remove('done'); sp.textContent = oldSp; }, 1400);
            return;
          }
        }
        btn.textContent = btn.dataset.done || 'Copied!';
        setTimeout(() => { btn.classList.remove('done'); btn.innerHTML = old; }, 1400);
      }).catch(() => {});
    });
  });

  // Time formatting helpers
  const fmtLocal = (d) => d.toLocaleString(undefined, {
    weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
  });
  const fmtHM = (d) => d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  const whenInfo = (iso) => {
    const d = new Date(iso);
    const ms = d - Date.now();
    if (ms <= 0) return { text: 'Out now', soon: false, date: d };
    const h = Math.max(1, Math.round(ms / 36e5));
    const prefix = h < 48 ? `In ${h}h · ` : '';
    return { text: `${prefix}${fmtLocal(d)}`, soon: true, date: d };
  };

  // Compute next Mon/Wed/Fri 16:00 or 22:00 UTC slot as fallback when all scheduled videos have aired
  const nextRegularSlot = () => {
    const now = new Date();
    const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const pubDays = [0, 2, 4]; // Mon=0, Wed=2, Fri=4 (Monday-indexed)
    const hours = [16, 22];
    for (let d = 0; d < 10; d++) {
      const base = todayUtc + d * 864e5;
      const wd = (new Date(base).getUTCDay() + 6) % 7;
      if (!pubDays.includes(wd)) continue;
      for (const h of hours) {
        const dt = new Date(base + h * 36e5);
        if (dt > now) return dt;
      }
    }
    return null;
  };

  // Weekly 7-day strip (Mon..Sun, UTC release rhythm converted to visitor's local time)
  const buildWeekStrip = () => {
    const strip = $('#week-strip');
    if (!strip) return;
    const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const pubDays = [0, 2, 4];
    const now = new Date();
    const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const mondayUtc = todayUtc - ((new Date(todayUtc).getUTCDay() + 6) % 7) * 864e5;
    strip.innerHTML = names.map((day, idx) => {
      const base = mondayUtc + idx * 864e5;
      const isPub = pubDays.includes(idx);
      const isToday = base === todayUtc;
      if (!isPub) {
        return `<div class="wday${isToday ? ' today' : ''}"><b>${day}</b><span class="wslot">In the studio</span></div>`;
      }
      const s1 = fmtHM(new Date(base + 16 * 36e5));
      const s2 = fmtHM(new Date(base + 22 * 36e5));
      return `<div class="wday pub${isToday ? ' today' : ''}"><b>${day}</b><div><span class="wslot">${esc(s1)}</span><span class="wslot">${esc(s2)}</span></div></div>`;
    }).join('');
  };

  // Homepage dynamic schedule, deck, cast parade, interactive stage & countdown
  const coversEl = $('#covers');
  const paradeEl = $('#parade');
  const deckEl = $('#deck');
  const castStage = $('#cast-stage');

  if (coversEl || paradeEl || deckEl || castStage) {
    buildWeekStrip();

    const tzEl = $('#drop-tz');
    if (tzEl) {
      try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
        tzEl.textContent = tz ? tz.replace(/_/g, ' ') : 'Local time';
      } catch {
        tzEl.textContent = 'Local time';
      }
    }

    fetch('data/schedule.json', { cache: 'no-cache' })
      .then((r) => r.json())
      .then((list) => {
        if (!Array.isArray(list) || !list.length) return;
        const all = list.map((v, i) => ({ ...v, meta: metaFor(v, i), when: whenInfo(v.publish_at) }))
          .sort((a, b) => Date.parse(a.publish_at) - Date.parse(b.publish_at));
        // group by publishing week (Monday, UTC); the page opens on the week of the next premiere
        const mondayOf = (iso) => { const d = new Date(iso); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.getTime(); };
        const weeks = [...new Set(all.map((v) => mondayOf(v.publish_at)))].sort((a, b) => a - b);
        const nextUp = all.find((v) => v.when.soon);
        let weekSel = nextUp ? mondayOf(nextUp.publish_at) : weeks[weeks.length - 1];
        const weekOf = (k) => all.filter((v) => mondayOf(v.publish_at) === k);
        const enriched = all;   // parade and cast stage show every character

        // 1. Hero fanned V2 cover deck (3 hero cards fanned like collectible comic covers)
        if (deckEl) {
          const wk = weekOf(weekSel);
          const picks = [wk[0], wk[4] || wk[1], wk[5] || wk[2]].filter(Boolean);
          const layouts = [
            { dx: '-86px', dy: '14px', rot: '-11deg', z: 1 },
            { dx: '0px', dy: '-8px', rot: '-1.5deg', z: 3 },
            { dx: '88px', dy: '18px', rot: '10deg', z: 2 }
          ];
          deckEl.innerHTML = picks.map((v, i) => {
            const L = layouts[i] || layouts[1];
            return `<a class="deck-card" href="https://youtu.be/${esc(v.id)}" target="_blank" rel="noopener"
              style="--dx:${L.dx};--dy:${L.dy};--rot:${L.rot};--z:${L.z}" aria-label="${esc(v.title)}">
              <img src="${esc(v.cover)}" alt="${esc(v.title)}" width="540" height="960" loading="eager">
              <span class="play-chip">▶ Watch</span>
            </a>`;
          }).join('') + `<div class="deck-star">${starburstHTML('V2', 'lg')}</div>`;
        }

        // 2. Hero sticker cast parade (clicking jumps to #cast and selects that character)
        if (paradeEl) {
          paradeEl.classList.toggle('many', enriched.length > 8);
          paradeEl.innerHTML = enriched.map((v, i) => `
            <button type="button" class="parade-item" data-pick="${i}" aria-label="Inspect ${esc(v.meta.actor)} (${esc(v.meta.year)})">
              <span class="parade-tip">${esc(v.meta.actor)} · ${esc(v.meta.year)}</span>
              <img src="${esc(v.cast)}" alt="${esc(v.meta.actor)}" loading="eager">
            </button>
          `).join('');
        }

        // 3. This Week 6 V2 cover cards
        const weekTabs = $('#week-tabs');
        const fmtWeek = (k) => new Date(k).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
        const thisMon = mondayOf(new Date().toISOString());
        const weekName = (k) => (k === thisMon ? 'This week · ' : k === thisMon + 6048e5 ? 'Next week · ' : k === thisMon - 6048e5 ? 'Last week · ' : 'Week of ') + fmtWeek(k);
        const renderCovers = () => {
          if (weekTabs) weekTabs.innerHTML = weeks.map((k) => `<button type="button" class="chip${k === weekSel ? ' on' : ''}" data-k="${k}">${esc(weekName(k))}</button>`).join('');
          if (coversEl) coversEl.innerHTML = weekOf(weekSel).map((v) => `
            <a class="cover" href="https://youtu.be/${esc(v.id)}" target="_blank" rel="noopener" style="--accent:${esc(v.meta.theme)}">
              <div class="img">
                <img src="${esc(v.cover)}" alt="${esc(v.title)}" loading="lazy" width="540" height="960">
                <div class="watch-ov"><span>▶ Watch Short</span></div>
              </div>
              <h3>${esc(v.title)}</h3>
              <span class="t${v.when.soon ? ' soon' : ''}">${v.when.soon ? '⏱ ' : '▶ '}${esc(v.when.text)}</span>
            </a>
          `).join('');
        };
        renderCovers();
        if (weekTabs) weekTabs.addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) { weekSel = Number(b.dataset.k); renderCovers(); } });

        // 4. Live Countdown & Hero Next-Drop Pill
        const upcoming = enriched.filter((v) => v.when.soon).sort((a, b) => a.when.date - b.when.date);
        const nextEp = upcoming[0] || null;
        const targetDate = nextEp ? nextEp.when.date : nextRegularSlot();
        const cdNext = $('#cd-next');
        const pillText = $('#next-pill-text');
        if (cdNext) {
          cdNext.innerHTML = nextEp
            ? `Up next: <strong>${esc(nextEp.title)}</strong> · ${esc(fmtLocal(targetDate))}`
            : (targetDate ? `Next scheduled drop: <strong>${esc(fmtLocal(targetDate))}</strong>` : 'Every episode is out now!');
        }
        const pad = (n) => (n < 10 ? `0${n}` : String(n));
        const units = { d: $('#cd-d'), h: $('#cd-h'), m: $('#cd-m'), s: $('#cd-s') };
        if (targetDate && units.d) {
          const tick = () => {
            const left = Math.max(0, targetDate - Date.now());
            const sec = Math.floor(left / 1000);
            const d = Math.floor(sec / 86400);
            const h = Math.floor((sec % 86400) / 3600);
            const m = Math.floor((sec % 3600) / 60);
            const s = sec % 60;
            units.d.textContent = pad(d);
            units.h.textContent = pad(h);
            units.m.textContent = pad(m);
            units.s.textContent = pad(s);
            if (pillText) {
              const shortIn = d > 0 ? `${d}d ${h}h` : `${h}h ${pad(m)}m`;
              pillText.innerHTML = nextEp
                ? `Next drop in <b>${shortIn}</b> · ${esc(nextEp.meta.year)} ${esc(nextEp.meta.actor)}`
                : `Next drop in <b>${shortIn}</b> · Mon / Wed / Fri`;
            }
            if (left > 0) setTimeout(tick, 1000 - (Date.now() % 1000));
          };
          tick();
        } else if (pillText) {
          pillText.innerHTML = `<b>${all.length} V2 stories</b> out now`;
        }

        // 5. Interactive V2 Cast Stage (#cast)
        if (castStage) {
          const tabsEl = $('#cast-tabs');
          const charBox = $('#cast-hero-box');
          const charImg = $('#cast-char-img');
          const stageStar = $('#cast-star');
          const topEl = $('#cast-top');
          const banEl = $('#cast-banner');
          const subEl = $('#cast-sub');
          const descEl = $('#cast-desc');
          const whenEl = $('#cast-when');
          const watchEl = $('#cast-watch');
          const thumbEl = $('#cast-thumb');
          const thumbImg = $('#cast-thumb-img');

          const selectCast = (idx) => {
            const v = enriched[idx] || enriched[0];
            castStage.style.setProperty('--stage-theme', v.meta.theme);
            if (charImg) {
              charImg.src = v.cast;
              charImg.alt = v.meta.actor;
            }
            if (charBox) {
              charBox.classList.remove('swap');
              void charBox.offsetWidth;
              charBox.classList.add('swap');
            }
            if (stageStar) stageStar.innerHTML = starburstHTML(v.meta.year, 'lg');
            if (topEl) topEl.textContent = v.meta.top;
            if (banEl) banEl.textContent = v.meta.big;
            if (subEl) subEl.textContent = v.meta.sub;
            if (descEl) descEl.textContent = v.meta.desc;
            if (whenEl) whenEl.textContent = v.when.soon ? `Drops ${v.when.text}` : 'Out now on YouTube';
            if (watchEl) watchEl.href = `https://youtu.be/${v.id}`;
            if (thumbEl) thumbEl.href = `https://youtu.be/${v.id}`;
            if (thumbImg) {
              thumbImg.src = v.cover;
              thumbImg.alt = v.title;
            }
            if (tabsEl) {
              $$('.cast-tab', tabsEl).forEach((b, bi) => {
                const on = bi === idx;
                b.classList.toggle('on', on);
                b.setAttribute('aria-selected', String(on));
              });
            }
          };

          if (tabsEl) {
            tabsEl.innerHTML = enriched.map((v, i) => `
              <button type="button" class="cast-tab${i === 0 ? ' on' : ''}" role="tab" aria-selected="${i === 0}" data-idx="${i}">
                <i class="swatch" style="--c:${esc(v.meta.theme)}"></i>
                <span>${esc(v.meta.actor)} · ${esc(v.meta.year)}</span>
              </button>
            `).join('');
            tabsEl.addEventListener('click', (e) => {
              const btn = e.target.closest('.cast-tab');
              if (!btn) return;
              selectCast(Number(btn.dataset.idx));
            });
          }

          if (paradeEl) {
            paradeEl.addEventListener('click', (e) => {
              const btn = e.target.closest('.parade-item');
              if (!btn) return;
              selectCast(Number(btn.dataset.pick));
              const castSec = $('#cast');
              if (castSec) castSec.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
            });
          }

          selectCast(Math.max(0, enriched.indexOf(nextUp)));   // open on the next premiere's character
        }
      })
      .catch(() => {});
  }

  // Season 1 Earlier Episodes + Interactive Series Filter Chips
  const gridEl = $('#grid');
  const filtersEl = $('#ep-filters');
  if (gridEl) {
    fetch('data/videos.json', { cache: 'no-cache' })
      .then((r) => r.json())
      .then((list) => {
        if (!Array.isArray(list) || !list.length) return;
        gridEl.innerHTML = list.map((v) => `
          <a class="ep" href="https://youtu.be/${esc(v.id)}" target="_blank" rel="noopener" data-series="${esc(v.series || 'Other')}">
            <div class="img"><img src="${esc(v.cover)}" alt="${esc(v.title)}" loading="lazy" width="540" height="960"></div>
            <span class="s">${esc(v.series || 'Chronicle')}${v.number ? ' #' + esc(v.number) : ''}</span>
            <h3>${esc(v.title)}</h3>
          </a>
        `).join('');

        if (filtersEl) {
          const counts = new Map();
          list.forEach((v) => {
            const s = v.series || 'Other';
            counts.set(s, (counts.get(s) || 0) + 1);
          });
          const seriesList = ['All', ...counts.keys()];
          filtersEl.innerHTML = seriesList.map((name, i) => {
            const count = name === 'All' ? list.length : counts.get(name);
            return `<button type="button" class="chip${i === 0 ? ' on' : ''}" data-s="${esc(name)}">${esc(name)} (${count})</button>`;
          }).join('');

          filtersEl.addEventListener('click', (e) => {
            const btn = e.target.closest('.chip');
            if (!btn) return;
            const pick = btn.dataset.s;
            $$('.chip', filtersEl).forEach((c) => c.classList.toggle('on', c === btn));
            $$('.ep', gridEl).forEach((card) => {
              card.hidden = pick !== 'All' && card.dataset.series !== pick;
            });
          });
        }
      })
      .catch(() => {});
  }
})();
