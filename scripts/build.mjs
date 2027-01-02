// Static site generator, same layout as I Love Web Games. No dependencies.  node scripts/build.mjs -> dist/
import fs from 'node:fs';
import { readable, textFile } from './texts.mjs';
import { translate } from './i18n.mjs';

const V = Date.now().toString(36); // cache buster, so visitors never see an old design
const cfg = JSON.parse(fs.readFileSync('site.config.json', 'utf8'));
const B = cfg.base;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const CATS = { classics: 'Classics', mystery: 'Mystery', adventure: 'Adventure', horror: 'Horror', children: "Children's Books", ideas: 'Faith & Philosophy' };
const books = fs.readFileSync('data/books.txt', 'utf8').trim().split('\n').map(line => {
  const [cat, id, title, author, added = ''] = line.split('|');
  if (!CATS[cat]) throw new Error('unknown category: ' + line);
  return { cat, id, title, author, added, slug: slug(title), img: `${B}/assets/covers/${id}.jpg`, hd: fs.existsSync(`static/assets/covers/hd/${id}.jpg`) ? `${B}/assets/covers/hd/${id}.jpg` : '' };
});
const GMW = { slug: 'god-man-and-woman', site: 'https://godmanandwoman.com', title: 'God, Man, and Woman', author: 'Mark Faithborne', img: `${B}/assets/covers/god-man-and-woman.jpg`, light: true, art: `${B}/assets/covers/god-man-and-woman-light-wide.jpg`, cardArt: `${B}/assets/covers/god-man-and-woman-light-card.jpg`,
  lead: 'A practical Christian guide to dating, marriage, masculinity, femininity, family and faith, rooted in Scripture.',
  amazon: [['Paperback on Amazon', 'https://www.amazon.com/GOD-MAN-WOMAN-Christian-Relationships/dp/8690873414/'], ['Hardcover on Amazon', 'https://www.amazon.com/GOD-MAN-WOMAN-Christian-Relationships/dp/8690873422/']] };

// header logo: the owl on a shield, as on I Love Web Games (favicon.svg holds the head only)
const LOGO = `<img src="${B}/assets/logo-full.webp?v=2" width="263" height="240" alt="I Love All Books">`;
const ic = n => `<i class="ic ic-${n}" aria-hidden="true"></i>`;
// Games/books for sale (Marko 1.1.2027): price per slug in data/shop.json. The buyer pays our PayPal,
// we email the download within 24 hours, the maker gets 80% of what is left after PayPal's fee.
const SHOP = JSON.parse(fs.readFileSync('data/shop.json', 'utf8'));
// A developer's discount: items.<slug>.sale = { "price": 2.99, "until": "2027-01-15" } (the last day counts; the daily build ends it).
const deal = slug => { const it = SHOP.items[slug], s = it.sale; if (s && !(s.price >= 1 && s.price < it.price && /^\d{4}-\d\d-\d\d$/.test(s.until))) throw new Error('shop.json: bad sale for ' + slug);
  const on = s && s.until >= new Date().toISOString().slice(0, 10); return { now: on ? s.price : it.price, was: on ? it.price : null, until: on ? s.until : null }; };
const priceHtml = slug => { const d = deal(slug); return `${d.was ? `<s>$${d.was.toFixed(2)}</s> ` : ''}$${d.now.toFixed(2)}`; };
const saleUntil = slug => { const d = deal(slug); return d.until ? `Discount until ${new Date(d.until + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}. ` : ''; };
const buyLink = (slug, title) => `https://www.paypal.com/cgi-bin/webscr?cmd=_xclick&business=contact%40ilovewebgames.com&item_name=${encodeURIComponent(`${title} [${slug}]`)}&amount=${deal(slug).now.toFixed(2)}&currency_code=USD&no_shipping=1`;
const NAV = [['/new/', 'New'], ['/top-10/', 'Top 10'], ['/indie-spotlight/', 'Indie Spotlight'], ['/categories/', 'Categories'], ['/featured/', 'Promote'], ['/shop/', 'Shop'], ['/sell/', 'Sell your book']];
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
const NOTES = JSON.parse(fs.readFileSync('data/notes.json', 'utf8'));
const FEAT = JSON.parse(fs.readFileSync('data/featured.json', 'utf8'));
const TODAY = new Date().toISOString().slice(0, 10);
const PROMO = FEAT.promo && FEAT.promo.until >= TODAY ? FEAT.promo : null;
// Paid places running today. Each entry: slug, title, author, cover (file in static/assets/covers), lead, buy [[label, url]], from, until.
// Top spot books run first, as on I Love Web Games.
const SPONSORS = FEAT.active.filter(x => x.from <= TODAY && x.until >= TODAY).sort((a, b) => (b.package === 'top') - (a.package === 'top')).map(x => {
  if (!FEAT.packages.some(k => k.id === x.package)) throw new Error(`unknown package for ${x.title}: ${x.package}`);
  const art = x.cover.replace(/\.\w+$/, '-wide.jpg');
  if (!fs.existsSync(`static/assets/covers/${art}`)) throw new Error(`no banner art for ${x.title}, run scripts/make-art.py on ${x.cover}`);
  return { ...x, img: `${B}/assets/covers/${x.cover}`, art: `${B}/assets/covers/${art}` };
});

