// reader: text size and the place where you stopped, both kept only on this device
(() => {
  const key = 'place:' + document.body.dataset.bookId;
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  let size = +get('readerSize') || 19;
  const apply = () => document.body.style.setProperty('--size', size + 'px');
  const share = () => scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const goTo = r => scrollTo(0, r * (document.documentElement.scrollHeight - innerHeight));
  apply();
  const saved = +get(key);
  if (saved && !location.hash) goTo(saved);
  document.querySelectorAll('[data-size]').forEach(b => b.addEventListener('click', () => {
    const r = share();
    size = Math.min(28, Math.max(15, size + 2 * +b.dataset.size)); set('readerSize', size); apply(); goTo(r);
  }));
  let t = 0;
  addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => set(key, share().toFixed(4)), 300); }, { passive: true });
  addEventListener('pagehide', () => set(key, share().toFixed(4)));
})();
