// Translated copies of the reader pages (Marko 30.12.2026), in the same five languages as I Love Web Games.
// Runs on the built English pages: menus, buttons and headings are translated, the books themselves stay in English.
import fs from 'node:fs';
import path from 'node:path';

const LANGS = [['es', 'es', 'Español'], ['pt', 'pt', 'Português'], ['de', 'de', 'Deutsch'], ['fr', 'fr', 'Français'], ['zh', 'zh-Hans', '中文']];
// Phrases with a number or a category name in them
const RULES = [
  [/^(.+) by (.+): read free online \| I Love All Books$/, { es: '$1, de $2: leer gratis | I Love All Books', pt: '$1, de $2: ler grátis | I Love All Books', de: '$1 von $2: kostenlos lesen | I Love All Books', fr: '$1 de $2 : lire gratuitement | I Love All Books', zh: '《$1》$2 著：免费在线阅读 | I Love All Books' }],
  [/^(.+) Free to read online\.$/, { es: '$1 Lectura gratis en línea.', pt: '$1 Leitura grátis online.', de: '$1 Kostenlos online lesen.', fr: '$1 Lecture gratuite en ligne.', zh: '$1免费在线阅读。' }],
  [/^\/ (\d+) days$/, { es: '/ $1 días', pt: '/ $1 dias', de: '/ $1 Tage', fr: '/ $1 jours', zh: '/ $1 天' }],
  [/^Is (.+) free\?$/, { es: '¿$1 es gratis?', pt: '$1 é grátis?', de: 'Ist $1 kostenlos?', fr: '$1 est-il gratuit ?', zh: '《$1》免费吗？' }],
  [/^New book: (.+)$/, { es: 'Libro nuevo: $1', pt: 'Livro novo: $1', de: 'Neues Buch: $1', fr: 'Nouveau livre : $1', zh: '新书：$1' }],
  [/^About (.+)$/, { es: 'Sobre $1', pt: 'Sobre $1', de: 'Über $1', fr: 'À propos de $1', zh: '关于《$1》' }],
  [/^Sponsored: (.+)$/, { es: 'Patrocinado: $1', pt: 'Patrocinado: $1', de: 'Anzeige: $1', fr: 'Sponsorisé : $1', zh: '赞助：$1' }],
  [/^by ([A-Z].+)$/, { es: 'de $1', pt: 'de $1', de: 'von $1', fr: 'de $1', zh: '作者：$1' }],
  [/^([\d,.]+) words$/, { es: '$1 palabras', pt: '$1 palavras', de: '$1 Wörter', fr: '$1 mots', zh: '$1 词' }],
  [/^(.+) of audio$/, { es: '$1 de audio', pt: '$1 de áudio', de: '$1 Audio', fr: '$1 d’audio', zh: '音频时长 $1' }],
  [/^Reading time: about (\d+) hours?$/, { es: 'Tiempo de lectura: unas $1 h', pt: 'Tempo de leitura: cerca de $1 h', de: 'Lesezeit: etwa $1 Std.', fr: 'Temps de lecture : environ $1 h', zh: '阅读时间：约 $1 小时' }],
  [/^about (\d+) hours? at 250 words a minute$/, { es: 'unas $1 h a 250 palabras por minuto', pt: 'cerca de $1 h a 250 palavras por minuto', de: 'etwa $1 Std. bei 250 Wörtern pro Minute', fr: 'environ $1 h à 250 mots par minute', zh: '按每分钟 250 词约需 $1 小时' }],
  [/^First published (\d.*)$/, { es: 'Publicado en $1', pt: 'Publicado em $1', de: 'Erschienen $1', fr: 'Paru en $1', zh: '首次出版：$1' }],
  [/^(\d+) books ›$/, { es: '$1 libros ›', pt: '$1 livros ›', de: '$1 Bücher ›', fr: '$1 livres ›', zh: '$1 本 ›' }],
  [/^(\d+) books$/, { es: '$1 libros', pt: '$1 livros', de: '$1 Bücher', fr: '$1 livres', zh: '$1 本' }],
  [/^More (.+) you might enjoy$/, { es: 'Más de $1 que te puede gustar', pt: 'Mais de $1 para você', de: 'Mehr aus $1 für dich', fr: 'Plus de $1 pour vous', zh: '更多$1推荐' }]
];
// Phrases the browser script writes itself
const JS_PHRASES = ['The cover must be JPG, PNG or WebP.', 'The cover must be under 2 MB.', 'See all results', 'No exact match. Search all books', 'Links and rude words are not allowed. Please change your comment.', 'Posted. Thanks!', 'That did not go through. Please try again in a minute.', 'Link copied', 'Copied', 'by', 'Please tick the box: we need your permission to publish your files.', 'Please add a link to your book or upload the file.', 'Please choose an EPUB or PDF file.', 'The file must be under 50 MB.', 'Sending…', 'Uploading your book…', 'Pay', 'PayPal or card', 'Choose your book first. Not listed? Submit it for free first.', 'PayPal opened in a new tab. After paying, reply to the PayPal receipt or email us with the title, so we know which book it is:'];
const PAGE = /^(index\.html|all\/index\.html|new\/index\.html|top-10\/index\.html|indie-spotlight\/index\.html|categories\/index\.html|(c|books)\/[^/]+\/index\.html|featured\/index\.html|submit-book\/index\.html)$/;

