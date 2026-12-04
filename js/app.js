/* ERUA Funding Radar — topic-first app. Data: data/<lang>.json, written every Monday by the radar on the server. */
{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('fr_' + k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem('fr_' + k, JSON.stringify(v)); } catch (e) {} }
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const P = {
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', left: '<path d="M15 6l-6 6 6 6"/>', right: '<path d="M9 6l6 6-6 6"/>', down: '<path d="m6 9 6 6 6-6"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12.5 4.5 4.5L19 7"/>', ext: '<path d="M7 17 17 7M8 7h9v9"/>',
  who: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>', amount: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5a4.5 4.5 0 1 0 0 7M7 11h6M7 13.5h6"/>',
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', pin: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  cond: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', building: '<path d="M3 10 12 4l9 6M5 10v9h14v-9M9 19v-5h6v5"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/>',
  apple: '<path d="M16 13.5c0-2.4 2-3.3 2-3.4-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9s-1.9-.9-3.1-.8c-1.6 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.6 1.3-2.7 0 0-2.4-.9-2.4-3.8zM14 6.6c.6-.8 1.1-1.9 1-3-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-1 2.9 1 .1 2.1-.5 2.7-1.3z"/>',
  android: '<path d="M7 9h10v8a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1zM7 9a5 5 0 0 1 10 0M9 5.5 8 4M15 5.5l1-1.5M10 7h.01M14 7h.01M4.5 10v5M19.5 10v5M10 18v3M14 18v3"/>',
  laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>'
};
const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

const S = { lang: store.get('lang') || 'en', data: null, fallback: false, group: 'popular', q: '', topic: null,
  f: { per: 'all', where: store.get('uni') || 'all', when: 'any' }, sort: 'due', kind: 'all', list: [], at: -1, homeY: 0, installEvt: null };
function pickLang() { const n = (navigator.language || 'en').slice(0, 2).toLowerCase(); return window.I18N[n] ? n : 'en'; }
const T = (k, v) => {
  let s = (window.I18N[S.lang] || {})[k]; if (s == null) s = window.I18N.en[k]; if (s == null) return k;
  if (v && typeof s === 'string') for (const x in v) s = s.replace('{' + x + '}', v[x]);
  return s;
};

/* dates on the local calendar */
const today = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); })();
const day = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const left = iso => Math.round((day(iso) - today) / 864e5);
const fmt = (iso, o) => { try { return new Intl.DateTimeFormat(S.lang, o || { day: 'numeric', month: 'short', year: 'numeric' }).format(day(iso)); } catch (e) { return iso; } };
const closes = n => n === 0 ? T('closesToday') : n === 1 ? T('closesTomorrow') : T('closesIn', { n });

/* data helpers */
const open = o => !o.dl || left(o.dl) >= 0;
const opps = () => S.data.opps.filter(o => open(o) && (S.f.where === 'all' || !o.pa || o.pa.includes(S.f.where)));
const cat = id => S.data.cats.find(c => c.id === id);
const prog = id => (S.data.progs.find(p => p.id === id) || {}).t || '';
const idOf = o => o.id.toLowerCase().replace(/[^a-z0-9-]/g, '-');
const byId = h => S.data.opps.find(o => idOf(o) === h);
const sortDue = (a, b) => (a.dl ? 0 : 1) - (b.dl ? 0 : 1) || (a.dl && b.dl ? a.dl.localeCompare(b.dl) : 0) || a.t.localeCompare(b.t);
const mono = src => /img\/campus\//.test(src);
/* photos: a tiny copy of each one is already in memory, so it shows at once; the sharp one replaces it as it comes near the screen */
let MINI = {};
const img = (src, alt = '') => MINI[src] ? `<img src="${MINI[src]}" data-full="${esc(src)}" alt="${esc(alt)}" decoding="async">`
  : `<img src="${esc(src)}" alt="${esc(alt)}" decoding="async"${mono(src) ? ' class="mono"' : ''}>`;
const sharp = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const el = e.target; sharp.unobserve(el);
  const want = el.dataset.full, big = new Image(); big.src = want; const swap = () => { if (el.dataset.full === want) { el.decoding = 'sync'; el.src = want; delete el.dataset.full; } }; (big.decode ? big.decode() : new Promise((ok, no) => { big.onload = ok; big.onerror = no; })).then(swap, () => {}); }), { rootMargin: '500px' });
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; (n.matches && n.matches('img[data-full]') ? [n] : n.querySelectorAll ? n.querySelectorAll('img[data-full]') : []).forEach(i => sharp.observe(i)); }))).observe(document.documentElement, { childList: true, subtree: true });
const win = (src, cls = '') => `<span class="win ${cls}" aria-hidden="true">${img(src)}</span>`;
const counts = () => { const c = {}; opps().forEach(o => o.k.forEach(k => c[k] = (c[k] || 0) + 1)); c['other-alliances'] = S.data.ideas.length; return c; };

