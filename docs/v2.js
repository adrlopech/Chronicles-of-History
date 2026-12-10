// Fills the cast parade, this week's covers (times in the visitor's own zone) and the earlier episodes, from data/*.json.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const when = (iso) => {
  const d = new Date(iso), ms = d - Date.now();
  const label = d.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  if (ms <= 0) return { text: 'Out now', soon: false };
  const h = Math.round(ms / 36e5);
  return { text: (h < 48 ? `In ${h} h · ` : '') + label, soon: true };
};
fetch('data/schedule.json').then((r) => r.json()).then((list) => {
  document.getElementById('parade').innerHTML = list.map((v) => `<img src="${esc(v.cast)}" alt="" loading="eager">`).join('');
  document.getElementById('covers').innerHTML = list.map((v) => {
    const w = when(v.publish_at);
    return `<a class="cover" href="https://youtu.be/${esc(v.id)}" target="_blank" rel="noopener"><div class="img"><img src="${esc(v.cover)}" alt="${esc(v.title)}" loading="lazy" width="540" height="960"></div>
      <h3>${esc(v.title)}</h3><span class="t${w.soon ? ' soon' : ''}">${esc(w.text)}</span></a>`;
  }).join('');
}).catch(() => {});
fetch('data/videos.json').then((r) => r.json()).then((list) => {
  document.getElementById('grid').innerHTML = list.map((v) => `<a class="ep" href="https://youtu.be/${esc(v.id)}" target="_blank" rel="noopener">
    <div class="img"><img src="${esc(v.cover)}" alt="${esc(v.title)}" loading="lazy"></div><p class="s">${esc(v.series || '')}${v.number ? ' #' + v.number : ''}</p><h3>${esc(v.title)}</h3></a>`).join('');
}).catch(() => {});
