// Static site generator, same layout as I Love Web Games. No dependencies.  node scripts/build.mjs -> dist/
import fs from 'node:fs';

const cfg = JSON.parse(fs.readFileSync('site.config.json', 'utf8'));
const B = cfg.base;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const CATS = { classics: 'Classics', mystery: 'Mystery & Detective', adventure: 'Adventure', horror: 'Horror', children: "Children's Books", ideas: 'Faith & Philosophy' };
const books = fs.readFileSync('data/books.txt', 'utf8').trim().split('\n').map(line => {
  const [cat, id, title, author] = line.split('|');
  if (!CATS[cat]) throw new Error('unknown category: ' + line);
  return { cat, id, title, author, slug: slug(title), img: `${B}/assets/covers/${id}.jpg` };
});
const GMW = { slug: 'god-man-and-woman', title: 'God, Man, and Woman', author: 'Mark Faithborne', img: `${B}/assets/covers/god-man-and-woman.jpg`, url: 'https://godmanandwoman.com',
  lead: 'A practical Christian guide to dating, marriage, masculinity, femininity, family and faith, rooted in Scripture.',
  amazon: [['Paperback on Amazon · $9.99', 'https://www.amazon.com/GOD-MAN-WOMAN-Christian-Relationships/dp/8690873414/'], ['Hardcover on Amazon · $19.99', 'https://www.amazon.com/GOD-MAN-WOMAN-Christian-Relationships/dp/8690873422/']] };

const LOGO = `<svg aria-hidden="true" viewBox="0 0 64 64"><defs><linearGradient id="lg" gradientUnits="userSpaceOnUse" x1="0" y1="5" x2="44" y2="64"><stop offset="0" stop-color="#2ee6ff"/><stop offset="1" stop-color="#1a6bff"/></linearGradient></defs><g fill="url(#lg)">${[[9.5,5,18.15],[36.5,5,18.15],[5,9.5,54.15],[.5,14,63.15],[.5,18.5,63.15],[.5,23,63.15],[.5,27.5,63.15],[5,32,54.15],[9.5,36.5,45.15],[14,41,36.15],[18.5,45.5,27.15],[23,50,18.15],[27.5,54.5,9.15]].map(([x,y,w]) => `<rect x="${x}" y="${y}" width="${w}" height="4.65"/>`).join('')}</g></svg>`;
const NAV_LABEL = { classics: 'Classics', mystery: 'Mystery', adventure: 'Adventure', horror: 'Horror', children: 'Children', ideas: 'Faith' };
const NAV = [['/', 'Home'], ...Object.keys(CATS).map(k => [`/c/${k}/`, NAV_LABEL[k]]), ['/featured/', 'Promote']];
const urls = [];