/* ---------- home: the topics ---------- */
/* the front page shows human topics first, in this order, then the busiest of the rest */
const FEATURED = ['sport', 'inclusion', 'disability', 'culture', 'climate', 'sustainability', 'health', 'mental-health', 'volunteering', 'study-abroad', 'scholarships', 'phd',
  'research-projects', 'fellowships', 'startups', 'entrepreneurship', 'digital', 'ai', 'democracy', 'human-rights', 'gender-equality', 'migration', 'arts', 'music', 'film',
  'heritage', 'festivals', 'languages-diversity', 'language-learning', 'teacher-training', 'summer-schools', 'internships', 'youth-exchanges', 'student-associations', 'journalism', 'food', 'oceans'];
const ADMIN = ['national-agencies', 'foundations', 'ministries', 'networks', 'civil-society', 'regional-funds', 'cooperation-partnerships', 'courses', 'skills', 'european-day', 'international-relations'];
function featured(cats, c) {
  const has = id => cats.find(x => x.id === id);
  const first = FEATURED.map(has).filter(Boolean);
  const rest = cats.filter(x => !FEATURED.includes(x.id) && !ADMIN.includes(x.id) && !['sostegno', 'alleanze', 'mondo'].includes(x.g)).sort((a, b) => c[b.id] - c[a.id]);
  return first.concat(rest).slice(0, 19).concat(cats.filter(x => x.id === 'other-alliances'));
}
function tile(c, n, i) {
  return `<button class="tile ${c.id === 'other-alliances' ? 'alli' : ''}" type="button" style="--i:${i}" data-topic="${c.id}">${win(c.img)}<b>${esc(c.t)}</b>
    <span class="n"><span>${esc(T('openN', { n }))}</span><span class="go">${ico('arrow')}</span></span></button>`;
}
function row(o, i) {
  const n = o.dl ? left(o.dl) : null;
  return `<button class="row" type="button" style="--i:${Math.min(i, 14)}" data-open="${esc(idOf(o))}">${win(o.img)}
    <span><span class="prog">${esc(o.prog || prog(o.c))}</span><h3>${esc(o.t)}</h3>
    <span class="when">${o.nw ? `<span class="badge">${esc(T('newBadge'))}</span>` : ''}${o.dl ? `<span class="${n <= 30 ? 'hot' : ''}">${esc(closes(n))}</span><span>${esc(fmt(o.dl, { day: 'numeric', month: 'short' }))}</span>` : `<span>${esc(T('st_' + o.st))}</span>`}</span></span></button>`;
}
/* the big window: a radar dish, then a few photos of what the radar is for. Always the same, whatever university is chosen. */
const HERO = ['img/f/radar-01.jpg', 'img/f/campus-13.jpg', 'img/f/biblioteca-06.jpg', 'img/f/laboratorio-07.jpg', 'img/f/volontari-15.jpg', 'img/f/bandiere-01.jpg'];
function renderHome() {
  const c = counts(), cats = S.data.cats.filter(x => c[x.id]);
  const groups = S.data.groups.filter(g => cats.some(x => x.g === g.id));
  const soon = opps().filter(o => o.dl && left(o.dl) <= 30).length;
  $('#v-home').innerHTML = `
  <div class="wrap hero"><div>
    <h1>${esc(T('heroTitle'))}</h1><p class="lead">${esc(T('heroLead'))}</p>
    ${S.fallback ? `<p class="lead" style="font-size:.9rem">${esc(T('previewLang'))}</p>` : ''}
    <label class="search big"><svg class="ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span class="sr">${esc(T('searchTopics'))}</span><input id="q2" type="search" autocomplete="off" placeholder="${esc(T('searchTopics'))}" value="${esc(S.q)}"><button class="clr ${S.q ? 'on' : ''}" type="button" data-clearq aria-label="${esc(T('clear'))}">${ico('x')}</button></label>
    <p class="stats"><span><b>${opps().length}</b> ${esc(T('k_open'))}</span><span><b>${cats.length}</b> ${esc(T('topics', { n: '' }).trim())}</span>${soon ? `<span class="hot"><b>${soon}</b> ${esc(T('k_due'))}</span>` : ''}</p>
    <div class="hs unis-box"><button class="hs-go l" type="button" data-hs="-1" aria-hidden="true" tabindex="-1">${ico('left')}</button><button class="hs-go r" type="button" data-hs="1" aria-hidden="true" tabindex="-1">${ico('right')}</button><div class="unis hs-x" role="group" aria-label="${esc(T('f_where'))}">${S.data.unis.map(u => `<button class="uni" type="button" data-uni="${u.pz}" aria-pressed="${S.f.where === u.pz}" aria-label="${esc(u.name)}" title="${esc(u.name)}"><img src="img/uni/${u.id}.png" alt=""></button>`).join('')}</div></div>
  </div><span class="win collage" id="collage" aria-hidden="true">${HERO.map(x => `<img src="${x}" alt="">`).join('')}</span></div>
  <div class="groups hs" ${S.q ? 'hidden' : ''}><button class="hs-go l" type="button" data-hs="-1" aria-hidden="true" tabindex="-1">${ico('left')}</button><button class="hs-go r" type="button" data-hs="1" aria-hidden="true" tabindex="-1">${ico('right')}</button><div class="wrap hs-x" role="group">
    <button class="chip" type="button" data-group="popular" aria-pressed="${S.group === 'popular'}">${esc(T('popular'))}</button>
    ${groups.map(g => `<button class="chip" type="button" data-group="${g.id}" aria-pressed="${S.group === g.id}">${esc(g.t)}</button>`).join('')}
  </div></div>
  <div class="wrap" id="home-body"></div>`;
  renderHomeBody();
  hsInit(); setTimeout(hsInit, 400);
  const slides = () => $$('#collage > *'); renderHome.k = renderHome.k || 0;
  (slides()[renderHome.k] || slides()[0]).classList.add('on');
  if (!renderHome.t) renderHome.t = setInterval(() => { const im = slides(); if (!im.length) return; im.forEach(x => x.classList.remove('on')); renderHome.k = (renderHome.k + 1) % im.length; im[renderHome.k].classList.add('on'); }, 10000);
}
/* rows that scroll sideways show a soft fade and a small arrow on the side where there is more */
function hsCheck(box) { const x = $('.hs-x', box); if (!x) return; const max = x.scrollWidth - x.clientWidth; box.classList.toggle('more-l', x.scrollLeft > 6); box.classList.toggle('more-r', x.scrollLeft < max - 6); }
function hsInit() { $$('.hs').forEach(box => { const x = $('.hs-x', box); if (!x || x.dataset.ready) { hsCheck(box); return; } x.dataset.ready = 1; x.addEventListener('scroll', () => hsCheck(box), { passive: true }); hsCheck(box); }); }
addEventListener('resize', () => $$('.hs').forEach(hsCheck));
function renderHomeBody() {
  const c = counts(), cats = S.data.cats.filter(x => c[x.id]), q = S.q.trim().toLowerCase();
  $('.groups').hidden = !!q;
  let html;
  if (q) {
    const tops = cats.filter(x => x.t.toLowerCase().includes(q));
    const calls = opps().filter(o => (o.t + ' ' + (o.d || '') + ' ' + (o.who || '') + ' ' + (o.code || '')).toLowerCase().includes(q)).sort(sortDue);
    S.list = calls;
    html = (tops.length ? `<h2 class="sec-t">${esc(T('matchingTopics'))}</h2><div class="tiles">${tops.map((x, i) => tile(x, c[x.id], i)).join('')}</div>` : '')
      + (calls.length ? `<h2 class="sec-t">${esc(T('matchingCalls'))}</h2><div class="results">${calls.map(row).join('')}</div>` : '')
      + (!tops.length && !calls.length ? `<p class="nores">${esc(T('noMatch'))}</p>` : '');
  } else {
    let list = S.group === 'popular'
      ? featured(cats, c)
      : cats.filter(x => x.g === S.group).sort((a, b) => c[b.id] - c[a.id]);
    html = `<div class="tiles">${list.map((x, i) => tile(x, c[x.id], i)).join('')}</div>`;
  }
  $('#home-body').innerHTML = html;
  requestAnimationFrame(() => $$('#home-body .tile,#home-body .row').forEach(e => e.classList.add('in')));
}

