// Author submissions, reader sign-ups and featured requests are stored in the I Love Web Games inquiry table, marked "books:*".
const SB = 'https://pxjlcbjwdalctlyeljql.supabase.co/rest/v1/custom_game_inquiries', KEY = 'sb_publishable_bl8XkH55cD8R7M0cdpe6Xw_5osxFI1k';
document.querySelectorAll('form[data-lead]').forEach(f => f.addEventListener('submit', async e => {
  e.preventDefault();
  const v = n => String(f.elements[n]?.value || '').trim(), msg = f.querySelector('.sg-msg'), btn = f.querySelector('button');
  const I18N = JSON.parse(document.getElementById('i18n')?.textContent || '{"t":{}}'), tx = s => I18N.t[s] || s; // translated pages
  const file = f.elements.file?.files[0], ext = file && file.name.split('.').pop().toLowerCase();
  const files = file || v('audio'), allowed = f.elements.permission?.checked;
  if (files && !allowed) { msg.textContent = tx('Please tick the box: we need your permission to publish your files.'); msg.className = 'sg-msg bad'; return; }
  if (v('nickname')) return;
  const bad = t => { msg.textContent = tx(t); msg.className = 'sg-msg bad'; };
  if (f.elements.file && !file && !v('link')) return bad('Please add a link to your book or upload the file.');
  if (file && !['epub', 'pdf'].includes(ext)) return bad('Please choose an EPUB or PDF file.');
  if (file && file.size > 52428800) return bad('The file must be under 50 MB.');
  const cover = f.elements.cover?.files[0];
  if (cover && !/^image\/(jpeg|png|webp)$/.test(cover.type)) return bad('The cover must be JPG, PNG or WebP.');
  if (cover && cover.size > 2097152) return bad('The cover must be under 2 MB.');
  if ((v('sale') || v('sale_until')) && !(Number(v('sale')) >= 1 && Number(v('sale')) < Number(v('price')) && v('sale_until'))) return bad('A discount needs a price lower than your price, and a last day.');
  btn.disabled = true; msg.textContent = tx('Sending…'); msg.className = 'sg-msg';
  let path = '', art = '';
  const note = () => [path && `file: ${path}`, art && `cover: ${art}`, ...['price', 'sale', 'sale_until', 'paypal', 'title', 'link', 'video', 'audio'].map(n => v(n) && `${n}: ${v(n)}`), allowed && (f.dataset.lead === 'seller' ? 'permission: sell the files' : 'permission: free online reading and listening'), v('note') && `note: ${v('note')}`].filter(Boolean).join('\n').slice(0, 2000);
  try {
    if (file) {
      msg.textContent = tx('Uploading your book…');
      const name = `${crypto.randomUUID()}/book.${ext}`;
      const up = await fetch(SB.split('/rest/')[0] + '/storage/v1/object/submissions/' + name, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': ext === 'pdf' ? 'application/pdf' : 'application/epub+zip', 'x-upsert': 'false' }, body: file });
      if (!up.ok) throw new Error('upload HTTP ' + up.status);
      path = 'submissions/' + name;
    }
    if (cover) {
      const name = `${crypto.randomUUID()}/cover.${cover.type.split('/')[1].replace('jpeg', 'jpg')}`;
      const url = SB.split('/rest/')[0] + '/storage/v1/object/submission-shots/' + name;
      const up = await fetch(url, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': cover.type, 'x-upsert': 'false' }, body: cover });
      if (!up.ok) throw new Error('cover upload HTTP ' + up.status);
      art = url;
    }
    const info = Object.fromEntries(['about', 'features', 'included', 'characters', 'languages', 'before', 'faq', 'note'].map(k => [k, v('info_' + k)]).filter(x => x[1]));
    const r = await fetch(SB, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ kind: 'brand', package: 'books:' + f.dataset.lead, name: v('name') || 'Reader', email: v('email'), budget_note: note() || null, status: 'new', page_info: Object.keys(info).length ? info : undefined, referrer: (document.referrer || '').slice(0, 300) }) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    f.reset(); msg.textContent = f.dataset.ok; msg.classList.add('ok');
    const after = f.querySelector('.sg-after'); if (after) after.hidden = false;
    window.gtag?.('event', 'generate_lead', { kind: f.dataset.lead });
  } catch (err) {
    console.error('lead form', err); msg.textContent = tx('That did not go through. Please try again in a minute.'); msg.classList.add('bad');
  }
  btn.disabled = false;
}));