// Google Analytics with Consent Mode (denied by default in EEA/UK/CH), loaded after first interaction or when idle.
const EU = "['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH']";
const ANALYTICS = `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',region:${EU}});try{var c=JSON.parse(localStorage.getItem('consent')||'null');if(c&&c.v==='all')gtag('consent','update',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted',analytics_storage:'granted'})}catch(e){}gtag('js',new Date());gtag('config','${cfg.ga4}');</script>
<script>(function(){var d=document,w=window,done=0;function go(){if(done)return;done=1;var s=d.createElement('script');s.async=1;s.src='https://www.googletagmanager.com/gtag/js?id=${cfg.ga4}';d.head.appendChild(s)}
['pointerdown','keydown','touchstart','wheel','scroll'].forEach(function(e){w.addEventListener(e,go,{once:true,passive:true})});
w.addEventListener('pagehide',go,{once:true});
function after(){('requestIdleCallback'in w)?w.requestIdleCallback(go,{timeout:1500}):setTimeout(go,600)}
if(d.readyState==='complete')after();else w.addEventListener('load',function(){setTimeout(after,600)},{once:true});})();</script>
<script src="https://analytics.ahrefs.com/analytics.js" data-key="${esc(cfg.ahrefsAnalytics)}" async></script>`;
// Adsterra display + native banners only, same as I Love Web Games: never popunder, social bar, smartlink or redirects.
// app.js fills the slots. No ads on children's books, on Marko's own or paid books, or inside the reader.
const adSlot = kind => `<div class="ad ad-${kind}" data-ad="${kind}"></div>`;
const ld = o => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...(Array.isArray(o) ? { '@graph': o } : o) }).replace(/</g, '\\u003c')}</script>`;

// every blue hero with room carries fanned covers that pop up on hover (Marko 31.12.2026)
const heroFans = (body, key) => {
  let n = [...key].reduce((a, c) => a + c.charCodeAt(0), 0);
  return body.replace(/<(header|section) class="(dev-hero[^"]*)"([^>]*)>([\s\S]*?)<\/\1>/g, (m, tag, cls, attrs, inner) => {
    if (cls.includes('home-hero')) return m;
    if (inner.includes('hx-fan')) return `<${tag} class="${cls}"${attrs}>${inner}</${tag}>`;
    // paid books (and our own, which takes turns too) take the fan (Marko 1.1.2027)
    const paid = SPONSORS.filter(b => b.img).slice(0, 4);
    if (paid.length) {
      const list = [...paid, ...(paid.some(b => b.slug === GMW.slug) ? [] : [GMW])];
      const slots = [2, 1, 3, 0, 4].slice(0, list.length), order = [];
      list.forEach((b, i) => { order[slots[i]] = b; });
      const imgs = order.filter(Boolean).map(b => `<img data-sp="${b.package === 'top' ? 'top' : 'on'}" data-href="${B}/books/${b.slug}/" src="${b.img}" alt="${esc(b.title)}" title="${esc(b.title)}" loading="lazy" decoding="async">`).join('');
      return `<${tag} class="${cls}"${attrs}>${inner}<div class="hx-fan paid">${imgs}<small class="hx-spon">Sponsored</small></div>${ROTATE}</${tag}>`;
    }
    const pool = books.filter(b => b.img && b.slug !== GMW.slug);
    const pick = [0, 1, 2, 3].map(i => pool[(n + i * 7) % pool.length]); n += 29;
    const fan = [...pick.slice(0, 2), GMW, ...pick.slice(2)].map(b => `<img src="${b.img}" alt="" loading="lazy" decoding="async">`).join('');
    return `<${tag} class="${cls}"${attrs}>${inner}<div class="hx-fan" aria-hidden="true">${fan}</div></${tag}>`;
  });
};
function page(path, title, desc, body, bodyClass = '', { img = `${B}/assets/og-v8.jpg`, jsonld } = {}) {
  body = heroFans(body, path);
  const lead = adSlot('lead');   // the leaderboard always opens the page (Marko 31.12.2026)
  if (body.includes(lead)) body = lead + body.replace(lead, '');
  const links = NAV.map(([h, t]) => `<a class="${[h === '/featured/' && 'tn-hot', h === path && h !== '/' && 'on'].filter(Boolean).join(' ')}" href="${B}${h}">${esc(t)}</a>`).join('');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<script>try{if(localStorage.getItem('theme')!=='dark')document.documentElement.dataset.theme='light'}catch(e){}</script>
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
<meta name="twitter:site" content="@ILoveAllBooks_">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${cfg.url}${img}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<link rel="canonical" href="${cfg.url}${path}">
<link rel="stylesheet" href="${B}/assets/style.css?v=${V}">
<link rel="stylesheet" href="${B}/assets/books.css?v=${V}"><link rel="stylesheet" href="${B}/assets/hero.css?v=${V}">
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
  <a class="sg-btn" title="Submit your book" href="${B}/submit-book/"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg><span>Submit</span></a>
  <button class="burger" type="button" data-menu aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button></div>
</header>
<div class="drawer-bg" data-menu-close hidden></div>
<aside class="drawer" aria-label="Menu" hidden>
  <div class="drawer-top"><b>Menu</b><button class="icon" type="button" data-menu-close aria-label="Close">&#10005;</button></div>
  <nav class="drawer-nav">${links}<a href="${B}/all/">All books</a><a href="${B}/authors/">Authors</a><a href="${B}/news/">News &amp; Updates</a><a href="${B}/guides/">Guides</a><a href="${B}/faq/">FAQ</a><a href="${B}/submit-book/">Submit your book</a><a href="${B}/about/">About</a><a href="${B}/contact/">Contact</a></nav>
</aside>
<div class="wrap"><main id="main">${body}</main></div>
${Object.keys(SHOP.items).length ? '<i hidden data-prices="https://pxjlcbjwdalctlyeljql.supabase.co/rest/v1/rpc/public_prices" data-key="sb_publishable_bl8XkH55cD8R7M0cdpe6Xw_5osxFI1k"></i>' : ''}
<footer class="foot">
  <p><strong>${esc(cfg.name)}</strong> — Free classics and books by independent authors. Read online, no sign-up.</p>
  <div class="foot-cols"><div><b>Read</b><a href="${B}/all/">All books</a><a href="${B}/authors/">Authors</a><a href="${B}/news/">News</a><a href="${B}/guides/">Guides</a></div><div><b>For authors</b><a href="${B}/submit-book/">Submit your book</a><a href="${B}/sell/">Sell your book</a><a href="${B}/badge/">Badge for authors</a><a href="${B}/featured/">Feature your book</a></div><div><b>About</b><a href="${B}/about/">About</a><a href="${B}/contact/">Contact</a><a href="${B}/faq/">FAQ</a><a href="https://ilovewebgames.com" target="_blank" rel="noopener">Free web games: I Love Web Games</a></div><div><b>Legal</b><a href="${B}/privacy/">Privacy</a><a href="${B}/terms/">Terms</a><a href="${B}/refund-policy/">Refunds</a><a href="#" data-consent-open>Cookie settings</a></div></div>
  <p class="foot-social"><a href="https://www.youtube.com/@ILoveAllBooksCom" target="_blank" rel="noopener" aria-label="I Love All Books on YouTube" title="YouTube"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg></a><a href="https://x.com/ILoveAllBooks_" target="_blank" rel="noopener" aria-label="I Love All Books on X" title="X"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M18.2 2.3h3.4l-7.4 8.4 8.7 11.5h-6.8l-5.3-7-6.1 7H1.3l7.9-9L.8 2.3h7l4.8 6.4 5.6-6.4zm-1.2 17.9h1.9L7.1 4.2H5.1L17 20.2z"/></svg></a></p>
  <p class="foot-studio"><a href="https://www.escaperoom.co.rs/" target="_blank" rel="noopener"><img src="${B}/assets/badge-door404.svg" alt="Made by Door 404" width="160" height="56" loading="lazy" decoding="async"></a></p>
  <p class="muted">© ${new Date().getFullYear()} ${esc(cfg.name)} by Door 404. Free classics are public domain in the United States. Texts and downloads come from Project Gutenberg. Check the law in your country.</p>
</footer>
<div class="consent" hidden data-consent>
  <p>We use cookies to count visits and to show ads. You can accept or reject non-essential cookies. <a href="${B}/privacy/">Privacy Policy</a></p>
  <div><button class="btn ghost" data-consent-reject>Reject</button><button class="btn" data-consent-accept>Accept</button></div>
</div>
<script src="${B}/assets/app.js?v=${V}" defer></script>
<script src="${B}/assets/form.js" type="module"></script>
</body>
</html>`;
  const file = `dist${path}${path.endsWith('/') ? 'index.html' : ''}`;
  fs.mkdirSync(file.slice(0, file.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(file, html);
  if (path.endsWith('/')) urls.push(cfg.url + path);
}

const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const BIZ = readJson('data/sponsors.json');
const CAT_SPON = Object.fromEntries(BIZ.category.active.filter(x => x.from <= TODAY && x.until >= TODAY).map(x => [x.cat, x]));
const catSpon = k => { const x = CAT_SPON[k]; return x ? `<aside class="cat-spon"${x.image ? ` style="background-image:url('${esc(x.image)}')"` : ''}><a href="${esc(x.url)}" rel="sponsored noopener" target="_blank"><span class="cat-spon-lbl">Sponsored</span><b>${esc(x.name)}</b>${x.text ? `<span class="cat-spon-txt">${esc(x.text)}</span>` : ''}<span class="cat-spon-go">Visit ›</span></a></aside>` : ''; };
const mailOrder = subject => `mailto:${cfg.email}?subject=${encodeURIComponent(subject + ' on ' + cfg.name)}`;
const bizBlock = (o, id, text, subject) => `<section class="dev-hero ft-art-hero" id="${id}"><span class="eyebrow">For businesses</span><h2>${esc(o.name)}</h2><p>${text} <strong>${esc(o.price)}</strong>${o.days ? ` for ${o.days} days` : ''}.</p><ul class="ft-art-list">${o.items.map(t => `<li>${esc(t)}</li>`).join('')}</ul><div class="hero-cta"><a class="btn" href="${mailOrder(subject)}">Email us to order</a><span class="ft-art-mail">${esc(cfg.email)}</span></div></section>`;
const SHARE = `<button class="btn ghost" type="button" data-share>Share</button>`;
// Marko 1.1.2027: sponsors take turns. Every page load starts the Sponsored places at a random one (the same one in
// the banner and in the rows below), so each is first equally often. Paid Top spot games stay ahead of the others.
const ROTATE = `<script>(function(c){var r=window.spR=window.spR||Math.random();['top','on'].forEach(function(k){var a=[].slice.call(c.querySelectorAll('[data-sp="'+k+'"]'));if(a.length<2)return;var m=a.map(function(e){var x=document.createTextNode('');e.replaceWith(x);return x}),n=Math.floor(r*a.length);m.forEach(function(x,i){x.replaceWith(a[(i+n)%a.length])})})})(document.currentScript.previousElementSibling)</script>`;
// every place labelled Sponsored carries data-sp
const sp = (html, b) => html.replace(/^<(a|article) /, (m, t) => `<${t} data-sp="${b.package === 'top' ? 'top' : 'on'}" `);
const card = b => `<a class="bk" href="${B}/books/${b.slug}/" title="${esc(b.title)}"><img src="${b.img}" alt="${esc(b.title)} by ${esc(b.author)}" loading="lazy" decoding="async" width="200" height="300"><span>${esc(b.title)}</span><small>${esc(b.author)}</small>${SHOP.items[b.slug] ? `<i class="bk-price">${priceHtml(b.slug)}</i>` : ''}</a>`;
const bigCard = b => sp(card(b).replace('class="bk"', 'class="bk bk-big"').replace('<img', '<em>Sponsored</em><img'), b);
const row = (title, href, list) => `<section class="row"><div class="row-h"><h2>${esc(title)}</h2>${href ? `<a href="${href}">See all ›</a>` : ''}</div><div class="grid">${list.map(card).join('')}</div></section>`;
// art is the wide banner picture; a book that has none shows its cover in the same place
const art = b => b.art || b.img;
const slide = (b, label, url) => `<article class="pv-card${b.light ? ' pv-light' : ''}"><a class="pv-media${b.art ? ' art' : ''}" style="--t:${b.light ? 'linear-gradient(#e9e1d2,#e9e1d2)' : b.art ? 'linear-gradient(#4a4034,#4a4034)' : `url('${b.img}')`}" href="${url}" aria-label="${esc(b.title)}"><img src="${art(b)}" alt="${esc(b.title)} by ${esc(b.author)}" decoding="async"></a><div class="pv-meta"><div class="pv-txt"><p class="pv-spon">${label}</p><h2><a href="${url}">${esc(b.title)}</a></h2><small>by ${esc(b.author)}</small></div><a class="btn pv-play" href="${url}">Read now</a></div></article>`;
const hp = `<p class="sg-hp"><label>Leave empty <input name="nickname" tabindex="-1" autocomplete="off"></label></p>`;
const signup = `<section class="signup"><h2>New free books in your inbox</h2><form data-lead="reader" data-ok="You are on the list. Thank you!" class="sg-form"><div class="sg-two"><input type="email" name="email" required maxlength="160" placeholder="Your email" aria-label="Your email"><button class="btn" type="submit">Sign me up</button></div>${hp}<p class="sg-msg" role="status"></p></form></section>`;
// What a seller writes for the book page (shop.json "info"): one card per filled field, new lines become paragraphs
const PAGE_INFO = [['about', 'About this book'], ['features', 'Key features'], ['included', 'What you get'], ['characters', 'Characters'], ['languages', 'Languages'], ['before', 'Before you read'], ['faq', 'Questions and answers'], ['note', 'Author note']];
const piBody = (k, text) => {
  const lines = text.split('\n').filter(Boolean);
  if (k === 'features' || k === 'included') return `<ul>${lines.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
  if (k === 'faq') return lines.map(t => { const i = t.indexOf('?') + 1; return i ? `<p><b>${esc(t.slice(0, i))}</b> ${esc(t.slice(i).trim())}</p>` : `<p>${esc(t)}</p>`; }).join('');
  return lines.map(t => `<p>${esc(t)}</p>`).join('');
};
const pageInfo = info => info ? `<div class="pi-grid">${PAGE_INFO.filter(([k]) => info[k]).map(([k, h]) => `<section class="pi pi-${k}"><h2>${h}</h2>${piBody(k, info[k])}</section>`).join('')}</div>` : '';
const field = (n, label, extra = '') => `<div class="sg-row"><label for="f-${n}">${label}</label><input id="f-${n}" name="${n}" ${extra}></div>`;
const leadForm = (kind, button, ok) => `<form data-lead="${kind}" data-ok="${ok}" class="sg-form">${field('title', 'Book title <b>*</b>', 'required maxlength="160"')}${(kind === 'author' || kind === 'seller') ? field('link', 'Link to the book (Amazon, your site)', 'type="url" maxlength="300"') + '<div class="sg-row"><label for="f-file">Upload your book</label><input id="f-file" name="file" type="file" accept=".epub,.pdf"><small>EPUB or PDF, 50 MB max. Only our team can see it, and nothing is published before we check it. Send a link, a file or both.</small></div>' : field('link', 'Link to the book (Amazon, your site) <b>*</b>', 'type="url" required maxlength="300"')}${(kind === 'author' || kind === 'seller') ? `<div class="sg-row"><label for="f-cover">Cover image${kind === 'seller' ? ' <b>*</b>' : ''}</label><input id="f-cover" name="cover" type="file" accept="image/jpeg,image/png,image/webp"${kind === 'seller' ? ' required' : ''}><small>JPG, PNG or WebP, 2 MB max.</small></div>` : ''}${(kind === 'author' || kind === 'seller') ? field('video', 'Trailer or video link (optional)', 'type="url" maxlength="300"') : ''}${kind === 'seller' ? '<div class="sg-two">' + field('price', 'Your price in US dollars <b>*</b>', 'type="number" min="1" max="200" step="0.01" placeholder="4.99" required') + field('paypal', 'Your PayPal email <b>*</b>', 'type="email" required maxlength="120"') + '</div><div class="sg-two">' + field('sale', 'Discount price', 'type="number" min="1" max="200" step="0.01" placeholder="2.99"') + field('sale_until', 'Discount until', 'type="date"') + '</div>' : ''}${(kind === 'author' || kind === 'seller') ? field('audio', 'Link to your audiobook (MP3 folder), to listen free online', 'type="url" maxlength="300"') + `<p class="sg-row sg-ok"><label><input type="checkbox" name="permission" value="yes"${kind === 'seller' ? ' required' : ''}> ${kind === 'seller' ? 'I own the rights and you may sell the files I upload or link.' : 'I own the rights and I allow free online reading and listening of the files I upload or link.'}</label></p>` : ''}<div class="sg-row"><label for="f-note">Short description</label><textarea id="f-note" name="note" rows="4" maxlength="1200"></textarea></div>${kind === 'seller' ? `<h3 class="sg-h">Your book page (optional, but it sells)</h3><div class="sg-row"><label for="f-i-about">About this book</label><textarea id="f-i-about" name="info_about" rows="6" maxlength="2500" placeholder="The story, what the buyer does, why it is worth the money"></textarea></div><div class="sg-row"><label for="f-i-features">Key features</label><textarea id="f-i-features" name="info_features" rows="3" maxlength="900" placeholder="One per line, what makes it special"></textarea></div><div class="sg-row"><label for="f-i-included">What you get</label><textarea id="f-i-included" name="info_included" rows="3" maxlength="900" placeholder="One per line: files, chapters, levels, extras"></textarea></div><div class="sg-row"><label for="f-i-characters">Characters</label><textarea id="f-i-characters" name="info_characters" rows="3" maxlength="900" placeholder="One per line: name, then who they are"></textarea></div><div class="sg-row"><label for="f-i-languages">Languages</label><textarea id="f-i-languages" name="info_languages" rows="1" maxlength="900" placeholder="English, Serbian"></textarea></div><div class="sg-row"><label for="f-i-before">Before you read</label><textarea id="f-i-before" name="info_before" rows="3" maxlength="900" placeholder="What the buyer needs, how long it takes, anything to know"></textarea></div><div class="sg-row"><label for="f-i-faq">Questions and answers</label><textarea id="f-i-faq" name="info_faq" rows="3" maxlength="900" placeholder="One per line: the question, then the answer"></textarea></div><div class="sg-row"><label for="f-i-note">Author note</label><textarea id="f-i-note" name="info_note" rows="3" maxlength="900" placeholder="A few words from you"></textarea></div>` : ''}${field('name', 'Your name <b>*</b>', 'required minlength="2" maxlength="100" autocomplete="name"')}${field('email', 'Your email <b>*</b>', 'type="email" required maxlength="160" autocomplete="email"')}${hp}<p><button class="btn big" type="submit">${button}</button></p><p class="sg-msg" role="status"></p>${kind === 'author' ? `<p class="sg-after" hidden><a class="btn big" href="${B}/featured/#ft-buy"><span>Promote your book</span> <span>${PKGS[0].now}</span></a></p>` : ''}</form>`;

fs.rmSync('dist', { recursive: true, force: true });
fs.cpSync('static', 'dist', { recursive: true });
fs.writeFileSync('dist/manifest.webmanifest', JSON.stringify({ name: cfg.name, short_name: 'ILoveAllBooks', start_url: `${B}/`, display: 'standalone', background_color: '#0f1720', theme_color: '#0f1720', icons: [192, 512].map(n => ({ src: `${B}/assets/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }));

const bySlug = Object.fromEntries(books.map(b => [b.slug, b]));
// Marko 31.12.2026: this book stands in the sponsor places as a paid one does (banner, Sponsored row, Today's 10, top of /all/).
const HOUSE = { ...bySlug['the-secret-garden'], art: `${B}/assets/covers/113-wide.jpg` };
const heroClassics = ['pride-and-prejudice', 'dracula', 'the-adventures-of-sherlock-holmes', 'frankenstein'].map(s => bySlug[s]);
const pick = slugs => slugs.map(x => { if (!bySlug[x]) throw new Error('unknown book: ' + x); return bySlug[x]; });
const NEWS = readJson('data/news.json');
const dayText = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const newsItem = n => `<article class="news-item"><a class="news-thumb nw-ico" href="${B}${n.link}" tabindex="-1" aria-hidden="true"><img src="${B}/favicon.svg" alt="I Love All Books news" width="200" height="150" loading="lazy"></a><div class="news-text"><p class="news-h"><strong>${esc(n.title)}</strong></p><p class="news-date">${dayText(n.date)}</p><p class="news-desc">${esc(n.text)}</p></div><a class="btn ghost news-cta" href="${B}${n.link}">${esc(n.cta)}</a></article>`;
// News as on I Love Web Games /news/ (Marko 31.12.2026): every book we add is a news item with its cover, plus site news from data/news.json.
const NEW_BOOKS = books.filter(b => b.added).sort((a, b) => b.added.localeCompare(a.added));
const bookNews = (b, tag, title, date = dayText(b.added)) => { const d = ABOUT.books[b.id].about, url = `${B}/books/${b.slug}/`;
  return `<article class="news-item" data-k="book"><a class="news-thumb nw-book" href="${url}" style="--t:url('${b.img}')"><img src="${b.img}" alt="${esc(b.title)}" width="200" height="300" loading="lazy" decoding="async"></a><div class="news-text"><p class="news-h"><i class="news-tag">${tag}</i> <strong>${title}</strong></p><p class="news-date">${date} · ${esc(b.author)}</p><p class="news-desc">${esc(d.length > 180 ? d.slice(0, 177) + '…' : d)}</p></div><a class="btn ghost news-cta" href="${url}">Read now</a></article>`; };