/* ---------- one topic ---------- */
function topicList() {
  const f = S.f;
  return opps().filter(o => o.k.includes(S.topic)
    && (f.per === 'all' || (o.per || []).includes(f.per))
    && (f.where === 'all' || !o.pa || o.pa.includes(f.where))
    && (f.when === 'any' || (f.when === 'none' ? !o.dl : o.dl && left(o.dl) <= +f.when)))
    .sort(S.sort === 'new' ? (a, b) => (b.nw - a.nw) || sortDue(a, b) : sortDue);
}
const FILTERS = () => ({
  per: [['all', T('all')], ['colleghi', T('per_colleghi')], ['board', T('per_board')], ['erua', T('per_erua')]],
  where: [['all', T('everywhere')]].concat(S.data.unis.map(u => [u.pz, u.country])),
  when: [['any', T('any')], ['30', T('within30')], ['90', T('within90')], ['none', T('noDate')]],
  sort: [['due', T('sortDue')], ['new', T('sortNew')]]
});
function dropLabel(k) {
  const F = FILTERS(), v = k === 'sort' ? S.sort : S.f[k], hit = F[k].find(x => x[0] === v);
  const base = { per: T('f_for'), where: T('f_where'), when: T('f_when'), sort: T('sortBy') }[k];
  return (k === 'sort' || v === 'all' || v === 'any') ? base : hit[1];
}
function renderTopic(fromTile) {
  const c = cat(S.topic); if (!c) { go(''); return; }
  const g = S.data.groups.find(x => x.id === c.g), isA = c.id === 'other-alliances';
  $('#v-topic').innerHTML = `
  <div class="wrap topic-h">
    <button class="back" type="button" data-home>${ico('left')}${esc(T('back'))}</button>
    <div class="th-grid"><div><small>${esc(g ? g.t : '')}</small><h1>${esc(c.t)}</h1><p id="t-count"></p>${isA ? `<p>${esc(T('alliancesLead'))}</p>` : ''}</div>${win(c.img, 'th-win')}</div>
  </div>
  <div class="bar"><div class="wrap">${isA
    ? `<button class="drop ${S.kind !== 'all' ? 'set' : ''}" type="button" data-drop="kind">${esc(S.kind === 'all' ? T('all') : T('k_' + S.kind))}${ico('down')}</button>`
    : ['per', 'where', 'when', 'sort'].map(k => `<button class="drop ${(k !== 'sort' && S.f[k] !== 'all' && S.f[k] !== 'any') ? 'set' : ''}" type="button" data-drop="${k}">${esc(dropLabel(k))}${ico('down')}</button>`).join('')}
    <span class="count" id="t-count2"></span></div></div>
  <div class="wrap" id="t-body" style="padding-top:8px"></div>`;
  renderTopicBody();
  if (fromTile) flyFrom(fromTile);
}
function renderTopicBody() {
  const isA = S.topic === 'other-alliances';
  if (isA) {
    const list = S.data.ideas.filter(x => S.kind === 'all' || x.kind === S.kind);
    $('#t-count').textContent = list.length + ' ' + T('k_ideas');
    $('#t-count2').textContent = '';
    $('#t-body').innerHTML = `<div class="ideas">${list.map((x, i) => `<article class="idea" style="--i:${Math.min(i, 14)}"><div class="idea-h"><div><span class="k">${esc(T('k_' + x.kind))}</span><h3>${esc(x.t)}</h3><span class="al">${esc(x.al)}</span></div>${win(x.img)}</div><p>${esc(x.w)}</p><a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(T('readMore'))}${ico('ext')}</a></article>`).join('')}</div>`;
  } else {
    const list = topicList(); S.list = list;
    const t = list.length === 1 ? T('result1') : T('results', { n: list.length });
    $('#t-count').textContent = t; $('#t-count2').textContent = t;
    $('#t-body').innerHTML = list.length ? `<div class="results">${list.map(row).join('')}</div>` : `<p class="nores">${esc(T('empty'))}</p>`;
  }
  requestAnimationFrame(() => $$('#t-body .row,#t-body .idea').forEach(e => e.classList.add('in')));
}
/* the photo of the tile flies to the top of the topic page */
function flyFrom(srcWin) {
  const dst = $('#v-topic .th-win'); if (!srcWin || !dst || reduced) return;
  const a = srcWin.getBoundingClientRect(), b = dst.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const fly = srcWin.cloneNode(true); fly.classList.add('fly');
  Object.assign(fly.style, { left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px', margin: 0 });
  document.body.appendChild(fly); dst.style.opacity = '0';
  const dx = a.left - b.left, dy = a.top - b.top, s = a.width / b.width;
  fly.animate([{ transform: `translate(${dx}px,${dy}px) scale(${s})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }],
    { duration: 750, easing: 'cubic-bezier(.77,0,.18,1)' }).onfinish = () => { dst.style.opacity = ''; fly.remove(); };
}

/* ---------- the call ---------- */
function fact(icon, label, val) { return val ? `<div class="fact"><i>${ico(icon)}</i><dl style="margin:0"><dt>${esc(label)}</dt><dd>${esc(val)}</dd></dl></div>` : ''; }
function calLink(o) {
  if (!o.dl) return '';
  const x = day(o.dl); x.setDate(x.getDate() + 1);
  const end = x.getFullYear() + String(x.getMonth() + 1).padStart(2, '0') + String(x.getDate()).padStart(2, '0');
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(o.t + ' · ' + T('deadline')) + '&dates=' + o.dl.replace(/-/g, '') + '/' + end + '&details=' + encodeURIComponent(o.u);
}
function sheetHTML(o, dir) {
  const n = o.dl ? left(o.dl) : null;
  const where = o.pa ? o.pa.map(pz => (S.data.unis.find(u => u.pz === pz) || {}).country).filter(Boolean).join(', ') : T('allCountries');
  const topics = o.k.map(cat).filter(Boolean).filter(c => c.g !== 'sostegno').slice(0, 14);
  return `<div class="sh-scroll"><div class="banner">${img(o.img)}
    <div class="sh-bar"><button class="sbtn" type="button" data-close aria-label="${esc(T('close'))}">${ico('x')}</button>
      <div class="sh-pn"><button class="sbtn" type="button" data-step="-1" ${S.at <= 0 ? 'disabled' : ''} aria-label="${esc(T('prev'))}">${ico('left')}</button><button class="sbtn" type="button" data-step="1" ${S.at >= S.list.length - 1 ? 'disabled' : ''} aria-label="${esc(T('next'))}">${ico('right')}</button></div></div>
    <div class="b-title"><small>${esc(o.prog || prog(o.c))}${o.nw ? ' · ' + esc(T('newBadge')) : ''}</small><h2 id="sh-h" tabindex="-1">${esc(o.t)}</h2>
      <div class="b-when">${o.dl ? `<b class="${n <= 30 ? 'hot' : ''}">${esc(closes(n))}</b><span>${esc(fmt(o.dl, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</span>` : `<b>${esc(T('st_' + o.st))}</b>${o.stt ? `<span>${esc(o.stt)}</span>` : ''}`}</div>
      <div class="b-acts"><a class="cta" href="${esc(o.u)}" target="_blank" rel="noopener"><span>${esc(T('openCall'))}</span><i>${ico('ext')}</i></a>
        ${o.dl ? `<a class="ibtn" href="${esc(calLink(o))}" target="_blank" rel="noopener" aria-label="${esc(T('addCal'))}" title="${esc(T('addCal'))}">${ico('cal')}</a>` : ''}
        <button class="ibtn" type="button" data-copy aria-label="${esc(T('copy'))}" title="${esc(T('copy'))}">${ico('link')}</button></div></div></div>
  <div class="sh-body ${dir > 0 ? 'step' : dir < 0 ? 'back-step' : ''}">
    ${o.ver ? `<p class="warn">${ico('alert')}${esc(T('verify'))}</p>` : ''}
    ${o.d ? `<p class="sh-desc">${esc(o.d)}</p>` : ''}
    <div class="facts">${fact('who', T('who'), o.who)}${fact('amount', T('amount'), o.amt)}${fact('time', T('duration'), o.dur)}${fact('pin', T('whereApply'), o.where)}${fact('cond', T('conditions'), o.cond)}${fact('building', T('managedBy'), T('mg_' + o.mg) + (o.code ? ' · ' + o.code : ''))}${fact('pin', T('f_where'), where)}${fact('who', T('f_for'), (o.per || []).map(p => T('per_' + p)).join(', '))}</div>
    ${o.dl && o.more && o.more.length ? `<p class="fine">${esc(T('other'))}: ${o.more.map(x => esc(fmt(x))).join(', ')}</p>` : ''}
    ${topics.length ? `<h3 class="sh-sub">${esc(T('matchingTopics'))}</h3><div class="tags">${topics.map(c => `<a class="tag" href="#c-${c.id}">${esc(c.t)}</a>`).join('')}</div>` : ''}
    <p class="fine">${esc(T('checked'))} ${esc(fmt(o.ck))} · ${esc(T('howRead'))}</p></div></div>`;
}
function openSheet(html, labelled) {
  const sh = $('#sheet'); sh.innerHTML = html; sh.hidden = false; document.body.classList.add('locked');
  requestAnimationFrame(() => requestAnimationFrame(() => { sh.classList.add('on'); $('#veil').classList.add('on'); }));
  setTimeout(() => { const h = $(labelled || '#sh-h'); if (h) h.focus({ preventScroll: true }); }, 400);
}
function openOpp(o, list) {
  S.list = list && list.includes(o) ? list : [o]; S.at = S.list.indexOf(o);
  openSheet(sheetHTML(o, 0));
  history.replaceState(null, '', '#o-' + idOf(o));
}
function step(dir) {
  const j = S.at + dir; if (j < 0 || j >= S.list.length) return;
  S.at = j; const o = S.list[j]; $('#sheet').innerHTML = sheetHTML(o, dir); history.replaceState(null, '', '#o-' + idOf(o));
}
function closeSheet() {
  const sh = $('#sheet'); if (sh.hidden) return;
  sh.classList.remove('on'); $('#veil').classList.remove('on'); document.body.classList.remove('locked');
  setTimeout(() => { if (!sh.classList.contains('on')) sh.hidden = true; }, 650);
  history.replaceState(null, '', S.topic ? '#c-' + S.topic : location.pathname + location.search);
}
function platform() { const u = navigator.userAgent; return /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'iphone' : /Android/.test(u) ? 'android' : 'computer'; }
function openApp() {
  const me = platform(), how = [['iphone', 'apple'], ['android', 'android'], ['computer', 'laptop']].sort((a, b) => (a[0] === me ? -1 : b[0] === me ? 1 : 0));
  openSheet(`<div class="sh-scroll"><div class="app-top"><span></span><button class="sbtn" type="button" data-close aria-label="${esc(T('close'))}">${ico('x')}</button></div>
  <div class="app-body"><h2 id="app-h" tabindex="-1">${esc(T('appTitle'))}</h2><p>${esc(T('appLead'))}</p>
    ${S.installEvt ? `<p style="margin-top:18px"><button class="btn-go" id="install" type="button"><span>${esc(T('installNow'))}</span><i>${ico('arrow')}</i></button></p>` : ''}
    <div class="how">${how.map(([k, ic]) => `<div class="how-c ${k === me ? 'me' : ''}"><h3>${ico(ic)}${esc(T(k))}</h3><ol>${T('st_' + k).map(s => `<li><span>${esc(s)}</span></li>`).join('')}</ol></div>`).join('')}</div>
    <div class="about"><p class="ind">${esc(T('indep'))}</p><p>${esc(T('notOfficial'))}</p><p>${esc(T('coverage'))}</p><p>${esc(T('howRead'))}</p>
      <p class="fine">${esc(T('updated'))}: ${esc(fmt(S.data.updated, { day: 'numeric', month: 'long', year: 'numeric' }))}</p>
      <details class="cred" id="cred"><summary>${esc(T('credits'))}</summary><ul id="cred-list"></ul></details></div></div></div>`, '#app-h');
  const ib = $('#install'); if (ib) ib.onclick = async () => { S.installEvt.prompt(); try { await S.installEvt.userChoice; } catch (e) {} S.installEvt = null; };
  $('#cred').addEventListener('toggle', async () => {
    try { const c = await (await fetch('img/crediti.json')).json(); $('#cred-list').innerHTML = c.map(x => `<li><a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.w)}</a> · ${esc(x.by)} · ${esc(x.lic)}</li>`).join(''); }
    catch (e) { $('#cred-list').innerHTML = '<li>Wikimedia Commons</li>'; }
  }, { once: true });
  history.replaceState(null, '', '#app');
}
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.k); toast.k = setTimeout(() => t.classList.remove('on'), 1800); }

/* ---------- menus (language, filters) ---------- */
let menuPick = null;
function openMenu(anchor, items, pick) {
  const m = $('#menu'); menuPick = pick;
  m.innerHTML = items.map(([v, l, small, on]) => `<button type="button" role="menuitemradio" aria-checked="${!!on}" data-v="${esc(v)}"><span>${esc(l)}</span>${small ? `<small>${esc(small)}</small>` : ''}${ico('check')}</button>`).join('');
  const r = anchor.getBoundingClientRect();
  m.style.top = (r.bottom + 8) + 'px'; m.style.left = 'auto'; m.style.right = Math.max(12, innerWidth - r.right) + 'px';
  if (r.right < 260) { m.style.right = 'auto'; m.style.left = Math.max(12, r.left) + 'px'; }
  if (r.bottom + 360 > innerHeight && innerWidth > 600) { m.style.top = Math.max(12, r.top - Math.min(420, m.scrollHeight) - 8) + 'px'; }
  m.classList.add('on'); m.dataset.for = anchor.dataset.drop || 'lang';
  setTimeout(() => { const b = $('button[aria-checked=true]', m) || $('button', m); if (b) b.focus({ preventScroll: true }); }, 50);
}
function closeMenu() { $('#menu').classList.remove('on'); menuPick = null; }

/* ---------- routing ---------- */
function show(view) {
  $('#v-home').hidden = view !== 'home'; $('#v-topic').hidden = view !== 'topic';
}
function go(hash) { if (location.hash === hash || (!hash && !location.hash)) route(); else location.hash = hash; }
function route(fromTile) {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h.startsWith('o-')) { const o = byId(h.slice(2)); if (o) { if (!S.topic && $('#v-home').hidden) { show('home'); renderHome(); } openOpp(o, S.list); return; } }
  if (h === 'app') { if ($('#v-home').innerHTML === '' ) { show('home'); renderHome(); } openApp(); return; }
  closeSheet();
  if (h.startsWith('c-') && cat(h.slice(2))) {
    if (S.topic !== h.slice(2)) { S.f = { per: 'all', where: S.f.where, when: 'any' }; S.kind = 'all'; }   /* the chosen university stays chosen */
    if ($('#v-topic').hidden) S.homeY = scrollY;
    S.topic = h.slice(2); show('topic'); window.scrollTo(0, 0); renderTopic(fromTile); return;
  }
  const wasTopic = !!S.topic; S.topic = null; show('home');
  if (!$('#v-home').innerHTML || !wasTopic) renderHome();
  else requestAnimationFrame(() => window.scrollTo(0, S.homeY));
}
function chrome() {
  document.documentElement.lang = S.lang;
  const L = S.lang.toUpperCase(); $('#lang-t').textContent = L; $('#in-lang-t').textContent = L;
  $('#q1').placeholder = T('searchTopics'); $('#q1-l').textContent = T('searchTopics'); $('#q1').value = S.q;
  $('#app-t').textContent = T('install');
  $('#foot').innerHTML = `<div class="wrap"><b>Funding Radar</b><span>${esc(T('indep'))} ${esc(T('notOfficial'))}</span><span>${esc(T('updated'))}: ${esc(fmt(S.data.updated))} · <button type="button" data-app>${esc(T('install'))}</button></span></div>`;
}
async function load(lang) {
  const get = async l => { const r = await fetch('data/' + l + '.json', { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status); return r.json(); };
  const mini = Object.keys(MINI).length ? null : fetch('img/mini.json').then(r => r.json()).catch(() => ({}));
  try { S.data = await get(lang); S.fallback = false; } catch (e) { S.data = await get('en'); S.fallback = lang !== 'en'; }
  if (mini) MINI = await mini;
}
async function setLang(l) {
  S.lang = l; store.set('lang', l); await load(l); chrome();
  if (!$('#intro').hidden) introText();
  if (S.topic) renderTopic(); else renderHome();
  if (!$('#sheet').hidden) route();
}

/* ---------- intro ---------- */
function introText() { $('#in-lead').textContent = T('heroLead'); $('#in-go-t').textContent = T('start'); }
function intro() {
  const box = $('#intro'); box.hidden = false; document.body.classList.add('locked'); introText();
  const camp = S.data.unis.map(u => ({ src: 'img/campus/' + u.id + '.jpg', city: u.city, country: u.country, name: u.name }));
  $('#cin').innerHTML = camp.map((c, i) => `<img src="${c.src}" alt="" class="mono ${i === 0 ? 'on' : ''}">`).join('');
  let k = 0;
  const showCity = () => {
    const c = camp[k], rt = $('#ring-t'), old = $('span', rt);
    if (old) { old.classList.add('out'); setTimeout(() => old.remove(), 700); }
    rt.insertAdjacentHTML('beforeend', `<span><small>${esc(c.country.toUpperCase())}</small><b>${esc(c.city)}</b></span>`);
    $('#campus-cap').textContent = c.name;
    const r = $('#ring'); r.classList.remove('run'); void r.offsetWidth; r.classList.add('run');
  };
  showCity();
  clearInterval(intro.t);
  intro.t = setInterval(() => { const im = $$('#cin img'); im[k].classList.remove('on'); k = (k + 1) % im.length; im[k].classList.add('on'); showCity(); }, 7000);
  $('#in-go').onclick = () => {
    try { sessionStorage.setItem('fr_in', '1'); } catch (e) {}
    const b = $('#blade'); b.classList.remove('run'); void b.offsetWidth; b.classList.add('run');
    setTimeout(() => { box.classList.add('gone'); document.body.classList.remove('locked'); }, 380);
    setTimeout(() => { box.hidden = true; clearInterval(intro.t); }, 1500);
  };
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target;
  if ($('#menu').classList.contains('on') && !t.closest('#menu')) closeMenu();
  const mi = t.closest('#menu button'); if (mi) { const p = menuPick; closeMenu(); if (p) p(mi.dataset.v); return; }
  const lm = t.closest('[data-langmenu]'); if (lm) { openMenu(lm, window.LANGS.map(([c, n]) => [c, n, c.toUpperCase(), c === S.lang]), v => setLang(v)); return; }
  const tp = t.closest('[data-topic]'); if (tp) { const w = $('.win', tp); location.hash = '#c-' + tp.dataset.topic; route.pending = w; return; }
  const op = t.closest('[data-open]'); if (op) { const o = byId(op.dataset.open); if (o) openOpp(o, S.list); return; }
  if (t.closest('[data-home]')) { e.preventDefault(); if (location.hash) location.hash = ''; else route(); return; }
  if (t.closest('[data-close]') || t === $('#veil')) { closeSheet(); return; }
  const st = t.closest('[data-step]'); if (st) { step(+st.dataset.step); return; }
  if (t.closest('[data-copy]')) { const url = location.href; (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast(T('copied'))).catch(() => toast(url)); return; }
  if (t.closest('[data-app]')) { openApp(); return; }
  const un = t.closest('[data-uni]'); if (un) { S.f.where = S.f.where === un.dataset.uni ? 'all' : un.dataset.uni; store.set('uni', S.f.where); const x = $('.unis').scrollLeft; renderHome(); $('.unis').scrollLeft = x; return; }
  const hg = t.closest('button[data-hs]'); if (hg) { const x = $('.hs-x', hg.closest('.hs')); x.scrollBy({ left: +hg.dataset.hs * x.clientWidth * .7, behavior: 'smooth' }); return; }
  const gr = t.closest('[data-group]'); if (gr) { S.group = gr.dataset.group; $$('[data-group]').forEach(b => b.setAttribute('aria-pressed', b === gr)); renderHomeBody(); gr.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' }); return; }
  if (t.closest('[data-clearq]')) { setQ(''); return; }
  const dr = t.closest('[data-drop]');
  if (dr) {
    const k = dr.dataset.drop;
    if (k === 'kind') {
      const kinds = []; S.data.ideas.forEach(x => { if (!kinds.includes(x.kind)) kinds.push(x.kind); });
      openMenu(dr, [['all', T('all'), '', S.kind === 'all']].concat(kinds.map(x => [x, T('k_' + x), String(S.data.ideas.filter(i => i.kind === x).length), S.kind === x])), v => { S.kind = v; renderTopic(); });
    } else {
      const cur = k === 'sort' ? S.sort : S.f[k];
      openMenu(dr, FILTERS()[k].map(([v, l]) => [v, l, '', v === cur]), v => { if (k === 'sort') S.sort = v; else { S.f[k] = v; if (k === 'where') store.set('uni', v); } renderTopic(); });
    }
    return;
  }
  const tag = t.closest('a.tag'); if (tag) { closeSheet(); }
});
function setQ(v) {
  S.q = v; ['#q1', '#q2'].forEach(s => { const i = $(s); if (i && i.value !== v) i.value = v; });
  $$('[data-clearq]').forEach(b => b.classList.toggle('on', !!v));
  if (S.topic) { if (v) { location.hash = ''; } return; }
  if ($('#home-body')) renderHomeBody();
}
document.addEventListener('input', e => { if (e.target.id === 'q1' || e.target.id === 'q2') setQ(e.target.value); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if ($('#menu').classList.contains('on')) closeMenu(); else closeSheet(); return; }
  if (!$('#sheet').hidden && !e.target.closest('input')) { if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); }
});
addEventListener('scroll', () => { $('#top').classList.toggle('scrolled', scrollY > 8); }, { passive: true });
addEventListener('resize', closeMenu);
addEventListener('hashchange', () => { const w = route.pending; route.pending = null; route(w); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); S.installEvt = e; });

(async () => {
  /* until the app is installed, the App button carries a red "1", like an unread message */
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const mark = () => document.documentElement.classList.toggle('noapp', !installed());
  mark(); window.addEventListener('appinstalled', () => document.documentElement.classList.remove('noapp')); try { matchMedia('(display-mode: standalone)').addEventListener('change', mark); } catch (e) {}
  await load(S.lang); chrome(); route();
  let seen = false; try { seen = sessionStorage.getItem('fr_in') === '1'; } catch (e) {}
  /* no opening screen: the radar itself is the first thing you see */
  try { if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude/.test(location.host)) navigator.serviceWorker.register('sw.js'); } catch (e) {}
})();
}
