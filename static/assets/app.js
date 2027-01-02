(function(){
  const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
  // mobile menu
  const mb = $('[data-menu]'), drawer = $('.drawer'), dbg = $('.drawer-bg');
  const setMenu = o => { document.body.classList.toggle('menu-open', o); if (mb) mb.setAttribute('aria-expanded', o); if (drawer) drawer.hidden = !o; if (dbg) dbg.hidden = !o; };
  if (mb) mb.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('[data-menu-close]').forEach(x => x.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  // home: every section is one row of same-size cards, moved left and right (Marko 29.12.2026)
  if (document.body.classList.contains('home') && !document.body.classList.contains('book-page')) {
    $$('.home section.trio-spon, .home section.trio-indie, .home section.trio-ours, .home .grid, .home .cat-games, .home .t10').forEach(el => {
      el.classList.add('car');
      const head = el.querySelector(':scope > .trio-head');
      const wrap = document.createElement('div'); wrap.className = 'car-wrap';
      const track = head ? document.createElement('div') : el;
      if (head) { track.className = 'car-track'; [...el.children].filter(c => c !== head).forEach(c => track.appendChild(c)); el.appendChild(wrap); wrap.appendChild(track); }
      else { track.classList.add('car-track'); el.parentNode.insertBefore(wrap, el); wrap.appendChild(el); }
      const btns = [-1, 1].map(dir => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'car-btn ' + (dir < 0 ? 'prev' : 'next');
        b.setAttribute('aria-label', dir < 0 ? 'Scroll left' : 'Scroll right'); b.textContent = dir < 0 ? '\u2039' : '\u203A';
        b.addEventListener('click', () => track.scrollBy({ left: dir * track.clientWidth * 0.85, behavior: 'smooth' }));
        wrap.appendChild(b); return b;
      });
      const sync = () => { btns[0].hidden = track.scrollLeft < 8; btns[1].hidden = track.scrollLeft > track.scrollWidth - track.clientWidth - 8; };
      track.addEventListener('scroll', sync, { passive: true });
      new ResizeObserver(sync).observe(track);
    });
  }

  // translated pages (/es/ /pt/ /de/ /fr/ /zh/) carry their own prefix and the few phrases written here
  const I18N = JSON.parse(document.getElementById('i18n')?.textContent || '{"pre":"","t":{}}');
  const tx = s => I18N.t[s] || s;
  // header search: live list of matching books (title or author) while typing, as on I Love Web Games
  const hs = $('.top .search input');
  if (hs) {
    const form = hs.closest('form');
    const box = document.createElement('ul'); box.className = 'hs-list'; box.hidden = true; box.setAttribute('role', 'listbox');
    form.appendChild(box); hs.setAttribute('role', 'combobox'); hs.setAttribute('aria-expanded', 'false');
    let rows = null, loading = null, act = -1;
    const h = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const load = () => loading || (loading = fetch('/search.json').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(d => {
      rows = d.map(([id, title, img, author]) => ({ id, title, img, author, t: title.toLowerCase(), hay: `${title} ${author}`.toLowerCase() }));
    }).catch(err => { loading = null; console.error('search list', err); }));
    const close = () => { box.hidden = true; hs.setAttribute('aria-expanded', 'false'); act = -1; };
    const show = () => {
      const q = hs.value.trim().toLowerCase();
      if (q.length < 2 || !rows) return close();
      const words = q.split(/\s+/);
      const hits = rows.filter(b => words.every(w => b.hay.includes(w))).sort((a, b) => b.t.startsWith(q) - a.t.startsWith(q)).slice(0, 6);
      box.innerHTML = hits.map(b => `<li role="option"><a href="${I18N.pre}/books/${b.id}/"><img src="${h(b.img)}" alt="" width="32" height="48"><span><b>${h(b.title)}</b><small>${h(b.author)}</small></span></a></li>`).join('')
        + `<li class="hs-all"><a href="${form.getAttribute('action')}?q=${encodeURIComponent(hs.value.trim())}">${tx(hits.length ? 'See all results' : 'No exact match. Search all books')} \u203A</a></li>`;
      act = -1; box.hidden = false; hs.setAttribute('aria-expanded', 'true');
    };
    hs.addEventListener('focus', () => load().then(show));
    hs.addEventListener('input', () => load().then(show));
    hs.addEventListener('keydown', e => {
      const items = [...box.querySelectorAll('li')];
      if (box.hidden || !items.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); if (act >= 0) items[act].classList.remove('on');
        act = (act + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items[act].classList.add('on');
      } else if (e.key === 'Enter' && act >= 0) { e.preventDefault(); location.href = items[act].querySelector('a').href; }
      else if (e.key === 'Escape') close();
    });
    document.addEventListener('click', e => { if (!form.contains(e.target)) close(); });
  }

  // sound button on a playing trailer (Marko 1.1.2027): videos start muted, one sound at a time
  let loud = null;
  const soundButton = (host, set) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'snd'; b.hidden = true;
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path class="x" d="M17 9l5 6M22 9l-5 6"/><path class="w" d="M17 8.5a5 5 0 010 7M19.5 6a8.5 8.5 0 010 12"/></svg>';
    const paint = on => { b.classList.toggle('on', on); b.setAttribute('aria-label', on ? 'Mute' : 'Unmute'); };
    const api = {
      mute() { set(false); paint(false); if (loud === api) loud = null; },
      show(visible) {
        b.hidden = !visible;
        if (!visible) return api.mute();
        // bottom right corner of the picture, wherever the layout puts it (phone rows have it on the left)
        const m = host.querySelector('.pv-media, .trio-media') || host;
        const box = m === host ? { l: 0, t: 0 } : { l: m.offsetLeft, t: m.offsetTop };
        b.style.left = (box.l + m.offsetWidth - b.offsetWidth - 8) + 'px';
        b.style.top = (box.t + m.offsetHeight - b.offsetHeight - 8) + 'px';
      }
    };
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (loud === api) return api.mute(); if (loud) loud.mute(); set(true); paint(true); loud = api; });
    b.addEventListener('pointerdown', e => e.stopPropagation());
    paint(false); host.appendChild(b); return api;
  };
  const videoSound = (v, host) => {
    // our own recorded clips have no sound track, so no button on them
    const src = v.getAttribute('src') || (v.querySelector('source') || {}).src || '';
    if (src && !/^https?:/.test(src)) return;
    const s = soundButton(host, on => { v.muted = !on; });
    v.addEventListener('playing', () => s.show(true));
    v.addEventListener('pause', () => s.show(false));
  };

  // Home top row, Prime Video layout: large cards, dots page through them (Marko 29.12.2026).
  const track = $('.pv-track');
  if (track) {
    const dots = $('.pv-dots');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData);
    const wide = matchMedia('(min-width: 981px) and (hover: hover)').matches;
    const cards = () => $$('.pv-card', track).filter(c => c.offsetParent);
    const left = c => c.offsetLeft + c.offsetWidth / 2 - track.clientWidth / 2;
    const page = () => cards().reduce((best, c, i) => Math.abs(left(c) - track.scrollLeft) < Math.abs(left(cards()[best]) - track.scrollLeft) ? i : best, 0);
    const go = i => track.scrollTo({ left: left(cards()[(i + cards().length) % cards().length]), behavior: calm ? 'auto' : 'smooth' });
    // a developer's YouTube video plays muted over the cover: desktop only, created when its card is first seen
    const youtube = box => {
      if (box.querySelector('iframe') || calm || !wide) return;
      const from = +box.dataset.from, to = +box.dataset.to;
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${box.dataset.yt}?autoplay=1&mute=1&controls=0&playsinline=1&rel=0&enablejsapi=1&start=${from}`;
      f.allow = 'autoplay; encrypted-media'; f.tabIndex = -1; f.title = '';
      f.setAttribute('aria-hidden', 'true'); f.referrerPolicy = 'strict-origin-when-cross-origin';
      const say = (func, args) => f.contentWindow && f.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), 'https://www.youtube-nocookie.com');
      const sound = soundButton(box.parentElement, on => say(on ? 'unMute' : 'mute', []));
      box.sound = sound;
      f.addEventListener('load', () => {
        setTimeout(() => { f.classList.add('on'); sound.show(true); }, 2500);
        setInterval(() => { say('seekTo', [from, true]); say('playVideo', []); }, (to - from) * 1000);
      });
      box.appendChild(f);
    };
    const seen = new IntersectionObserver(es => es.forEach(e => {
      const v = $('video', e.target);
      if (!e.isIntersecting) { if (v) v.pause(); if (e.target.sound) e.target.sound.mute(); return; }
      if (v && !calm) v.play().catch(() => {});
      if (e.target.dataset.yt) youtube(e.target);
    }), { threshold: .6 });
    $$('.pv-media', track).forEach(m => { const v = $('video', m); if (v) videoSound(v, m.parentElement); seen.observe(m); });
    const mark = () => [...dots.children].forEach((d, n) => d.classList.toggle('on', n === page()));
    const build = () => {
      dots.textContent = '';
      if (cards().length > 1) for (let n = 0; n < cards().length; n++) {
        const d = document.createElement('button'); d.type = 'button'; d.setAttribute('aria-label', `${n + 1} / ${cards().length}`);
        d.addEventListener('click', () => go(n)); dots.appendChild(d);
      }
      mark();
    };
    track.addEventListener('scroll', mark, { passive: true });
    addEventListener('resize', build);
    build();
    // dragging with the mouse moves one slide in that direction
    let start = 0;
    track.addEventListener('pointerdown', () => { start = page(); });
    track.addEventListener('dragged', e => go(Math.max(0, Math.min(cards().length - 1, start + e.detail))));
    let over = false;
    track.addEventListener('mouseenter', () => { over = true; });
    track.addEventListener('mouseleave', () => { over = false; });
    if (!calm) setInterval(() => { if (!over && !loud && cards().length > 1 && document.visibilityState === 'visible' && scrollY < 200) go(page() + 1); }, 3000);
  }

})();
// light / dark mode toggle (choice remembered in this browser)
(function () {
  var root = document.documentElement, meta = document.querySelector('meta[name="theme-color"]');
  function apply(t) { if (t === 'light') root.dataset.theme = 'light'; else delete root.dataset.theme; if (meta) meta.content = t === 'light' ? '#f6f7fc' : '#0f1720'; }
  apply(root.dataset.theme === 'light' ? 'light' : 'dark');
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-theme-toggle]'); if (!b) return;
    var t = root.dataset.theme === 'light' ? 'dark' : 'light'; apply(t);
    try { localStorage.setItem('theme', t); } catch (err) {}
  });
})();

// Home rows: hold the mouse button on a picture and drag the row (Marko 29.12.2026). Touch already scrolls by itself.
document.querySelectorAll('.home .car-track, .home .pv-track').forEach(track => {
  let from = null, left = 0, moved = false;
  track.addEventListener('dragstart', e => e.preventDefault());
  track.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    from = e.clientX; left = track.scrollLeft; moved = false;
  });
  addEventListener('pointermove', e => {
    if (from === null) return;
    const d = e.clientX - from;
    if (!moved && Math.abs(d) < 6) return;
    moved = true; track.classList.add('drag'); track.scrollLeft = left - d;
  });
  addEventListener('pointerup', e => {
    if (from === null) return;
    const dir = Math.sign(from - e.clientX);
    from = null; track.classList.remove('drag');
    if (moved && dir) track.dispatchEvent(new CustomEvent('dragged', { detail: dir }));
  });
  // letting go after a drag must not open the game under the pointer
  track.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
});


// cookie consent (same as I Love Web Games): ask in Europe only, everyone else keeps the defaults
(() => {
  const box = document.querySelector('[data-consent]');
  if (!box) return;
  let choice = null; try { choice = localStorage.getItem('consent'); } catch (e) {}
  const inEurope = /^(Europe|Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe))/.test(Intl.DateTimeFormat().resolvedOptions().timeZone || '');
  if (!choice && inEurope) box.hidden = false;
  // Adsterra banners (display + native only), loaded as on I Love Web Games. Every banner tag reads the same global
  // atOptions, so they load one after another, after the first tap or scroll or 3 s after load.
  const AD_HOST = 'https://bauval.org';
  const AD_BANNER = { lead_d: ['929811d1792508ec8ef77c6436ccb116', 728, 90], lead_m: ['323e055522b5bbd0bb20fe91ed1cfd93', 320, 50], side: ['b877517650290a2c10332076b0ee2978', 300, 250], rail: ['44bb9b82d4d3c4ea414acf80608e4e76', 160, 600] };
  const AD_NATIVE = 'b6b57af27e0f4050ed47c024b28bc414';
  // Off on both sites (Marko 31.12.2026: "ugasi"). On I Love Web Games, Google Ads disapproved ads as "Compromised
  // Site" the day Adsterra went up.
  const ADS_ON = false;
  let adsStarted = false;
  const loadAds = async () => {
    if (!ADS_ON || adsStarted || !document.querySelector('[data-ad]')) return;
    adsStarted = true;
    const banner = (slot, [key, width, height]) => new Promise(done => {
      window.atOptions = { key, format: 'iframe', height, width, params: {} };
      const s = document.createElement('script');
      s.dataset.cfasync = 'false'; s.src = `${AD_HOST}/22/${key}`;
      s.onload = () => done();
      s.onerror = () => { s.remove(); slot.style.minHeight = ''; done(); }; // ad blocker: leave no empty gap
      slot.style.minHeight = height + 'px'; slot.appendChild(s);
    });
    const wide = matchMedia('(min-width: 760px)').matches;
    for (const slot of document.querySelectorAll('[data-ad="lead"]')) {
      await banner(slot, AD_BANNER[wide ? 'lead_d' : 'lead_m']);
    }
    const rail = document.querySelector('[data-ad="rail"]');
    if (rail && matchMedia('(min-width: 1900px)').matches) await banner(rail, AD_BANNER.rail);
    const side = document.querySelector('[data-ad="side"]');
    if (side && matchMedia('(min-width: 1100px)').matches && side.parentElement.offsetParent) await banner(side, AD_BANNER.side);
    const pad = document.querySelector('[data-ad="box"]');
    if (pad) await banner(pad, AD_BANNER.side);
    const nat = document.querySelector('[data-ad="native"]');
    if (nat) {
      nat.innerHTML = `<div id="container-${AD_NATIVE}"></div>`;
      const s = document.createElement('script');
      s.async = true; s.dataset.cfasync = 'false'; s.src = `${AD_HOST}/21/${AD_NATIVE}`;
      s.onerror = () => { nat.innerHTML = ''; };
      nat.appendChild(s);
    }
  };
  if (choice ? choice.includes('"all"') : !inEurope) {
    const top = document.querySelector('[data-ad="lead"]');
    if (ADS_ON && top) top.style.minHeight = matchMedia('(min-width: 760px)').matches ? '90px' : '50px';   // room first, so the page does not jump
    let asked = false;
    const go = () => { if (!asked) { asked = true; loadAds(); } };
    addEventListener('pointerdown', go, { once: true, passive: true }); addEventListener('scroll', go, { once: true, passive: true });
    addEventListener('load', () => setTimeout(go, 3000));
  }
  const set = v => {
    try { localStorage.setItem('consent', JSON.stringify({ v, t: Date.now() })); } catch (e) {}
    box.hidden = true;
    if (window.gtag) { const g = v === 'all' ? 'granted' : 'denied'; window.gtag('consent', 'update', { ad_storage: g, ad_user_data: g, ad_personalization: g, analytics_storage: g }); }
    if (v === 'all') loadAds();
  };
  box.querySelector('[data-consent-accept]').addEventListener('click', () => set('all'));
  box.querySelector('[data-consent-reject]').addEventListener('click', () => set('essential'));
  document.querySelectorAll('[data-consent-open]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); box.hidden = false; }));
})();

// share and copy buttons, and Google Analytics events for the actions that matter
document.addEventListener('click', async e => {
  const share = e.target.closest('[data-share]'), copy = e.target.closest('[data-copy]'), a = e.target.closest('a[href]');
  const track = (name, data) => window.gtag && window.gtag('event', name, data);
  if (share) {
    track('share', { page: location.pathname });
    if (navigator.share) { try { await navigator.share({ title: document.title, url: location.href }); } catch (err) {} }
    else { await navigator.clipboard.writeText(location.href); share.title = tx('Link copied'); share.classList.add('on'); }
  }
  if (copy) { await navigator.clipboard.writeText(document.querySelector('.bdg-code code').textContent); copy.textContent = tx('Copied'); }
  if (!a) return;
  if (a.href.includes('paypal.com')) track('begin_checkout', { link: a.href });
  else if (a.href.includes('gutenberg.org/ebooks/')) track('book_open', { link: a.href });
  else if (/amazon\.com|godmanandwoman\.com/.test(a.href)) track('buy_click', { link: a.href });
});

// book pages (reader, favourite, votes, comments, random book), after the game pages on I Love Web Games
(function(){
  const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
  const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const count = (kind, slug) => { const K = 'sb_publishable_bl8XkH55cD8R7M0cdpe6Xw_5osxFI1k';
    fetch('https://pxjlcbjwdalctlyeljql.supabase.co/rest/v1/site_events', { method: 'POST', keepalive: true, headers: { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ kind, slug }) })
      .then(r => { if (!r.ok) console.error('counter', r.status); }).catch(e => console.error('counter', e)); };
  const p = $('[data-book]');
  if (p) {
    const stage = $('.stage', p), slug = p.dataset.slug;
    const read = $('[data-read]', p);
    const open = () => {
      if ($('iframe', stage)) return;
      const f = document.createElement('iframe'); f.src = read.dataset.read; f.title = p.dataset.title;
      stage.appendChild(f); p.classList.add('reading', 'live');
      $('.bar', p).insertBefore($('.bh-icons', p), $('[data-fs]', p)); // favorite, votes and share stay reachable while reading
      if (window.gtag) window.gtag('event', 'book_read', { book: slug });
    };
    if (read) read.addEventListener('click', () => { open(); p.scrollIntoView({ block: 'start' }); });
    const fs = $('[data-fs]', p);
    if (fs) fs.addEventListener('click', () => {
      if (!p.requestFullscreen) { location.href = read.dataset.read; return; }
      open();
      (document.fullscreenElement ? document.exitFullscreen() : p.requestFullscreen()).catch(e => console.error('fullscreen', e));
    });
    const fav = $('[data-fav]', p);
    const paint = () => { const on = store.get('favs', []).includes(slug); fav.classList.toggle('on', on); $('.ic', fav).className = `ic ic-h-mark${on ? '-on' : ''}`; };
    fav.addEventListener('click', () => { const f = store.get('favs', []); store.set('favs', f.includes(slug) ? f.filter(x => x !== slug) : [slug, ...f]); paint(); });
    paint();
  }
  $$('[data-random]').forEach(el => el.addEventListener('click', async () => {
    try {
      const list = (await (await fetch('/search.json')).json()).filter(b => b[0] !== el.dataset.cur);
      location.href = `${I18N.pre}/books/${list[Math.floor(Math.random() * list.length)][0]}/`;
    } catch (e) { console.error('random book', e); }
  }));

  // the like button in the hero
  const voteBlock = $('[data-vote]');
  if (voteBlock) {
    const slug = voteBlock.dataset.slug, key = 'vote:' + slug, ub = $('[data-up]', voteBlock);
    let up = +$('b', ub).textContent || 0;
    const paint = () => { $('b', ub).textContent = up; ub.classList.toggle('on', store.get(key, null) === 'up'); };
    ub.addEventListener('click', () => {
      if (store.get(key, null)) return; // one vote per browser
      store.set(key, 'up'); count('up', slug); up++;
      paint();
    });
    try { // live counts, because the page itself is rebuilt only once a day
      const K = 'sb_publishable_bl8XkH55cD8R7M0cdpe6Xw_5osxFI1k';
      fetch('https://pxjlcbjwdalctlyeljql.supabase.co/rest/v1/rpc/game_vote_counts', { method: 'POST', headers: { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json' }, body: JSON.stringify({ s: slug }) })
        .then(r => r.json()).then(rows => { const r = rows && rows[0]; if (!r) return; up = +r.up || 0; paint(); }).catch(() => {});
    } catch {}
    paint();
  }

  // comments under a game (Marko 19.12.2026: they show right away, like on social networks).
  // A simple filter stops links and abuse before posting; the nightly moderation can still hide one later.
  // Keep COMMENT_BLOCK in step with the same regex in scripts/build.mjs.
  const COMMENT_BLOCK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|xyz|ru|ly|gg|co|me|info|top|site|online|shop|app|biz)\b|fuck|shit|cunt|nigg|fagg|porn|xxx|casino|viagra|escort|bitcoin|crypto|telegram|whatsapp)/i;
  const cf = $('[data-comment]');
  if (cf) {
    const K = 'sb_publishable_bl8XkH55cD8R7M0cdpe6Xw_5osxFI1k', SB = 'https://pxjlcbjwdalctlyeljql.supabase.co/rest/v1/game_comments';
    const talk = cf.closest('.talk'), hide = new Set((cf.dataset.hide || '').split(',').filter(Boolean));
    const escH = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const render = rows => {
      if (!rows.length) return;
      let list = $('.talk-list', talk);
      if (!list) { list = document.createElement('ol'); list.className = 'talk-list'; const e = $('.talk-empty', talk); e ? e.replaceWith(list) : talk.appendChild(list); }
      list.innerHTML = rows.map(c => { const d = String(c.created_at).slice(0, 10); return `<li><div class="talk-h"><b>${escH(c.name)}</b><time datetime="${d}">${d}</time></div><p>${escH(c.body)}</p></li>`; }).join('');
      const n = $('.talk-n', talk); if (n) n.textContent = `(${rows.length})`;
    };
    let shown = [];
    fetch(`${SB}?select=id,name,body,created_at&slug=eq.${encodeURIComponent(cf.dataset.slug)}&order=created_at.desc&limit=200`, { headers: { apikey: K, Authorization: 'Bearer ' + K } })
      .then(r => r.ok ? r.json() : []).then(rows => { shown = rows.filter(c => !hide.has(String(c.id)) && !COMMENT_BLOCK.test(c.name + ' ' + c.body)); render(shown); }).catch(() => {});
    cf.addEventListener('submit', async e => {
      e.preventDefault();
      const el = cf.elements;
      if (el.website.value) return;                       // honeypot: only a bot fills this in
      const name = el.name.value.trim(), body = el.body.value.trim();
      if (name.length < 2 || body.length < 3) return;
      const note = $('.talk-note', cf);
      if (COMMENT_BLOCK.test(name + ' ' + body)) { note.textContent = tx('Links and rude words are not allowed. Please change your comment.'); note.classList.add('bad'); return; }
      const btn = $('button', cf), label = btn.textContent; btn.disabled = true; btn.textContent = '\u2026';
      let row = null;
      try {
        const r = await fetch(SB, { method: 'POST', headers: { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ slug: cf.dataset.slug, name, body }) });
        if (r.ok) { const j = await r.json().catch(() => null); row = (Array.isArray(j) && j[0]) || { name, body, created_at: new Date().toISOString() }; }
      } catch {}
      if (row) { shown = [row, ...shown]; render(shown); cf.reset(); note.textContent = tx('Posted. Thanks!'); note.classList.remove('bad'); }
      else { note.textContent = tx('That did not go through. Please try again in a minute.'); note.classList.add('bad'); }
      btn.disabled = false; btn.textContent = label;
    });
  }

})();

// Today's 10 games: the home banner picks a daily set, game pages show "next game"
// translated pages keep the reader inside their language
const pre10 = JSON.parse(document.getElementById('i18n')?.textContent || '{"pre":""}').pre;
const day10 = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const t10 = document.getElementById('tenData');
if (t10) {
  const d = JSON.parse(t10.textContent), box = t10.closest('.tenbox');
  const playable = () => true;
  let seed = day10;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const list = d.pool.filter(playable).map(g => [rnd(), g]).sort((a, b) => a[0] - b[0]).slice(0, 10).map(x => x[1]);
  const spon = d.spon.filter(playable);
  if (spon.length) { const ad = spon[Math.floor(Math.random() * spon.length)]; const rest = list.filter(g => g[0] !== ad[0]).slice(0, 9); list.splice(0, list.length, rest[0], [...ad, 0, 1], ...rest.slice(1)); box.append(Object.assign(document.createElement('small'), { className: 'tenbox-spon', textContent: `${d.labels.spon}: ${ad[2]}` })); }
  box.querySelector('.tenbox-art').append(...list.slice(0, 3).reverse().map(g => Object.assign(new Image(), { src: g[1], alt: '', loading: 'lazy' })));
  const timer = Object.assign(document.createElement('small'), { className: 'tenbox-timer' });
  const tick = () => { const now = new Date(), left = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now;
    timer.textContent = `${d.labels.in} ${[left / 36e5, left / 6e4 % 60, left / 1e3 % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':')}`; };
  tick(); setInterval(tick, 1000);
  box.querySelector('p').after(timer);
  const start = box.querySelector('.tenbox-start');
  start.href = pre10 + list[0][0];
  start.addEventListener('click', () => sessionStorage.setItem('t10', JSON.stringify({ day: day10, labels: d.labels, list: list.map(g => [pre10 + g[0], g[4] || 0]) })));
}
const run10 = JSON.parse(sessionStorage.getItem('t10') || 'null');
if (run10 && run10.day === day10) {
  const i = run10.list.findIndex(x => x[0] === location.pathname);
  if (i >= 0) {
    const L = run10.labels, next = run10.list[i + 1];
    const bar = Object.assign(document.createElement('div'), { className: 'tenbox-bar' });
    bar.append(Object.assign(document.createElement('span'), { textContent: `${L.title} \u00b7 ${i + 1}/10${run10.list[i][1] ? ' \u00b7 ' + L.spon : ''}` }));
    bar.append(next ? Object.assign(document.createElement('a'), { className: 'btn', href: next[0], textContent: L.next + ' \u2192' }) : Object.assign(document.createElement('b'), { textContent: L.done }));
    const x = Object.assign(document.createElement('button'), { textContent: '\u00d7', ariaLabel: 'Close' });
    x.onclick = () => { sessionStorage.removeItem('t10'); bar.remove(); };
    bar.append(x);
    document.body.append(bar);
  }
}

// Marko 2.1.2027: every cover is shown whole and all cards look the same. Where its shape differs from the card,
// a blurred copy fills the rest and the edge of the cover fades into it, so there are no stripes.
{
  const BOX = '.bk,.pv-media.art';
  const paint = (el, ratio, src) => {
    const box = el.offsetWidth / el.offsetHeight;
    if (!el.offsetWidth || !el.offsetHeight || Math.abs(ratio / box - 1) <= 0.04) return;
    let fill = el.previousElementSibling;
    if (!fill || fill.tagName !== 'COVER-FILL') {
      fill = document.createElement('cover-fill');
      el.before(fill);
      if (getComputedStyle(el.parentElement).position === 'static') el.parentElement.style.position = 'relative';
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      if (getComputedStyle(el).zIndex === 'auto') el.style.zIndex = '1';
      el.style.setProperty('background', 'none', 'important');
      new ResizeObserver(() => paint(el, ratio, src)).observe(el);
    }
    fill.style.cssText = `left:${el.offsetLeft}px;top:${el.offsetTop}px;width:${el.offsetWidth}px;height:${el.offsetHeight}px;border-radius:${getComputedStyle(el).borderRadius}`;
    fill.style.setProperty('--src', `url("${src}")`);
    const wide = ratio > box, free = 1 - (wide ? box / ratio : ratio / box);
    const at = parseFloat(getComputedStyle(el).objectPosition.split(' ')[wide ? 1 : 0]) / 100;
    const from = 100 * free * at, to = 100 - 100 * free * (1 - at);
    const mask = `linear-gradient(${wide ? '180deg' : '90deg'},transparent ${from}%,#000 ${from + 5}%,#000 ${to - 5}%,transparent ${to}%)`;
    el.style.webkitMaskImage = el.style.maskImage = mask;
  };
  const fill = img => { if (img.closest(BOX) && img.naturalWidth) paint(img, img.naturalWidth / img.naturalHeight, img.currentSrc); };
  const fillPoster = v => {
    if (!v.closest(BOX) || !v.poster) return;
    const i = new Image(); i.onload = () => paint(v, i.naturalWidth / i.naturalHeight, v.poster); i.src = v.poster;
  };
  document.addEventListener('load', e => { if (e.target.tagName === 'IMG') fill(e.target); }, true);
  document.querySelectorAll('img').forEach(i => { if (i.complete) fill(i); });
  document.querySelectorAll('video[poster]').forEach(fillPoster);
  new MutationObserver(m => m.forEach(x => fillPoster(x.target))).observe(document.body, { subtree: true, attributeFilter: ['poster'] });
}

