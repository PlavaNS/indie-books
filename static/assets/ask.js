// hidden preview of the "Ask" tab: a book finder that matches words against our own list (no AI service, no cost)
(() => {
  const form = document.querySelector('[data-ask]'), log = document.querySelector('.ask-log');
  const books = JSON.parse(document.getElementById('ask-data').textContent);
  const WORDS = { mystery: 'mystery detective crime murder clue', adventure: 'adventure journey sea island treasure travel', horror: 'horror scary dark ghost monster vampire', children: 'children kids child bedtime family', ideas: 'faith god philosophy wisdom life christian religion', classics: 'classic romance love society' };
  const STOP = new Set('short quick small a an the of to and or i me my want book books read something some about for with is it that like please good any find give'.split(' '));
  const say = (cls, nodes) => { const d = document.createElement('div'); d.className = cls; d.append(...nodes); log.append(d); d.scrollIntoView({ block: 'nearest' }); };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const q = form.elements.q.value.trim();
    if (!q) return;
    form.reset();
    say('ask-me', [q]);
    const terms = (q.toLowerCase().match(/[a-z']+/g) || []).filter(w => w.length > 2 && !STOP.has(w));
    const short = /short|quick|small/i.test(q);
    let hits = books.map(b => {
      const head = `${b.t} ${b.a}`.toLowerCase(), body = `${b.d} ${WORDS[b.c] || ''}`.toLowerCase();
      return { b, score: terms.reduce((n, w) => n + (head.includes(w) ? 3 : 0) + (body.includes(w) ? 1 : 0), 0) };
    }).filter(x => x.score);
    if (short) hits = (hits.length ? hits : books.map(b => ({ b, score: 1 }))).filter(x => x.b.w && x.b.w < 50000);
    hits.sort((x, y) => y.score - x.score);
    if (!hits.length) return say('ask-bot', ['I did not find a match. Try a mood, a theme or an author, for example "a short mystery" or "faith".']);
    say('ask-bot', ['You could try:', ...hits.slice(0, 3).map(({ b }) => { const a = document.createElement('a'); a.href = `${form.dataset.base}/books/${b.s}/`; a.textContent = `${b.t} by ${b.a}`; return a; })]);
  });
})();