const walk = (dir, base = dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name)).split(path.sep).join('/')]);
const dec = s => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const enc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export function translate(dist, siteUrl) {
  const pages = walk(dist).filter(f => PAGE.test(f));
  const urlOf = rel => '/' + rel.replace(/index\.html$/, '');
  const translated = new Set(pages.map(urlOf));
  const added = [];
  const english = new Map(pages.map(rel => [rel, fs.readFileSync(path.join(dist, rel), 'utf8')]));
  const alternates = url => [['en', url], ...LANGS.map(([c, h]) => [h, `/${c}${url}`])].map(([h, u]) => `<link rel="alternate" hreflang="${h}" href="${siteUrl}${u}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${siteUrl}${url}">`;
  const switcher = (url, now) => `<p class="foot-langs">${[['', 'en', 'English'], ...LANGS].map(([c, h, name]) => c === now ? `<strong>${name}</strong>` : `<a href="${c ? '/' + c : ''}${url}" hreflang="${h}">${name}</a>`).join(' · ')}</p>`;
  const frame = (html, rel, lang) => {
    const url = urlOf(rel);
    const head = alternates(url);
    return html.replace('</head>', head + '</head>').replace('</footer>', switcher(url, lang) + '</footer>');
  };

  for (const [code, hreflang] of LANGS) {
    const dict = JSON.parse(fs.readFileSync(`data/i18n/${code}.json`, 'utf8'));
    const tr = text => {
      const key = dec(text).replace(/\s+/g, ' ').trim();
      let out = dict[key];
      if (!out) for (const [re, to] of RULES) if (re.test(key)) { const m = key.match(re); out = to[code].replace(/\$(\d)/g, (_, n) => dict[m[n]] || m[n]); break; }
      return out ? text.match(/^\s*/)[0] + enc(out) + text.match(/\s*$/)[0] : text;
    };
    for (const rel of pages) {
      const url = urlOf(rel);
      const html = english.get(rel)
        .split(/(<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<svg\b[\s\S]*?<\/svg>|<[^>]*>)/)
        .map((part, i) => {
          if (!(i % 2)) return part.trim() ? tr(part) : part;
          if (/^<(script|style|svg)\b/.test(part)) return part.replace(/"labels":\{[^}]*\}/, m => `"labels":${JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(m.slice(9))).map(([k, v]) => [k, dict[v] || v])))}`);
          let tag = part.replace(/(<meta name="description" content=")([^"]*)/, (m, a, v) => a + tr(v)).replace(/(\s(?:placeholder|aria-label|title|data-p|data-ok)=")([^"]*)"/g, (m, a, v) => `${a}${tr(v)}"`);
          if (/^<(a|form)\b/.test(tag)) tag = tag.replace(/(\s(?:href|action)=")(\/[^"#?]*)/, (m, a, to) => translated.has(to) ? `${a}/${code}${to}` : m);
          return tag;
        }).join('')
        .replace('<html lang="en"', `<html lang="${hreflang}"`)
        .replace('</body>', `<script type="application/json" id="i18n">${JSON.stringify({ pre: '/' + code, t: Object.fromEntries(JS_PHRASES.map(k => [k, dict[k]]).filter(x => x[1])) })}</script></body>`)
        .replace(`<link rel="canonical" href="${siteUrl}${url}"`, `<link rel="canonical" href="${siteUrl}/${code}${url}"`)
        .replace(`<meta property="og:url" content="${siteUrl}${url}"`, `<meta property="og:url" content="${siteUrl}/${code}${url}"`);
      const file = path.join(dist, code, rel);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, frame(html, rel, code));
      added.push(`${siteUrl}/${code}${url}`);
    }
  }
  for (const rel of pages) fs.writeFileSync(path.join(dist, rel), frame(english.get(rel), rel, ''));
  const map = path.join(dist, 'sitemap.xml');
  fs.writeFileSync(map, fs.readFileSync(map, 'utf8').replace('</urlset>', added.map(u => `<url><loc>${u}</loc></url>`).join('') + '</urlset>'));
  console.log(`translated ${pages.length} pages into ${LANGS.length} languages`);
}
