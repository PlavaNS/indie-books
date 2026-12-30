// Downloads each Project Gutenberg cover once; the workflow commits them so they are never fetched again.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
for (const line of fs.readFileSync('data/books.txt', 'utf8').trim().split('\n')) {
  const id = line.split('|')[1], file = `static/assets/covers/${id}.jpg`;
  if (fs.existsSync(file)) continue;
  const r = await fetch(`https://www.gutenberg.org/cache/epub/${id}/pg${id}.cover.medium.jpg`, { headers: { 'User-Agent': 'IndieBooks cover fetch (contact@ilovewebgames.com)' } });
  if (!r.ok) throw new Error(`cover ${id}: HTTP ${r.status}`);
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  await new Promise(ok => setTimeout(ok, 1500));
}

// Sharp covers for the book pages: the list cover is only about 200x300, so take the cover picture of the HTML edition
// when it is larger. Saved as covers/hd/<id>.jpg, at most 800 px wide.
const HD = 'static/assets/covers/hd';
fs.mkdirSync(HD, { recursive: true });
const width = file => +execFileSync('identify', ['-format', '%w', `${file}[0]`]);
for (const line of fs.readFileSync('data/books.txt', 'utf8').trim().split('\n')) {
  const id = line.split('|')[1], file = `${HD}/${id}.jpg`;
  if (fs.existsSync(file)) continue;
  const r = await fetch(`https://www.gutenberg.org/cache/epub/${id}/images/cover.jpg`, { headers: { 'User-Agent': 'IndieBooks cover fetch (contact@ilovewebgames.com)' } });
  await new Promise(ok => setTimeout(ok, 1500));
  if (r.status === 404) { console.log(`hd cover ${id}: none`); continue; }
  if (!r.ok) throw new Error(`hd cover ${id}: HTTP ${r.status}`);
  fs.writeFileSync('cover.tmp', Buffer.from(await r.arrayBuffer()));
  const w = width('cover.tmp');
  if (w >= 400) execFileSync('convert', ['cover.tmp[0]', '-resize', '800x>', '-quality', '86', '-strip', file]);
  console.log(`hd cover ${id}: ${w}px`);
  fs.rmSync('cover.tmp');
}
