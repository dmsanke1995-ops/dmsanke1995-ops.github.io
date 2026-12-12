{
const P = window.PROFILE;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = id => document.getElementById(id);
const M = P.metrics;
const fill = t => String(t).replace(/\{(\w+)\}/g, (m, k) => M[k] ?? m);
const figLabelsFn = () => ({
  papers: [M.papers, 'peer-reviewed papers'],
  citations: [M.citations, 'citations'],
  hIndex: [M.hIndex, 'h-index'],
  firstAuthor: [M.firstAuthor, 'as first or co-first author'],
  soloReviews: [M.soloReviews, 'single-author reviews'],
  peerReviews: [M.peerReviews, 'independent peer reviews'],
  journals: [M.journals, 'journals published in']
});
const viewKeys = Object.keys(P.views);
const cvFile = k => `cv/Sanke_CV_${k}.pdf`;
let view = 'faculty', theme = 'all', mine = false, showAll = false;

const ICONS = [
  `<svg class="ico" viewBox="0 0 140 64" aria-hidden="true"><g class="sun"><circle cx="20" cy="20" r="9"/><g class="rays"><path d="M20 4v-3M20 36v3M4 20h-3M36 20h3M9 9l-2-2M31 31l2 2M9 31l-2 2M31 9l2-2"/></g></g><path class="beam" d="M30 26L72 40M32 18L72 30"/><rect class="anode" x="72" y="14" width="12" height="44" rx="2"/><circle class="e" r="2.6"><animateMotion dur="2.2s" repeatCount="indefinite" path="M86 36H130"/></circle><circle class="e" r="2.6"><animateMotion dur="2.2s" begin="1.1s" repeatCount="indefinite" path="M86 36H130"/></circle></svg>`,
  `<svg class="ico" viewBox="0 0 140 64" aria-hidden="true"><path class="liquid" d="M20 22q12-4 25 0t25 0t25 0t25 0V62H20Z"/><rect class="cathode" x="64" y="6" width="12" height="54" rx="2"/><g class="bub a"><circle cx="56" cy="56" r="3"/><circle cx="52" cy="46" r="2.4"/><circle cx="57" cy="40" r="2"/></g><g class="bub c"><circle cx="84" cy="56" r="3"/><circle cx="88" cy="46" r="2.4"/><circle cx="83" cy="38" r="2"/></g></svg>`,
  `<svg class="ico" viewBox="0 0 140 64" aria-hidden="true"><path class="liquid" d="M44 26q12-4 25 0t25 0V62H44Z"/><rect class="anode" x="64" y="10" width="12" height="50" rx="2"/><path class="xray" d="M6 14L64 34"/><path class="xray out" d="M76 34L130 14"/><rect class="det" x="124" y="4" width="10" height="18" rx="2"/><circle class="spot" cx="66" cy="34" r="4"/></svg>`
];

const sec = (id, title, sub, body) => `<section id="${id}"><div class="wrap"><div class="sh"><div><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div></div>${body}</div></section>`;

const R = {
  arc: () => sec('arc', 'Research arc', 'From solar-driven photoelectrodes to earth-abundant electrocatalysts, and next to catalysts watched while they work.',
    `<div class="arc">${P.arc.map((a, i) => `<div class="step${i === 2 ? ' next' : ''}">${ICONS[i] || ''}<div class="when">${esc(a.when)}</div><h3>${esc(a.title)}</h3><div class="where">${esc(a.where)}</div><p>${esc(a.text)}</p></div>`).join('')}</div><p class="thread">${esc(P.threadLine)}</p>`),

  program: () => sec('program', 'Research program', P.program.intro,
    `<div class="aims">${P.program.aims.map(a => `<div class="aim"><h3>${esc(a.title)}</h3><p>${esc(a.text)}</p><small>Builds on: ${esc(a.basis)}</small></div>`).join('')}</div>`),

  pubs: () => {
    const max = Math.max(...M.citationsByYear.map(r => r[1]));
    const bars = `<div class="yearbar" aria-label="Citations per year">${M.citationsByYear.map(([y, c]) => `<div><b>${c}</b><i style="height:${Math.round(c / max * 60) + 4}px"></i>${y}</div>`).join('')}</div>`;
    const themes = [['all', 'All'], ...Object.entries(P.themes).filter(([k]) => k !== 'echem')];
    return sec('pubs', 'Publications', `${M.papers} published papers${M.chapters ? ` and ${M.chapters} book chapter${M.chapters > 1 ? 's' : ''}` : ''}${P.inProgress.length ? `, with ${P.inProgress.length} more in the pipeline` : ''}. Citation counts from ${M.source}, ${M.date}${live.ok ? ', updated live' : ''}. Citations per year:`,
      `${bars}<div class="filters" id="filters">${themes.map(([k, l]) => `<button type="button" data-t="${k}" aria-pressed="${theme === k}">${esc(l)}</button>`).join('')}<button type="button" data-mine="1" aria-pressed="${mine}">First or solo author only</button></div><ol class="plist" id="plist"></ol><button type="button" class="more" id="more"></button>
      ${P.inProgress.length ? `<div class="prog"><h3>In the pipeline</h3><ul class="plist">${P.inProgress.map(p => `<li class="pub"><div class="yr">${esc(p.short || 'Prep.')}</div><div><div class="t">${esc(p.title)}</div><div class="m">${esc(p.authors)} · ${esc(p.status)}</div></div><div class="c"></div></li>`).join('')}</ul></div>` : ''}`);
  },

  teaching: () => { const T = P.teaching; return sec('teaching', 'Teaching interests', T.intro,
    `<div class="skills">${T.groups.map(g => `<div><h3>${esc(g.title)}</h3><ul>${g.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}<div><h3>How I like to teach</h3><ul>${T.approach.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div><p class="thread">${esc(T.newCourse)}</p>`); },

  interests: () => { const I = P.interests; return sec('interests', 'Research interests', I.intro,
    `<div class="intgrid"><div><h3>Areas</h3><ul class="dots">${I.areas.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h3>Questions I want to answer</h3><ol class="qs">${I.questions.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div></div><p class="lead collab">${esc(I.collab)}</p>`); },

  skills: () => sec('skills', 'Skills and methods', 'What I do with my own hands in the lab, every week.',
    `<div class="skills">${P.skills.map(g => `<div><h3>${esc(g.group)}</h3><ul>${g.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}</div><p class="lead" style="margin-top:24px">Languages: ${esc(P.languages)}.</p>`),

  service: () => sec('service', 'Peer review and scholarly writing', '',
    `<div class="svc">${P.service.items.map(s => `<div><b>${esc(s.big)}</b><span>${esc(s.label)}</span></div>`).join('')}</div><p class="lead">${esc(P.service.text)}</p>`),

  applied: () => sec('applied', 'Where my work applies', 'Problems my results speak to directly.',
    `<div class="apps">${P.applied.map(a => `<div><h3>${esc(a.title)}</h3><p>${esc(a.text)}</p></div>`).join('')}</div>`),

  awards: () => sec('awards', 'Awards and talks', '',
    `<ul class="rows">${P.awards.map(a => `<li><div class="k">${esc(a.year)}</div><div><div>${esc(a.title)}</div><div class="s">${esc(a.where)}</div></div></li>`).join('')}</ul>`),

  education: () => sec('education', 'Education and positions', 'Newest first',
    `<ul class="rows edu">${P.education.map(e => `<li><div class="k">${esc(e.when)}</div><div><div class="et">${esc(e.what)}</div><div class="s">${esc(e.where)}${e.who ? ' · ' + esc(e.who) : ''}</div>${e.thesis ? `<div class="thesis">Thesis: <em>${esc(e.thesis)}</em></div>` : ''}${(e.points || []).length ? `<ul class="ep">${e.points.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div></li>`).join('')}</ul>${(P.exams || []).length ? `<h3 class="exh">Qualifying examinations</h3><ul class="rows edu">${P.exams.map(x => `<li><div class="k">${esc(x.year)}</div><div><div class="et">${esc(x.name)}</div><div class="s">${esc(x.detail)}</div></div></li>`).join('')}</ul>` : ''}`),

  contact: () => {
    const order = [view, ...viewKeys.filter(k => k !== view)];
    const mail = P.contact.email ? `<p>Email: <a href="mailto:${esc(P.contact.email)}">${esc(P.contact.email)}</a></p>` : `<p class="lead">${esc(P.contact.note)}</p>`;
    return sec('contact', 'Contact and CVs', '',
      `<div class="contact"><div class="box">${mail}<p>${esc(P.position)}</p></div><div class="box"><strong>Download a short CV</strong><div class="dl">${order.map(k => `<a href="${cvFile(k)}">${esc(P.views[k].label)} CV</a>`).join('')}</div></div></div>`);
  }
};

function renderPubs() {
  const list = P.pubs.filter(p => (theme === 'all' || p.theme === theme) && (!mine || p.role !== 'co'));
  const shown = showAll ? list : list.slice(0, 8);
  const roleTag = {solo: 'Single author', first: 'First author', cofirst: 'Co-first author'};
  $('plist').innerHTML = shown.map(p => `<li class="pub"><div class="yr">${p.year}</div><div><div class="t"><a href="https://doi.org/${esc(p.doi)}">${esc(p.title)}</a></div><div class="m">${esc(p.authors)}. <em>${esc(p.venue)}</em> ${esc(p.ref)}</div><div class="m">${roleTag[p.role] ? `<span class="tag me">${roleTag[p.role]}</span>` : ''}<span class="tag">${esc(P.themes[p.theme])}</span>${p.type && p.type !== 'Article' ? `<span class="tag">${esc(p.type)}</span>` : ''}${p.isNew ? '<span class="tag me">New</span>' : ''}</div></div><div class="c">${p.cites}<small>citations</small></div></li>`).join('');
  const more = $('more');
  more.hidden = list.length <= 8;
  more.textContent = showAll ? 'Show fewer' : `Show all ${list.length}`;
}


const live = {ok: false};
const ndoi = d => String(d || '').toLowerCase().replace('https://doi.org/', '').trim();
const tkey = t => String(t || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 50);
function guessTheme(t, typ) {
  t = t.toLowerCase();
  if (typ === 'review' || t.includes('review')) return 'review';
  if (/urea|hydrazine/.test(t)) return 'value';
  if (/peroxide|h2o2/.test(t)) return 'h2o2';
  if (/transistor|organic electronic|flexible electronic/.test(t)) return 'organic';
  if (/water oxidation|photoanode|photoelectrochemical/.test(t)) return 'pec';
  return 'echem';
}
async function goLive() {
  const aid = P.live && P.live.openalexAuthor;
  if (!aid || !window.fetch) return;
  try {
    const api = 'https://api.openalex.org';
    const [a, w] = await Promise.all([
      fetch(`${api}/authors/${aid}`).then(r => r.ok ? r.json() : Promise.reject(r.status)),
      fetch(`${api}/works?filter=author.id:${aid}&per-page=200&sort=publication_date:desc`).then(r => r.ok ? r.json() : Promise.reject(r.status))]);
    const byDoi = Object.fromEntries(P.pubs.map(p => [ndoi(p.doi), p]));
    const titles = new Set(P.pubs.map(p => tkey(p.title)));
    let n = Math.max(...P.pubs.map(p => p.n));
    for (const x of w.results || []) {
      if (!['article', 'review', 'book-chapter', 'book'].includes(x.type) || x.is_retracted) continue;
      const d = ndoi(x.doi);
      if (byDoi[d]) { byDoi[d].cites = x.cited_by_count ?? byDoi[d].cites; continue; }
      if (!d || titles.has(tkey(x.title))) continue;
      const au = x.authorships || [], me = au.find(y => String((y.author || {}).id).endsWith(aid));
      const names = au.map(y => (y.author || {}).display_name);
      P.pubs.push({n: ++n, year: x.publication_year, authors: names.slice(0, 6).join(', ') + (names.length > 6 ? ' et al.' : ''),
        title: x.title, venue: ((x.primary_location || {}).source || {}).display_name || '', ref: String(x.publication_year || ''), doi: d,
        cites: x.cited_by_count || 0, theme: guessTheme(x.title || '', x.type), isNew: true,
        role: au.length === 1 ? 'solo' : me && me.author_position === 'first' ? 'first' : 'co',
        type: {review: 'Review', 'book-chapter': 'Book chapter', book: 'Book'}[x.type] || 'Article'});
      titles.add(tkey(x.title));
    }
    P.pubs.sort((p, q) => (q.year || 0) - (p.year || 0) || q.n - p.n);
    const keys = P.pubs.map(p => tkey(p.title));
    P.inProgress = P.inProgress.filter(i => !keys.some(k => k.includes(tkey(i.title).slice(0, 40))));
    const papers = P.pubs.filter(p => !['Book chapter', 'Book'].includes(p.type));
    const st = a.summary_stats || {};
    M.citations = a.cited_by_count ?? M.citations; M.hIndex = st.h_index ?? M.hIndex; M.i10 = st.i10_index ?? M.i10;
    const yrs = (a.counts_by_year || []).filter(c => c.year >= 2021).sort((p, q) => p.year - q.year).map(c => [c.year, c.cited_by_count]);
    if (yrs.length) M.citationsByYear = yrs;
    M.papers = papers.length; M.chapters = P.pubs.length - papers.length;
    M.firstAuthor = papers.filter(p => ['solo', 'first', 'cofirst'].includes(p.role)).length;
    M.soloReviews = papers.filter(p => p.role === 'solo' && p.type === 'Review').length;
    M.journals = new Set(papers.map(p => p.venue.toLowerCase())).size;
    M.date = new Date().toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'});
    live.ok = true;
    const y = window.scrollY; render(true); window.scrollTo(0, y);
  } catch (e) { /* keep the built-in data */ }
}

const still = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function animate() {
  if (still()) return;
  document.querySelectorAll('.fig b[data-n]').forEach(el => {
    const n = +el.dataset.n, t0 = performance.now(), d = 900;
    if (!(n > 0)) return;
    const tick = t => { const k = Math.min(1, (t - t0) / d); el.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
    el.textContent = '0'; requestAnimationFrame(tick);
  });
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {threshold: 0.12});
  document.querySelectorAll('main section').forEach(s => { s.classList.add('rv'); io.observe(s); });
}

function render(quiet) {
  const v = P.views[view];
  $('seg').innerHTML = viewKeys.map(k => `<button type="button" role="tab" data-v="${k}" aria-selected="${k === view}">${esc(P.views[k].label)}</button>`).join('');
  $('pos').textContent = P.position;
  $('headline').textContent = v.headline;
  $('pitch').textContent = fill(v.pitch);
  $('figs').innerHTML = v.figures.map(f => `<div class="fig"><b data-n="${figLabelsFn()[f][0]}">${figLabelsFn()[f][0]}</b><span>${esc(figLabelsFn()[f][1])}</span></div>`).join('');
  $('src').textContent = `Citations and h-index from ${M.source}, ${M.date}${live.ok ? ', updated live' : ''}. Review counts from Devendra's records.`;
  $('ids').innerHTML = P.links.map(l => l.url ? `<a href="${esc(l.url)}">${esc(l.label)}</a>` : `<span title="Link to add">${esc(l.label)}</span>`).join('');
  $('main').innerHTML = v.order.map(k => R[k]()).join('');
  $('footsrc').textContent = `Metrics: ${M.source} author profile, ${M.date}. They will differ slightly from Google Scholar, Scopus and Web of Science.`;
  renderPubs();
  if (!quiet) animate(); else document.querySelectorAll('main section').forEach(s => s.classList.add('in'));
  document.title = `Devendra M. Sanke | ${v.label} profile`;
}

function fromHash() {
  const h = location.hash.slice(1);
  view = viewKeys.includes(h) ? h : (() => { try { return localStorage.getItem('view') } catch (e) { return null } })() || 'faculty';
  if (!viewKeys.includes(view)) view = 'faculty';
  render();
}

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.v) {
    view = b.dataset.v;
    try { localStorage.setItem('view', view) } catch (err) {}
    if (location.hash !== '#' + view) location.hash = view; else render();
    window.scrollTo({top: 0});
  } else if (b.dataset.t) { theme = b.dataset.t; showAll = false; document.querySelectorAll('#filters [data-t]').forEach(x => x.setAttribute('aria-pressed', x === b)); renderPubs(); }
  else if (b.dataset.mine) { mine = !mine; b.setAttribute('aria-pressed', mine); showAll = false; renderPubs(); }
  else if (b.id === 'more') { showAll = !showAll; renderPubs(); }
});
window.addEventListener('hashchange', fromHash);
fromHash();
goLive();
}
