// Human (neural) voices: Kokoro-82M runs in the reader's browser, so there is no server and no cost per book.
// The model (about 90 MB) is downloaded once and kept in the browser cache.
import { KokoroTTS } from 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm';

let model = null, queue = [], busy = false;
const files = {};
const load = () => model ||= KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
  dtype: 'q8', device: 'wasm',
  progress_callback: p => {
    if (p.status !== 'progress' || !p.total) return;
    files[p.file] = [p.loaded, p.total];
    const [done, all] = Object.values(files).reduce((a, [l, t]) => [a[0] + l, a[1] + t], [0, 0]);
    if (all > 5e6) postMessage({ progress: Math.round(100 * done / all) });
  },
});

// the model reads about 400 characters at a time; longer sentences are cut at a comma or a space
const pieces = text => {
  const out = [];
  while (text.length > 300) {
    let cut = text.lastIndexOf(', ', 300);
    if (cut < 80) cut = text.lastIndexOf(' ', 300);
    out.push(text.slice(0, cut + 1)); text = text.slice(cut + 1);
  }
  return [...out, text].filter(t => /[\p{L}\p{N}]/u.test(t));
};

const work = async () => {
  if (busy) return;
  busy = true;
  while (queue.length) {
    const { id, text, voice } = queue.shift();
    try {
      const tts = await load(), made = [];
      for (const t of pieces(text)) made.push(await tts.generate(t, { voice }));
      if (made.length > 1) {
        const all = new Float32Array(made.reduce((n, a) => n + a.audio.length, 0));
        made.reduce((at, a) => (all.set(a.audio, at), at + a.audio.length), 0);
        made[0].audio = all;
      }
      postMessage({ id, blob: made[0]?.toBlob() || null });
    } catch (e) { console.error('voice', e); postMessage({ id, error: String(e.message || e) }); model = null; }
  }
  busy = false;
};

onmessage = e => { if (e.data.clear) queue = []; else { queue.push(e.data); work(); } };
