(function(){
  const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
  // mobile menu
  const mb = $('[data-menu]'), drawer = $('.drawer'), dbg = $('.drawer-bg');
  const setMenu = o => { document.body.classList.toggle('menu-open', o); if (mb) mb.setAttribute('aria-expanded', o); if (drawer) drawer.hidden = !o; if (dbg) dbg.hidden = !o; };
  if (mb) mb.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('[data-menu-close]').forEach(x => x.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  // home: every section is one row of same-size cards, moved left and right (Marko 29.12.2026)
  if (document.body.classList.contains('home')) {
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
      box.innerHTML = hits.map(b => `<li role="option"><a href="/books/${b.id}/"><img src="${h(b.img)}" alt="" width="32" height="48"><span><b>${h(b.title)}</b><small>${h(b.author)}</small></span></a></li>`).join('')
        + `<li class="hs-all"><a href="${form.getAttribute('action')}?q=${encodeURIComponent(hs.value.trim())}">${hits.length ? 'See all results' : 'No exact match. Search all books'} \u203A</a></li>`;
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
      f.addEventListener('load', () => {
        setTimeout(() => f.classList.add('on'), 2500);
        setInterval(() => { say('seekTo', [from, true]); say('playVideo', []); }, (to - from) * 1000);
      });
      box.appendChild(f);
    };
    const seen = new IntersectionObserver(es => es.forEach(e => {
      const v = $('video', e.target);
      if (!e.isIntersecting) { if (v) v.pause(); return; }
      if (v && !calm) v.play().catch(() => {});
      if (e.target.dataset.yt) youtube(e.target);
    }), { threshold: .6 });
    $$('.pv-media', track).forEach(m => seen.observe(m));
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
    if (!calm) setInterval(() => { if (!over && cards().length > 1 && document.visibilityState === 'visible' && scrollY < 200) go(page() + 1); }, 8000);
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
  const set = v => {
    try { localStorage.setItem('consent', JSON.stringify({ v, t: Date.now() })); } catch (e) {}
    box.hidden = true;
    if (window.gtag) window.gtag('consent', 'update', { analytics_storage: v === 'all' ? 'granted' : 'denied' });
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
    else { await navigator.clipboard.writeText(location.href); share.textContent = 'Link copied'; }
  }
  if (copy) { await navigator.clipboard.writeText(document.querySelector('.bdg-code code').textContent); copy.textContent = 'Copied'; }
  if (!a) return;
  if (a.href.includes('paypal.com')) track('begin_checkout', { link: a.href });
  else if (a.href.includes('gutenberg.org/ebooks/')) track('book_open', { link: a.href });
  else if (/amazon\.com|godmanandwoman\.com/.test(a.href)) track('buy_click', { link: a.href });
});
