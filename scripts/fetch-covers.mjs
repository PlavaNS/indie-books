// Downloads each Project Gutenberg cover once; the workflow commits them so they are never fetched again.
import fs from 'node:fs';
for (const line of fs.readFileSync('data/books.txt', 'utf8').trim().split('\n')) {
  const id = line.split('|')[1], file = `static/assets/covers/${id}.jpg`;
  if (fs.existsSync(file)) continue;
  const r = await fetch(`https://www.gutenberg.org/cache/epub/${id}/pg${id}.cover.medium.jpg`, { headers: { 'User-Agent': 'IndieBooks cover fetch (contact@ilovewebgames.com)' } });
  if (!r.ok) throw new Error(`cover ${id}: HTTP ${r.status}`);
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  await new Promise(ok => setTimeout(ok, 1500));
}