const banner = (cls, href, title, sub) => `<a class="banner ${cls}" href="${href}"><span class="bn-text"><b>${esc(title)}</b><small>${esc(sub)}</small></span></a>`;
const grid = list => `<section class="row"><div class="grid">${list.map(card).join('')}</div></section>`;
const feat = (b, cls, eyebrow, lead, href, cta) => `<article class="feat ${cls} feat-book"><a class="feat-media" href="${href}" style="--t:url('${b.img}')"><img src="${b.img}" alt="${esc(b.title)}" width="200" height="300" loading="lazy" decoding="async"></a><div class="feat-text"><p class="eyebrow">${esc(eyebrow)}</p><h2><a href="${href}">${esc(b.title)}</a></h2><p class="feat-by">by ${esc(b.author)}</p><p class="feat-desc">${esc(lead)}</p><a class="btn" href="${href}">${esc(cta)}</a></div></article>`;
const inviteFeat = `<article class="feat feat-week feat-invite"><div class="feat-text"><p class="eyebrow">For authors</p><h2><a href="${B}/submit-book/">Your book here</a></h2><p class="feat-desc">Listing is free. We check every book, you keep all rights and your buy buttons lead to your own store.</p><a class="btn" href="${B}/submit-book/">Submit your book</a></div></article>`;
// An author's book sold here that is not a Gutenberg classic: data/shop.json items.<slug>.book
// = { title, author, cat, about }, cover in static/assets/covers/<slug>.jpg.
const SOLD = Object.entries(SHOP.items).filter(([, it]) => it.book).map(([id, it]) => {
  const { title, author, cat, about } = it.book;
  if (!title || !author || !about || !CATS[cat] || !fs.existsSync(`static/assets/covers/${id}.jpg`)) throw new Error('shop.json: incomplete book ' + id);
  return { slug: id, title, author, cat, lead: about, img: `${B}/assets/covers/${id}.jpg`, hd: '' };
});
const indieAll = [...SPONSORS.map(b => ({ ...b, tag: 'Sponsored' })), ...SOLD, GMW];
const ten = { pool: books.map(b => [`${B}/books/${b.slug}/`, b.img, b.title]), spon: (SPONSORS.some(b => b.package !== 'featured') ? SPONSORS.filter(b => b.package !== 'featured') : [GMW, HOUSE]).map(b => [`${B}/books/${b.slug}/`, b.img, b.title]), labels: { title: "Today's 10 books", spon: 'Sponsored', next: 'Next book', in: 'New set in', done: 'That was all 10' } };
const duoArt = (f, t) => `<img class="duo-art" src="${B}/assets/ico/${f}.svg" alt="${t}" width="200" height="200" loading="lazy" decoding="async">`;
const duo = (cls, title, opts) => `<div class="duo ${cls}"><div class="duo-h"><b>${title}</b></div><div class="duo-opts">${opts.map(([t, k, art]) => `<a href="${B}/c/${k}/">${duoArt(art, t)}<span>${t}</span><em>Explore</em></a>`).join('')}</div></div>`;
const asCol = (ico, h, html) => `<div class="as-c" style="--ico:url(${B}/assets/ico/${ico}.svg)"><h3>${h}</h3><p>${html}</p></div>`;
const authorCount = [...new Set(books.map(b => b.author))].map(a => [a, books.filter(b => b.author === a).length]).sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
const BANNERS = { classics: 'bn-indie-head', mystery: 'bn-new', adventure: 'bn-pop', horror: 'bn-feat-head', children: 'bn-cats', ideas: 'bn-own' };
// Top 10: our classics in the order of Project Gutenberg's "last 30 days" download list, read 30.12.2026.
const TOP10 = pick(['pride-and-prejudice', 'alice-s-adventures-in-wonderland', 'moby-dick', 'frankenstein', 'the-adventures-of-sherlock-holmes', 'a-christmas-carol', 'war-and-peace', 'the-count-of-monte-cristo', 'dracula', 'a-tale-of-two-cities']);
// the New row shows no book that is already in Top 10 or Trending
// Books with a date in data/books.txt (added later) come first, newest first.
const START = [...new Set([...books.filter(b => b.added).sort((a, b) => b.added.localeCompare(a.added)), ...pick(['the-great-gatsby', 'treasure-island', 'little-women', 'the-secret-garden', 'poirot-investigates', 'the-murder-of-roger-ackroyd', 'whose-body', 'the-secret-adversary', 'the-man-who-was-thursday', 'three-men-in-a-boat'])])].slice(0, 10);
// Marko 30.12.2026: his own book leads the large banner and sits in the Sponsored row; both open its page here.
const ownSlide = sp(slide(GMW, 'Sponsored', `${B}/books/${GMW.slug}/`), GMW);
const SB = 'https://pxjlcbjwdalctlyeljql.supabase.co/rest/v1', SB_KEY = 'sb_publishable_bl8XkH55cD8R7M0cdpe6Xw_5osxFI1k';
const sbJson = async (url, opts = {}) => {
  const r = await fetch(url, { ...opts, headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`HTTP ${r.status} from ${url}`);
  return r.json();
};
// comments come from the counter shared with I Love Web Games; book slugs carry a "book-" prefix.
// The pages also load them live in the browser, so a failed read at build time is only logged.
let VOTES = {}, HIDDEN = new Set();
try { VOTES = Object.fromEntries((await sbJson(`${SB}/rpc/game_votes`, { method: 'POST', body: '{}' })).map(v => [v.slug, { up: +v.up || 0, down: +v.down || 0 }])); }
catch (e) { console.error('votes unavailable:', e.message); }
try { HIDDEN = new Set(Object.entries(await (await fetch('https://raw.githubusercontent.com/PlavaNS/game-portal/main/data/comments-ok.json', { signal: AbortSignal.timeout(15000) })).json()).filter(([, ok]) => ok === false).map(([id]) => id)); }
catch (e) { console.error('moderation list unavailable:', e.message); }
// Trending: classics from Project Gutenberg's "downloaded yesterday" list (read 30.12.2026) that are not in the Top 10
const TRENDING = pick(['the-wonderful-wizard-of-oz', 'anne-of-green-gables', 'middlemarch', 'jane-eyre', 'walden', 'meditations', 'the-picture-of-dorian-gray', 'the-king-in-yellow', 'crime-and-punishment', 'the-jungle-book']);
const catRow = (k, v) => { const list = books.filter(b => b.cat === k); return `<section class="row cat-row"><a class="cat-h" href="${B}/c/${k}/"><h2>${esc(v)}</h2><small>${list.length} books ›</small></a><div class="grid">${list.map(card).join('')}</div></section>`; };
const homeBody = `<h1 class="sr-only">${esc(cfg.name)}: free eBooks and indie books</h1><section class="pv-top"><div class="pv-track">${SPONSORS.map(b => sp(slide(b, 'Sponsored', `${B}/books/${b.slug}/`), b)).join('')}${ownSlide}${sp(slide(HOUSE, 'Sponsored', `${B}/books/${HOUSE.slug}/`), HOUSE)}</div><nav class="pv-dots" aria-label="Slides"></nav></section>${ROTATE}
<section class="row"><div class="row-h"><h2>Sponsored</h2><a href="${B}/featured/">Your book here ›</a></div><div class="grid">${[...SPONSORS, GMW, HOUSE].map(b => sp(card(b), b)).join('')}</div></section>${ROTATE}
<section class="row" data-reading hidden><div class="row-h"><h2>Continue reading</h2></div><div class="grid"></div></section>
${row('New', `${B}/new/`, START)}
<section class="tenbox"><div><h2>Today's 10 books</h2><p>Ten picks, one after another. A new set every day.</p><a class="btn tenbox-start" href="${B}/all/">Start reading</a></div><div class="tenbox-art" aria-hidden="true"></div><script type="application/json" id="tenData">${JSON.stringify(ten).replace(/</g, '\\u003c')}</script></section>
<div class="top10row ranked">${row('Top 10', `${B}/top-10/`, TOP10).split('</a><a class="bk"').join('</a>\u0000<a class="bk"').split('\u0000').map((h, i) => h.replace(/<\/small><\/a>/, `</small><i class="bignum" aria-hidden="true">${i + 1}</i></a>`)).join('')}</div>
${banner('bn-indie-head', `${B}/indie-spotlight/`, 'Indie Spotlight', 'Books by independent authors')}
<section class="row"><div class="grid">${indieAll.map(b => sp(card(b), b)).join('')}</div></section>${ROTATE}
${adSlot('lead')}
${row('Trending', '', TRENDING)}
${banner('bn-cats', `${B}/categories/`, 'Browse by category', 'Free books on every shelf')}
${Object.entries(CATS).map(([k, v]) => catRow(k, v)).join('')}
<section class="tenbox devbox"><div><h2>Written a book?</h2><p>Upload your EPUB or PDF and keep <b class="gold">80%</b> of every sale after PayPal fees.</p><p class="devbox-cta"><a class="btn" href="${B}/featured/">Promote your book</a> <a class="btn ghost" href="${B}/submit-book/">Submit your book</a> <a class="btn ghost" href="${B}/sell/">Sell your book</a></p><p class="devbox-note">Free listing • Paid via PayPal • You keep all rights</p></div><svg class="card-ic" viewBox="0 0 84 84" aria-hidden="true"><defs><linearGradient id="cic" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d6f0ff"/><stop offset=".45" stop-color="#5cbcff"/><stop offset="1" stop-color="#1a7fe6"/></linearGradient></defs><circle cx="42" cy="42" r="30" fill="url(#cic)"/><path d="M42 58V28M29 40l13-13 13 13" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></section>
${banner('bn-news', `${B}/news/`, 'News & Updates', 'What is new on the site')}
<section class="row news">${NEW_BOOKS.slice(0, 5).map(b => bookNews(b, 'NEW', esc(`New book: ${b.title}`), new Date(b.added + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }))).join('')}</section>
<section class="rnd" id="rnd"><div class="rnd-in"><b>${ic('dice')} Open a random book</b><p>Not sure what to read? Let us pick one for you.</p><button class="btn big" type="button" data-random>Hit the button</button></div>${adSlot('box')}</section>
<div class="duos">${duo('duo-friends', 'Stories for a dark evening', [['Mystery', 'mystery', 'puzzle'], ['Horror', 'horror', 'zombie']])}${duo('duo-kids', 'Books for the whole family', [['Children', 'children', 'kids'], ['Adventure', 'adventure', 'adventure']])}</div>
<section class="row indie-row"><div class="row-h"><h2>New from indie authors</h2><a class="btn sg-cta" href="${B}/submit-book/">Written a book? Submit it free</a></div><p class="indie-note">Books sent to us by independent authors. Every one is checked by our team. <a href="${B}/guides/how-indie-authors-get-listed/">How listing works ›</a></p><div class="grid">${indieAll.map(card).join('')}</div></section>
<section class="row tagbox"><div class="tagbox-in"><b class="tagbox-h">Top authors</b>${authorCount.slice(0, 24).map(([a]) => `<a class="tag" href="${B}${authorPath(a)}">${esc(a)}</a>`).join('')}<a class="tag tag-all" href="${B}/authors/">All authors</a></div></section>
<section class="seo-text about-site"><div class="as-head"><div><h2>Read free books on ${esc(cfg.name)}</h2><p class="as-sub">Classics you can open in one click. No downloads needed, no sign-up.</p></div></div><div class="as-cols">
${asCol('page', `${books.length} free classics`, `Novels, detective stories, adventures, horror, children's books and works on faith and philosophy. Open one and read, on a computer, tablet or phone. <a href="${B}/all/">See all books.</a>`)}
${asCol('compass', 'Every kind of story', `${Object.entries(CATS).map(([k, v]) => `<a href="${B}/c/${k}/">${esc(v)}</a>`).join(', ')}. Or browse by <a href="${B}/authors/">author</a>.`)}
${asCol('stopwatch', 'Carry on where you stopped', 'The reader saves your place on your own device. There is no account to make.')}
${asCol('house', 'Made by a real studio', `The site is run by Door 404 from Novi Sad, Serbia, an escape room and game studio. <a href="${B}/about/">About us.</a>`)}
${asCol('lock', 'Is it legal?', `The classics are public domain in the United States. Laws differ between countries, so books still protected elsewhere are linked, not hosted. <a href="${B}/faq/">More answers.</a>`)}
${asCol('upload', 'List your book', `Send it to us: free listing, your own store, your rights. <a href="${B}/submit-book/">Submit your book.</a>`)}
</div><p class="share-row"><a href="https://x.com/intent/tweet?url=https%3A%2F%2Filoveallbooks.com%2F" target="_blank" rel="noopener">Share on X</a> <a href="https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Filoveallbooks.com%2F" target="_blank" rel="noopener">Share on Facebook</a> <a href="https://www.reddit.com/submit?url=https%3A%2F%2Filoveallbooks.com%2F" target="_blank" rel="noopener">Share on Reddit</a> <a href="https://wa.me/?text=https%3A%2F%2Filoveallbooks.com%2F" target="_blank" rel="noopener">Share on WhatsApp</a> <a href="https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Filoveallbooks.com%2F" target="_blank" rel="noopener">Share on LinkedIn</a></p></section>
${signup}`;
page('/', `${cfg.name} — Free eBooks and Indie Books`, 'Read free classic eBooks online and discover books by independent authors.', homeBody, 'home',
  { jsonld: { '@type': 'WebSite', name: cfg.name, url: `${cfg.url}/`, publisher: { '@type': 'Organization', name: 'Door 404', email: cfg.email, sameAs: ['https://www.youtube.com/@ILoveAllBooksCom', 'https://x.com/ILoveAllBooks_'] }, potentialAction: { '@type': 'SearchAction', target: `${cfg.url}/all/?q={q}`, 'query-input': 'required name=q' } } });
const bookLd = (b, extra) => ({ '@type': 'Book', name: b.title, author: { '@type': 'Person', name: b.author, url: cfg.url + authorPath(b.author) }, image: `${cfg.url}${b.img}`, url: `${cfg.url}/books/${b.slug}/`, ...extra });

// book pages laid out like the game pages on I Love Web Games
const COMMENT_BLOCK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|xyz|ru|ly|gg|co|me|info|top|site|online|shop|app|biz)\b|fuck|shit|cunt|nigg|fagg|porn|xxx|casino|viagra|escort|bitcoin|crypto|telegram|whatsapp)/i;

const words = html => html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const readTime = n => n < 15000 ? `about ${Math.max(1, Math.round(n / 250 / 5) * 5)} minutes` : `about ${Math.round(n / 250 / 60)} hour${Math.round(n / 250 / 60) === 1 ? '' : 's'}`;
const TEXT = {};
for (const b of books) if (readable(b.id, b.author)) {
  if (!fs.existsSync(textFile(b.id))) throw new Error('missing text, run scripts/fetch-texts.mjs: ' + b.title);
  const html = fs.readFileSync(textFile(b.id), 'utf8');
  TEXT[b.id] = { html, words: words(html) };
}


function bookPage(b, o) {
  const path = `/books/${b.slug}/`, vs = `book-${b.slug}`.slice(0, 80), v = VOTES[vs] || { up: 0, down: 0 };
  const pool = [...books.filter(x => x !== b && x.cat === b.cat), ...books.filter(x => x !== b && x.cat !== b.cat)];
  const more = books.filter(x => x.author === b.author && x !== b);
  const similar = [...more, ...pool.filter(x => x.author !== b.author)].slice(0, 12);
  const hidden = [...HIDDEN].join(',');
  const ads = books.includes(b) && b.cat !== 'children';
  const scene = `covers/scene/${b.id}.jpg`;   // the cover on the light scene, in its own colour (make-art.py --scenes)
  const panel = b.cardArt || (fs.existsSync(`static/assets/${scene}`) ? `${B}/assets/${scene}` : '');
  page(path, o.title, o.desc, `<nav class="crumbs"><a href="${B}/">Home</a> › ${o.crumb[1] === '/' ? '' : `<a href="${B}${o.crumb[1]}">${esc(o.crumb[0])}</a> › `}<span>${esc(b.title)}</span></nav>
${ads ? `${adSlot('rail')}${adSlot('lead')}` : ''}
<section class="player book-player card-player" data-book data-slug="${b.slug}" data-title="${esc(b.title)}">
  <div class="stage">
    <div class="stage-ui">
      <div class="pc-media${panel ? ' wide' : ''}">
        ${panel ? '' : `<img class="pc-back" src="${b.img}" alt="" aria-hidden="true">`}
        <img class="pc-cover" src="${panel || b.hd || b.img}" alt="${esc(b.title)} by ${esc(b.author)}" fetchpriority="high">
        ${o.play}
        <div class="bh-icons pc-acts">
          <span class="vote" data-vote data-slug="${vs}"><button class="icon up" data-up aria-label="Like" title="Like"><i class="ic ic-h-heart" aria-hidden="true"></i><em>Like</em><b${v.up ? '' : ' hidden'}>${v.up}</b></button></span>
          <button class="icon" data-share aria-label="Share" title="Share"><i class="ic ic-h-share" aria-hidden="true"></i><em>Share</em></button>
          ${o.extra}
          <button class="icon" data-fav aria-label="Bookmark" title="Bookmark"><i class="ic ic-h-mark" aria-hidden="true"></i><em>Bookmark</em></button>
        </div>
      </div>
      <div class="pc-info">
        <p class="pc-chips">${o.tags.map(t => `<span>${esc(t)}</span>`).join('')}</p>
        <h1>${esc(b.title)}</h1>
        <p class="pc-by">by ${authorLink(b.author)}</p>
        <p class="pc-desc">${esc(o.about[0])}</p>${SHOP.items[b.slug] ? `
        <p class="pc-buy"><a class="btn big" data-buy="${esc(b.slug)}" href="${esc(buyLink(b.slug, b.title))}" rel="noopener" target="_blank">Buy Now &mdash; <span data-price="${esc(b.slug)}">${priceHtml(b.slug)}</span></a><img class="pay-marks" src="https://www.paypalobjects.com/webstatic/mktg/Logo/AM_mc_vs_ms_ae_UK.png" alt="PayPal, Visa, Mastercard, Maestro and American Express accepted" loading="lazy" decoding="async"><small>${saleUntil(b.slug)}PayPal or card. The download comes by email within 24 hours. <a href="${B}/sell/">How selling works</a></small></p>` : ''}
        <p class="pc-meta">${o.meta.map(esc).join(' <i>\u2022</i> ')}</p>
      </div>
    </div>
  </div>
  <div class="bar">
    <strong>${esc(b.title)}</strong>
    <span class="spacer"></span>${o.reader ? '\n    <button class="icon" data-fs aria-label="Full screen" title="Full screen">' + ic('full') + '</button>' : ''}
  </div>
</section>
<section class="play-next"><h2>Read next</h2><p class="muted">More ${esc(CATS[b.cat] || 'books')} you might enjoy</p><div class="grid next">${similar.slice(0, 6).map(card).join('')}</div></section>${ads ? '' : ''}${o.listen || ''}
${pageInfo(SHOP.items[b.slug]?.info)}
<div class="game-cols">
  <article class="about" id="about">
    <h2>About ${esc(b.title)}</h2>
    ${o.about.map(p => `<p>${esc(p)}</p>`).join('')}
    ${NOTES[b.slug] ? `<div class="g-note"><h2>From reading it</h2><p>${esc(NOTES[b.slug])}</p><p class="g-note-by">&mdash; ${esc(cfg.name)}</p></div>` : ''}
    <h2>${o.howTitle}</h2><p>${o.how}</p>${o.get || ''}
    <p class="chips">${o.chips}</p>
    
    <h2>Book info</h2>
    <dl class="info">${o.info.map(([k, val]) => `<dt>${k}</dt><dd>${val}</dd>`).join('')}</dl>
    <p class="dev-cta">Written a book? <a href="${B}/submit-book/">Submit it for free</a>: your own store, your rights.</p>
    <h2>Questions</h2>${o.faq.map(([q, ans]) => `<h3>${esc(q)}</h3><p>${esc(ans)}</p>`).join('')}
    <section class="talk" id="comments">
      <h2>${ic('chat')} Comments <span class="talk-n"></span></h2>
      <form class="talk-form" data-comment data-slug="${vs}" data-hide="${hidden}">
        <input type="text" name="name" required minlength="2" maxlength="24" placeholder="Your name" aria-label="Your name">
        <textarea name="body" required minlength="3" maxlength="800" placeholder="What did you think of the book?" aria-label="Your comment"></textarea>
        <input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <div class="talk-send"><button class="btn" type="submit">Post comment</button><span class="talk-note">Your comment appears right away. No links, and keep it friendly.</span></div>
      </form>
      <p class="talk-empty muted">No comments yet. Be the first.</p>
    </section>
  </article>
  <aside class="similar">${ads ? adSlot('side') : ''}<h2>Similar books</h2><div class="grid small">${similar.map(card).join('')}</div></aside>
</div>`, 'home book-page', { img: panel || b.img, jsonld: [...o.jsonld, crumbs([['Home', '/'], ...(o.crumb[1] === '/' ? [] : [o.crumb]), [b.title, path]])] });
}

const OWN_HTML = fs.readFileSync(`data/own/${GMW.slug}.html`, 'utf8'), OWN_AUDIO = readJson(`data/own/${GMW.slug}.audio.json`);
const OWN_WORDS = words(OWN_HTML), OWN_MIN = Math.round(OWN_AUDIO.reduce((t, c) => t + c[2], 0) / 60);
const hm = m => `${Math.floor(m / 60)} h ${m % 60} min`;
const gmwOwn = { ...GMW, cat: 'ideas' };
bookPage(gmwOwn, {
  title: `${GMW.title} by ${GMW.author}: free eBook and audiobook | ${cfg.name}`, desc: `${GMW.title} by ${GMW.author}: read it online, listen to the audiobook or download the eBook, all free.`, crumb: [CATS.ideas, '/c/ideas/'], reader: true,
  tags: ['Christian living', 'eBook and audiobook', 'Free'], meta: [`${(Math.round(OWN_WORDS / 1000) * 1000).toLocaleString('en-US')} words`, `${hm(OWN_MIN)} of audio`],
  play: `<button class="pc-play" type="button" data-read="${B}/read/${GMW.slug}/">Read now</button>`,
  extra: `<button class="icon" type="button" data-to-listen><i class="ic ic-h-listen" aria-hidden="true"></i><em>Listen</em></button>`,
  get: `<p><a href="${B}/files/${GMW.slug}.epub" download>Download the EPUB</a> · <a href="${GMW.site}" target="_blank" rel="noopener">Book website</a> · In print on Amazon: ${GMW.amazon.map(([t, h]) => `<a href="${h}" rel="noopener" target="_blank">${t.replace(' on Amazon', '')}</a>`).join(', ')}</p>`,
  listen: `<section class="listen" id="listen" data-listen="${GMW.slug}"><h2>Listen free</h2><p class="muted">The full audiobook, ${hm(OWN_MIN)}. Audio by Aleksandar Zavišin.</p><audio controls preload="none"></audio><div class="ln-row"><button class="btn ghost" type="button" data-step="-1" aria-label="Previous chapter">‹</button><select aria-label="Chapter">${OWN_AUDIO.map(([n, t, sec]) => `<option value="${B}/audio/gmw/${n}.mp3">${esc(t)} (${Math.max(1, Math.round(sec / 60))} min)</option>`).join('')}</select><button class="btn ghost" type="button" data-step="1" aria-label="Next chapter">›</button></div></section><script src="${B}/assets/listen.js" defer></script>`,
  about: [GMW.lead, 'It is written for readers who want Christian answers about relationships in everyday life, from the first date to raising a family.'],
  howTitle: 'Read, listen and download free', how: 'Read the whole book or listen to it on this page, with no account. You can also download the eBook and keep it. Printed copies are sold on Amazon.',
  chips: `<span class="chip ghost">Christian living</span><span class="chip ghost">Marriage</span><span class="chip ghost">Family</span><span class="chip ghost">Free eBook</span>`,
  info: [['Author', authorLink(GMW.author)], ['Formats', 'Online, EPUB, audiobook, paperback, hardcover'], ['Length', `${(Math.round(OWN_WORDS / 1000) * 1000).toLocaleString('en-US')} words, ${hm(OWN_MIN)} of audio`], ['Language', 'English'], ['Publisher', authorLink(GMW.author)], ['Website', `<a href="${GMW.site}" target="_blank" rel="noopener">godmanandwoman.com</a>`], ['Price', 'Free']],
  faq: [['Is it free?', 'Yes. Reading, listening and the eBook download are free. Printed copies are sold on Amazon.'], ['Is there an audiobook?', 'Yes. The full audiobook plays on this page.']],
  jsonld: [bookLd(GMW, { description: GMW.lead, inLanguage: 'en', isAccessibleForFree: true })] });
reader(gmwOwn, OWN_HTML);

for (const b of SOLD) bookPage(b, {
  title: `${b.title} by ${b.author} | ${cfg.name}`, desc: b.lead.slice(0, 200), crumb: ['Shop', '/shop/'], reader: false,
  tags: [CATS[b.cat], 'eBook'], meta: ['Sold by the author'],
  play: `<a class="pc-play" data-buy="${esc(b.slug)}" href="${esc(buyLink(b.slug, b.title))}" rel="noopener" target="_blank">Buy now</a>`,
  extra: '', about: b.lead.split('\n'), howTitle: 'How to get it',
  how: `Pay with PayPal or a card. The download comes by email within 24 hours. See <a href="${B}/refunds/">refunds</a>.`,
  chips: `<a class="chip" href="${B}/c/${b.cat}/">${esc(CATS[b.cat])}</a><a class="chip" href="${B}${authorPath(b.author)}">${esc(b.author)}</a>`,
  info: [['Author', authorLink(b.author)], ['Price', `<span data-price="${esc(b.slug)}">${priceHtml(b.slug)}</span>`]],
  faq: [['How do I get the book?', 'We email the download within 24 hours of your payment.']],
  jsonld: [bookLd(b, { description: b.lead })] });

for (const b of books) {
  const g = `https://www.gutenberg.org/ebooks/${b.id}`, { about, year: y } = ABOUT.books[b.id], t = TEXT[b.id];
  bookPage(b, {
    title: `${b.title} by ${b.author}: read free online | ${cfg.name}`, desc: `${about} Free to read online.`.slice(0, 200),
    crumb: [CATS[b.cat], `/c/${b.cat}/`], reader: !!t,
    tags: [CATS[b.cat], t ? 'Read online' : 'Project Gutenberg', 'Free'], meta: [...(t ? [`Reading time: ${readTime(t.words)}`] : []), `First published ${year(y)}`, 'Public domain (US)'],
    play: t ? `<button class="pc-play" type="button" data-read="${B}/read/${b.slug}/">Read now</button>` : `<a class="pc-play" href="${g}" target="_blank" rel="noopener">Read at Gutenberg</a>`,
    extra: t ? `<a class="icon" href="${g}.epub3.images" rel="noopener"><i class="ic ic-h-down" aria-hidden="true"></i><em>EPUB</em></a>` : '',
    about: [about],
    howTitle: 'How to read it',
    how: t ? `Press <strong>Read now</strong> and the book opens on this page. Your place is saved on your device. For an EPUB or Kindle file, use the <a href="${g}" target="_blank" rel="noopener">Project Gutenberg page</a> of this book.`
      : `This book is public domain in the United States but may still be protected in other countries, so we do not host the text. Read or download it on its <a href="${g}" target="_blank" rel="noopener">Project Gutenberg page</a>, and check the law where you live.`,
    chips: `<a class="chip" href="${B}/c/${b.cat}/">${esc(CATS[b.cat])}</a><a class="chip" href="${B}${authorPath(b.author)}">${esc(b.author)}</a><span class="chip ghost">Free</span><span class="chip ghost">Public domain (US)</span>`,
    info: [['Author', authorLink(b.author)], ['First published', year(y)], ...(t ? [['Length', `${(Math.round(t.words / 1000) * 1000).toLocaleString('en-US')} words`], ['Reading time', `${readTime(t.words)} at 250 words a minute`]] : []), ['Language', 'English'], ['Price', 'Free']],
    faq: [[`Is ${b.title} free?`, 'Yes. It is free to read, with no account and no payment.'], ['Can I read it on a phone?', 'Yes. It works in the browser on phones, tablets and computers, and you can also download an EPUB file from Project Gutenberg.']],
    jsonld: [bookLd(b, { description: about, inLanguage: 'en', isAccessibleForFree: true, ...(y > 1000 ? { datePublished: String(y) } : {}) })] });
  if (t) reader(b, t.html);
}

