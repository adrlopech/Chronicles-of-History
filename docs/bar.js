/* The bar of every page: the menu of phones and the yellow line that shows how far the page has been read */
(() => {
  const bar = document.querySelector('.bar'), b = bar.querySelector('.bar-burger'), line = bar.querySelector('.bar-line'), nav = bar.querySelector('.bar-nav'); let due = false;
  const set = (open) => { bar.classList.toggle('open', open); document.documentElement.classList.toggle('locked', open); b.setAttribute('aria-expanded', String(open)); };
  b.addEventListener('click', () => set(!bar.classList.contains('open'))); nav.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && bar.classList.contains('open')) { set(false); b.focus(); } }); matchMedia('(min-width: 861px)').addEventListener('change', () => set(false));
  const draw = () => { due = false; const d = document.documentElement; line.style.transform = `scaleX(${Math.min(1, scrollY / Math.max(1, d.scrollHeight - innerHeight))})`; };
  addEventListener('scroll', () => { if (!due) { due = true; requestAnimationFrame(draw); } }, { passive: true }); addEventListener('resize', draw); draw();
})();
