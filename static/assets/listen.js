// audiobook player: one <audio>, a chapter list, and the place where you stopped (kept on this device)
(() => {
  const box = document.querySelector('[data-listen]');
  if (!box) return;
  const audio = box.querySelector('audio'), list = box.querySelector('select'), key = 'listen:' + box.dataset.listen;
  const read = () => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
  const save = () => { try { localStorage.setItem(key, JSON.stringify({ i: list.selectedIndex, t: Math.floor(audio.currentTime) })); } catch {} };
  let tracked = false;
  const load = (i, t, play) => {
    list.selectedIndex = i;
    audio.src = list.value + (t ? '#t=' + t : '');
    if (play) audio.play().catch(e => console.error('audio', e));
  };
  const saved = read();
  load(saved.i || 0, saved.t || 0, false);
  list.addEventListener('change', () => { load(list.selectedIndex, 0, true); save(); });
  box.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => {
    const i = list.selectedIndex + +b.dataset.step;
    if (i >= 0 && i < list.options.length) { load(i, 0, true); save(); }
  }));
  audio.addEventListener('ended', () => { if (list.selectedIndex < list.options.length - 1) load(list.selectedIndex + 1, 0, true); });
  audio.addEventListener('play', () => { if (!tracked) { tracked = true; window.gtag?.('event', 'book_listen', { book: box.dataset.listen }); } });
  let last = 0;
  audio.addEventListener('timeupdate', () => { if (Math.abs(audio.currentTime - last) > 5) { last = audio.currentTime; save(); } });
  audio.addEventListener('pause', save);
  document.querySelector('[data-to-listen]')?.addEventListener('click', () => { box.scrollIntoView({ block: 'start' }); audio.play().catch(e => console.error('audio', e)); });
})();
