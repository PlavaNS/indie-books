// Downloads each public-domain text once from the Project Gutenberg mirror, strips the Gutenberg header, licence,
// page numbers and images, and keeps only plain book markup. The workflow commits the result, so it is never fetched again.
import fs from 'node:fs';
import { readable, textFile } from './texts.mjs';

const KEEP = new Set('h1 h2 h3 h4 h5 h6 p div i em b strong br hr blockquote ul ol li table tbody tr td th a pre sup sub'.split(' '));
const VOID = new Set('br hr img meta link input source col wbr area base'.split(' '));
const drop = (tag, a) => tag === 'script' || tag === 'style' || /\bid=["']pg-(header|footer|machine-header)["']/.test(a)
  || /\bclass=["'][^"']*\b(pg-boilerplate|pagenum|pageno|caption)\b/.test(a);

export function clean(html) {
  const body = html.slice(html.search(/<body\b/i), html.search(/<\/body>/i)).replace(/<!--[\s\S]*?-->/g, '');
  if (!/id=["']pg-header["']/.test(body) || !/id=["']pg-footer["']/.test(body)) throw new Error('Gutenberg header/footer not found');
  let out = '', skip = 0;
  const open = [];                                   // every open element: was it written, was it skipped
  for (const part of body.split(/(<[^>]*>)/)) {
    const m = part.match(/^<(\/?)([a-zA-Z][a-zA-Z0-9]*)([\s\S]*?)(\/?)>$/);
    if (!m) { if (!skip) out += part; continue; }
    const [, close, name, attrs, self] = m, tag = name.toLowerCase();
    if (tag === 'body') continue;
    if (close) {
      const i = open.map(o => o.tag).lastIndexOf(tag);
      if (i < 0) continue;
      for (const o of open.splice(i).reverse()) { if (o.skip) skip--; if (o.out) out += `</${o.out}>`; }
      continue;
    }
    if (VOID.has(tag) || self) {
      if (skip) continue;
      if (tag === 'br' || tag === 'hr') out += `<${tag}>`;
      const alt = tag === 'img' && attrs.match(/\balt="([^"]{1,3})"/);   // illustrated drop capitals
      if (alt) out += alt[1];
      continue;
    }
    const o = { tag, skip: drop(tag, attrs), out: null };
    if (o.skip) skip++;
    if (!skip && KEEP.has(tag)) {
      const id = attrs.match(/\bid=["']([^"']+)["']/), href = tag === 'a' && attrs.match(/\bhref=["'](#[^"']+)["']/);
      out += `<${tag}${id ? ` id="${id[1]}"` : ''}${href ? ` href="${href[1]}"` : ''}>`;
      o.out = tag;
    } else if (!skip && id(attrs)) out += `<a id="${id(attrs)}"></a>`;
    open.push(o);
  }
  out = out.replace(/<(p|li|h[1-6]|pre|td)\b[^>]*>(?:(?!<\/\1>)[\s\S])*?Gutenberg(?:(?!<\/\1>)[\s\S])*?<\/\1>/gi, '')
    .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  const left = out.search(/project\s+gutenberg/i);
  if (left >= 0) throw new Error('Gutenberg mention left: ' + out.slice(left - 200, left + 200));
  return out;
}
function id(attrs) { const m = attrs.match(/\bid=["']([^"']+)["']/); return m && m[1]; }

fs.mkdirSync('data/text', { recursive: true });
const failed = [];
for (const line of fs.readFileSync('data/books.txt', 'utf8').trim().split('\n')) {
  const [, bid, title, author] = line.split('|');
  if (!readable(bid, author) || fs.existsSync(textFile(bid))) continue;
  try {
    const r = await fetch(`https://gutenberg.pglaf.org/cache/epub/${bid}/pg${bid}-images.html`, { headers: { 'User-Agent': 'I Love All Books text fetch (contact@ilovewebgames.com)' } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    fs.writeFileSync(textFile(bid), clean(await r.text()) + '\n');
  } catch (e) { failed.push(`${title} (${bid}): ${e.message}`); }
  await new Promise(ok => setTimeout(ok, 1500));
}
if (failed.length) { console.error(failed.join('\n')); process.exit(1); }
