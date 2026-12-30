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
  const sel = bar.querySelector('[data-voice]'), rate = bar.querySelector('[data-rate]'), playBtn = bar.querySelector('[data-play]');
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
  const mark = () => { document.querySelector('.tts-on')?.classList.remove('tts-on'); blocks[at]?.classList.add('tts-on'); blocks[at]?.scrollIntoView({ block: 'center' }); };
  const label = () => { playBtn.textContent = playing ? 'Pause' : 'Play'; };
  // long utterances get cut off in some browsers, so each sentence is spoken on its own
  const split = t => t.match(/[^.!?;]+[.!?;]+["”’)]*|[^.!?;]+$/g) || [t];
  const speak = id => {
    if (id !== run || !playing) return;
    if (part >= parts.length) {
      if (at >= blocks.length - 1) { playing = false; label(); return; }
      at++; parts = split(blocks[at].textContent.trim()); part = 0; mark();
    }
    const u = new SpeechSynthesisUtterance(parts[part].trim()), v = voices.find(x => x.voiceURI === sel.value);
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
    u.rate = +rate.value;
    u.onend = () => { part++; speak(id); };
    u.onerror = e => { if (id !== run) return; console.error('speech', e.error); playing = false; label(); };
    synth.speak(u);
  };
  const stop = () => { playing = false; run++; synth.cancel(); label(); };
  const start = () => { stop(); playing = true; label(); speak(run); };
  openBtn.addEventListener('click', () => {
    if (!bar.hidden) { stop(); bar.hidden = true; return; }
    bar.hidden = false;
    at = Math.max(0, blocks.findIndex(el => el.getBoundingClientRect().bottom > 120));
    parts = split(blocks[at].textContent.trim()); part = 0; mark(); start();
    window.parent.gtag?.('event', 'book_read_aloud', { book: document.body.dataset.bookId });
  });
  playBtn.addEventListener('click', () => playing ? stop() : start());
  sel.addEventListener('change', () => { set('ttsVoice', sel.value); if (playing) start(); });
  rate.addEventListener('change', () => { set('ttsRate', rate.value); if (playing) start(); });
  rate.value = get('ttsRate') || '1';
  addEventListener('pagehide', stop);
})();