function page(path, title, desc, body, bodyClass = '') {
  const links = NAV.map(([h, t]) => `<a${h === '/featured/' ? ' class="tn-hot"' : ''} href="${B}${h}">${esc(t)}</a>`).join('');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<script>try{if(localStorage.getItem('theme')==='light')document.documentElement.dataset.theme='light'}catch(e){}</script>
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<link rel="canonical" href="${cfg.url}${path}">
<link rel="stylesheet" href="${B}/assets/style.css">
<link rel="stylesheet" href="${B}/assets/books.css">
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <div class="top-l"><a class="logo" href="${B}/" aria-label="${esc(cfg.name)}">${LOGO}<span>${esc(cfg.name)}</span></a></div>
  <nav class="top-nav" aria-label="Menu">${links}</nav>
  <form class="search" action="${B}/all/" role="search"><input type="search" name="q" placeholder="Search" aria-label="Search books" autocomplete="off"></form>
  <div class="top-r"><button class="theme-btn" type="button" data-theme-toggle aria-label="Switch light / dark mode"><span class="t-dark">&#9790;</span><span class="t-light">&#9728;&#65038;</span></button>
  <a class="sg-btn" href="${B}/submit-book/"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M7 9l5-5 5 5M5 20h14"/></svg><span>Submit your book</span></a>
  <button class="burger" type="button" data-menu aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button></div>
</header>
<div class="drawer-bg" data-menu-close hidden></div>
<aside class="drawer" aria-label="Menu" hidden>
  <div class="drawer-top"><b>Menu</b><button class="icon" type="button" data-menu-close aria-label="Close">&#10005;</button></div>
  <nav class="drawer-nav">${links}<a href="${B}/all/">All books</a><a href="${B}/submit-book/">Submit your book</a><a href="${B}/about/">About</a></nav>
</aside>
<div class="wrap"><main id="main">${body}</main></div>
<footer class="foot">
  <p><a href="${B}/all/">All books</a> · <a href="${B}/submit-book/">Submit your book</a> · <a href="${B}/featured/">Feature your book</a> · <a href="${B}/about/">About &amp; privacy</a></p>
  <p class="muted">© ${new Date().getFullYear()} ${esc(cfg.name)} by Door 404. Free classics are public domain in the United States and are read and downloaded from Project Gutenberg. Check the law in your country.</p>
</footer>
<script src="${B}/assets/app.js" defer></script>
<script src="${B}/assets/form.js" type="module"></script>
</body>
</html>`;
  const file = `dist${path}${path.endsWith('/') ? 'index.html' : ''}`;
  fs.mkdirSync(file.slice(0, file.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(file, html);
  if (path.endsWith('/')) urls.push(cfg.url + path);
}

const card = b => `<a class="bk" href="${B}/books/${b.slug}/" title="${esc(b.title)}"><img src="${b.img}" alt="${esc(b.title)} by ${esc(b.author)}" loading="lazy" decoding="async" width="200" height="300"><span>${esc(b.title)}</span></a>`;
const row = (title, href, list) => `<section class="row"><div class="row-h"><h2>${esc(title)}</h2>${href ? `<a href="${href}">See all ›</a>` : ''}</div><div class="grid">${list.map(card).join('')}</div></section>`;
const slide = (b, label, url, cta) => `<article class="pv-card"><a class="pv-media" style="--t:url('${b.img}')" href="${url}" aria-label="${esc(b.title)}"><img src="${b.img}" alt="${esc(b.title)}" width="600" height="900" decoding="async"></a><div class="pv-meta"><div class="pv-txt"><p>${esc(label)}</p><h2><a href="${url}">${esc(b.title)}</a></h2><small>by ${esc(b.author)}</small></div><a class="btn pv-play" href="${url}">${cta}</a></div></article>`;
const hp = `<p class="sg-hp"><label>Leave empty <input name="nickname" tabindex="-1" autocomplete="off"></label></p>`;
const signup = `<section class="signup"><h2>New free books in your inbox</h2><form data-lead="reader" data-ok="You are on the list. Thank you!" class="sg-form"><div class="sg-two"><input type="email" name="email" required maxlength="160" placeholder="Your email" aria-label="Your email"><button class="btn" type="submit">Sign me up</button></div>${hp}<p class="sg-msg" role="status"></p></form></section>`;
const field = (n, label, extra = '') => `<div class="sg-row"><label for="f-${n}">${label}</label><input id="f-${n}" name="${n}" ${extra}></div>`;
const leadForm = (kind, button, ok) => `<form data-lead="${kind}" data-ok="${ok}" class="sg-form">${field('title', 'Book title <b>*</b>', 'required maxlength="160"')}${field('link', 'Link to the book (Amazon, your site) <b>*</b>', 'type="url" required maxlength="300"')}<div class="sg-row"><label for="f-note">Short description</label><textarea id="f-note" name="note" rows="4" maxlength="1200"></textarea></div>${field('name', 'Your name <b>*</b>', 'required minlength="2" maxlength="100" autocomplete="name"')}${field('email', 'Your email <b>*</b>', 'type="email" required maxlength="160" autocomplete="email"')}${hp}<p><button class="btn big" type="submit">${button}</button></p><p class="sg-msg" role="status"></p></form>`;

fs.rmSync('dist', { recursive: true, force: true });
fs.cpSync('static', 'dist', { recursive: true });

const bySlug = Object.fromEntries(books.map(b => [b.slug, b]));
const heroClassics = ['pride-and-prejudice', 'dracula', 'the-adventures-of-sherlock-holmes'].map(s => bySlug[s]);
page('/', `${cfg.name} — Free eBooks and Indie Books`, 'Read free classic eBooks online and discover books by independent authors.',
  `<h1 class="sr-only">${esc(cfg.name)}: free eBooks and indie books</h1><section class="pv-top"><div class="pv-track">${slide(GMW, 'Featured book', `${B}/books/${GMW.slug}/`, 'Get the book')}${heroClassics.map(b => slide(b, 'Free classic', `${B}/books/${b.slug}/`, 'Read free')).join('')}</div><nav class="pv-dots" aria-label="Slides"></nav></section>`
  + Object.entries(CATS).map(([k, v]) => row(v, `${B}/c/${k}/`, books.filter(b => b.cat === k))).join('') + signup, 'home');

page(`/books/${GMW.slug}/`, `${GMW.title} by ${GMW.author} | ${cfg.name}`, GMW.lead,
  `<article class="bk-page page"><img src="${GMW.img}" alt="${GMW.title} cover" width="600" height="900"><div><h1>${GMW.title}</h1><p>by ${GMW.author}</p><p>${GMW.lead}</p><div class="bk-buy"><a class="btn big" href="${GMW.url}">eBook $4.99 · Audiobook $9.99 · Bundle $11.99</a>${GMW.amazon.map(([t, h]) => `<a class="btn ghost" href="${h}" rel="noopener" target="_blank">${t}</a>`).join('')}</div></div></article>`);

for (const b of books) {
  const g = `https://www.gutenberg.org/ebooks/${b.id}`;
  page(`/books/${b.slug}/`, `${b.title} by ${b.author} — free eBook | ${cfg.name}`, `Read ${b.title} by ${b.author} free online, or download it as EPUB or Kindle.`,
    `<article class="bk-page page"><img src="${b.img}" alt="${esc(b.title)} cover" width="200" height="300"><div><h1>${esc(b.title)}</h1><p>by ${esc(b.author)} · <a href="${B}/c/${b.cat}/">${esc(CATS[b.cat])}</a></p><p>A free public domain eBook. Read it in your browser or download it to your reader.</p><div class="bk-buy"><a class="btn big" href="${g}.html.images" rel="noopener" target="_blank">Read online</a><a class="btn ghost" href="${g}.epub3.images">Download EPUB</a><a class="btn ghost" href="${g}.kf8.images">Kindle</a></div><p><a href="${g}" rel="noopener" target="_blank">Source: Project Gutenberg</a></p></div></article>` + row('More like this', `${B}/c/${b.cat}/`, books.filter(x => x.cat === b.cat && x !== b)), 'home');
}

