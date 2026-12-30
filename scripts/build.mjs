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

const LOGO = `<svg aria-hidden="true" viewBox="0 0 64 64"><defs><linearGradient id="lga" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3fc2ff"/><stop offset="1" stop-color="#1686ff"/></linearGradient><linearGradient id="lgb" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2ee6ff"/><stop offset="1" stop-color="#00a2ff"/></linearGradient></defs><path fill="#006cf0" d="M32 14C35.5 8 41 4.5 47.5 4.5C56 4.5 62 11.5 62 21C62 28 59 33 54.500 37.500L32 60L9.500 37.500C5 33 2 28 2 21C2 11.500 8 4.500 16.500 4.500C23 4.500 28.500 8 32 14Z"/><path fill="#7fe4ff" stroke="#0b0f18" stroke-width="2.8" stroke-linejoin="round" d="M12.5 25L11.5 15.5Q25 13.5 32 26Q39 13.5 52.5 15.5L51.5 25Q39 22.5 32 34Q25 22.5 12.5 25Z"/><path fill="url(#lga)" d="M32 32Q24 20.500 8 23L13.5 41.500L32 60Z"/><path fill="url(#lgb)" d="M32 32Q40 20.500 56 23L50.5 41.500L32 60Z"/><path fill="none" stroke="#0b0f18" stroke-width="2.800" stroke-linejoin="round" stroke-linecap="round" d="M13.5 41.500L8 23Q24 20.500 32 32Q40 20.500 56 23L50.5 41.500"/></svg>`;
const NAV_LABEL = { classics: 'Classics', mystery: 'Mystery', adventure: 'Adventure', horror: 'Horror', children: 'Children', ideas: 'Faith' };
const NAV = [['/', 'Home'], ...Object.keys(CATS).map(k => [`/c/${k}/`, NAV_LABEL[k]]), ['/featured/', 'Promote']];
const urls = [];
const XMAS = (d => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 14))(new Date());
const ABOUT = JSON.parse(fs.readFileSync('data/about.json', 'utf8'));
for (const b of books) if (!ABOUT.books[b.id] || !ABOUT.authors[b.author]) throw new Error('missing text in data/about.json: ' + b.title);
const year = y => y < 0 ? `about ${-y} BC` : y < 1000 ? `about AD ${y}` : String(y);
const INTRO = {
  classics: 'The novels and plays people keep returning to, from Jane Austen to Tolstoy and Kafka.',
  mystery: 'Detective stories from the first age of the genre: Sherlock Holmes, Hercule Poirot, Father Brown and Lord Peter Wimsey.',
  adventure: 'Treasure, shipwrecks, rivers and escapes.',
  horror: 'Gothic and weird fiction, from The Monk and Dracula to Lovecraft.',
  children: 'Stories to read aloud or to read again as an adult.',
  ideas: 'Short and long works on faith, virtue, freedom and power.' };
const crumbs = items => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: cfg.url + path })) });
const itemList = list => ({ '@type': 'ItemList', itemListElement: list.map((b, i) => ({ '@type': 'ListItem', position: i + 1, name: b.title, url: `${cfg.url}/books/${b.slug}/` })) });
const authorPath = name => `/authors/${slug(name)}/`;
const authorLink = name => `<a href="${B}${authorPath(name)}">${esc(name)}</a>`;
const FEAT = JSON.parse(fs.readFileSync('data/featured.json', 'utf8'));
const TODAY = new Date().toISOString().slice(0, 10);
const PROMO = FEAT.promo && FEAT.promo.until >= TODAY ? FEAT.promo : null;
// Paid places running today. Each entry: slug, title, author, cover (file in static/assets/covers), lead, buy [[label, url]], from, until.
const SPONSORS = FEAT.active.filter(x => x.from <= TODAY && x.until >= TODAY).map(x => ({ ...x, img: `${B}/assets/covers/${x.cover}` }));

