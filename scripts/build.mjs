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
const ld = o => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...o }).replace(/</g, '\\u003c')}</script>`;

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
  <nav class="drawer-nav">${links}<a href="${B}/all/">All books</a><a href="${B}/submit-book/">Submit your book</a><a href="${B}/about/">About</a><a href="${B}/contact/">Contact</a></nav>
</aside>
<div class="wrap"><main id="main">${body}</main></div>
<footer class="foot">
  <p><a href="${B}/all/">All books</a> · <a href="${B}/submit-book/">Submit your book</a> · <a href="${B}/featured/">Feature your book</a> · <a href="${B}/about/">About</a> · <a href="${B}/contact/">Contact</a> · <a href="${B}/privacy/">Privacy</a> · <a href="${B}/terms/">Terms</a> · <a href="${B}/refund-policy/">Refunds</a> · <a href="#" data-consent-open>Cookie settings</a> · <a href="https://ilovewebgames.com" target="_blank" rel="noopener">Free web games: I Love Web Games</a></p>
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
  + Object.entries(CATS).map(([k, v]) => row(v, `${B}/c/${k}/`, books.filter(b => b.cat === k))).join('') + signup, 'home',
  { jsonld: { '@type': 'WebSite', name: cfg.name, url: `${cfg.url}/`, publisher: { '@type': 'Organization', name: 'Door 404', email: cfg.email }, potentialAction: { '@type': 'SearchAction', target: `${cfg.url}/all/?q={q}`, 'query-input': 'required name=q' } } });
const bookLd = (b, extra) => ({ '@type': 'Book', name: b.title, author: { '@type': 'Person', name: b.author }, image: `${cfg.url}${b.img}`, url: `${cfg.url}/books/${b.slug}/`, ...extra });

page(`/books/${GMW.slug}/`, `${GMW.title} by ${GMW.author} | ${cfg.name}`, GMW.lead,
  `<article class="bk-page page"><img src="${GMW.img}" alt="${GMW.title} cover" width="600" height="900"><div><h1>${GMW.title}</h1><p>by ${GMW.author}</p><p>${GMW.lead}</p><div class="bk-buy"><a class="btn big" href="${GMW.url}">eBook $4.99 · Audiobook $9.99 · Bundle $11.99</a>${GMW.amazon.map(([t, h]) => `<a class="btn ghost" href="${h}" rel="noopener" target="_blank">${t}</a>`).join('')}</div></div></article>`, '', { img: GMW.img, jsonld: bookLd(GMW) });

for (const b of books) {
  const g = `https://www.gutenberg.org/ebooks/${b.id}`;
  page(`/books/${b.slug}/`, `${b.title} by ${b.author} — free eBook | ${cfg.name}`, `Read ${b.title} by ${b.author} free online, or download it as EPUB or Kindle.`,
    `<article class="bk-page page"><img src="${b.img}" alt="${esc(b.title)} cover" width="200" height="300"><div><h1>${esc(b.title)}</h1><p>by ${esc(b.author)} · <a href="${B}/c/${b.cat}/">${esc(CATS[b.cat])}</a></p><p>A free public domain eBook. Read it in your browser or download it to your reader.</p><div class="bk-buy"><a class="btn big" href="${g}.html.images" rel="noopener" target="_blank">Read online</a><a class="btn ghost" href="${g}.epub3.images">Download EPUB</a><a class="btn ghost" href="${g}.kf8.images">Kindle</a></div><p><a href="${g}" rel="noopener" target="_blank">Source: Project Gutenberg</a></p></div></article>` + row('More like this', `${B}/c/${b.cat}/`, books.filter(x => x.cat === b.cat && x !== b)), 'home', { img: b.img, jsonld: bookLd(b, { isAccessibleForFree: true }) });
}

for (const [k, v] of Object.entries(CATS)) page(`/c/${k}/`, `Free ${v} eBooks | ${cfg.name}`, `Free ${v.toLowerCase()} eBooks to read online or download.`, `<div class="page"><h1>${esc(v)}</h1><div class="grid">${books.filter(b => b.cat === k).map(card).join('')}</div></div>`);

