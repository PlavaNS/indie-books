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

// read aloud: the voices built into the reader's phone or computer, no server and no cost
(() => {
  const synth = window.speechSynthesis, bar = document.querySelector('.rd-tts'), openBtn = document.querySelector('[data-tts]');
  if (!synth || !window.SpeechSynthesisUtterance) return;
  openBtn.hidden = false;
  const sel = bar.querySelector('[data-voice]'), rate = bar.querySelector('[data-rate]'), playBtn = bar.querySelector('[data-play]'), progress = bar.querySelector('[data-bar]');
  const blocks = [...document.querySelectorAll('.rd h1,.rd h2,.rd h3,.rd h4,.rd p,.rd li')].filter(el => !el.closest('.rd-end') && el.textContent.trim());
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  let voices = [], at = 0, parts = [], part = 0, playing = false, run = 0;
  const fill = () => {
    voices = synth.getVoices().filter(v => /^en/i.test(v.lang));
    sel.replaceChildren(...voices.map(v => new Option(`${v.name} (${v.lang})`, v.voiceURI)));
    if (!voices.length) sel.add(new Option('Default voice', ''));
    const want = get('ttsVoice') || (voices.find(v => v.default) || voices[0])?.voiceURI;
    if (want && voices.some(v => v.voiceURI === want)) sel.value = want;
  };
  fill();
  synth.addEventListener('voiceschanged', fill);
  // long utterances get cut off in some browsers, so each sentence is spoken on its own.
  // Sentences keep their spaces, so their lengths add up to the position in the block's text.
  const split = t => t.match(/[^.!?;]*[.!?;]+["”’)]*\s*|[^.!?;]+$/g) || [t];
  const load = (i, p = 0) => { at = i; parts = split(blocks[i].textContent).filter(x => x.length); part = p < 0 ? parts.length - 1 : p; };
  // the range of one sentence inside the block, across italics and links
  const range = () => {
    const from = parts.slice(0, part).join('').length, to = from + parts[part].length;
    const walk = document.createTreeWalker(blocks[at], NodeFilter.SHOW_TEXT), r = new Range();
    for (let n, seen = 0; (n = walk.nextNode()); seen += n.length) {
      if (from >= seen && from < seen + n.length) r.setStart(n, from - seen);
      if (to > seen && to <= seen + n.length) r.setEnd(n, to - seen);
    }
    return r;
  };
  const mark = () => {
    document.querySelector('.tts-on')?.classList.remove('tts-on'); blocks[at].classList.add('tts-on');
    const r = range();
    if (window.Highlight) CSS.highlights.set('tts', new Highlight(r));
    const box = r.getBoundingClientRect();
    if (box.top < 110 || box.bottom > innerHeight - bar.offsetHeight - 20) scrollBy({ top: box.top - innerHeight * 0.3, behavior: 'smooth' });
    progress.style.width = 100 * (at + part / parts.length) / blocks.length + '%';
  };
  const label = () => { bar.classList.toggle('playing', playing); playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play'); };
  // moves one sentence forward or back; false at either end of the book
  const move = d => {
    if (part + d >= 0 && part + d < parts.length) part += d;
    else if (blocks[at + d]) load(at + d, d < 0 ? -1 : 0);
    else return false;
    mark(); return true;
  };
  const speak = id => {
    if (id !== run || !playing) return;
    const u = new SpeechSynthesisUtterance(parts[part].trim()), v = voices.find(x => x.voiceURI === sel.value);
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
    u.rate = +rate.value;
    u.onend = () => { if (id !== run) return; if (move(1)) speak(id); else stop(); };
    u.onerror = e => { if (id !== run) return; console.error('speech', e.error); stop(); };
    synth.speak(u);
  };
  const stop = () => { playing = false; run++; synth.cancel(); label(); };
  const start = () => { stop(); playing = true; label(); mark(); speak(run); };
  const close = () => { stop(); bar.hidden = true; document.body.classList.remove('tts-open'); document.querySelector('.tts-on')?.classList.remove('tts-on'); window.Highlight && CSS.highlights.delete('tts'); };
  openBtn.addEventListener('click', () => {
    if (!bar.hidden) return close();
    bar.hidden = false; document.body.classList.add('tts-open');
    load(Math.max(0, blocks.findIndex(el => el.getBoundingClientRect().bottom > 120)));
    start();
    window.parent.gtag?.('event', 'book_read_aloud', { book: document.body.dataset.bookId });
  });
  // while the player is open, a tap on the text reads from the tapped sentence
  document.querySelector('.rd').addEventListener('click', e => {
    if (bar.hidden || e.target.closest('a') || !getSelection().isCollapsed) return;
    const i = blocks.indexOf(e.target.closest('h1,h2,h3,h4,p,li'));
    if (i < 0) return;
    const pos = document.caretPositionFromPoint?.(e.clientX, e.clientY);
    const caret = pos ? [pos.offsetNode, pos.offset] : (r => r && [r.startContainer, r.startOffset])(document.caretRangeFromPoint?.(e.clientX, e.clientY));
    load(i);
    if (caret && blocks[i].contains(caret[0])) {
      const before = new Range(); before.setStart(blocks[i], 0); before.setEnd(caret[0], caret[1]);
      for (let len = before.toString().length; part < parts.length - 1 && len >= parts[part].length; part++) len -= parts[part].length;
    }
    start();
  });
  playBtn.addEventListener('click', () => playing ? stop() : start());
  bar.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => { const was = playing; stop(); if (move(+b.dataset.step) && was) start(); }));
  bar.querySelector('[data-close]').addEventListener('click', close);
  sel.addEventListener('change', () => { set('ttsVoice', sel.value); if (playing) start(); });
  rate.addEventListener('change', () => { set('ttsRate', rate.value); if (playing) start(); });
  rate.value = get('ttsRate') || '1';
  addEventListener('pagehide', stop);
})();