// a whole cover in a card of another shape sits on a copy of itself (Marko 1.1.2027)
document.querySelectorAll('.hx-fan:not(.ours) img, .tenbox-art img').forEach(i => { i.style.backgroundImage = `url("${i.src}")`; });

// sponsored covers in the hero fans open the book
document.addEventListener('click', e => { const i = e.target.closest && e.target.closest('.hx-fan img[data-href]'); if (i) location.href = i.dataset.href; });

// Live prices (Marko 1.1.2027): sellers change them in their dashboard. Every cover of a game or book for sale
// gets a price tag, and its Buy button follows the same price.
(() => {
  const box = document.querySelector('[data-prices]');
  if (!box) return;
  const { prices: url, key } = box.dataset;
  const fmt = (n, cur) => (cur === 'EUR' ? '€' : '$') + Number(n).toFixed(2);
  fetch(url, { method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: '{}' })
    .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(all => {
      const show = p => (p.sale ? `<s>${fmt(p.price, p.currency)}</s> ` : '') + fmt(p.sale || p.price, p.currency) + (p.sale ? ` <b class="off">-${Math.round(100 - 100 * p.sale / p.price)}%</b>` : '');
      document.querySelectorAll('[data-price]').forEach(e => { const p = all[e.dataset.price]; if (p) e.innerHTML = show(p); });
      document.querySelectorAll('a[data-buy]').forEach(a => {
        const p = all[a.dataset.buy]; if (!p || !a.href.includes('paypal.com')) return;
        const u = new URL(a.href); u.searchParams.set('amount', Number(p.sale || p.price).toFixed(2)); a.href = u.href;
      });
      const tag = () => document.querySelectorAll('a[href*="/games/"] img, a[href*="/games/"] video, a[href*="/books/"] img, img[data-href]').forEach(img => {
        const href = img.dataset.href || img.closest('a').getAttribute('href');
        const p = all[(href.match(/\/(?:games|books)\/([^/?#]+)/) || [])[1]];
        if (!p || img.offsetWidth < 130 || img.dataset.priced || img.closest('.hx-fan') || img.closest('.card, .pv-card')?.querySelector('.badge.price, .pv-price')) return;
        img.dataset.priced = '1';
        const b = document.createElement('em'); b.className = 'price-tag'; b.innerHTML = show(p);
        const host = img.parentElement;
        if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
        img.after(b);
        b.style.left = (img.offsetLeft + img.offsetWidth - b.offsetWidth - 8) + 'px';
        b.style.top = (img.offsetTop + 8) + 'px';
      });
      tag(); addEventListener('load', tag);
    })
    .catch(err => console.error('prices', err));
})();