page('/all/', `All free eBooks | ${cfg.name}`, `All ${books.length} free eBooks on ${cfg.name}.`, `<div class="page"><h1>All books</h1><div class="grid">${books.map(card).join('')}</div><p id="none" hidden>No book matches your search.</p></div><script>(function(){var q=(new URLSearchParams(location.search).get('q')||'').trim().toLowerCase();if(!q)return;var n=0;document.querySelectorAll('.page .bk').forEach(function(c){var hit=c.querySelector('img').alt.toLowerCase().indexOf(q)>-1;c.style.display=hit?'':'none';n+=hit});document.getElementById('none').hidden=n>0})()</script>`);

page('/submit-book/', `Submit your book | ${cfg.name}`, 'Independent authors: send us your eBook for a free listing.', `<article class="text page"><h1>Submit your book</h1><p>Listing is free. We check every book before it goes on the site and reply by email.</p>${leadForm('author', 'Submit my book', 'Thank you! We will reply by email.')}</article>`);
const full = SPONSORS.length >= FEAT.maxActive;
const pkgs = FEAT.packages.map(k => `<div class="pkg"><h2>${k.name}</h2><p class="pkg-p">${PROMO ? `<s>${k.price}</s> <strong>${k.promoPrice}</strong>` : `<strong>${k.price}</strong>`} <small>/ ${k.days} days</small></p><ul><li>A large slide with your cover in the top banner for ${k.days} days, shown first and labelled Sponsored</li><li>Your own book page with your buy links</li><li>One payment, no subscription</li></ul>${full ? '<p>All places are taken right now.</p>' : `<a class="btn big" href="${PROMO ? k.promoLink : k.link}" rel="noopener" target="_blank">Pay with PayPal or card</a>`}</div>`).join('');
page('/featured/', `Feature your book | ${cfg.name}`, 'Put your book at the top of our home page.', `<article class="text page"><h1>Feature your book</h1>${PROMO ? `<p><strong>${PROMO.label}:</strong> lower prices until 6 January 2027.</p>` : ''}<p>${FEAT.maxActive - SPONSORS.length} of ${FEAT.maxActive} places are free. We are a new site, so we do not promise a number of views or sales.</p><div class="pkgs">${pkgs}</div><p>See <a href="${B}/refund-policy/">refunds</a> and <a href="${B}/terms/">terms</a>.</p><h2 id="details">After you pay, send us your book</h2>${leadForm('featured', 'Send my book', 'Thank you! We will reply by email.')}</article>`);
for (const b of SPONSORS) page(`/books/${b.slug}/`, `${b.title} by ${b.author} | ${cfg.name}`, b.lead,
  `<article class="bk-page page"><img src="${b.img}" alt="${esc(b.title)} cover" width="600" height="900"><div><p>Sponsored</p><h1>${esc(b.title)}</h1><p>by ${esc(b.author)}</p><p>${esc(b.lead)}</p><div class="bk-buy">${b.buy.map(([t, h]) => `<a class="btn ghost" href="${h}" rel="sponsored noopener" target="_blank">${esc(t)}</a>`).join('')}</div></div></article>`);
const mail = `<a href="mailto:${cfg.email}">${cfg.email}</a>`;
const textPage = (path, title, desc, html) => page(path, `${title} | ${cfg.name}`, desc, `<article class="text page"><h1>${title}</h1>${html}</article>`);
textPage('/about/', 'About', `About ${cfg.name}.`, `<p>${esc(cfg.name)} is a place to read free classic books and to discover books by independent authors. It is made by Door 404 from Novi Sad, Serbia, the publisher of God, Man, and Woman.</p>
<h2>Readers</h2><p>The classics are free. You read them online or download them as EPUB or Kindle files from Project Gutenberg. No account is needed.</p>
<h2>Authors</h2><p><a href="${B}/submit-book/">Submitting your book</a> is free. We check every book before it goes on the site. You keep all rights, and your buy buttons lead to your own store.</p>`);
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
fs.writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${cfg.url}/sitemap.xml\n`);
console.log(`built ${books.length + 1} books, ${urls.length} pages`);