for (const [k, v] of Object.entries(CATS)) page(`/c/${k}/`, `Free ${v} eBooks | ${cfg.name}`, `Free ${v.toLowerCase()} eBooks to read online or download.`, `<div class="page"><h1>${esc(v)}</h1><div class="grid">${books.filter(b => b.cat === k).map(card).join('')}</div></div>`);

page('/all/', `All free eBooks | ${cfg.name}`, `All ${books.length} free eBooks on ${cfg.name}.`, `<div class="page"><h1>All books</h1><div class="grid">${books.map(card).join('')}</div><p id="none" hidden>No book matches your search.</p></div><script>(function(){var q=(new URLSearchParams(location.search).get('q')||'').trim().toLowerCase();if(!q)return;var n=0;document.querySelectorAll('.page .bk').forEach(function(c){var hit=c.querySelector('img').alt.toLowerCase().indexOf(q)>-1;c.style.display=hit?'':'none';n+=hit});document.getElementById('none').hidden=n>0})()</script>`);

page('/submit-book/', `Submit your book | ${cfg.name}`, 'Independent authors: send us your eBook for a free listing.', `<article class="text page"><h1>Submit your book</h1><p>Listing is free. We check every book before it goes on the site and reply by email.</p>${leadForm('author', 'Submit my book', 'Thank you! We will reply by email.')}</article>`);
page('/featured/', `Feature your book | ${cfg.name}`, 'Put your book in the top banner of our home page.', `<article class="text page"><h1>Feature your book</h1><p>A featured book gets a place in the large banner at the top of the home page and its own page. Send us the details and we reply with the terms.</p>${leadForm('featured', 'Ask about featuring', 'Thank you! We will reply by email.')}</article>`);
page('/about/', `About & privacy | ${cfg.name}`, `About ${cfg.name} and how we handle your email.`, `<article class="text page"><h1>About</h1><p>${esc(cfg.name)} is a place to read free classics and discover books by independent authors. It is made by Door 404, which also publishes God, Man, and Woman.</p><h2>Privacy</h2><p>We store only what you send through our forms. We use your email to reply to you or to send news about free books. To be removed, write to <a href="mailto:${cfg.email}">${cfg.email}</a>.</p></article>`);
page('/404.html', `Page not found | ${cfg.name}`, 'Page not found.', `<div class="page"><h1>Page not found</h1><p><a href="${B}/">Back to the home page</a></p></div>`);

fs.writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${u}</loc></url>`).join('')}</urlset>`);
fs.writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${cfg.url}/sitemap.xml\n`);
console.log(`built ${books.length + 1} books, ${urls.length} pages`);