// Google Analytics with Consent Mode (denied by default in EEA/UK/CH), loaded after first interaction or when idle.
const EU = "['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH']";
const ANALYTICS = `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',region:${EU}});try{var c=JSON.parse(localStorage.getItem('consent')||'null');if(c&&c.v==='all')gtag('consent','update',{analytics_storage:'granted'})}catch(e){}gtag('js',new Date());gtag('config','${cfg.ga4}');</script>
<script>(function(){var d=document,w=window,done=0;function go(){if(done)return;done=1;var s=d.createElement('script');s.async=1;s.src='https://www.googletagmanager.com/gtag/js?id=${cfg.ga4}';d.head.appendChild(s)}
['pointerdown','keydown','touchstart','wheel','scroll'].forEach(function(e){w.addEventListener(e,go,{once:true,passive:true})});
w.addEventListener('pagehide',go,{once:true});
function after(){('requestIdleCallback'in w)?w.requestIdleCallback(go,{timeout:1500}):setTimeout(go,600)}
if(d.readyState==='complete')after();else w.addEventListener('load',function(){setTimeout(after,600)},{once:true});})();</script>
<script src="https://analytics.ahrefs.com/analytics.js" data-key="${esc(cfg.ahrefsAnalytics)}" async></script>`;
const ld = o => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...(Array.isArray(o) ? { '@graph': o } : o) }).replace(/</g, '\\u003c')}</script>`;

function page(path, title, desc, body, bodyClass = '', { img = `${B}/assets/og.jpg`, jsonld } = {}) {
  const links = NAV.map(([h, t]) => `<a${h === '/featured/' ? ' class="tn-hot"' : ''} href="${B}${h}">${esc(t)}</a>`).join('');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<script>try{if(localStorage.getItem('theme')==='light')document.documentElement.dataset.theme='light'}catch(e){}</script>
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${ANALYTICS}
<meta name="msvalidate.01" content="${esc(cfg.bing)}">
<meta name="ahrefs-site-verification" content="${esc(cfg.ahrefs)}">
<meta name="application-name" content="${esc(cfg.name)}">
<meta name="theme-color" content="#030508">
<meta property="og:locale" content="en_US">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(cfg.name)}">
<meta property="og:url" content="${cfg.url}${path}">
<meta property="og:image" content="${cfg.url}${img}">
<meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<link rel="canonical" href="${cfg.url}${path}">
<link rel="stylesheet" href="${B}/assets/style.css">
<link rel="stylesheet" href="${B}/assets/books.css">
<link rel="icon" href="${B}/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${B}/assets/icon-180.png">
<link rel="manifest" href="${B}/manifest.webmanifest">${jsonld ? '\n' + ld(jsonld) : ''}
</head>
<body class="${XMAS ? 'xmas-hat ' : ''}${bodyClass}">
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
  <nav class="drawer-nav">${links}<a href="${B}/all/">All books</a><a href="${B}/authors/">Authors</a><a href="${B}/faq/">FAQ</a><a href="${B}/submit-book/">Submit your book</a><a href="${B}/about/">About</a><a href="${B}/contact/">Contact</a></nav>
</aside>
<div class="wrap"><main id="main">${body}</main></div>
<footer class="foot">
  <p><a href="${B}/all/">All books</a> · <a href="${B}/authors/">Authors</a> · <a href="${B}/faq/">FAQ</a> · <a href="${B}/badge/">Badge for authors</a> · <a href="${B}/submit-book/">Submit your book</a> · <a href="${B}/featured/">Feature your book</a> · <a href="${B}/about/">About</a> · <a href="${B}/contact/">Contact</a> · <a href="${B}/privacy/">Privacy</a> · <a href="${B}/terms/">Terms</a> · <a href="${B}/refund-policy/">Refunds</a> · <a href="#" data-consent-open>Cookie settings</a> · <a href="https://ilovewebgames.com" target="_blank" rel="noopener">Free web games: I Love Web Games</a></p>
  <p class="foot-studio"><a href="https://www.escaperoom.co.rs/" target="_blank" rel="noopener"><img src="${B}/assets/badge-door404.svg" alt="Made by Door 404" width="160" height="56" loading="lazy" decoding="async"></a></p>
  <p class="muted">© ${new Date().getFullYear()} ${esc(cfg.name)} by Door 404. Free classics are public domain in the United States and are read and downloaded from Project Gutenberg. Check the law in your country.</p>
</footer>
<div class="consent" hidden data-consent>
  <p>We use analytics cookies to count visits and improve the site. You can accept or reject them. <a href="${B}/privacy/">Privacy Policy</a></p>
  <div><button class="btn ghost" data-consent-reject>Reject</button><button class="btn" data-consent-accept>Accept</button></div>
</div>
<script src="${B}/assets/app.js" defer></script>
<script src="${B}/assets/form.js" type="module"></script>
</body>
</html>`;
  const file = `dist${path}${path.endsWith('/') ? 'index.html' : ''}`;
  fs.mkdirSync(file.slice(0, file.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(file, html);
  if (path.endsWith('/')) urls.push(cfg.url + path);
}

const SHARE = `<button class="btn ghost" type="button" data-share>Share</button>`;
const card = b => `<a class="bk" href="${B}/books/${b.slug}/" title="${esc(b.title)}"><img src="${b.img}" alt="${esc(b.title)} by ${esc(b.author)}" loading="lazy" decoding="async" width="200" height="300"><span>${esc(b.title)}</span><small>${esc(b.author)}</small></a>`;
const row = (title, href, list) => `<section class="row"><div class="row-h"><h2>${esc(title)}</h2>${href ? `<a href="${href}">See all ›</a>` : ''}</div><div class="grid">${list.map(card).join('')}</div></section>`;
const slide = (b, label, url) => `<article class="pv-card"><a class="pv-media" style="--t:url('${b.img}')" href="${url}" aria-label="${esc(b.title)}"><img src="${b.img}" alt="${esc(b.title)} by ${esc(b.author)}" width="600" height="900" decoding="async"></a><div class="pv-meta"><div class="pv-txt"><p>${label}</p><h2><a href="${url}">${esc(b.title)}</a></h2><small>by ${esc(b.author)}</small></div></div></article>`;
const hp = `<p class="sg-hp"><label>Leave empty <input name="nickname" tabindex="-1" autocomplete="off"></label></p>`;
const signup = `<section class="signup"><h2>New free books in your inbox</h2><form data-lead="reader" data-ok="You are on the list. Thank you!" class="sg-form"><div class="sg-two"><input type="email" name="email" required maxlength="160" placeholder="Your email" aria-label="Your email"><button class="btn" type="submit">Sign me up</button></div>${hp}<p class="sg-msg" role="status"></p></form></section>`;
const field = (n, label, extra = '') => `<div class="sg-row"><label for="f-${n}">${label}</label><input id="f-${n}" name="${n}" ${extra}></div>`;
const leadForm = (kind, button, ok) => `<form data-lead="${kind}" data-ok="${ok}" class="sg-form">${field('title', 'Book title <b>*</b>', 'required maxlength="160"')}${field('link', 'Link to the book (Amazon, your site) <b>*</b>', 'type="url" required maxlength="300"')}<div class="sg-row"><label for="f-note">Short description</label><textarea id="f-note" name="note" rows="4" maxlength="1200"></textarea></div>${field('name', 'Your name <b>*</b>', 'required minlength="2" maxlength="100" autocomplete="name"')}${field('email', 'Your email <b>*</b>', 'type="email" required maxlength="160" autocomplete="email"')}${hp}<p><button class="btn big" type="submit">${button}</button></p><p class="sg-msg" role="status"></p></form>`;

fs.rmSync('dist', { recursive: true, force: true });
fs.cpSync('static', 'dist', { recursive: true });
fs.writeFileSync('dist/manifest.webmanifest', JSON.stringify({ name: cfg.name, short_name: 'ILoveAllBooks', start_url: `${B}/`, display: 'standalone', background_color: '#0f1720', theme_color: '#0f1720', icons: [192, 512].map(n => ({ src: `${B}/assets/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }));

const bySlug = Object.fromEntries(books.map(b => [b.slug, b]));
const heroClassics = ['pride-and-prejudice', 'dracula', 'the-adventures-of-sherlock-holmes', 'frankenstein'].map(s => bySlug[s]);
page('/', `${cfg.name} — Free eBooks and Indie Books`, 'Read free classic eBooks online and discover books by independent authors.',
  `<h1 class="sr-only">${esc(cfg.name)}: free eBooks and indie books</h1><section class="pv-top"><div class="pv-track">${[...SPONSORS.map(b => slide(b, 'Sponsored', `${B}/books/${b.slug}/`)), slide(GMW, 'Featured book', `${B}/books/${GMW.slug}/`), ...heroClassics.map(b => slide(b, 'Free classic', `${B}/books/${b.slug}/`))].join('')}</div><nav class="pv-dots" aria-label="Slides"></nav></section>`
  + Object.entries(CATS).map(([k, v]) => row(v, `${B}/c/${k}/`, books.filter(b => b.cat === k))).join('') + `<section class="text"><h2>Free eBooks and indie books</h2><p>${esc(cfg.name)} has ${books.length} free classic eBooks to read online or download as EPUB and Kindle, with no account. Independent authors can <a href="${B}/submit-book/">list their book for free</a>. Browse <a href="${B}/authors/">authors</a> or read the <a href="${B}/faq/">FAQ</a>.</p></section>` + signup, 'home',
  { jsonld: { '@type': 'WebSite', name: cfg.name, url: `${cfg.url}/`, publisher: { '@type': 'Organization', name: 'Door 404', email: cfg.email }, potentialAction: { '@type': 'SearchAction', target: `${cfg.url}/all/?q={q}`, 'query-input': 'required name=q' } } });
const bookLd = (b, extra) => ({ '@type': 'Book', name: b.title, author: { '@type': 'Person', name: b.author, url: cfg.url + authorPath(b.author) }, image: `${cfg.url}${b.img}`, url: `${cfg.url}/books/${b.slug}/`, ...extra });

page(`/books/${GMW.slug}/`, `${GMW.title} by ${GMW.author} | ${cfg.name}`, GMW.lead,
  `<article class="bk-page page"><img src="${GMW.img}" alt="${GMW.title} cover" width="600" height="900"><div><h1>${GMW.title}</h1><p>by ${authorLink(GMW.author)}</p><p>${GMW.lead}</p><div class="bk-buy"><a class="btn big" href="${GMW.url}">eBook $4.99 · Audiobook $9.99 · Bundle $11.99</a>${GMW.amazon.map(([t, h]) => `<a class="btn ghost" href="${h}" rel="noopener" target="_blank">${t}</a>`).join('')}${SHARE}</div></div></article>`, '', { img: GMW.img, jsonld: [bookLd(GMW, { description: GMW.lead }), crumbs([['Home', '/'], [GMW.title, `/books/${GMW.slug}/`]])] });

for (const b of books) {
  const g = `https://www.gutenberg.org/ebooks/${b.id}`, { about, year: y } = ABOUT.books[b.id];
  const more = books.filter(x => x.author === b.author && x !== b);
  page(`/books/${b.slug}/`, `${b.title} by ${b.author}: read free online | ${cfg.name}`, `${about} Free to read online or download as EPUB or Kindle.`.slice(0, 200),
    `<article class="bk-page page"><img src="${b.img}" alt="${esc(b.title)} cover" width="200" height="300"><div><h1>${esc(b.title)}</h1><p>by ${authorLink(b.author)} · <a href="${B}/c/${b.cat}/">${esc(CATS[b.cat])}</a> · first published ${year(y)}</p><p>${esc(about)}</p><div class="bk-buy"><a class="btn big" href="${g}.html.images" rel="noopener" target="_blank">Read online</a><a class="btn ghost" href="${g}.epub3.images">Download EPUB</a><a class="btn ghost" href="${g}.kf8.images">Kindle</a>${SHARE}</div><p>Free, no account needed. Public domain in the United States; check the law in your country. <a href="${g}" rel="noopener" target="_blank">Source: Project Gutenberg</a></p></div></article>`
    + (more.length ? row(`More by ${b.author}`, `${B}${authorPath(b.author)}`, more) : '')
    + row('More like this', `${B}/c/${b.cat}/`, books.filter(x => x.cat === b.cat && x !== b)), 'home',
    { img: b.img, jsonld: [bookLd(b, { description: about, inLanguage: 'en', isAccessibleForFree: true, ...(y > 1000 ? { datePublished: String(y) } : {}) }), crumbs([['Home', '/'], [CATS[b.cat], `/c/${b.cat}/`], [b.title, `/books/${b.slug}/`]])] });
}

// one page per author: classics, our own book and every submitted or sponsored author
const listed = [GMW, ...SPONSORS, ...books];
const names = [...new Set(listed.map(b => b.author))].sort((a, b) => a.localeCompare(b));
for (const name of names) {
  const list = listed.filter(b => b.author === name), info = ABOUT.authors[name] || { years: '', bio: '' };
  page(authorPath(name), `${name}: books | ${cfg.name}`, info.bio || `Books by ${name} on ${cfg.name}.`,
    `<div class="page"><h1>${esc(name)}</h1>${info.years ? `<p class="muted">${info.years}</p>` : ''}${info.bio ? `<p>${esc(info.bio)}</p>` : ''}<div class="grid">${list.map(card).join('')}</div><p>${SHARE}${list.some(b => !ABOUT.books[b.id]) ? ` <a href="${B}/badge/">Get the badge for your website</a>` : ''}</p></div>`, '',
    { img: list[0].img, jsonld: [{ '@type': 'ProfilePage', mainEntity: { '@type': 'Person', name, ...(info.bio ? { description: info.bio } : {}), url: cfg.url + authorPath(name) } }, crumbs([['Home', '/'], ['Authors', '/authors/'], [name, authorPath(name)]])] });
}
page('/authors/', `Authors | ${cfg.name}`, 'All authors on I Love All Books, from Jane Austen to new independent writers.',
  `<article class="text page"><h1>Authors</h1><ul>${names.map(n => `<li>${authorLink(n)}</li>`).join('')}</ul></article>`);

for (const [k, v] of Object.entries(CATS)) { const list = books.filter(b => b.cat === k);
  page(`/c/${k}/`, `Free ${v} eBooks: read online or download | ${cfg.name}`, `${INTRO[k]} ${list.length} free eBooks to read online or download.`, `<div class="page"><h1>${esc(v)}</h1><p>${INTRO[k]}</p><div class="grid">${list.map(card).join('')}</div></div>`, '', { jsonld: [itemList(list), crumbs([['Home', '/'], [v, `/c/${k}/`]])] }); }

// the header search reads this list; /all/ shows the same books
fs.writeFileSync('dist/search.json', JSON.stringify(listed.map(b => [b.slug, b.title, b.img, b.author])));
page('/all/', `All books | ${cfg.name}`, `All ${listed.length} books on ${cfg.name}.`, `<div class="page"><h1>All books</h1><div class="grid">${listed.map(card).join('')}</div><p id="none" hidden>No book matches your search. <a href="${B}/submit-book/">Submit a book</a>.</p></div><script>(function(){var q=(new URLSearchParams(location.search).get('q')||'').trim();if(!q)return;document.querySelector('.top .search input').value=q;var w=q.toLowerCase().split(/\\s+/),n=0;document.querySelectorAll('.page .bk').forEach(function(c){var t=c.querySelector('img').alt.toLowerCase(),hit=w.every(function(x){return t.indexOf(x)>-1});c.style.display=hit?'':'none';n+=hit});document.getElementById('none').hidden=n>0})()</script>`);

page('/submit-book/', `Submit your book | ${cfg.name}`, 'Independent authors: send us your eBook for a free listing.', `<article class="text page"><h1>Submit your book</h1><p>Listing is free. We check every book before it goes on the site and reply by email. Every listed author gets an author page with all of their books.</p>${leadForm('author', 'Submit my book', 'Thank you! We will reply by email.')}</article>`);
// /featured/ works like the same page on I Love Web Games: pick a package, pick your listed book, pay with one button.
const freeSlots = Math.max(0, FEAT.maxActive - SPONSORS.length);
const INDIE = [GMW, ...SPONSORS].map(b => ({ slug: b.slug || slug(b.title), title: b.title, author: b.author, img: b.img }));
const PKGS = FEAT.packages.map(k => ({ ...k, now: PROMO ? k.promoPrice : k.price, pay: PROMO ? k.promoLink : k.link,
  items: [`A large slide with your cover in the top banner for ${k.days} days`, 'Labelled Sponsored and shown first', 'Your own book page with your buy links'] }));
const json = o => JSON.stringify(o).replace(/</g, '\\u003c');
const pkgCards = PKGS.map((k, i) => `<label class="ft-pkg"><input type="radio" name="ft-pkg" value="${k.id}"${i === 0 ? ' checked' : ''}><span class="ft-pkg-in"><b class="ft-pkg-n">${k.name}</b><span class="ft-pkg-p">${PROMO ? `<s>${k.price}</s> ` : ''}<strong>${k.now}</strong> <small>/ ${k.days} days</small></span><ul>${k.items.map(t => `<li>${t}</li>`).join('')}</ul></span></label>`).join('');
const buy = `<div class="ft-buy" id="ft-buy">
<p class="ft-step"><strong>1. Pick a package</strong></p>
<div class="ft-pkgs">${pkgCards}</div>
<p class="ft-step"><strong>2. Pick your book</strong></p>
<div class="ft-combo"><input id="ft-find" type="search" placeholder="Type your book or name, or pick from the list" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="ft-list" aria-label="Find your book">
<ul class="ft-list" id="ft-list" role="listbox" hidden>${INDIE.map(b => `<li role="option" data-v="${b.slug}" data-n="${esc(b.title)}" data-s="${esc((b.title + ' ' + b.author).toLowerCase())}"><img src="${b.img}" alt="" width="48" height="36" loading="lazy" decoding="async"><span><b>${esc(b.title)}</b><small>${esc(b.author)}</small></span></li>`).join('')}<li class="ft-none" hidden>No listed book matches. Not listed? <a href="${B}/submit-book/">Submit it for free first</a>.</li></ul></div>
<button class="btn big" id="ft-pay" type="button">Pay with PayPal or card</button>
<p class="muted small" id="ft-msg">One-time payment, no subscription. Secure checkout by PayPal, card accepted without an account.</p>
</div>
<script>
(function(){
  var P=${json(Object.fromEntries(PKGS.map(k => [k.id, { n: k.name, p: k.now, l: k.pay }])))}, mail=${json(cfg.email)};
  var box=document.getElementById('ft-buy'), msg=document.getElementById('ft-msg'), pay=document.getElementById('ft-pay'), find=document.getElementById('ft-find'), list=document.getElementById('ft-list');
  var items=[].slice.call(list.querySelectorAll('li[data-v]')), none=list.querySelector('.ft-none'), msg0=msg.textContent, chosen=null, act=-1;
  function pk(){ return P[box.querySelector('input[name=ft-pkg]:checked').value]; }
  function label(){ pay.textContent='Pay '+pk().p+' with PayPal or card'; }
  box.addEventListener('change', label); label();
  function vis(){ return items.filter(function(li){ return !li.hidden; }); }
  function open(o){ list.hidden=!o; find.setAttribute('aria-expanded', o?'true':'false'); }
  function filt(){ var q=chosen?'':find.value.trim().toLowerCase(); items.forEach(function(li){ li.hidden=!!q && li.dataset.s.indexOf(q)<0; li.classList.remove('on'); }); none.hidden=vis().length>0; act=-1; open(true); }
  function pick(li){ chosen=li.dataset.n; find.value=chosen; open(false); msg.textContent=msg0; }
  find.addEventListener('focus', filt);
  find.addEventListener('input', function(){ chosen=null; filt(); });
  find.addEventListener('keydown', function(e){
    var v=vis();
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); if(list.hidden) filt(); v=vis(); if(!v.length) return; if(v[act]) v[act].classList.remove('on'); act=(act+(e.key==='ArrowDown'?1:-1)+v.length)%v.length; v[act].classList.add('on'); v[act].scrollIntoView({block:'nearest'}); }
    else if(e.key==='Enter'){ if(!list.hidden&&v.length){ e.preventDefault(); pick(v[act>=0?act:0]); } }
    else if(e.key==='Escape') open(false);
  });
  list.addEventListener('mousedown', function(e){ var li=e.target.closest('li[data-v]'); if(li){ e.preventDefault(); pick(li); } });
  document.addEventListener('click', function(e){ if(!e.target.closest('.ft-combo')) open(false); });
  pay.addEventListener('click', function(){
    if(!chosen){ msg.textContent='Choose your book first. Not listed? Submit it for free first.'; return; }
    var k=pk();
    if(window.gtag) window.gtag('event','begin_checkout',{link:k.l});
    window.open(k.l,'_blank','noopener');
    msg.innerHTML='PayPal opened in a new tab. After paying, reply to the PayPal receipt or <a href="mailto:'+mail+'?subject='+encodeURIComponent(k.n+': '+chosen)+'">email us</a> with <strong></strong> so we know which book it is.';
    msg.querySelector('strong').textContent=chosen;
  });
})();
</script>`;
const tile = (ico, title, text) => `<div class="dev-tile" data-ico="${ico}"><b>${title}</b><span>${text}</span></div>`;
const askQ = [
  ['Do I need a PayPal account?', 'No. The PayPal page also takes a debit or credit card without an account.'],
  ['How do you know which book I paid for?', `Reply to the PayPal receipt or email ${cfg.email} with the title.`],
  ['Can I pick the start date?', 'Yes. Write the date in your email. Without a date, the place starts within 24 hours of payment.'],
  ['What about refunds?', 'Each package is a one-time payment. If we cannot run your place, you get a full refund, and you can ask for a refund within 14 days of purchase.']];
page('/featured/', `Feature your book | ${cfg.name}`, 'Put your book at the top of our home page.', `<article class="text page"><h1>Feature your book</h1>
<p>Already listed on ${esc(cfg.name)}? Put your book in the large banner at the top of our home page.</p>
${PROMO ? `<p class="ft-promo"><strong>${PROMO.label}:</strong> lower prices until 6 January 2027. The price on the button already includes it.</p>` : ''}
<p class="ft-slots">${freeSlots ? `<strong>${freeSlots} of ${FEAT.maxActive}</strong> places free right now. Your place starts within 24 hours, or on the date you pick.` : 'All places are taken. New buyers start as soon as a place frees up, in the order they paid.'}</p>
${buy}
<h2>How your place looks</h2>
<div class="ft-look"><section class="pv-top"><div class="pv-track">${slide(SPONSORS[0] || GMW, SPONSORS[0] ? 'Sponsored' : 'Example', `${B}/books/${SPONSORS[0] ? SPONSORS[0].slug : GMW.slug}/`)}</div><nav class="pv-dots" aria-label="Slides"></nav></section></div>
<h2>What every package includes</h2>
<div class="dev-hub sg-get">${tile('\u{1F3E0}', 'The top of our home page', `7 days, or 30 with Month, in the banner, labelled Sponsored. At most ${FEAT.maxActive} paid books share it.`)}${tile('\u{1F5BC}', 'Your book, front and center', 'Cover, title and your buy links that lead to your own store.')}${tile('\u{23F1}', 'Live within 24 hours', 'Or on the date you pick.')}${tile('\u{1F381}', 'The free listing stays free', 'Your author page and listing stay, paid or not.')}</div>
<h2>Who can buy</h2>
<ul class="dev-nots dev-yes"><li>Authors of books already listed on ${esc(cfg.name)}</li><li>Listing is free and checked first</li><li>Not listed yet? <a href="${B}/submit-book/">Submit your book</a></li></ul>
<h2>What money does not buy</h2>
<ul class="dev-nots"><li>A better place in the free book lists</li><li>A promised number of views or sales</li><li>Any badge or award</li></ul>
<h2>Questions</h2>
<div class="faq-list">${askQ.map(([q, a]) => `<details class="faq-item"><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
<p class="muted small">Details: <a href="${B}/refund-policy/">Refund policy</a> and <a href="${B}/terms/">Terms</a>.</p>
<div class="dev-end"><p>Pick a package and your book. It takes a minute.</p><a class="btn" href="#ft-buy">Choose a package</a></div></article>`);
for (const b of SPONSORS) page(`/books/${b.slug}/`, `${b.title} by ${b.author} | ${cfg.name}`, b.lead,
  `<article class="bk-page page"><img src="${b.img}" alt="${esc(b.title)} cover" width="600" height="900"><div><p>Sponsored</p><h1>${esc(b.title)}</h1><p>by ${authorLink(b.author)}</p><p>${esc(b.lead)}</p><div class="bk-buy">${b.buy.map(([t, h]) => `<a class="btn ghost" href="${h}" rel="sponsored noopener" target="_blank">${esc(t)}</a>`).join('')}</div></div></article>`);
const mail = `<a href="mailto:${cfg.email}">${cfg.email}</a>`;
const textPage = (path, title, desc, html) => page(path, `${title} | ${cfg.name}`, desc, `<article class="text page"><h1>${title}</h1>${html}</article>`);
textPage('/about/', 'About', `About ${cfg.name}.`, `<p>${esc(cfg.name)} is a place to read free classic books and to discover books by independent authors. It is made by Door 404 from Novi Sad, Serbia, the publisher of God, Man, and Woman.</p>
<h2>Readers</h2><p>The classics are free. You read them online or download them as EPUB or Kindle files from Project Gutenberg. No account is needed.</p>
<h2>Authors</h2><p><a href="${B}/submit-book/">Submitting your book</a> is free. We check every book before it goes on the site. You keep all rights, and your buy buttons lead to your own store.</p>`);
const FAQ = [
  ['Are the books really free?', `Yes. The classics on ${cfg.name} are free to read and download, with no account and no payment.`],
  ['Is it legal to download them?', 'The classics are public domain in the United States and come from Project Gutenberg. Copyright rules differ between countries, so check the law where you live.'],
  ['Which formats can I download?', 'You can read in the browser, or download EPUB (most readers and phones) or a Kindle file.'],
  ['How do I read an EPUB on my phone?', 'On iPhone and iPad open the file with Apple Books. On Android use Google Play Books or another EPUB reader.'],
  ['I wrote a book. How do I get it listed?', 'Send it through the Submit your book form. Listing is free, we check every book, and you keep all rights. Buy buttons lead to your own store.'],
  ['What does a paid place give me?', 'A slide with your cover at the top of the home page, labelled Sponsored, and a page with your buy links, for 7 or 30 days. We do not promise views or sales.'],
  ['Who runs the site?', 'Door 404 from Novi Sad, Serbia, the publisher of God, Man, and Woman.']];
page('/faq/', `FAQ | ${cfg.name}`, 'Questions about free eBooks, formats and listing your book.', `<article class="text page"><h1>Questions and answers</h1>${FAQ.map(([q, a]) => `<h2>${q}</h2><p>${a}</p>`).join('')}</article>`, '',
  { jsonld: { '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) } });
const BADGE = `<a href="${cfg.url}/" target="_blank" rel="noopener"><img src="${cfg.url}/assets/featured-badge.svg" alt="Featured on ${cfg.name}" width="230" height="56"></a>`;
textPage('/badge/', 'Badge for authors', 'A free badge for authors whose book is listed on I Love All Books.', `<p>Is your book listed here? Put this badge on your website. Readers who click it find free books and yours among them.</p>
<p class="bdg-prev"><img src="${B}/assets/featured-badge.svg" alt="Featured on ${esc(cfg.name)}" width="230" height="56"></p>
<pre class="bdg-code"><code>${esc(BADGE)}</code></pre>
<p><button class="btn" type="button" data-copy>Copy code</button></p>
<p>To send visitors straight to your author page, replace the address in <b>href</b> with the address of that page. Not listed yet? <a href="${B}/submit-book/">Submit your book for free</a>.</p>`);
textPage('/contact/', 'Contact', `Contact ${cfg.name}.`, `<p>Email us at ${mail}. We answer questions from readers and authors, corrections and removal requests.</p>`);
textPage('/privacy/', 'Privacy Policy', 'What we store and why.', `<p class="muted">Last updated: 30 December 2026</p>
<p>${esc(cfg.name)} is run by Door 404, Novi Sad, Serbia. Contact: ${mail}.</p>
<h2>What we store</h2><p>Only what you send through our forms: your email, your name and the book details, plus the page you came from. We use it to reply to you, to list your book, or to send news about free books if you signed up.</p>
<h2>Where it is kept</h2><p>Form data is stored with Supabase, our database provider. The site is hosted on GitHub Pages, which records technical data such as IP addresses in its server logs. We do not sell your data.</p>
<h2>Cookies</h2><p>We use Google Analytics to count visits. It sets cookies; in the EEA, the UK and Switzerland they stay off until you accept them, and you can change your choice with “Cookie settings” at the bottom of any page. We also use Ahrefs Web Analytics, which works without cookies. We use no advertising cookies. Your light or dark theme choice and your cookie choice are saved in your browser.</p>
<h2>Your rights</h2><p>Write to ${mail} to see, correct or delete your data, or to leave the email list.</p>`);
textPage('/terms/', 'Terms of Use', 'Terms of use.', `<p class="muted">Last updated: 30 December 2026</p>
<h2>1. The service</h2><p>${esc(cfg.name)} lists free public domain books and books by independent authors. Free classics are hosted by Project Gutenberg and are public domain in the United States; check the law in your country. Books of independent authors are sold by their own stores, under those stores' terms.</p>
<h2>2. Submitting a book</h2><p>Submit only a book you wrote or have the right to promote. You allow us to show its title, cover, description and buy links on the site. We may decline or remove any listing. To remove your book, write to ${mail}.</p>
<h2>3. No warranty</h2><p>The site is provided as is. To the extent permitted by law, we are not liable for damages arising from its use or from links to other sites.</p>
<h2>4. Paid places</h2><p>Authors can buy a place for their book: a slide with its cover in the banner at the top of the home page, labelled Sponsored, and a book page with buy links, for the number of days in the chosen package. It is a one-time payment through PayPal. The place starts within 24 hours after we have your payment and book details. We may decline a book; you then get a full refund. We do not promise views or sales. Prices can change; you pay the price shown when you buy.</p>
<h2>5. Contact</h2><p>${mail}</p>`);
textPage('/refund-policy/', 'Refund Policy', 'Refunds for paid places.', `<p class="muted">Last updated: 30 December 2026</p>
<p>If we cannot run your paid place, you get a full refund. You can also ask for a refund within 14 days of purchase. Write to ${mail} with the email address you paid with, or reply to your PayPal receipt. Refunds go back to the original payment method through PayPal.</p>`);
page('/404.html', `Page not found | ${cfg.name}`, 'Page not found.', `<div class="page"><h1>Page not found</h1><p><a href="${B}/">Back to the home page</a></p></div>`);

fs.writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${u}</loc></url>`).join('')}</urlset>`);
// llms.txt: a plain summary for AI assistants and AI search (llmstxt.org)
fs.writeFileSync('dist/llms.txt', `# ${cfg.name}

> Free classic eBooks to read online or download (EPUB, Kindle) and a free listing for independent authors. Run by Door 404, Novi Sad, Serbia. Contact: ${cfg.email}

Classics are public domain in the United States and are served from Project Gutenberg. No account is needed.

## Pages
- [All books](${cfg.url}/all/)
- [Authors](${cfg.url}/authors/)
- [FAQ](${cfg.url}/faq/)
- [Submit your book (free)](${cfg.url}/submit-book/)
- [Feature your book (paid, labelled Sponsored)](${cfg.url}/featured/)

## Featured book
- [${GMW.title} by ${GMW.author}](${cfg.url}/books/${GMW.slug}/): ${GMW.lead}
${Object.entries(CATS).map(([k, v]) => `\n## ${v}\n` + books.filter(b => b.cat === k).map(b => `- [${b.title} by ${b.author}](${cfg.url}/books/${b.slug}/): ${ABOUT.books[b.id].about}`).join('\n')).join('\n')}
`);
fs.writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${cfg.url}/sitemap.xml\n`);
console.log(`built ${books.length + 1} books, ${urls.length} pages`);