function reader(b, html) {
  const dir = `dist/read/${b.slug}`;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}/index.html`, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,follow">
<script>try{if(localStorage.getItem('theme')!=='dark')document.documentElement.dataset.theme='light'}catch(e){}</script>
<title>Reading ${esc(b.title)} by ${esc(b.author)} | ${esc(cfg.name)}</title>
<link rel="canonical" href="${cfg.url}/books/${b.slug}/">
<link rel="stylesheet" href="${B}/assets/reader.css"></head>
<body data-book-id="${b.slug}" data-title="${esc(b.title)}" data-img="${esc(b.img)}">
<div class="rd-head"><header class="rd-top"><a class="rd-back" href="${B}/books/${b.slug}/" target="_top"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg><b>${esc(b.title)}<small>${esc(b.author)}</small></b></a><span></span><button type="button" data-tts hidden><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><path d="M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1z"/></svg>Listen</button><button type="button" data-size="-1" aria-label="Smaller text">A−</button><button type="button" data-size="1" aria-label="Larger text">A+</button></header></div>
<div class="rd-tts" role="region" aria-label="Read aloud" hidden><div class="tts-bar"><i data-bar></i></div><p class="tts-hint">Tap any sentence to read from there</p><div class="tts-fx" role="group" aria-label="Effects"><span>Effects</span><button type="button" data-fx="off">Off</button><button type="button" data-fx="words">Word glow</button><button type="button" data-fx="subs">Subtitles</button></div><div class="tts-ctrl"><select data-rate aria-label="Speed"><option value="0.85">0.85×</option><option value="1" selected>1×</option><option value="1.2">1.2×</option><option value="1.45">1.45×</option></select><button type="button" data-step="-1" aria-label="Previous sentence"><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M6 5h2.5v14H6zM19 5v14l-9.5-7z"/></svg></button><button type="button" class="tts-play" data-play aria-label="Pause"><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path class="i-play" d="M8 5v14l11-7z"/><path class="i-pause" d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg></button><button type="button" data-step="1" aria-label="Next sentence"><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M15.5 5H18v14h-2.5zM5 5l9.5 7L5 19z"/></svg></button><button type="button" data-close aria-label="Close player"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><select data-voice aria-label="Voice"></select></div>
<div class="rd-subs" aria-hidden="true" hidden><p></p></div>
<main class="rd">${html}<p class="rd-end"><a href="${B}/books/${b.slug}/#comments" target="_top">Finished? Leave a comment ›</a></p></main>
<script src="${B}/assets/reader.js" defer></script></body></html>`);
}

