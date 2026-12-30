// Author submissions, reader sign-ups and featured requests are stored in the I Love Web Games inquiry table, marked "books:*".
const SB = 'https://pxjlcbjwdalctlyeljql.supabase.co/rest/v1/custom_game_inquiries', KEY = 'sb_publishable_bl8XkH55cD8R7M0cdpe6Xw_5osxFI1k';
document.querySelectorAll('form[data-lead]').forEach(f => f.addEventListener('submit', async e => {
  e.preventDefault();
  const v = n => String(f.elements[n]?.value || '').trim(), msg = f.querySelector('.sg-msg'), btn = f.querySelector('button');
  const files = v('ebook') || v('audio'), allowed = f.elements.permission?.checked;
  if (files && !allowed) { msg.textContent = 'Please tick the box: we need your permission to publish your files.'; msg.className = 'sg-msg bad'; return; }
  if (v('nickname')) return;
  btn.disabled = true; msg.textContent = 'Sending…'; msg.className = 'sg-msg';
  const note = [...['title', 'link', 'ebook', 'audio'].map(n => v(n) && `${n}: ${v(n)}`), allowed && 'permission: free online reading and listening', v('note') && `note: ${v('note')}`].filter(Boolean).join('\n').slice(0, 2000);
  try {
    const r = await fetch(SB, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ kind: 'brand', package: 'books:' + f.dataset.lead, name: v('name') || 'Reader', email: v('email'), budget_note: note || null, status: 'new', referrer: (document.referrer || '').slice(0, 300) }) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    f.reset(); msg.textContent = f.dataset.ok; msg.classList.add('ok');
    window.gtag?.('event', 'generate_lead', { kind: f.dataset.lead });
  } catch (err) {
    console.error('lead form', err); msg.textContent = 'That did not go through. Please try again in a minute.'; msg.classList.add('bad');
  }
  btn.disabled = false;
}));
