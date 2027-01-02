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
  // the "Continue reading" row on the home page: newest first, a finished book leaves it
  const keep = () => {
    const r = share(), { bookId: id, title, img } = document.body.dataset;
    set(key, r.toFixed(4));
    if (r < 0.01) return;
    let list = [];
    try { list = JSON.parse(get('reading')) || []; } catch (err) { console.error('reading list', err); }
    list = list.filter(b => b.id !== id);
    if (r < 0.98) list.unshift({ id, title, img, pct: Math.round(r * 100) });
    set('reading', JSON.stringify(list.slice(0, 12)));
  };
  addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(keep, 300); }, { passive: true });
  addEventListener('pagehide', keep);
})();

// read aloud: the voices built into the reader's phone or computer, no server and no cost
(() => {
  const workerUrl = new URL('tts-worker.js', document.currentScript.src);
  const synth = window.speechSynthesis, bar = document.querySelector('.rd-tts'), openBtn = document.querySelector('[data-tts]');
  if (!synth || !window.SpeechSynthesisUtterance) return;
  openBtn.hidden = false;
  const sel = bar.querySelector('[data-voice]'), rate = bar.querySelector('[data-rate]'), playBtn = bar.querySelector('[data-play]'), progress = bar.querySelector('[data-bar]');
  const blocks = [...document.querySelectorAll('.rd h1,.rd h2,.rd h3,.rd h4,.rd p,.rd li')].filter(el => !el.closest('.rd-end') && el.textContent.trim());
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  let voices = [], at = 0, parts = [], part = 0, playing = false, run = 0;
  // Human voices (Kokoro, tts-worker.js) are listed first; the voices of the phone or computer need no download
  const HUMAN = [['af_heart', 'Heart, woman, American'], ['af_bella', 'Bella, woman, American'], ['af_nicole', 'Nicole, soft woman, American'], ['am_michael', 'Michael, man, American'], ['am_fenrir', 'Fenrir, deep man, American'], ['am_puck', 'Puck, lively man, American'], ['bf_emma', 'Emma, woman, British'], ['bf_isabella', 'Isabella, woman, British'], ['bm_george', 'George, man, British'], ['bm_fable', 'Fable, storyteller man, British']];
  const group = (label, options) => { const g = document.createElement('optgroup'); g.label = label; g.append(...options); return g; };
  const human = () => sel.value.startsWith('k:');
  // robotic voices are not offered: old Windows voices, eSpeak and Apple's novelty voices
  const BAD = /^Microsoft (?!.*(Natural|Online))|eSpeak|^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Kathy|Ralph|Grandma|Grandpa|Rocko|Sandy|Shelley|Eddy|Flo|Reed)\b/i;
  const GOOD = /natural|neural|enhanced|premium|online|google|siri/i;
  const fill = () => {
    voices = synth.getVoices().filter(v => /^en/i.test(v.lang) && !BAD.test(v.name)).sort((a, b) => GOOD.test(b.name) - GOOD.test(a.name) || /en[-_]US/i.test(b.lang) - /en[-_]US/i.test(a.lang) || (b.name === 'Google US English') - (a.name === 'Google US English'));
    const own = voices.map(v => new Option(`${v.name} (${v.lang})`, v.voiceURI));
    sel.replaceChildren(...(own.length ? [group('Ready now', own)] : []), group('More natural AI voices. First use downloads 90 MB, slower on some devices', HUMAN.map(([id, name]) => new Option(name, 'k:' + id))));
    const want = get('ttsVoice') || voices[0]?.voiceURI || 'k:af_heart';
    sel.value = [...sel.options].some(o => o.value === want) ? want : voices[0]?.voiceURI || 'k:af_heart';
  };
  // the list of voices opens as a panel of small buttons; the select keeps the chosen value
  const pick = document.createElement('button'), panel = document.createElement('div');
  pick.type = 'button'; pick.className = 'tts-pick'; panel.className = 'tts-voices'; panel.hidden = true;
  sel.hidden = true; sel.after(pick, panel);
  const short = o => {
    if (o.value.startsWith('k:')) return o.text.split(',')[0];
    const name = o.text.replace(/\s*\([^)]*\)/g, '').replace(/^(Google|Microsoft)\s+/, '').replace(/\s+Online.*$/, '').replace(/^English\s*/, '').trim();
    return name || o.text;
  };
  const chip = o => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = short(o); b.setAttribute('aria-pressed', String(o.value === sel.value));
    b.onclick = () => { sel.value = o.value; panel.hidden = true; draw(); sel.dispatchEvent(new Event('change')); };
    return b;
  };
  const draw = () => {
    pick.textContent = `Voice: ${short(sel.selectedOptions[0])}`; pick.setAttribute('aria-expanded', String(!panel.hidden));
    panel.replaceChildren(...[...sel.querySelectorAll('optgroup')].flatMap(g => { const h = document.createElement('p'), row = document.createElement('div'); h.textContent = g.label; row.append(...[...g.children].map(chip)); return [h, row]; }));
  };
  pick.onclick = () => { panel.hidden = !panel.hidden; draw(); };
  const refill = () => { fill(); draw(); };
  refill();
  synth.addEventListener('voiceschanged', refill);

  const player = new Audio(), made = new Map(), waiting = new Map(), hint = bar.querySelector('.tts-hint'), tip = hint.textContent;
  let worker = null, nextId = 0;
  const say = t => { hint.textContent = t || tip; };
  const drop = () => { worker?.postMessage({ clear: true }); for (const [id, w] of waiting) { made.delete(w.key); waiting.delete(id); } };
  const audioFor = text => {
    const voice = sel.value.slice(2), key = voice + '|' + text;
    if (made.has(key)) return made.get(key);
    if (!worker) {
      worker = new Worker(workerUrl, { type: 'module' });
      worker.onmessage = ({ data }) => {
        if (data.progress !== undefined) return say(data.progress < 100 ? `Downloading the voice: ${data.progress}%` : 'Preparing the voice…');
        const w = waiting.get(data.id); if (!w) return;
        waiting.delete(data.id);
        if (data.error) { made.delete(w.key); w.reject(new Error(data.error)); } else w.resolve(data.blob && URL.createObjectURL(data.blob));
      };
      worker.onerror = e => { console.error('voice worker', e.message); for (const w of waiting.values()) w.reject(new Error('worker')); waiting.clear(); made.clear(); worker = null; };
    }
    const id = ++nextId, p = new Promise((resolve, reject) => waiting.set(id, { key, resolve, reject }));
    made.set(key, p); worker.postMessage({ id, text, voice });
    return p;
  };
  // phones only let audio start from a tap, so the player is woken up inside the tap
  const wake = () => { if (human() && !player.src) { player.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='; player.play().catch(e => console.warn('audio wake', e.message)); } };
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
    sentence();
  };
  // effects while reading: the spoken word glows in the text, or the sentence shows as large subtitles
  const subs = document.querySelector('.rd-subs'), line = subs.querySelector('p');
  let fx = get('ttsFx') || 'words', words = [], word = -1, clock = 0;
  const wordRange = w => {
    const base = parts.slice(0, part).join('').length, lead = parts[part].length - parts[part].trimStart().length;
    const from = base + lead + w.from, to = from + w.text.length;
    const walk = document.createTreeWalker(blocks[at], NodeFilter.SHOW_TEXT), r = new Range();
    for (let n, seen = 0; (n = walk.nextNode()); seen += n.length) {
      if (from >= seen && from < seen + n.length) r.setStart(n, from - seen);
      if (to > seen && to <= seen + n.length) r.setEnd(n, to - seen);
    }
    return r;
  };
  const show = i => {
    if (i === word || !words[i]) return;
    word = i;
    if (fx === 'words' && window.Highlight) CSS.highlights.set('tts-word', new Highlight(wordRange(words[i])));
    if (fx === 'subs') [...line.children].forEach((el, n) => { el.className = n < i ? 'said' : n === i ? 'now' : ''; });
  };
  // the spoken word at a given share (0 to 1) of the sentence, by letter count
  const at01 = x => { const c = x * parts[part].trim().length; let i = 0; while (words[i + 1] && words[i + 1].from <= c) i++; show(i); };
  const quiet = () => { word = -1; window.Highlight && CSS.highlights.delete('tts-word'); };
  const sentence = () => {
    quiet();
    words = [...parts[part].trim().matchAll(/\S+/g)].map(m => ({ from: m.index, text: m[0] }));
    subs.hidden = fx !== 'subs' || bar.hidden;
    if (fx !== 'subs') return;
    line.className = ''; void line.offsetWidth; line.className = words.length > 30 ? 'in long' : 'in';
    line.replaceChildren(...words.flatMap(w => [Object.assign(document.createElement('span'), { textContent: w.text }), ' ']));
  };
  const fxButtons = () => bar.querySelectorAll('[data-fx]').forEach(b => b.setAttribute('aria-pressed', b.dataset.fx === fx));
  bar.querySelectorAll('[data-fx]').forEach(b => b.addEventListener('click', () => { fx = b.dataset.fx; set('ttsFx', fx); fxButtons(); sentence(); }));
  fxButtons();
  const label = () => { bar.classList.toggle('playing', playing); playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play'); };
  // moves one sentence forward or back; false at either end of the book
  const move = d => {
    if (part + d >= 0 && part + d < parts.length) part += d;
    else if (blocks[at + d]) load(at + d, d < 0 ? -1 : 0);
    else return false;
    mark(); return true;
  };
  // the next two sentences are made while this one plays
  const prepare = () => {
    const next = parts.slice(part + 1, part + 3);
    for (let i = at + 1; next.length < 2 && blocks[i]; i++) next.push(...split(blocks[i].textContent).slice(0, 2 - next.length));
    next.forEach(t => audioFor(t.trim()).catch(e => console.error('voice', e.message)));
  };
  const speakHuman = async id => {
    const done = () => { if (id !== run) return; cancelAnimationFrame(clock); if (move(1)) speak(id); else stop(); };
    const wait = setTimeout(() => { if (id === run && !hint.textContent.startsWith('Down')) say('Preparing the voice…'); }, 700);
    try {
      const url = await audioFor(parts[part].trim());
      if (id !== run) return;
      say(); prepare();
      if (!url) return done();
      player.src = url; player.playbackRate = +rate.value; player.onended = done;
      await player.play();
      const tick = () => { if (id !== run) return; if (player.duration) at01(player.currentTime / player.duration); clock = requestAnimationFrame(tick); };
      cancelAnimationFrame(clock); tick();
    } catch (e) {
      if (id !== run) return;
      console.error('voice', e.message); stop(); say('This voice could not start. Pick another voice.');
    } finally { clearTimeout(wait); }
  };
  const speak = id => {
    if (id !== run || !playing) return;
    if (human()) return speakHuman(id);
    const u = new SpeechSynthesisUtterance(parts[part].trim()), v = voices.find(x => x.voiceURI === sel.value);
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
    u.rate = +rate.value;
    // some voices report each word; for the others the timing is estimated from the length of the sentence
    let told = false;
    u.onboundary = e => { if (id !== run || e.name === 'sentence') return; told = true; cancelAnimationFrame(clock); let i = 0; while (words[i + 1] && words[i + 1].from <= e.charIndex) i++; show(i); };
    u.onstart = () => { const began = performance.now(), length = u.text.length / (15 * u.rate) * 1000; cancelAnimationFrame(clock); const tick = () => { if (id !== run || told) return; at01(Math.min(1, (performance.now() - began) / length)); clock = requestAnimationFrame(tick); }; tick(); };
    u.onend = () => { if (id !== run) return; cancelAnimationFrame(clock); if (move(1)) speak(id); else stop(); };
    u.onerror = e => { if (id !== run) return; console.error('speech', e.error); stop(); };
    synth.speak(u);
  };
  const stop = () => { playing = false; run++; synth.cancel(); player.pause(); cancelAnimationFrame(clock); drop(); say(); label(); };
  const start = () => { stop(); wake(); playing = true; label(); mark(); speak(run); };
  const close = () => { stop(); quiet(); subs.hidden = true; bar.hidden = true; document.body.classList.remove('tts-open'); document.querySelector('.tts-on')?.classList.remove('tts-on'); window.Highlight && CSS.highlights.delete('tts'); };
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
  sel.addEventListener('change', () => { set('ttsVoice', sel.value); made.clear(); wake(); if (playing) start(); });
  rate.addEventListener('change', () => { set('ttsRate', rate.value); if (human()) player.playbackRate = +rate.value; else if (playing) start(); });
  rate.value = get('ttsRate') || '1';
  addEventListener('pagehide', stop);
})();

// "Leave a comment" at the end: inside the book page, leave full screen and scroll to the comments instead of reloading
document.querySelector('.rd-end a').addEventListener('click', async e => {
  const talk = window.parent !== window && window.parent.document.getElementById('comments');
  if (!talk) return;
  e.preventDefault();
  if (window.parent.document.fullscreenElement) await window.parent.document.exitFullscreen();
  talk.scrollIntoView({ behavior: 'smooth' });
});