// one page per author: the layout of the studio page on I Love Web Games
const listed = [GMW, ...SPONSORS, ...SOLD, ...books];
const names = [...new Set(listed.map(b => b.author))].sort((a, b) => a.localeCompare(b));
{
  const SHOW = 40;
  const items = [...NEWS.map(n => ({ k: 'site', date: n.date, n })), ...NEW_BOOKS.map(b => ({ k: 'book', date: b.added, b }))].sort((a, b) => b.date.localeCompare(a.date));
  const html = items.map((x, i) => (x.k === 'book' ? bookNews(x.b, 'NEW BOOK', `<a href="${B}/books/${x.b.slug}/">${esc(x.b.title)}</a>`)
    : newsItem(x.n).replace('class="news-item"', 'class="news-item nw-site" data-k="site"').replace('<strong>', '<i class="news-tag nw-tag-site">SITE NEWS</i> <strong>').replace('class="news-desc"', 'class="news-desc nw-full"'))
    .replace('<article ', i >= SHOW ? '<article hidden ' : '<article ')).join('');
  const chip = (f, label, n) => `<button type="button" class="chip${f === 'all' ? ' on' : ''}" data-f="${f}" aria-pressed="${f === 'all'}">${label}${n ? ` <span>${n}</span>` : ''}</button>`;
  page('/news/', `News & Updates: new books and site news | ${cfg.name}`, `News from ${cfg.name}: new free books the day we add them and what changed on the site.`, `<article class="text wide"><header class="dev-hero"><span class="eyebrow">News</span><h1>News &amp; Updates</h1><p>New books, the day we add them, and everything new on ${esc(cfg.name)}.</p><div class="hero-cta"><a class="btn" href="${B}/new/">All new books</a><a class="ghost-cta" href="https://x.com/ILoveAllBooks_" target="_blank" rel="noopener">Follow us on X</a></div></header><div class="nw-bar"><div class="nw-filter" role="group" aria-label="Show">${chip('all', 'All')}${chip('book', 'New books', NEW_BOOKS.length)}${chip('site', 'Site news', NEWS.length)}</div>
<p class="nw-follow">Follow along: <a href="https://x.com/ILoveAllBooks_" target="_blank" rel="noopener">X @ILoveAllBooks_</a> · <a href="https://www.youtube.com/@ILoveAllBooksCom" target="_blank" rel="noopener">YouTube</a></p></div>
${adSlot('lead')}<section class="nw-list" id="nw-list">${html}</section>
${items.length > SHOW ? '<p class="nw-more-p"><button type="button" class="btn" id="nw-more">Show older news</button></p>' : ''}
<div class="dev-end"><p>Written a book? Listing it on ${esc(cfg.name)} is free.</p><a class="btn" href="${B}/submit-book/">Submit your book</a></div>
<script>
(function(){
  var list=document.getElementById('nw-list'), more=document.getElementById('nw-more'), f='all', open=false;
  var all=[].slice.call(list.querySelectorAll('.news-item'));
  function show(){ var n=0; all.forEach(function(a){ var ok=f==='all'||a.dataset.k===f; if(ok) n++; a.hidden=!ok||(!open&&n>${SHOW}); }); if(more) more.parentNode.hidden=open||n<=${SHOW}; }
  [].forEach.call(document.querySelectorAll('.nw-filter button'), function(b){ b.addEventListener('click', function(){ f=b.dataset.f; [].forEach.call(document.querySelectorAll('.nw-filter button'), function(x){ var on=x===b; x.classList.toggle('on',on); x.setAttribute('aria-pressed',on?'true':'false'); }); show(); }); });
  if(more) more.addEventListener('click', function(){ open=true; show(); });
})();
</script></article>`);
}
for (const name of names) {
  const list = listed.filter(b => b.author === name), info = ABOUT.authors[name] || { years: '', bio: '' };
  const classic = list.every(b => ABOUT.books[b.id]), n = list.length, first = list[0];
  const site = first === GMW ? GMW.site : (first.buy?.[0]?.[1] || '');
  const published = classic ? Math.min(...list.map(b => ABOUT.books[b.id].year)) : 0;
  const stats = [[n, `${n === 1 ? 'book' : 'books'} on ${esc(cfg.name)}`], ...(classic ? [[year(published), n === 1 ? 'first published' : 'earliest book']] : []), ['Free', classic || first === GMW ? 'to read online' : 'listing'], ...(first === GMW ? [['Audio', 'free to listen']] : [])];
  const tiles = list.map(b => {
    const href = `${B}/books/${b.slug}/`, desc = ABOUT.books[b.id]?.about || b.lead || '';
    return `<article class="il-card il-own"><a class="il-media" href="${href}" style="--t:url('${b.img}')" aria-label="${esc(b.title)}"><img src="${b.hd || b.img}" alt="${esc(b.title)} by ${esc(name)}" width="200" height="300" loading="lazy" decoding="async"></a><div class="il-body"><h3><a href="${href}">${esc(b.title)}</a></h3><p class="il-desc">${esc(desc)}</p></div></article>`;
  }).join('');
  const siteHost = site.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
  const cta = classic ? `<a class="btn" href="${B}/books/${first.slug}/">Read now</a><a class="ghost-cta" href="${B}/authors/">All authors</a>`
    : `${site ? `<a class="btn" href="${esc(site)}" rel="noopener" target="_blank">Visit ${esc(siteHost)}</a>` : ''}<a class="ghost-cta" href="${B}/indie-spotlight/">All indie books</a>`;
  const lead = `${n === 1 ? 'One book' : n + ' books'} by ${esc(name)}${classic ? ', free to read online.' : ', listed here and checked by our team.'}`;
  const badge = `<a href="${cfg.url}${authorPath(name)}" target="_blank" rel="noopener"><img src="${cfg.url}/assets/featured-badge.svg" alt="Featured on ${cfg.name}" width="230" height="56"></a>`;
  const forAuthor = classic ? '' : `<section class="st-for"><h2>For ${esc(name)}</h2><p>This page is yours as much as ours. If you want to point at it from your own site or press kit, here is the badge:</p><p><img src="${B}/assets/featured-badge.svg" alt="Featured on ${esc(cfg.name)}" width="230" height="56"></p><pre class="bdg-code"><code>${esc(badge)}</code></pre><p>Written something new? <a href="${B}/submit-book/">Send it over</a>: listing is free and you keep all rights.</p></section>`;
  page(authorPath(name), `${name}: books | ${cfg.name}`, info.bio || `Books by ${name} on ${cfg.name}.`,
    `<article class="text wide"><header class="dev-hero"><span class="eyebrow">${classic ? 'Classic author' : 'Indie author'}</span><h1>${esc(name)}</h1><p>${lead}</p><div class="hero-cta">${cta}</div></header><div class="sg-proof">${stats.map(([v, t]) => `<div><b>${v}</b><span>${t}</span></div>`).join('')}</div>${info.bio ? `<div class="g-note g-dev"><h2>About ${esc(name)}</h2><p>${esc(info.bio)}</p>${info.years ? `<p class="g-note-by">${info.years}</p>` : ''}</div>` : ''}<h2>${n === 1 ? 'The book' : 'The books'}</h2><div class="il-grid au-grid${n === 1 ? ' au-one' : ''}">${tiles}</div>${forAuthor}</article>`, '',
    { img: first.img, jsonld: [{ '@type': 'ProfilePage', mainEntity: { '@type': 'Person', name, ...(info.bio ? { description: info.bio } : {}), url: cfg.url + authorPath(name) } }, crumbs([['Home', '/'], ['Authors', '/authors/'], [name, authorPath(name)]])] });
}
const auCard = n => { const l = listed.filter(b => b.author === n), c = l.find(b => b.img) || l[0];
  return `<a class="au-card" href="${B}${authorPath(n)}"><span class="au-cov" style="--t:url('${c.img}')"><img src="${c.img}" alt="${esc(c.title)}" width="200" height="300" loading="lazy" decoding="async"></span><b>${esc(n)}</b><small>${l.length === 1 ? esc(c.title) : l.length + ' books'}</small></a>`; };
const auIndie = names.filter(n => !listed.filter(b => b.author === n).every(b => ABOUT.books[b.id]));
const auOld = names.filter(n => !auIndie.includes(n));
page('/authors/', `Authors | ${cfg.name}`, 'All authors on I Love All Books, from Jane Austen to new independent writers.',
  `<article class="text wide"><header class="dev-hero"><span class="eyebrow">Our shelves</span><h1>Authors</h1><p>${auOld.length} classic authors free to read, and the independent authors who send us their books.</p><div class="hero-cta"><a class="btn" href="${B}/submit-book/">Submit your book</a><a class="ghost-cta" href="${B}/all/">All books</a></div></header><h2>Independent authors</h2><div class="au-cards">${auIndie.map(auCard).join('')}<a class="au-card au-you" href="${B}/submit-book/"><span class="au-cov">+</span><b>Your name here</b><small>Submit your book free</small></a></div><h2>Classic authors</h2><div class="au-cards">${auOld.map(auCard).join('')}</div></article>`);

for (const [k, v] of Object.entries(CATS)) { const list = books.filter(b => b.cat === k);
  page(`/c/${k}/`, `Free ${v} eBooks: read online or download | ${cfg.name}`, `${INTRO[k]} ${list.length} free eBooks to read online or download.`, `<div class="page">${catSpon(k)}<h1>${esc(v)}</h1><p>${INTRO[k]}</p>${k === 'children' ? '' : adSlot('lead')}<div class="grid">${[...SPONSORS.filter(b => b.cat === k), ...(k === 'ideas' ? [GMW] : []), ...(k === HOUSE.cat ? [HOUSE] : [])].map(bigCard).join('')}${list.filter(b => b.slug !== HOUSE.slug).map(card).join('')}</div>${ROTATE}</div>`, '', { jsonld: [itemList(list), crumbs([['Home', '/'], [v, `/c/${k}/`]])] }); }

// the header search reads this list; /all/ shows the same books
fs.writeFileSync('dist/search.json', JSON.stringify(listed.map(b => [b.slug, b.title, b.img, b.author])));
// Menu pages, the same set as on I Love Web Games (30.12.2026).
page('/top-10/', `Top 10 free classic books | ${cfg.name}`, 'The ten most downloaded classics in our library, ready to read online for free.',
  `<article class="text wide"><header class="dev-hero"><span class="eyebrow">Most downloaded</span><h1>Top 10</h1><p>The classics in our library that readers downloaded most on <a href="https://www.gutenberg.org/browse/scores/top" rel="noopener" target="_blank">Project Gutenberg</a> in the 30 days before 30 December 2026.</p><div class="hero-cta"><a class="btn" href="${B}/all/">All books</a><a class="ghost-cta" href="${B}/submit-book/">Submit your book</a></div></header>${adSlot('lead')}<ol class="grid top10">${TOP10.map(b => `<li>${card(b)}</li>`).join('')}</ol></article>`, '', { jsonld: [itemList(TOP10), crumbs([['Home', '/'], ['Top 10', '/top-10/']])] });
page('/new/', `New books | ${cfg.name}`, 'The newest books and features on I Love All Books.',
  `<div class="page"><div class="page-h"><h1>New</h1></div>${adSlot('lead')}<div class="grid">${START.map(card).join('')}</div>${indieAll.length ? `<h2>New from indie authors</h2><div class="grid">${indieAll.map(card).join('')}</div>` : ''}<h2>New on the site</h2><section class="row news">${NEWS.slice(0, 8).map(newsItem).join('')}</section><p><a href="${B}/news/">All news ›</a></p></div>`, '', { jsonld: crumbs([['Home', '/'], ['New', '/new/']]) });
page('/indie-spotlight/', `Indie Spotlight: books by independent authors | ${cfg.name}`, 'Books by independent authors, checked by our team before they are listed.',
  `<article class="text wide"><header class="dev-hero"><span class="eyebrow">Independent authors</span><h1>Indie Spotlight</h1><p>Books sent to us by independent authors. Every one is checked by our team. <a href="${B}/guides/how-indie-authors-get-listed/">How listing works ›</a></p><div class="hero-cta"><a class="btn" href="${B}/submit-book/">Submit your book free</a><a class="ghost-cta" href="${B}/featured/">Promote your book</a></div></header>${indieAll.length ? `<div class="grid">${indieAll.map(card).join('')}</div>` : `<p><b>No indie books listed yet. Yours can be the first.</b></p>`}</article>`, '', { jsonld: crumbs([['Home', '/'], ['Indie Spotlight', '/indie-spotlight/']]) });
const catTile = (k, v) => `<a class="cat-tile" href="${B}/c/${k}/"><img class="ct-art" src="${B}/assets/cat/${k}.svg?v=${V}" alt="" width="38" height="38" decoding="async"><span class="ct-text"><b>${esc(v)}</b><small>${books.filter(b => b.cat === k).length} books</small></span></a>`;
page('/categories/', `Book categories | ${cfg.name}`, 'Browse free books by category: classics, mystery, adventure, horror, children, faith and philosophy.',
  `<nav class="crumbs"><a href="${B}/">Home</a> › <span>Categories</span></nav>
<header class="page-h"><h1>Categories</h1></header>${adSlot('lead')}<section class="row cat-grid-wrap"><div class="cat-grid">${Object.entries(CATS).map(([k, v]) => catTile(k, v)).join('')}</div></section>`, 'cats-page', { jsonld: crumbs([['Home', '/'], ['Categories', '/categories/']]) });
page('/all/', `All books | ${cfg.name}`, `All ${listed.length} books on ${cfg.name}.`, `<div class="page"><h1>All books</h1>${adSlot('lead')}<div class="grid">${[...SPONSORS, GMW, HOUSE].map(bigCard).join('')}${books.filter(b => b.slug !== HOUSE.slug).map(card).join('')}</div>${ROTATE}<p id="none" hidden>No book matches your search. <a href="${B}/submit-book/">Submit a book</a>.</p></div><script>(function(){var q=(new URLSearchParams(location.search).get('q')||'').trim();if(!q)return;document.querySelector('.top .search input').value=q;var w=q.toLowerCase().split(/\\s+/),n=0;document.querySelectorAll('.page .bk').forEach(function(c){var t=c.querySelector('img').alt.toLowerCase(),hit=w.every(function(x){return t.indexOf(x)>-1});c.style.display=hit?'':'none';n+=hit});document.getElementById('none').hidden=n>0})()</script>`);


const GUIDES = readJson('data/guides.json').map(g => ({ ...g, list: g.books === 'short' ? books.filter(b => TEXT[b.id] && TEXT[b.id].words < 50000).sort((a, b) => TEXT[a.id].words - TEXT[b.id].words) : g.books.map(s => pick([s])[0]) }));
const md = t => esc(t).replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, label, href) => href.startsWith('/') ? `<a href="${B}${href}">${label}</a>` : `<a href="${href}" target="_blank" rel="noopener">${label}</a>`);
const guideImg = i => `<figure class="g-fig"><img src="${B}${i.src}" alt="${esc(i.alt)}" loading="lazy">${i.cap ? `<figcaption>${esc(i.cap)}</figcaption>` : ''}</figure>`;
for (const g of GUIDES) page(`/guides/${g.slug}/`, `${g.title} | ${cfg.name}`, g.desc, `<nav class="crumbs"><a href="${B}/">Home</a> › <a href="${B}/guides/">Guides</a> › <span>${esc(g.title)}</span></nav><article class="text page"><h1>${esc(g.title)}</h1>${g.hero ? guideImg(g.hero) : ''}${g.intro.map(p => `<p>${md(p)}</p>`).join('')}${(g.sections || []).map(x => `<h2>${esc(x.h2)}</h2>${x.img ? guideImg(x.img) : ''}${x.body.map(p => `<p>${md(p)}</p>`).join('')}`).join('')}
${g.books === 'short' ? `<ol class="guide-list">${g.list.map(b => `<li><a href="${B}/books/${b.slug}/">${esc(b.title)}</a> by ${esc(b.author)}: ${readTime(TEXT[b.id].words)}</li>`).join('')}</ol>` : g.list.length ? `${g.sections ? '<h2>Books in this guide</h2>' : ''}<div class="grid">${g.list.map(card).join('')}</div>` : ''}</article>`, '',
  { jsonld: [{ '@type': 'Article', headline: g.title, description: g.desc, ...(g.date ? { datePublished: g.date } : {}), author: { '@type': 'Organization', name: 'Door 404' }, url: `${cfg.url}/guides/${g.slug}/` }, crumbs([['Home', '/'], ['Guides', '/guides/'], [g.title, `/guides/${g.slug}/`]])] });
page('/guides/', `Book guides | ${cfg.name}`, 'Short guides for readers and independent authors.', `<article class="text page"><h1>Book guides</h1>${GUIDES.map(g => `<h2><a href="${B}/guides/${g.slug}/">${esc(g.title)}</a></h2><p>${esc(g.desc)}</p>`).join('')}</article>`);

// /featured/ works like the same page on I Love Web Games: pick a package, pick your listed book, pay with one button.
const freeSlots = Math.max(0, FEAT.maxActive - SPONSORS.length);
// every listed independent book can be bought a place for, not only the ones already paid
const INDIE = [...SPONSORS, GMW].filter((b, i, a) => a.findIndex(x => x.slug === b.slug) === i).map(b => ({ slug: b.slug, title: b.title, author: b.author, img: b.img, art: art(b) }));
const PKGS = FEAT.packages.map(k => { const sale = PROMO && k.promoPrice; return { ...k, sale, now: sale ? k.promoPrice : k.price, pay: sale ? k.promoLink : k.link }; });
const json = o => JSON.stringify(o).replace(/</g, '\\u003c');
const pkgCards = PKGS.map((k, i) => `<label class="ft-pkg"><input type="radio" name="ft-pkg" value="${k.id}"${i === 0 ? ' checked' : ''}><span class="ft-pkg-in">${k.tag ? `<em class="ft-pkg-tag">${k.tag}</em>` : ''}<b class="ft-pkg-n">${k.name}</b><span class="ft-pkg-p">${k.sale ? `<s>${k.price}</s> ` : ''}<strong>${k.now}</strong> <small>/ ${k.days} days</small></span><ul>${k.items.map(t => `<li>${t}</li>`).join('')}</ul></span></label>`).join('');
const buy = `<div class="ft-buy" id="ft-buy">
<p class="ft-step"><strong>1. Pick a package</strong></p>
<div class="ft-pkgs">${pkgCards}</div>
<p class="ft-step"><strong>2. Pick your book</strong></p>
<div class="ft-combo"><input id="ft-find" type="search" placeholder="Type your book or name, or pick from the list" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="ft-list" aria-label="Find your book">
<ul class="ft-list" id="ft-list" role="listbox" hidden>${INDIE.map(b => `<li role="option" data-v="${b.slug}" data-n="${esc(b.title)}" data-s="${esc((b.title + ' ' + b.author).toLowerCase())}"><img src="${b.img}" alt="" width="48" height="36" loading="lazy" decoding="async"><span><b>${esc(b.title)}</b><small>${esc(b.author)}</small></span></li>`).join('')}<li class="ft-none" hidden>No listed book matches. Not listed? <a href="${B}/submit-book/">Submit it for free first</a>.</li></ul></div>
<button class="btn big" id="ft-pay" type="button">Pay with PayPal or card</button>
<img class="pay-marks" src="https://www.paypalobjects.com/webstatic/mktg/Logo/AM_mc_vs_ms_ae_UK.png" alt="PayPal, Visa, Mastercard, Maestro and American Express accepted" loading="lazy" decoding="async">
<p class="muted small" id="ft-msg">One-time payment, no subscription. Secure checkout by PayPal, card accepted without an account.</p>
<p class="muted small"><a href="#ft-look">See where your book appears with this package</a></p>
</div>
<script>
(function(){
  var P=${json(Object.fromEntries(PKGS.map(k => [k.id, { n: k.name, p: k.now, l: k.pay }])))}, B=${json(Object.fromEntries(INDIE.map(b => [b.slug, b])))}, mail=${json(cfg.email)};
  var box=document.getElementById('ft-buy'), msg=document.getElementById('ft-msg'), pay=document.getElementById('ft-pay'), find=document.getElementById('ft-find'), list=document.getElementById('ft-list');
  var items=[].slice.call(list.querySelectorAll('li[data-v]')), none=list.querySelector('.ft-none'), msg0=msg.textContent, chosen=null, act=-1;
  function T(s){ var e=document.getElementById('i18n'); return (e&&JSON.parse(e.textContent).t[s])||s; }
  function pk(){ return P[box.querySelector('input[name=ft-pkg]:checked').value]; }
  function label(){ pay.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><b>'+T('Pay')+' '+pk().p+'</b><i></i><small>'+T('PayPal or card')+'</small>';
    var id=box.querySelector('input[name=ft-pkg]:checked').value;
    document.querySelectorAll('.ft-shots figure[data-for]').forEach(function(f){ f.hidden=f.dataset.for.split(' ').indexOf(id)<0; }); }
  function show(b){ document.querySelectorAll('.ft-shots img').forEach(function(i){ i.src=i.classList.contains('ms-wide')?b.art:b.img; });
    document.querySelectorAll('.ft-ex').forEach(function(e){ e.textContent=b.title; }); var by=document.querySelector('.ms-by'); if(by) by.textContent=T('by')+' '+b.author; }
  box.addEventListener('change', label); document.addEventListener('DOMContentLoaded', label); label();
  function vis(){ return items.filter(function(li){ return !li.hidden; }); }
  function open(o){ list.hidden=!o; find.setAttribute('aria-expanded', o?'true':'false'); }
  function filt(){ var q=chosen?'':find.value.trim().toLowerCase(); items.forEach(function(li){ li.hidden=!!q && li.dataset.s.indexOf(q)<0; li.classList.remove('on'); }); none.hidden=vis().length>0; act=-1; open(true); }
  function pick(li){ chosen=li.dataset.n; find.value=chosen; open(false); msg.textContent=msg0; show(B[li.dataset.v]); }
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
    if(!chosen){ msg.textContent=T('Choose your book first. Not listed? Submit it for free first.'); return; }
    var k=pk();
    if(window.gtag) window.gtag('event','begin_checkout',{link:k.l});
    window.open(k.l,'_blank','noopener');
    msg.innerHTML='PayPal opened in a new tab. After paying, reply to the PayPal receipt or <a href="mailto:'+mail+'?subject='+encodeURIComponent(k.n+': '+chosen)+'">email us</a> with <strong></strong> so we know which book it is.';
    msg.querySelector('strong').textContent=chosen;
    var t='PayPal opened in a new tab. After paying, reply to the PayPal receipt or email us with the title, so we know which book it is:';
    if(T(t)!==t){ msg.innerHTML=T(t)+' <strong></strong> (<a href="mailto:'+mail+'?subject='+encodeURIComponent(k.n+': '+chosen)+'">'+mail+'</a>)'; msg.querySelector('strong').textContent=chosen; }
  });
})();
</script>`;
const tile = (ico, title, text) => `<div class="dev-tile" data-ico="${ico}"><b>${title}</b><span>${text}</span></div>`;
const askQ = [
  ['Do I need a PayPal account?', 'No. The PayPal page also takes a debit or credit card without an account.'],
  ['How do you know which book I paid for?', `Reply to the PayPal receipt or email ${cfg.email} with the title.`],
  ['Can you use my own picture or trailer?', `Yes. Email them to ${cfg.email}. With Top spot your 1600×900 picture fills your slide.`],
  ['Can I book longer?', 'Yes. Month gives you 30 days. Featured, Boost and Top spot are 7 days each, and paid weeks run back to back.'],
  ['Can I pick the start date?', 'Yes. Write the date in your email. Without a date, the place starts within 24 hours of payment.'],
  ['What about refunds?', 'Each package is a one-time payment. If we cannot run your place, you get a full refund, and you can ask for a refund within 14 days of purchase.']];
const ftCover = `<img src="${GMW.img}" alt="${esc(GMW.title)} by ${esc(GMW.author)}" width="600" height="900" loading="lazy" decoding="async">`;
// /submit-book/ follows the submit page on I Love Web Games (Marko 30.12.2026); it sits after tile() and FEAT/PROMO
const SUB_FAQ = [
  ['Does it cost anything?', 'No. Listing is free and we take no share of your sales: your buy buttons lead to your own store.'],
  ['Do I have to give you exclusivity?', 'No. Sell and share your book anywhere else you like.'],
  ['Do I need to send the book file?', 'No. A link to your store or your site is enough. Add an EPUB, PDF or audiobook link only if you want readers to read or listen free here.'],
  ['Who keeps the rights?', 'You do. Free reading and listening happen only if you give us the files and tick the box in the form.'],
  ['Can I have my book removed?', `Yes. Email ${cfg.email} and we take it down.`],
  ['Is paying ever required?', 'No. A promoted place is optional and has no effect on whether your book is listed.']];
page('/submit-book/', `Submit your book free | ${cfg.name}`, 'Independent authors: list your book for free. Your own store, your rights, your own author page.', `<article class="text wide"><header class="dev-hero"><span class="eyebrow">For authors</span><h1>Submit your book</h1><p>Wrote a book? Put it in front of the readers on <strong>${esc(cfg.name)}</strong>: free and non-exclusive, and you can sell it here too. We check every book before it goes on the site and reply by email.</p><div class="hero-cta"><a class="btn" href="#sg">Submit your book</a><a class="ghost-cta" href="${B}/authors/">See our authors</a></div><div class="hx-fan" aria-hidden="true">${[...books.slice(0, 2), GMW, ...books.slice(2, 4)].map(b => `<img src="${b === GMW ? GMW.img : b.img}" alt="">`).join('')}</div></header>
<div class="sg-proof"><div><b>$0</b><span>listing fee</span></div><div><b>0%</b><span>of your sales</span></div><div><b>100%</b><span>of rights stay yours</span></div><div><b>${listed.length}</b><span>books on the site</span></div></div>
<aside class="sg-feature${/christmas/i.test(PROMO?.label || '') ? ' sg-xmas' : ''}"><div>${/christmas/i.test(PROMO?.label || '') ? `<b class="sg-xmas-h">${PROMO.label}</b>` : ''}<p class="sg-feature-k">Already listed here?</p><p class="sg-feature-t">Put your book in the large banner and the <strong>Sponsored</strong> row at the top of the home page${PROMO ? `, from <s>${FEAT.packages[0].price}</s> <strong>${FEAT.packages[0].promoPrice || FEAT.packages[0].price}</strong>` : ''}. Never required, and never part of the review.</p></div><a class="btn" href="${B}/featured/">Promote</a></aside>
<h2>What you get</h2>
<div class="dev-hub sg-get">${[
  ['\u{1F4B8}', 'It costs nothing', 'No listing fee and no review fee. We take no share of what your book earns elsewhere. If you sell it here, you get 80%.'],
  ['\u{1F4C4}', 'Your own book page', 'Cover, description and your buy buttons, built to be found on Google.'],
  ['\u{1F3E0}', 'Your own author page', 'All your books in one place, with a link you can put in your press kit.'],
  ['\u{1F517}', 'Buyers go to your store', `Your buy buttons lead where you choose: your site, Amazon or any other shop.`],
  ['\u{1F310}', 'Read and listen online', 'If you give us the files, readers can read your book or listen to it right on its page.'],
  ['\u{1F3C5}', 'A badge for your site', `A free "Featured on" badge that links to you here. <a href="${B}/badge/">Get the badge</a>.`],
  ['\u{1F501}', 'Non-exclusive, reversible', 'Publish anywhere else you like. One email is enough to have your book removed.'],
  ['\u{1F4E3}', 'Optional: a featured place', `The top of our home page for 7 or 30 days. <a href="${B}/featured/">How it works</a>.`]
].map(x => tile(...x)).join('')}</div>
<h2>What we are looking for</h2>
<ul class="dev-nots dev-yes"><li>Books you wrote yourself or have the rights to publish</li><li>A real cover and a short description</li><li>A working link to the book or to your site</li><li>Family-friendly content</li></ul>
<h2>What we turn down</h2>
<ul class="dev-nots"><li>Books you do not own the rights to</li><li>Adult content and hate</li><li>Pages with no real book behind them</li></ul>
<h2 id="sg">Send us your book</h2>
<div class="sg-send"><div class="sg-card">${leadForm('author', 'Submit my book', 'Thank you! We will reply by email.')}</div>
<aside><h3>How it works</h3>
<ol class="dev-steps"><li>You fill in the form, or email <a href="mailto:${cfg.email}?subject=My%20book">${cfg.email}</a> if you prefer.</li><li>We check the book, the cover and your links.</li><li>If it fits, we publish your book page and author page and reply with the links.</li></ol>
<h3>Good to know</h3><p>We use the details you send here to review your book and reply to you. See our <a href="${B}/privacy/">privacy policy</a>.</p></aside></div>
<h2>Questions authors ask</h2>
<div class="faq-list">${SUB_FAQ.map(([q, a]) => `<details class="faq-item"><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
<div class="dev-end"><p>Already listed here? Put your book at the top of our home page.</p><a class="btn" href="${B}/featured/">Promote</a></div></article>`);
page('/featured/', `Feature your book | ${cfg.name}`, 'Put your book at the top of our home page.', `<article class="text wide"><section class="dev-hero ft-art-hero ft-top"><span class="eyebrow">For authors</span><h1>Promote</h1><p>Already listed on ${esc(cfg.name)}? Put your book in the large banner and in the <strong>Sponsored</strong> row at the top of our home page.${PROMO ? ` Four packages, from <s>${PKGS[0].price}</s> ${PKGS[0].now}.` : ''}</p><div class="hero-cta"><a class="btn" href="#ft-buy">Choose a package</a><a class="ghost-cta" href="${B}/submit-book/">Submit your book</a></div><div class="hx-fan" aria-hidden="true">${[...books.slice(0, 2), GMW, ...books.slice(2, 4)].map(b => `<img src="${b === GMW ? GMW.img : b.img}" alt="">`).join('')}</div></section>
${PROMO ? `<p class="ft-promo${/christmas/i.test(PROMO.label) ? ' ft-xmas' : ''}"><strong>${PROMO.label}<i>:</i></strong> Lower prices on Featured, Boost and Month until 6 January 2027. The price on the button already includes it.</p>` : ''}
<p class="ft-slots">${freeSlots ? `<strong>${freeSlots} of ${FEAT.maxActive}</strong> places free right now. Your place starts within 24 hours, or on the date you pick.` : 'All places are taken. New buyers start as soon as a place frees up, in the order they paid.'}</p>
${buy}
<h2 id="ft-look">How your place looks</h2>
<p>Pick a package and your book above to see it in each place. Shown now: <em class="ft-ex">${esc(GMW.title)}</em>.</p>
<div class="ft-shots">${[
  ['', 'The large banner at the top', `<div class="ms-hero"><img class="ms-wide" src="${art(GMW)}" alt="" width="1600" height="900" loading="lazy" decoding="async"><small>Sponsored</small><b class="ft-ex">${esc(GMW.title)}</b></div>`],
  ['', 'The Sponsored row under it', `<b class="ms-h">Sponsored</b><div class="ms-row">${ftCover}<i></i><i></i><i></i></div>`],
  ['', 'The Indie Spotlight row', `<b class="ms-h">Indie Spotlight</b><div class="ms-row">${ftCover}<i></i><i></i><i></i></div>`],
  ['', 'A 2×2 tile in All books and your shelf', `<div class="ms-tile"><span>${ftCover}<em>Sponsored</em></span><i></i><i></i><i></i><i></i></div>`],
  ['boost month top', "Today's 10 books", `<b class="ms-h">Today's 10 books</b><div class="ms-row">${ftCover}<i></i><i></i><i></i></div><small class="ms-note">Sponsored: <span class="ft-ex">${esc(GMW.title)}</span></small>`],
  ['', 'Your own book page with buy links', `<div class="ms-page">${ftCover}<div><b class="ft-ex">${esc(GMW.title)}</b><small class="ms-by">by ${esc(GMW.author)}</small><span>Buy on your store</span><span>Your website</span></div></div>`]
].map(([only, t, m]) => `<figure${only ? ` data-for="${only}"` : ''}><div class="ms"><div class="ms-bar"></div>${m}</div><figcaption>${t}</figcaption></figure>`).join('')}</div>
<h2>What every package includes</h2>
<div class="dev-hub sg-get">${tile('\u{1F3E0}', 'The top of our home page', `7 days, or 30 with Month, in the banner and the Sponsored row, labelled Sponsored. At most ${FEAT.maxActive} paid books share it.`, true)}${tile('\u{1F5BC}', 'Your book, front and center', 'Cover, title and your buy links that lead to your own store.', true)}${tile('\u{1F3AC}', 'A YouTube Short of your book', 'Two with Month, on @ILoveAllBooksCom. Made from your cover and a passage of your book, or cut from your trailer if you send one.', true)}${tile('\u{1F4E2}', 'Posts on X', 'We post about your book on @ILoveAllBooks_ and tag you if you are on X: 3 posts with Featured, 4 with Boost (one shares your Short), 1 to 2 a week with Month.', true)}${tile('\u{23F1}', 'Live within 24 hours', 'Or on the date you pick, and we email you when it is live.', true)}${tile('\u{1F4CA}', 'Real numbers', 'Boost and Month come with a report: views of your Short, clicks from the search ad and visits to your book page. No estimates.', true)}${tile('\u{1F381}', 'The free listing stays free', 'Your author page and listing stay, paid or not.', true)}</div>
<h2>Who can buy</h2>
<ul class="dev-nots dev-yes"><li>Authors of books already listed on ${esc(cfg.name)}</li><li>Listing is free and checked first</li><li>Not listed yet? <a href="${B}/submit-book/">Submit your book</a></li></ul>
<h2>What money does not buy</h2>
<ul class="dev-nots"><li>A better place in the free book lists</li><li>A promised number of views or sales</li><li>Any badge or award</li></ul>
${bizBlock(BIZ.article, 'sponsored-article', `Not an author? Place one article on a books-related topic in our <a href="${B}/guides/">Book guides</a>.`, 'Sponsored article')}
${bizBlock(BIZ.category, 'category-top', 'Put your brand at the top of one of our shelves, for example Mystery.', 'Category sponsor')}
<h2>Questions</h2>
<div class="faq-list">${askQ.map(([q, a]) => `<details class="faq-item"><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
<p class="muted small">Details: <a href="${B}/refund-policy/">Refund policy</a> and <a href="${B}/terms/">Terms</a>.</p>
<div class="dev-end"><p>Pick a package and your book. It takes a minute.</p><a class="btn" href="#ft-buy">Choose a package</a></div></article>`);
for (const b of SPONSORS) page(`/books/${b.slug}/`, `${b.title} by ${b.author} | ${cfg.name}`, b.lead,
  `<article class="bk-page page"><img src="${b.img}" alt="${esc(b.title)} cover" width="600" height="900"><div><p>Sponsored</p><h1>${esc(b.title)}</h1><p>by ${authorLink(b.author)}</p><p>${esc(b.lead)}</p><div class="bk-buy">${b.buy.map(([t, h]) => `<a class="btn ghost" href="${h}" rel="sponsored noopener" target="_blank">${esc(t)}</a>`).join('')}</div></div></article>`);
const mail = `<a href="mailto:${cfg.email}">${cfg.email}</a>`;
const textPage = (path, title, desc, html) => page(path, `${title} | ${cfg.name}`, desc, `<article class="text page"><h1>${title}</h1>${html}</article>`);
page('/about/', `About | ${cfg.name}`, `About ${cfg.name}: free classics and books by independent authors, made by Door 404.`, `<article class="text wide"><header class="dev-hero"><span class="eyebrow">About us</span><h1>About us</h1><p>${esc(cfg.name)} is a place to read free classic books and to discover books by independent authors. It is made by <strong>Door 404</strong> from Novi Sad, Serbia.</p><div class="hero-cta"><a class="btn" href="${B}/all/">All books</a><a class="ghost-cta" href="${B}/authors/">Authors</a></div></header>
<div class="sg-proof home-proof"><a href="${B}/all/"><b>${books.length}</b><span>free classics</span></a><a href="${B}/categories/"><b>${Object.keys(CATS).length}</b><span>categories</span></a><a href="${B}/authors/"><b>${authorCount.length}</b><span>authors</span></a><a href="${B}/submit-book/"><b>$0</b><span>listing fee</span></a></div>
<h2>Our team</h2>
<div class="ab-who"><div class="ab-badge" aria-hidden="true">MP</div><div class="ab-who-t"><p class="ab-name">Marko Plavšić <span>Founder, Door 404 · Novi Sad, Serbia</span></p><p>Graduate engineer in entrepreneurial management. Since 2016 I have owned and run <a href="https://www.escaperoom.co.rs/" rel="noopener" target="_blank">Door 404</a>, an escape room in Novi Sad.</p><p>I design escape games and outdoor adventures, have published Android and web games, wrote a book, and have run SEO and Google Ads for my own businesses since 2016 (Google Ads certified). Before that, six years in banking.</p><p class="ab-links"><a class="ghost-cta" href="https://www.linkedin.com/in/marko-plav%C5%A1i%C4%87-6629709b/" rel="noopener" target="_blank">LinkedIn</a><a class="ghost-cta" href="${B}/contact/">${esc(cfg.email)}</a></p></div></div>
<div class="ab-who"><div class="ab-badge" aria-hidden="true">I</div><div class="ab-who-t"><p class="ab-name">Ivana <span>Games and books reviewer</span></p><p>Ivana reviews the books sent to us here and the games on <a href="https://ilovewebgames.com/" rel="noopener" target="_blank">I Love Web Games</a>.</p></div></div>
<h2>How a book gets on this site</h2>
<div class="dev-hub">
<div class="dev-tile" data-ico="🔁"><b>Free classics</b><span>The classics are public domain in the United States and come from Project Gutenberg. Read them online, or download them as EPUB or Kindle files.</span></div>
<div class="dev-tile" data-ico="🔎"><b>From authors, checked by us</b><span><a href="${B}/submit-book/">Submitting your book</a> is free. We check every book before it goes on the site.</span></div>
<div class="dev-tile" data-ico="🏅"><b>Your rights stay yours</b><span>Every listed author gets a book page and an author page, and the buy buttons lead to your own store.</span></div>
</div>
<h2>What makes us different</h2>
<div class="dev-hub">
<div class="dev-tile" data-ico="🔒"><b>No account</b><span>You open a book and read. There is nothing to sign up for.</span></div>
<div class="dev-tile" data-ico="⏱"><b>Carry on where you stopped</b><span>The reader saves your place on your own device.</span></div>
<div class="dev-tile" data-ico="🌍"><b>Made for phones</b><span>A light site that works on a phone, a tablet or a computer.</span></div>
</div>
<div class="dev-end"><p>Questions, ideas or a book of your own?</p><a class="btn" href="${B}/contact/">Get in touch</a></div></article>`);
const FAQ = [
  ['Are the books really free?', `Yes. The classics on ${cfg.name} are free to read and download, with no account and no payment.`],
  ['Is it legal to download them?', 'The classics are public domain in the United States and come from Project Gutenberg. Copyright rules differ between countries, so check the law where you live.'],
  ['Which formats can I download?', 'You can read in the browser, or download EPUB (most readers and phones) or a Kindle file.'],
  ['How do I read an EPUB on my phone?', 'On iPhone and iPad open the file with Apple Books. On Android use Google Play Books or another EPUB reader.'],
  ['I wrote a book. How do I get it listed?', 'Send it through the Submit your book form. Listing is free, we check every book, and you keep all rights. Buy buttons lead to your own store.'],
  ['What does a paid place give me?', 'A slide with your cover at the top of the home page, labelled Sponsored, and a page with your buy links, for 7 or 30 days. We do not promise views or sales.'],
  ['Who runs the site?', 'Door 404 from Novi Sad, Serbia.']];
page('/faq/', `FAQ | ${cfg.name}`, 'Questions about free eBooks, formats and listing your book.', `<article class="text page"><h1>Questions and answers</h1>${FAQ.map(([q, a]) => `<h2>${q}</h2><p>${a}</p>`).join('')}</article>`, '',
  { jsonld: { '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) } });
const BADGE = `<a href="${cfg.url}/" target="_blank" rel="noopener"><img src="${cfg.url}/assets/featured-badge.svg" alt="Featured on ${cfg.name}" width="230" height="56"></a>`;
textPage('/badge/', 'Badge for authors', 'A free badge for authors whose book is listed on I Love All Books.', `<p>Is your book listed here? Put this badge on your website. Readers who click it find free books and yours among them.</p>
<p class="bdg-color"><b>Badge color</b> <label><input type="radio" name="bdg-color" value="" checked> Dark</label> <label><input type="radio" name="bdg-color" value="-white"> White</label></p>
<p class="bdg-prev"><img src="${B}/assets/featured-badge.svg" alt="Featured on ${esc(cfg.name)}" width="230" height="56"></p>
<pre class="bdg-code"><code>${esc(BADGE)}</code></pre>
<p><button class="btn" type="button" data-copy>Copy code</button></p>
<h2>Rather use a text link?</h2>
<p>A plain link is just as welcome as a badge. No image needed.</p>
<pre class="bdg-code"><code>${esc(`<a href="${cfg.url}/" target="_blank" rel="noopener">Find my book on ${cfg.name}</a>`)}</code></pre>
<p>To send visitors straight to your author page, replace the address in <b>href</b> with the address of that page. Not listed yet? <a href="${B}/submit-book/">Submit your book for free</a>.</p>
<script>[].slice.call(document.querySelectorAll('input[name="bdg-color"]')).forEach(function(r){r.addEventListener('change',function(){var swap=function(u){return u.replace(/(-white)?\\.svg/,r.value+'.svg')};var i=document.querySelector('.bdg-prev img'),c=document.querySelector('.bdg-code code');i.src=swap(i.getAttribute('src'));c.textContent=swap(c.textContent)})})</script>`);
textPage('/contact/', 'Contact', `Contact ${cfg.name}.`, `<p>Email us at ${mail}. We answer questions from readers and authors, corrections and removal requests.</p>
<h2>Authors</h2><p>Wrote a book? <a href="${B}/submit-book/">Submit it here</a> and we will take a look.</p>
<h2>Copyright concerns</h2><p>If you believe a book on this site infringes your rights, email us with the page address and details, and we will review and remove it promptly.</p>`);
textPage('/privacy/', 'Privacy Policy', 'What we store and why.', `<p class="muted">Last updated: 1 January 2027</p>
<p>${esc(cfg.name)} is run by Door 404, Novi Sad, Serbia. Contact: ${mail}.</p>
<h2>What we store</h2><p>Only what you send through our forms: your email, your name and the book details, plus the page you came from. We use it to reply to you, to list your book, or to send news about free books if you signed up.</p>
<h2>Purchases</h2><p>When you buy a book, PayPal takes the payment. We receive your name, email and what you bought, and use them to send the download and handle refunds. From authors who sell here we also keep the PayPal address for their payments.</p>
<h2>Where it is kept</h2><p>Form data is stored with Supabase, our database provider. The site is hosted on GitHub Pages, which records technical data such as IP addresses in its server logs. We do not sell your data.</p>
<h2>Cookies</h2><p>We use Google Analytics to count visits and Adsterra to show banner ads. They can set cookies and receive technical data such as your IP address and browser type. In the EEA, the UK and Switzerland analytics cookies and ads stay off until you accept, and you can change your choice with “Cookie settings” at the bottom of any page. We also use Ahrefs Web Analytics, which works without cookies. Your light or dark theme choice and your cookie choice are saved in your browser.</p>
<h2>Your rights</h2><p>Write to ${mail} to see, correct or delete your data, or to leave the email list.</p>`);
textPage('/terms/', 'Terms of Use', 'Terms of use.', `<p class="muted">Last updated: 1 January 2027</p>
<h2>1. The service</h2><p>${esc(cfg.name)} lists free public domain books and books by independent authors. Free classics are hosted by Project Gutenberg and are public domain in the United States; check the law in your country. Books of independent authors are sold by their own stores, under those stores' terms.</p>
<h2>2. Submitting a book</h2><p>Submit only a book you wrote or have the right to promote. You allow us to show its title, cover, description and buy links on the site. We may decline or remove any listing. To remove your book, write to ${mail}.</p>
<h2>3. No warranty</h2><p>The site is provided as is. To the extent permitted by law, we are not liable for damages arising from its use or from links to other sites.</p>
<h2>4. Paid places</h2><p>Authors can buy a place for their book: a slide with its cover in the banner at the top of the home page, labelled Sponsored, and a book page with buy links, for the number of days in the chosen package. It is a one-time payment through PayPal. The place starts within 24 hours after we have your payment and book details. We may decline a book; you then get a full refund. We do not promise views or sales. Prices can change; you pay the price shown when you buy.</p>
<h2>Books for sale</h2><p>Some books have a Buy button. We take the payment and deliver the download, and the author gets the share set out on <a href="${B}/sell/">Sell your book</a>.</p>
<h2>5. Contact</h2><p>${mail}</p>`);
// laid out like /shop/ on I Love Web Games: our own title as a large card, then the authors' books
const forSale = [...SOLD, ...books.filter(b => SHOP.items[b.slug])];
page('/shop/', `Books for sale | ${cfg.name}`, 'Books you can buy.', `<article class="text wide"><header class="dev-hero"><span class="eyebrow">Shop</span><h1>Books for sale</h1><p>Books you can buy.</p></header><div class="il-grid"><article class="il-card il-own">
<a class="il-media" href="${B}/books/${GMW.slug}/" style="--t:url('${GMW.cardArt}')" aria-label="${esc(GMW.title)}"><img src="${GMW.cardArt}" alt="${esc(GMW.title)}" width="1200" height="675" loading="lazy" decoding="async" style="object-fit:cover!important"></a>
<div class="il-body"><h3><a href="${B}/books/${GMW.slug}/">${esc(GMW.title)}</a></h3>
<p class="il-by">by ${esc(GMW.author)}</p>
<p class="il-desc">${esc(GMW.lead)}</p>
<div class="il-foot"><span class="il-date">Paperback and hardcover</span><a class="btn" href="${GMW.amazon[0][1]}" rel="noopener" target="_blank">Buy on Amazon</a></div></div>
</article></div>${forSale.length ? `<div class="bk-grid">${forSale.map(card).join('')}</div>` : ''}<div class="dev-end"><p>Written a book? Sell it here and keep 80%.</p><a class="btn" href="${B}/sell/">Sell your book</a></div></article>`);
// /seller/ exists only once the Google client ID is in site.config.json (no dead sign-in button). Same dashboard as on I Love Web Games.
if (cfg.googleClientId) textPage('/seller/', 'Seller dashboard', 'Your sales, earnings and payouts.', `<div id="seller" data-sb="https://pxjlcbjwdalctlyeljql.supabase.co" data-key="sb_publishable_bl8XkH55cD8R7M0cdpe6Xw_5osxFI1k" data-client="${cfg.googleClientId}"><p>For authors who sell here. Sign in with the Google account that uses the e-mail from your sell form.</p><div class="sl-login"></div><p class="sl-msg" role="status"></p><div class="sl-dash"></div></div><script src="${B}/assets/seller.js" defer></script>`);
page('/sell/', `Sell your book | ${cfg.name}`, 'Sell your ebook here: upload it, set the price and get 80%.', `<article class="text wide"><header class="dev-hero"><span class="eyebrow">For authors</span><h1>Sell your book</h1><p>Upload your book, set a price and keep <strong>80%</strong> of every sale.</p><div class="hero-cta"><a class="btn" href="#sell-form">Upload your book</a></div></header>
<div class="sg-proof"><div><b>80%</b><span>is yours</span></div><div><b>$1+</b><span>you set the price</span></div><div><b>$10</b><span>monthly payout from</span></div><div><b>0</b><span>listing fee</span></div></div>
<div class="sg-send" id="sell-form"><div class="sg-card">${leadForm('seller', 'Sell my book', 'Thank you! We check the book and write to you by email.')}</div>
<aside>${cfg.googleClientId ? `<h3>Already selling?</h3><p><a href="${B}/seller/">Open your seller dashboard</a>: sales, earnings and payouts.</p>` : ''}<h3>How it works</h3>
<ol class="dev-steps"><li>Upload your book and its cover, set the price and add your PayPal email.</li><li>We check the book and put a Buy button on its page.</li><li>The buyer pays with PayPal or a card. We email the download within 24 hours.</li><li>Once a month we send you your money, when your balance is $10 or more.</li></ol>
<h3>What you get</h3>
<ul><li>Your book page with your name, a Buy button and your price.</li><li>Your author page that lists your books.</li><li>Everything a free submission gets: a book page built to be found on Google and a place in our New list.</li><li>A place for your book in our Shop, with the price on its card.</li><li>A <a href="${B}/badge/">badge</a> for your website.</li></ul>
<h3>Good to know</h3>
<p>You get 80% of what we receive after PayPal's fee, and refunds are taken out of that balance. The book stays yours: sell it anywhere else too, and ask us to stop at any time. Sell only what you wrote or have the right to sell. To start or change a discount later, just email us the sale price and the last day.</p>
<p>If a download does not arrive or does not work, the buyer gets a full refund within 14 days.</p>
<p class="muted">Questions: ${mail}</p></aside></div></article>`);
textPage('/refund-policy/', 'Refund Policy', 'Refunds for paid places and books.', `<p class="muted">Last updated: 30 December 2026</p>
<p>If we cannot run your paid place, you get a full refund. You can also ask for a refund within 14 days of purchase. Write to ${mail} with the email address you paid with, or reply to your PayPal receipt. Refunds go back to the original payment method through PayPal.</p>`);
page('/404.html', `Page not found | ${cfg.name}`, 'Page not found.', `<div class="page" style="text-align:center"><img class="owl-404" src="${B}/assets/owl/question.webp" alt="" width="360" height="360"><h1>Page not found</h1><p><a href="${B}/">Back to the home page</a></p></div>`);

// /ask/ is a preview the owner is still judging: not in the menu, not in the sitemap, not indexed
const askData = books.map(b => ({ s: b.slug, t: b.title, a: b.author, c: b.cat, d: ABOUT.books[b.id].about, w: TEXT[b.id]?.words }));
page('/ask/', `Ask | ${cfg.name}`, 'Tell us what you feel like reading.', `<article class="text page"><h1>Ask for a book</h1><p>Tell me what you feel like reading.</p><div class="ask-log" aria-live="polite"></div><form class="ask-form" data-ask data-base="${B}"><input name="q" maxlength="200" placeholder="A short mystery, faith, the sea..." aria-label="Your question" autocomplete="off"><button class="btn" type="submit">Ask</button></form></article><script type="application/json" id="ask-data">${JSON.stringify(askData).replace(/</g, '\\u003c')}</script><script src="${B}/assets/ask.js" defer></script>`);
urls.pop();
fs.writeFileSync('dist/ask/index.html', fs.readFileSync('dist/ask/index.html', 'utf8').replace('<meta name="description"', '<meta name="robots" content="noindex">\n<meta name="description"'));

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

${Object.entries(CATS).map(([k, v]) => `\n## ${v}\n` + books.filter(b => b.cat === k).map(b => `- [${b.title} by ${b.author}](${cfg.url}/books/${b.slug}/): ${ABOUT.books[b.id].about}`).join('\n')).join('\n')}
`);
fs.writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${cfg.url}/sitemap.xml\n`);
translate('dist', cfg.url);
console.log(`built ${books.length + 1} books, ${urls.length} pages`);

// Home page SEO guard (Marko 31.12.2026: keep the score up): the build fails if one of these slips
{
  const h = (await import('node:fs')).readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
  const title = h.match(/<title>(.*?)<\/title>/s)[1], desc = h.match(/name="description" content="([^"]*)"/)[1];
  const bad = [
    (h.match(/<h1[ >]/g) || []).length !== 1 && 'exactly one h1',
    (title.length < 30 || title.length > 65) && `title length ${title.length}`,
    (desc.length < 70 || desc.length > 160) && `description length ${desc.length}`,
    (h.match(/<(b|strong)[ >]/g) || []).length > 49 && 'more than 49 bold tags',
    (h.match(/<img [^>]*>/g) || []).some(i => !i.includes(' alt=')) && 'image without alt'
  ].filter(Boolean);
  if (bad.length) throw new Error(`Home SEO check failed: ${bad.join(', ')}`);
}
