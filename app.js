/* Simons släkt – app.js
   Ingen byggprocess: data.js laddas först och lägger allt i window.SLAKT. */
(() => {
'use strict';

/* ------------------------------------------------------------------ data */

const SRC = window.SLAKT;
const { tr, bind: bindLanguage } = window.SLAKT_LANG;
const causeExplanations = new Map((SRC.causeExplanations || []).flatMap(explanation =>
  explanation.terms.map(term => [term, explanation])
));

// Privat familjeutgåva: privat/familj.js (som aldrig pushas) fyller i namn och
// årtal för nutida personer. Finns den inte, är allt som på den publika siten.
const PRIV = window.SLAKT_PRIVATE || null;
if (PRIV) {
  for (const [id, u] of Object.entries(PRIV.update || {})) {
    const r = SRC.people.find(p => p.id === id);
    if (!r) continue;
    Object.assign(r, u);
    if (u.name) { delete r.private; r.living = true; }
  }
  for (const r of PRIV.add || []) SRC.people.push({ ...r, living: true });
}
const P = {};
for (const r of SRC.people) P[r.id] = { ...r, parents: r.parents || [], fosterParents: r.fosterParents || [], sources: r.sources || [], children: [], fosterChildren: [], partners: [] };
const ALL = Object.values(P);
const ROOT = 'root';

const yearOf = p => { const m = /\d{4}/.exec(p.born || ''); return m ? +m[0] : null; };
const diedYear = p => { const m = /\d{4}/.exec(p.died || ''); return m ? +m[0] : null; };

for (const p of ALL) {
  for (const id of p.parents) P[id].children.push(p.id);
  for (const id of p.fosterParents) P[id].fosterChildren.push(p.id);
}
for (const p of ALL) p.children.sort((a, b) => (yearOf(P[a]) ?? 9999) - (yearOf(P[b]) ?? 9999));

function addPartner(a, b) { if (a !== b && !P[a].partners.includes(b)) P[a].partners.push(b); }
for (const p of ALL) {
  const [f, m] = p.parents;
  if (f && m) { addPartner(f, m); addPartner(m, f); }
  if (p.partner) { addPartner(p.id, p.partner); addPartner(p.partner, p.id); }
}

// Anenummer (Ahnentafel): Simon 1, far 2, mor 3, farfar 4 ...
P[ROOT].ahnen = [1];
for (const q = [[ROOT, 1]]; q.length;) {
  const [id, n] = q.shift();
  P[id].parents.forEach((par, i) => { const k = 2 * n + i; (P[par].ahnen ||= []).push(k); q.push([par, k]); });
}
for (const p of ALL) if (p.ahnen) { p.ahnen.sort((a, b) => a - b); p.gen = Math.floor(Math.log2(p.ahnen[0])); }

const sideOfNumber = n => { if (n < 2) return null; while (n > 3) n >>= 1; return n === 2 ? 's' : 'n'; };
for (const p of ALL) if (p.ahnen) p.side = sideOfNumber(p.ahnen[0]);
for (let changed = true; changed;) {
  changed = false;
  for (const p of ALL) if (p.side === undefined) {
    const via = [...p.parents, ...p.partners].map(id => P[id].side).find(Boolean);
    if (via) { p.side = via; changed = true; }
  }
}
const SIDE = { s: 'Sverige', n: 'Norge' };

const status = p => p.private ? 'private' : p.unknown ? 'unknown' : p.living ? 'living' : p.sources.length ? 'source' : p.caution ? 'caution' : 'family';
const STATUS = {
  source: { label: 'Arkivkälla', text: 'Det finns en länk till en historisk källa, till exempel en kyrkbok eller en folkräkning. Källan kan styrka en del av uppgifterna, inte alltid alla.' },
  family: { label: 'Släktens anteckningar', text: 'Uppgifterna kommer från familjens egen sammanställning och är ännu inte kontrollerade mot kyrkböckerna.' },
  caution: { label: 'Osäker uppgift', text: 'Uppgifterna i sammanställningen går isär eller verkar orimliga. De behöver kontrolleras mot originalkällorna.' },
  private: { label: 'Nutida', text: 'Nyare generationer visas utan namn.' },
  unknown: { label: 'Inte hittad', text: 'Den här personen har ännu inte hittats i källorna.' },
  living: { label: 'Nutida', text: 'Uppgifterna kommer från familjen och visas bara i den privata familjeutgåvan.' }
};
const historic = p => !p.private && !p.unknown;

/* --------------------------------------------------------------- helpers */

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const norm = s => String(s).toLocaleLowerCase('sv').replaceAll('ø', 'o').replaceAll('æ', 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '');
const store = {
  get(k) { try { return localStorage.getItem('slakt.' + k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('slakt.' + k, v); } catch { /* privat läge */ } }
};
// Översätt bara de publika släktskapsetiketterna, inte de riktiga namnen.
const personName = p => p.private ? tr(p.name) : p.name;
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function shortName(p) {
  const w = p.name.split(' ');
  return w.length > 2 ? w[0] + ' ' + w[w.length - 1] : p.name;
}

function lifeYears(p) {
  if (p.unknown) return '';
  if (p.private) return p.born ? tr('Född ') + p.born : '';
  const born = p.born || p.bornDate?.slice(0, 4);
  const died = p.died || p.diedDate?.slice(0, 4);
  if (p.stillborn) return born ? tr('Dödfödd {0}', born) : tr('Dödfödd');
  if (born && died) return born === died ? tr('Född och död ') + born : born + '–' + died;
  if (born) return tr('Född ') + born;
  if (died) return tr('Död ') + died;
  return '';
}

function lifeShort(p) {
  if (p.unknown) return tr('Inte hittad ännu');
  return lifeYears(p) || (p.private || p.living ? '' : tr('Årtal saknas'));
}

const MONTHS = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];
const fmtDate = iso => { const [y, m, d] = iso.split('-').map(Number); return tr('{0} {1} {2}', d, tr(MONTHS[m - 1]), y); };

function ageText(p) {
  if (p.caution) return '';
  if (p.bornDate && p.diedDate) {
    const b = new Date(p.bornDate), d = new Date(p.diedDate);
    let years = d.getFullYear() - b.getFullYear();
    if (d.getMonth() < b.getMonth() || (d.getMonth() === b.getMonth() && d.getDate() < b.getDate())) years--;
    if (years >= 1) return tr('blev {0} år', years);
    const days = Math.round((d - b) / 864e5);
    return days < 45 ? `levde ${days} ${days === 1 ? 'dag' : tr('dagar')}` : tr('levde {0} månader', Math.round(days / 30.4));
  }
  if (!/^\d{4}$/.test(p.born || '') || !/^\d{4}$/.test(p.died || '')) return '';
  const a = +p.died - +p.born;
  if (a <= 0) return tr('dog före ett års ålder');
  return tr('blev {0}–{1} år', a - 1, a);
}

function domainLabel(url) {
  const h = new URL(url).hostname;
  if (h.includes('digitalarkivet')) return 'Digitalarkivet';
  if (h.includes('runeberg')) return 'Projekt Runeberg';
  if (h.includes('tidningar.kb.se')) return 'Kungliga biblioteket';
  if (h.includes('krigsseiler')) return 'Krigsseilerregisteret';
  if (h.includes('cdn-website')) return 'Røyken historielag';
  return h.replace(/^www\./, '');
}

/* ---------------------------------------------------------------- viewer */

const VIEWERS = [
  { key: 'simon', id: ROOT, greet: 'Hej Simon!' },
  { key: 'mamma', id: 'n3', greet: 'Hej mamma!' },
  { key: 'pappa', id: 's2', greet: 'Hej pappa!' },
  ...siblingsOf(P[ROOT]).filter(id => P[id].sex === 'm').map(id => ({ key: id, id })),
  { key: 'halvbror2-partners-profil', id: 'halvbror2-partners-profil' },
  { key: 'morbror', id: 'morbror' },
  { key: 'kusin1', id: 'kusin1' },
  { key: 'r18', id: 'r18' },
  { key: 'r19', id: 'r19' },
  { key: 'mormor', id: 'n7', greet: 'Hej mormor!' },
  { key: 'r20', id: 'r20' },
  { key: 'r21', id: 'r21' },
  { key: 'farmor', id: 's5', greet: 'Hej farmor!' },
  { key: 'annan', id: null }
].filter(v => !v.id || (P[v.id] && !P[v.id].unknown));
let viewer = null;

function viewerLabel(v) {
  if (!v.id) return tr('Någon annan');
  const p = P[v.id];
  const year = yearOf(p);
  const name = personName(p);
  return year ? `${name} (${year})` : name;
}

function setViewer(key, persist = true) {
  viewer = VIEWERS.find(v => v.key === key) || null;
  if (viewer && persist) store.set('jag', viewer.key);
  relCache.clear();
}
const anchor = () => viewer?.id || ROOT;

/* ---------------------------------------------------------- relationships */

const pw = s => s === 'f' ? 'mor' : 'far';
const gen = t => /[sxz]$/.test(t) ? t : t + 's';
const partnerTerm = p => p.partnerWord ? tr(p.partnerWord) : p.sex === 'f' ? 'fru' : tr('man');

function upTerm(steps) {
  const w = [];
  for (let i = 0; i < steps.length; i += 2) w.push(pw(steps[i]) + (steps[i + 1] ? pw(steps[i + 1]) : ''));
  return w.join('s ');
}
function downTerm(sexes) {
  const c = s => s === 'f' ? tr('dotter') : tr('son');
  if (sexes.length === 1) return c(sexes[0]);
  if (sexes.length === 2) return c(sexes[0]) + c(sexes[1]);
  return 'barnbarns' + 'barns'.repeat(sexes.length - 3) + 'barn';
}

const upCache = new Map(), downCache = new Map();
function ups(a) {
  if (upCache.has(a)) return upCache.get(a);
  const res = { [a]: [] };
  for (const q = [a]; q.length;) {
    const id = q.shift();
    P[id].parents.forEach((par, i) => { if (!(par in res)) { res[par] = [...res[id], P[par].sex || (i ? 'f' : 'm')]; q.push(par); } });
  }
  upCache.set(a, res); return res;
}
function downs(a) {
  if (downCache.has(a)) return downCache.get(a);
  const res = { [a]: [] };
  for (const q = [a]; q.length;) {
    const id = q.shift();
    for (const c of P[id].children) if (!(c in res)) { res[c] = [...res[id], P[c].sex]; q.push(c); }
  }
  downCache.set(a, res); return res;
}

const relCache = new Map();
function rel(id, a) {
  const key = a + '>' + id;
  if (relCache.has(key)) return relCache.get(key);
  relCache.set(key, null);
  const r = computeRel(id, a);
  relCache.set(key, r);
  return r;
}
function computeRel(id, a) {
  if (id === a) return { self: true };
  const p = P[id], up = ups(a), dn = downs(a);
  if (id in up) return { t: upTerm(up[id]) };
  if (id in dn) return { t: downTerm(dn[id]) };
  const me = P[a];
  if (me.partners.includes(id)) return { t: partnerTerm(p) };
  for (const sp of me.partners) {
    if (P[sp].unknown) continue;
    const u = ups(sp);
    if (id in u && id !== sp) {
      const st = u[id];
      return { t: st.length === 1 ? tr('svär') + pw(st[0]) : (P[sp].sex === 'f' ? 'frus ' : tr('mans ')) + upTerm(st) };
    }
  }
  // syskon till en ana (egen eller partnerns)
  const ancInfo = x => {
    if (x in up) return { pre: '', st: up[x] };
    for (const sp of me.partners) {
      if (P[sp].unknown) continue;
      const u = ups(sp);
      if (x in u) return { pre: P[sp].sex === 'f' ? 'frus ' : tr('mans '), st: u[x], self: x === sp };
    }
    return null;
  };
  for (const par of p.parents) for (const sib of P[par].children) {
    if (sib === id) continue;
    const info = ancInfo(sib);
    if (!info) continue;
    const { pre, st } = info, f = p.sex === 'f';
    const parentsKnown = [p, P[sib]].every(person => person.parents.length === 2 && person.parents.every(parent => !P[parent].unknown));
    const half = parentsKnown && !isFullSibling(id, sib) ? 'halv' : '';
    if (info.self) return { t: f ? tr('svägerska') : tr('svåger') };
    if (!st.length) return { t: half + (f ? tr('syster') : 'bror') };
    if (st.length === 1) return { t: pre + half + (st[0] === 'f' ? (f ? 'moster' : 'morbror') : (f ? 'faster' : 'farbror')) };
    return { t: pre + upTerm(st) + 's ' + half + (f ? tr('syster') : 'bror') };
  }
  for (const par of p.parents) { const r = rel(par, a); if (r?.t) return { t: gen(r.t) + ' ' + (p.sex === 'f' ? tr('dotter') : p.sex === 'm' ? tr('son') : tr('barn')) }; }
  for (const pa of p.partners) {
    if (P[pa].unknown) continue;
    const r = rel(pa, a);
    if (r?.t) return { t: gen(r.t) + ' ' + (partnerTerm(p)) };
  }
  return null;
}

function isFullSibling(a, b) {
  const pa = P[a].parents, pb = P[b].parents;
  return pa.length === 2 && pb.length === 2 && pa.every(x => pb.includes(x));
}

function relPhrase(id) {
  if (viewer?.id) {
    const r = rel(id, viewer.id);
    if (r?.self) return 'Du';
    if (r?.t) {
      const possessive = window.SLAKT_LANG.lang === 'nb' && /^barn(?:barns)+barn$/.test(r.t) ? 'Ditt ' : 'Din ';
      return possessive + r.t;
    }
  }
  const r = rel(id, ROOT);
  if (r?.self) return viewer?.key === 'simon' ? 'Du' : tr('Trädets utgångspunkt');
  return r?.t ? 'Simons ' + r.t : '';
}

function displayName(p) {
  if (!p.private) return p.unknown ? tr('Okänd') : p.name;
  if (viewer?.id === p.id) return 'Du';
  if (p.id === ROOT) return 'Simon';
  return viewer?.key === 'simon' ? personName(p) : 'Simons ' + personName(p).toLowerCase();
}

function relLine(p) {
  if (p.private) {
    if (viewer?.id === p.id) return p.id === ROOT ? 'Simon' : 'Simons ' + personName(p).toLowerCase();
    if (!viewer?.id || viewer.key === 'simon') return '';
  }
  return relPhrase(p.id);
}

// kortaste vägen i släktgrafen, för släktkedjan
function pathBetween(from, to) {
  const prev = { [from]: null };
  for (const q = [from]; q.length;) {
    const id = q.shift();
    if (id === to) break;
    const p = P[id];
    for (const n of [...p.parents, ...p.children, ...p.partners]) if (!(n in prev)) { prev[n] = id; q.push(n); }
  }
  if (!(to in prev)) return [to];
  const path = [];
  for (let c = to; c != null; c = prev[c]) path.unshift(c);
  return path;
}

/* ---- sidogrenar: släktingar som inte är raka anor */

const treeCache = new Map(), linkCache = new Map();
// varje ana pekar på det barn som leder ner till a
function upTree(a) {
  if (treeCache.has(a)) return treeCache.get(a);
  const tree = { [a]: null };
  for (const q = [a]; q.length;) {
    const id = q.shift();
    for (const par of P[id].parents) if (!(par in tree) && !P[par].unknown) { tree[par] = id; q.push(par); }
  }
  treeCache.set(a, tree); return tree;
}

// Blodsband via närmaste gemensamma ana. trunk och side går från den anan och nedåt.
// peer är personen i den raka linjen i samma generation som släktingen.
function sideLink(id, a = anchor()) {
  const key = a + '>' + id;
  if (linkCache.has(key)) return linkCache.get(key);
  let link = null;
  const tree = upTree(a);
  if (!(id in tree) && !(id in downs(a))) {
    const prev = { [id]: null };
    let common = null;
    for (const q = [id]; q.length && !common;) {
      const x = q.shift();
      if (x in tree) { common = x; break; }
      for (const par of P[x].parents) if (!(par in prev) && !P[par].unknown) { prev[par] = x; q.push(par); }
    }
    if (common) {
      const chain = next => { const path = []; for (let x = common; x != null; x = next[x]) path.push(x); return path; };
      const trunk = chain(tree), side = chain(prev);
      const other = P[trunk[1]].parents.find(x => x !== common && !P[x].unknown && P[side[1]].parents.includes(x));
      link = { common, other, trunk, side, peer: trunk[Math.min(side.length, trunk.length) - 1] };
    }
  }
  linkCache.set(key, link);
  return link;
}

const isTentative = (child, parent) => Boolean(P[child].tentative?.includes(parent));
const COUSINS = ['kusin', 'syssling', 'fyrmänning', 'femmänning', 'sexmänning'];

// "Kusin till Gabriel Wøien", eller tomt när det vanliga släktskapsordet är tydligare
function peerRelation(id, link = sideLink(id)) {
  if (!link || link.peer === anchor()) return '';
  const depth = link.side.length - 1;
  let word;
  if (depth === 1) {
    const complete = [id, link.peer].every(x => P[x].parents.length === 2 && P[x].parents.every(par => !P[par].unknown));
    word = (complete && !isFullSibling(id, link.peer) ? 'halv' : '') + (P[id].sex === 'f' ? tr('syster') : 'bror');
  } else word = COUSINS[depth - 2] && tr(COUSINS[depth - 2]);
  return word ? cap(tr('{0} till {1}', word, displayName(P[link.peer]))) : '';
}
function sideRelation(id) {
  const relation = peerRelation(id);
  if (!relation) return relPhrase(id);
  const { peer } = sideLink(id);
  const role = P[peer].private ? '' : relPhrase(peer);
  return role ? `${relation}, ${role.replace(/^Di(n|tt) /, match => match.toLowerCase())}` : relation;
}

const isPublicRelative = p => historic(p) && !p.living;
const relatives = () => ALL.filter(p => isPublicRelative(p) && sideLink(p.id));

// Släktingar med en berättelse eller en egen rad i data.js (highlight)
function notableRelatives(peer) {
  return relatives().filter(p => sideLink(p.id).peer === peer).flatMap(p => {
    const story = SRC.stories.find(s => s.people[0] === p.id) || SRC.stories.find(s => s.people.includes(p.id));
    const text = p.highlight || story?.title;
    return text ? [{ id: p.id, text, story }] : [];
  });
}

// vilka barn leder vidare ner mot betraktaren
function leadsTo(id) {
  const a = anchor();
  return id === a || id in ups(a);
}

/* -------------------------------------------------------------- settings */

const params = new URLSearchParams(location.search);
if (params.has('jag')) setViewer(params.get('jag').toLowerCase());
else setViewer(store.get('jag'), false);

function applyTextSize() {
  const big = store.get('text') === 'stor';
  document.documentElement.classList.toggle('big-text', big);
  const b = $('#text-btn'); if (b) b.setAttribute('aria-pressed', String(big));
}

/* ----------------------------------------------------------------- icons */

const ICON = {
  source: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10.5l3.2 3.2L15 6.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  family: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 4.5h10M5 8.5h10M5 12.5h6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  caution: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 5v6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="10" cy="14.6" r="1.3" fill="currentColor"/></svg>',
  private: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="7.5" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4.5 16c.8-3 3-4.4 5.5-4.4s4.7 1.4 5.5 4.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  unknown: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.6 7.4a2.5 2.5 0 1 1 3.3 2.4c-.6.3-.9.7-.9 1.4v.6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="10" cy="14.8" r="1.2" fill="currentColor"/></svg>',
  up: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 15V5M5.5 9.5 10 5l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  down: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 5v10M5.5 10.5 10 15l4.5-4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  back: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  home: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 9.5 10 4l6.5 5.5M5.5 8v8h9V8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ext: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 5H5v10h10v-3M11 4h5v5M16 4l-7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  search: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m12.5 12.5 4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
};
ICON.living = ICON.private;
const statusChip = (st, withText = true) => `<span class="chip st-${st}">${ICON[st]}${withText ? `<span>${tr(STATUS[st].label)}</span>` : `<span class="sr-only">${tr(STATUS[st].label)}</span>`}</span>`;

/* ----------------------------------------------------------------- cards */

let vtUsed = new Set();
function vt(id) {
  if (vtUsed.has(id)) return '';
  vtUsed.add(id);
  return `style="view-transition-name:p-${id}"`;
}

function card(id, opts = {}) {
  const p = P[id], st = status(p);
  const linked = !p.unknown;
  const tag = linked ? 'a' : 'div';
  const rl = opts.rel ?? relLine(p);
  return `<${tag} class="pcard side-${p.side || 'x'} st-${st} ${opts.cls || ''}" ${linked ? `href="#/person/${id}"` : ''} ${vt(id)}>
    ${opts.flag ? `<span class="pc-flag">${opts.flag}</span>` : ''}
    ${rl ? `<span class="pc-rel">${esc(rl)}</span>` : ''}
    <strong class="pc-name">${esc(opts.name ?? displayName(p))}</strong>
    <span class="pc-foot"><span class="pc-life">${esc(opts.life ?? lifeShort(p))}</span>${p.private ? '' : statusChip(st, false)}</span>
  </${tag}>`;
}

/* ---------------------------------------------------------------- search */

function searchBox(id, placeholder = tr('Skriv ett namn eller en ort')) {
  return `<div class="finder" data-finder>
    <label for="${id}" class="finder-label">${ICON.search}<span>${tr('Hitta en person')}</span></label>
    <input id="${id}" type="search" autocomplete="off" spellcheck="false" placeholder="${placeholder}" aria-describedby="${id}-hint">
    <span id="${id}-hint" class="sr-only">${tr('Resultaten visas under rutan.')}</span>
    <div class="finder-results" role="list" hidden></div>
  </div>`;
}
function searchPeople(q, limit = 8) {
  const t = norm(q.trim());
  if (!t) return [];
  const words = t.split(/\s+/);
  return ALL.filter(p => historic(p) && words.every(w => norm(p.name + ' ' + (p.place || '') + ' ' + (p.born || '')).includes(w)))
    .sort((a, b) => (!!a.collateral - !!b.collateral) || (a.gen ?? 99) - (b.gen ?? 99))
    .slice(0, limit);
}
function wireFinders(root) {
  for (const f of root.querySelectorAll('[data-finder]')) {
    const input = $('input', f), out = $('.finder-results', f);
    const update = () => {
      const res = searchPeople(input.value);
      out.hidden = !input.value.trim();
      out.innerHTML = res.length
        ? res.map(p => `<a role="listitem" href="#/person/${p.id}"><strong>${esc(p.name)}</strong><span>${esc(lifeShort(p))}${p.place ? ' · ' + esc(p.place) : ''}</span><em>${esc(relPhrase(p.id))}</em></a>`).join('')
        : `<p class="finder-empty">${tr('Ingen träff på ”{0}”. Prova en annan stavning, till exempel bara förnamnet.', esc(input.value.trim()))}</p>`;
    };
    input.addEventListener('input', update);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { const a = $('a', out); if (a) location.hash = a.getAttribute('href'); }
      if (e.key === 'Escape') { input.value = ''; update(); }
      if (e.key === 'ArrowDown') { const a = $('a', out); if (a) { e.preventDefault(); a.focus(); } }
    });
    out.addEventListener('keydown', e => {
      const items = [...out.querySelectorAll('a')], i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' && i < items.length - 1) { e.preventDefault(); items[i + 1].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? items[i - 1] : input).focus(); }
    });
  }
}

/* ----------------------------------------------------------------- views */

const main = () => $('#main');

function viewHome() {
  const historicPeople = ALL.filter(historic);
  const direct = historicPeople.filter(p => p.ahnen);
  const oldest = Math.min(...historicPeople.map(yearOf).filter(Boolean));
  const gens = Math.max(...ALL.filter(p => p.ahnen && !p.unknown).map(p => p.gen));
  const me = anchor();
  const greet = tr(viewer?.greet || 'Välkommen till släktträdet');
  const stories = viewerStories().slice(0, 3);
  const startLabel = viewer?.id ? tr('Börja med dig själv') : tr('Börja med Simon');
  const startText = viewer?.id
    ? tr('Se dina föräldrar och gå vidare bakåt i tiden, ett steg i taget.')
    : tr('Simon står i mitten. Därifrån går du bakåt i tiden, ett steg i taget.');
  const door = (id, title, region, cls) => {
    const p = P[id];
    return `<a class="door ${cls}" href="#/person/${id}">
      <span class="door-kicker">${esc(region)}</span>
      <strong>${title}</strong>
      <span>${tr('Börja hos {0}, {1}.', esc(p.name), esc(relPhrase(id).replace(/^Di(n|tt) /, match => match.toLowerCase())))}</span>
      <span class="door-go">${tr('Öppna →')}</span></a>`;
  };
  return `
  <section class="hero">
    <div class="hero-text">
      <p class="eyebrow">${tr('Anor i Sverige och Norge')}</p>
      <h1>${esc(greet)}</h1>
      <p class="lead">${tr('Här finns {0} personer ur släkten, från Västergötland till Ålesund. Den äldsta är född omkring {1}, och den längsta linjen går {2} generationer bakåt.', historicPeople.length, oldest, gens)}</p>
      ${viewer?.id ? `<p class="viewer-note">${tr('Du tittar som')} <b>${esc(viewerLabel(viewer))}</b>. <button class="linklike" data-open-viewer>${tr('Byt')}</button></p>` : ''}
    </div>
    <svg class="hero-art" viewBox="0 0 300 220" aria-hidden="true">${heroArt()}</svg>
  </section>

  <section class="doors" aria-label="${tr('Var vill du börja?')}">
    <a class="door door-main" href="#/person/${me}">
      <span class="door-kicker">${tr('Enklast att börja här')}</span>
      <strong>${startLabel}</strong>
      <span>${startText}</span>
      <span class="door-go">${tr('Öppna →')}</span>
    </a>
    ${door('s8', tr('Den svenska sidan'), 'Västergötland', 'door-s')}
    ${door('n12', tr('Den norska sidan'), 'Røyken · Ålesund · Aukra', 'door-n')}
    <a class="door door-map" href="#/karta">
      <span class="door-kicker">${tr('Karta och tidslinje')}</span>
      <strong>${tr('Släktens platser')}</strong>
      <span>${tr('Se var släktingarna föddes, bodde och dog.')}</span>
      <span class="door-go">${tr('Öppna →')}</span></a>
    <a class="door door-fan" href="#/oversikt">
      <span class="door-kicker">${tr('Översikt')}</span>
      <strong>${me === ROOT ? tr('Hela släkten på en gång') : tr('Din släktöversikt')}</strong>
      <span>${tr('Se anor och nära släkt med den du har valt i mitten.')}</span>
      <span class="door-go">${tr('Öppna →')}</span>
    </a>
  </section>

  <section class="howto" aria-labelledby="howto-h">
    <h2 id="howto-h">${tr('Så fungerar släktträdet')}</h2>
    <ol>
      <li><b>${tr('Tryck på ett namn')}</b> ${tr('för att gå till den personen.')}</li>
      <li><b>${tr('Föräldrarna står ovanför')}</b> ${tr('och barnen nedanför. Uppåt är längre bakåt i tiden.')}</li>
      <li><b>${tr('Knappen Tillbaka')}</b> ${tr('tar dig ett steg tillbaka, precis som webbläsarens bakåtknapp.')}</li>
    </ol>
    ${searchBox('find-home')}
  </section>

  ${stories.length ? `<section class="stories" aria-labelledby="stories-h">
    <h2 id="stories-h">${tr('Berättelser ur arkiven')}</h2>
    ${storyGrid(stories)}
    <p><a class="btn btn-ghost" href="#/berattelser">${tr('Till berättelserna')}</a></p>
  </section>` : ''}

  <section class="facts-strip" aria-label="${tr('Släkten i siffror')}">
    <div><b>${historicPeople.length}</b><span>${PRIV ? 'personer' : tr('historiska personer')}</span></div>
    <div><b>${direct.length}</b><span>${tr('raka anor')}</span></div>
    <div><b>${historicPeople.filter(p => p.sources.length).length}</b><span>${tr('med arkivkälla')}</span></div>
    <div><b>${oldest}</b><span>${tr('äldsta födelseår')}</span></div>
  </section>`;
}

function heroArt() {
  // en liten stiliserad solfjäder: två sidor, ringar
  let s = '';
  const cx = 150, cy = 210;
  const rings = [[34, 70], [74, 112], [116, 150], [154, 186]];
  rings.forEach(([r0, r1], g) => {
    const n = 2 ** (g + 1);
    for (let i = 0; i < n; i++) {
      const a0 = Math.PI + (i / n) * Math.PI + 0.012, a1 = Math.PI + ((i + 1) / n) * Math.PI - 0.012;
      const side = i < n / 2 ? 's' : 'n';
      const p = (r, a) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
      s += `<path class="ha ha-${side} ha-g${g}" d="M${p(r0, a0)} A${r0} ${r0} 0 0 1 ${p(r0, a1)} L${p(r1, a1)} A${r1} ${r1} 0 0 0 ${p(r1, a0)}Z"/>`;
    }
  });
  s += `<path class="ha ha-c" d="M${cx - 30} ${cy} A30 30 0 0 1 ${cx + 30} ${cy}Z"/>`;
  return s;
}

/* ---- släktträdet: en person i taget */

const personPhotos = SRC.photos.filter(photo => photo.people.every(id => {
  const person = P[id];
  return person && historic(person) && !person.living;
}));

// Endast den upplåsta familjeutgåvan har inbäddade fotografier.
// Skapa en lokal bildadress per foto för både miniatyr och full storlek.
const familyImages = new WeakMap();
for (const photo of PRIV?.photos || []) {
  if (!photo.people.every(id => P[id] && historic(P[id]))) continue;
  const bytes = Uint8Array.from(atob(photo.jpeg), c => c.charCodeAt(0));
  familyImages.set(photo, URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' })));
  personPhotos.push(photo);
}

function photosForStory(story) {
  return personPhotos.filter(photo => photo.stories?.includes(story.id));
}

function viewPerson(id) {
  const p = P[id];
  const a = anchor();
  vtUsed = new Set();
  const st = status(p);

  // släktkedja
  const path = pathBetween(a, id);
  const trailItem = (pid, i) => `<li>${i === path.length - 1
    ? `<span aria-current="page">${esc(trailName(pid))}</span>`
    : `<a href="#/person/${pid}">${esc(trailName(pid))}</a>`}</li>`;
  let trail = '';
  if (path.length > 1) {
    let items = path.map(trailItem);
    if (items.length > 6) items = [...items.slice(0, 2), `<li class="trail-more"><button type="button" data-expand-trail aria-label="${tr('Visa hela kedjan')}">…</button></li>`, ...items.slice(-3)];
    trail = `<nav class="trail" aria-label="${tr('Släktkedja')}"><span class="trail-label">${viewer?.id ? tr('Så hänger ni ihop') : tr('Från Simon')}:</span><ol data-full="${esc(JSON.stringify(path.map(trailItem)))}">${items.join('')}</ol></nav>`;
  }

  const link = isPublicRelative(p) ? sideLink(id) : null;
  if (link) trail = sideLadder(link);
  const relation = link ? sideRelation(id) : relLine(p);

  // föräldrar
  const known = p.parents;
  let parents;
  if (!known.length) {
    parents = `<div class="tier-empty">${p.private || p.unknown ? '' : tr('Föräldrarna finns inte med i trädet ännu.')}</div>`;
  } else {
    parents = `<div class="tier-cards parents-${known.length}">${known.map(pid => card(pid, {
      flag: p.tentative?.includes(pid) ? tr('Sannolik förälder') : ''
    })).join('')}</div>`;
  }

  // partner, syskon, barn
  const relatedStories = SRC.stories.filter(s => s.id && s.people.includes(id));
  const photos = personPhotos.filter(photo => photo.people.includes(id) || photo.relatedProfiles?.includes(id));
  const partners = p.partners.filter(x => !P[x].unknown);
  const siblings = siblingsOf(p);
  const children = p.children;

  const facts = [];
  if (p.private && p.born) facts.push([tr('Född'), esc(p.born)]);
  if (!p.private && !p.unknown) {
    const when = (date, year, place) => esc(date ? fmtDate(date) : year) + (place ? ` <span class="muted">i ${esc(place)}</span>` : '');
    facts.push([tr(p.stillborn ? 'Dödfödd' : 'Född'), p.born || p.bornDate ? when(p.bornDate, p.born, p.bornPlace) : tr('Okänt år')]);
    if (!p.stillborn && (p.died || p.diedDate)) facts.push([tr('Död'), when(p.diedDate, p.died, p.diedPlace) + (ageText(p) ? ` <span class="muted">· ${ageText(p)}</span>` : '')]);
    if (p.occupation) facts.push(['Yrke', esc(p.occupation)]);
    if (p.place && !p.bornPlace && !p.diedPlace) facts.push([tr('Orter'), esc(p.place)]);
    if (p.side) facts.push([tr('Släktgren'), SIDE[p.side]]);
    if (p.cause) {
      facts.push([tr('Dödsorsak'), esc(p.cause)]);
      const term = p.cause.replace(/ \(dödbokens (?:beteckning|uppgift)\)$/, '');
      const explanation = causeExplanations.get(term);
      if (explanation) {
        const source = explanation.source;
        const link = source ? ` <small class="muted">· <a href="${esc(source[1])}" target="_blank" rel="noopener">${esc(source[0])}</a></small>` : '';
        facts.push([tr('Med dagens ord'), esc(explanation.text) + link]);
      }
    }
  }

  const sources = p.sources.length ? `
    <section class="sources" aria-labelledby="src-h">
      <h2 id="src-h">${tr('Källor')} <span class="muted">${tr('· öppnas på arkivets webbplats')}</span></h2>
      <ul>${p.sources.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener"><span>${esc(t)}</span><small>${esc(domainLabel(u))} ${ICON.ext}</small></a></li>`).join('')}</ul>
    </section>` : '';

  const multi = p.ahnen && p.ahnen.length > 1;
  const meta = p.ahnen && id !== ROOT ? `
    <details class="meta">
      <summary>${tr('Generation {0} bakåt från Simon · anenummer {1}', p.gen, p.ahnen.join(tr(' och ')))}</summary>
      <p>${tr('Anenummer är släktforskarnas sätt att numrera anor. Simon har nummer 1, hans far 2 och mor 3. En persons far har dubbla numret och mor dubbla numret plus ett.')}${multi ? tr(' Den här personen har flera nummer eftersom hon eller han är ana i mer än en linje: två av barnen finns båda i Simons släkt.') : ''}</p>
    </details>` : '';

  const childrenBlock = children.length || !p.fosterChildren.length ? `
    <section class="tier tier-children" aria-labelledby="ch-h">
      <h2 class="tier-label" id="ch-h">${ICON.down}<span>${children.length <= 1 ? 'Barn' : `Barn <span class="muted">(${children.length})</span>`}</span><small>${tr('närmare vår tid')}</small></h2>
      ${children.length ? `<div class="tier-cards kids">${children.map(c => card(c, {
        cls: leadsTo(c) ? 'on-line' : '',
        flag: leadsTo(c) ? (viewer?.id ? (c === a ? tr('Det är du') : tr('Leder till dig')) : (c === ROOT ? 'Simon' : tr('Leder till Simon'))) : (P[c].tentative?.includes(id) ? tr('Sannolikt barn') : '')
      })).join('')}</div>` : `<p class="tier-empty">${PRIV ? tr('Inga barn finns med i trädet.') : tr('Inga barn visas för den här personen i den publika utgåvan.')}</p>`}
    </section>` : '';

  return `
  <div class="walk">
    <div class="walk-bar">
      <button type="button" class="btn btn-back" data-back ${depth > 0 ? '' : 'hidden'}>${ICON.back}<span>${tr('Tillbaka')}</span></button>
      ${id !== a ? `<a class="btn btn-ghost" href="#/person/${a}">${ICON.home}<span>${viewer?.id ? tr('Till dig') : tr('Till Simon')}</span></a>` : ''}
      ${searchBox('find-walk')}
    </div>
    ${trail}

    ${known.length || !p.fosterParents.length ? `<section class="tier tier-parents" aria-labelledby="pa-h">
      <h2 class="tier-label" id="pa-h">${ICON.up}<span>${tr('Föräldrar')}</span><small>${tr('längre bakåt i tiden')}</small></h2>
      ${parents}
    </section>` : ''}
    ${p.fosterParents.length ? `<section class="tier tier-parents" aria-labelledby="foster-pa-h">
      <h2 class="tier-label" id="foster-pa-h">${ICON.up}<span>${tr('Fosterföräldrar')}</span></h2>
      <div class="tier-cards parents-${p.fosterParents.length}">${p.fosterParents.map(parent => card(parent, { rel: '' })).join('')}</div>
    </section>` : ''}

    <div class="focus-row">
      <article class="focus side-${p.side || 'x'} st-${st}" ${vt(id)} aria-labelledby="focus-name">
        ${relation ? `<p class="focus-rel">${esc(relation)}</p>` : ''}
        <h1 id="focus-name" class="focus-name" tabindex="-1">${esc(displayName(p))}</h1>
        ${photos.length ? `<div class="profile-photos">${photos.map(storyPhoto).join('')}</div>` : ''}
        ${facts.length ? `<dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}
        ${p.note ? p.note.split(/\n{2,}/).map(part => `<p class="note">${esc(part)}</p>`).join('') : ''}
        <div class="status-box st-${st}">${ICON[st]}<p><b>${tr(STATUS[st].label)}.</b> ${tr(STATUS[st].text)}</p></div>
        ${multi ? `<p class="callout">${tr('Den här personen är ana till Simon på {0} olika sätt, eftersom två av barnen båda finns i släkten.', p.ahnen.length)}</p>` : ''}
        ${hasKnownParents(id) ? `<p><a class="btn btn-ghost btn-small" href="#/oversikt${id === a ? '' : '/' + id}">${id === a ? tr('Visa alla anor i översikten') : tr('Visa anorna i översikten')}</a></p>` : ''}
        ${relatedStories.length ? `<section class="sources" aria-labelledby="related-stories-h">
          <h2 id="related-stories-h">${tr('Berättelser')}</h2>
          <ul>${relatedStories.map(s => `<li><a href="#/berattelser/${esc(s.id)}" lang="sv">${esc(s.title)}</a></li>`).join('')}</ul>
        </section>` : ''}
        ${sources}
        ${meta}
      </article>

      <aside class="focus-side">
        ${partners.length ? `
          <section class="tier tier-side" aria-labelledby="pt-h">
            <h2 class="tier-label" id="pt-h"><span>${partners.length > 1 ? tr('Partners') : partnerHeading(p, partners[0])}</span></h2>
            <div class="tier-cards">${partners.map(x => card(x)).join('')}</div>
          </section>` : ''}
        ${id in ups(a) ? sideBranches(p, siblings) : siblings.length ? `
          <section class="tier tier-side" aria-labelledby="sb-h">
            <h2 class="tier-label" id="sb-h"><span>${tr('Syskon')} <span class="muted">(${siblings.length})</span></span></h2>
            <ul class="sib-list">${siblings.map(s => `<li><a href="#/person/${s}" ${vt(s)}><span>${esc(displayName(P[s]))}</span><small>${esc(sibNote(p, P[s]))}</small></a></li>`).join('')}</ul>
          </section>` : ''}
      </aside>
    </div>

    ${childrenBlock}
    ${p.fosterChildren.length ? `<section class="tier tier-children" aria-labelledby="foster-ch-h">
      <h2 class="tier-label" id="foster-ch-h">${ICON.down}<span>${tr('Fosterbarn')}</span></h2>
      <div class="tier-cards kids">${p.fosterChildren.map(child => card(child, { rel: '' })).join('')}</div>
    </section>` : ''}
  </div>`;
}
// rak linje till vänster, sidogren till höger, från den gemensamma anan
function sideLadder({ common, other, trunk, side }) {
  const paired = Math.min(trunk.length, side.length);
  const item = (path, i, cls) => `<li class="${cls}${i === path.length - 1 && cls === 'lad-side' ? ' is-current' : ''}" style="grid-row:${i + 1}">
    <a href="#/person/${path[i]}"${i === path.length - 1 && cls === 'lad-side' ? ' aria-current="page"' : ''}><b>${esc(trailName(path[i]))}</b>
    <small>${esc([lifeShort(P[path[i]]), isTentative(path[i], path[i - 1]) ? tr('Sannolik släktlänk') : ''].filter(Boolean).join(' · '))}</small></a></li>`;
  const rest = trunk.slice(paired);
  return `<nav class="ladder" aria-label="${tr('Släktkedja')}">
    <p class="lad-common"><small>${other ? tr('Gemensamma anor') : tr('Gemensam ana')}</small>
      <span>${[common, other].filter(Boolean).map(x => `<a href="#/person/${x}">${esc(trailName(x))}</a>`).join(' & ')}</span></p>
    <div class="lad-grid">
      <h2 class="lad-head">${tr('Rak linje')}</h2><h2 class="lad-head">${tr('Sidogren')}</h2>
      <ol role="list" aria-label="${tr('Rak linje')}">${trunk.slice(1, paired).map((_, i) => item(trunk, i + 1, 'lad-trunk')).join('')}</ol>
      <ol role="list" aria-label="${tr('Sidogren')}">${side.slice(1).map((_, i) => item(side, i + 1, 'lad-side')).join('')}</ol>
    </div>
    ${rest.length ? `<div class="trail lad-rest"><span class="trail-label">${tr('Den raka linjen fortsätter')}:</span><ol>${rest.map(x => `<li><a href="#/person/${x}">${esc(trailName(x))}</a></li>`).join('')}</ol></div>` : ''}
  </nav>`;
}

// på en rak anas sida: några utvalda släktingar, och alla syskon med ättlingar hopfällda
function sideBranches(p, siblings) {
  const notable = notableRelatives(p.id);
  const entry = ({ id, text, story }) => `<li>
    <a class="notable-name" href="#/person/${id}">${esc(displayName(P[id]))}</a> <small>· ${esc(peerWord(id).toLowerCase())}</small>
    <p lang="sv">${story ? `<a href="#/berattelser/${esc(story.id || '')}">${esc(text)}</a>` : esc(text)}</p></li>`;
  const seen = new Set();
  const rows = (id, level) => {
    if (seen.has(id)) return '';
    seen.add(id);
    const s = P[id];
    const children = s.children.filter(c => isPublicRelative(P[c]) && !(c in ups(anchor())));
    return `<li><a href="#/person/${id}"><span>${esc(displayName(s))}</span><small>${esc(level ? lifeShort(s) : sibNote(p, s))}</small></a>
      ${children.length ? `<ul class="sib-list">${children.map(c => rows(c, level + 1)).join('')}</ul>` : ''}</li>`;
  };
  const list = siblings.map(id => rows(id, 0)).join('');
  const branched = seen.size > siblings.length;
  return `${notable.length ? `
    <section class="tier tier-side" aria-labelledby="nr-h">
      <h2 class="tier-label" id="nr-h"><span>${tr('Släktingar med en historia')}</span></h2>
      <ul class="notable-list">${notable.slice(0, 3).map(entry).join('')}</ul>
      ${notable.length > 3 ? `<details class="side-more"><summary>${tr('Visa fler ({0})', notable.length - 3)}</summary><ul class="notable-list">${notable.slice(3).map(entry).join('')}</ul></details>` : ''}
    </section>` : ''}
    ${siblings.length ? `
    <section class="tier tier-side">
      <details class="side-more"${notable.length ? '' : ' open'}>
        <summary>${branched ? tr('Alla syskon och sidogrenar ({0})', seen.size) : `${tr('Syskon')} (${siblings.length})`}</summary>
        <ul class="sib-list">${list}</ul>
      </details>
    </section>` : ''}`;
}
function peerWord(id) {
  const link = sideLink(id);
  const text = peerRelation(id, link) || relPhrase(id);
  return text.replace(tr('{0} till {1}', '', displayName(P[link.peer])), '');
}

function siblingsOf(p) {
  const shared = new Set(p.parents.flatMap(par => P[par].unknown ? [] : P[par].children));
  shared.delete(p.id);
  return [...shared].sort((a, b) => (yearOf(P[a]) ?? 9999) - (yearOf(P[b]) ?? 9999));
}

function sibNote(p, s) {
  const life = lifeShort(s);
  if (isFullSibling(p.id, s.id)) return life;
  const shared = s.parents.find(x => p.parents.includes(x));
  const half = shared && (p.parents.length === 2 || s.parents.length === 2) ? tr('samma ') + (P[shared].sex === 'f' ? 'mamma' : 'pappa') : '';
  return [life, half].filter(Boolean).join(' · ');
}
function trailName(pid) {
  const p = P[pid];
  if (p.private) return cap(displayName(p).replace(/^Simons /, ''));
  return shortName(p);
}
function partnerHeading(p, other) {
  const o = P[other];
  if (o.partnerWord === 'sambo' || p.partnerWord === 'sambo') return tr('Sambo enligt sammanställningen');
  if (o.partnerWord === 'hustru') return 'Hustru';
  return tr('Tillsammans med');
}

/* ---- översikt: solfjäder */

const savedFanGens = store.get('fan');
let fanGens = ['all', '11'].includes(savedFanGens) ? 'all' : savedFanGens === '5' ? '5' : '7';
const fanState = { vb: null, full: null };

function overviewRelation(p) {
  const center = anchor();
  if (p.unknown) return '';
  if (p.id === center) return viewer?.id ? 'Du' : '';
  if (P[center].parents.includes(p.id)) {
    return p.sex === 'f' ? 'Mamma' : p.sex === 'm' ? 'Pappa' : tr('Förälder');
  }
  return cap(rel(p.id, center)?.t) || '';
}

function overviewName(p, relation) {
  if (!p.private) return displayName(p);
  if (p.id === ROOT || p.id === anchor()) return personName(p);
  return relation || tr('Släkting');
}

function fanBranches(p) {
  if (p.id === ROOT) return [tr('Svenska sidan'), tr('Norska sidan')];
  return p.parents.map((id, i) => {
    const sex = P[id].sex;
    return sex === 'm' ? tr('Fars sida') : sex === 'f' ? tr('Mors sida') : tr('Föräldragren {0}', i + 1);
  });
}

function viewCloseFamily(p) {
  const partners = [], coParents = [];
  for (const id of p.partners) {
    const other = P[id];
    if (other.unknown) continue;
    const recorded = p.partner === id || other.partner === p.id ||
      (p.partnerWord && p.partners.length === 1) || (other.partnerWord && other.partners.length === 1);
    (recorded ? partners : coParents).push(id);
  }
  const groups = [
    { title: 'Barn', ids: p.children },
    { title: tr('Fosterbarn'), ids: p.fosterChildren },
    { title: tr('Fosterföräldrar'), ids: p.fosterParents },
    { title: tr('Syskon'), ids: siblingsOf(p) },
    { title: 'Partner', ids: partners, relation: 'Partner' },
    { title: tr('Medföräldrar'), ids: coParents, relation: tr('Medförälder') }
  ].filter(group => group.ids.length);
  return `
  <section class="overview-family" aria-labelledby="overview-family-h">
    <h2 id="overview-family-h">${tr('Nära släkt')}</h2>
    ${groups.length ? groups.map(({ title, ids, relation }) => `
      <section class="tier">
        <h3 class="tier-label"><span>${title}</span></h3>
        <div class="tier-cards kids">${ids.map(id => {
          const relative = P[id];
          const role = relation || overviewRelation(relative);
          const name = overviewName(relative, role);
          return card(id, {
            name, rel: name === role ? '' : role, life: lifeYears(relative),
            flag: relative.tentative?.includes(p.id) ? tr('Sannolikt barn') : ''
          });
        }).join('')}</div>
      </section>`).join('') : `<p class="tier-empty">${tr('Ingen nära släkt finns med i trädet ännu.')}</p>`}
  </section>`;
}

// har personen kända föräldrar, så att solfjädern kan fortsätta bakåt från henne eller honom?
const hasKnownParents = id => P[id].parents.some(par => !P[par].unknown);

// personen i solfjäderns mitt: betraktaren, eller en ana man har gått vidare till
function fanFocus() {
  const id = route().id, a = anchor();
  return id && id !== a && P[id] && !P[id].unknown && hasKnownParents(id) ? id : a;
}

function fanTrail(focus) {
  const a = anchor();
  const path = pathBetween(a, focus);
  const upward = path.length > 1 && path.every((id, i) => !i || P[path[i - 1]].parents.includes(id));
  const steps = upward ? path : [a, focus];
  return `<nav class="fan-trail" aria-label="${tr('Vägen bakåt till mitten')}">
    <ol>${steps.map((id, i) => `<li>${i === steps.length - 1
      ? `<span aria-current="page">${esc(trailName(id))}</span>`
      : `<a href="#/oversikt${i ? '/' + id : ''}">${esc(trailName(id))}</a>`}</li>`).join('')}</ol>
    <a class="btn btn-ghost btn-small" href="#/oversikt">${viewer?.id ? tr('Tillbaka till dig') : tr('Tillbaka till Simon')}</a>
  </nav>`;
}

function viewFan() {
  const a = anchor(), focus = fanFocus(), focused = focus !== a;
  const p = P[focus];
  const hasBranches = p.parents.length > 0;
  const hasAncestors = p.parents.some(id => !P[id].unknown);
  const relation = overviewRelation(p);
  const label = overviewName(p, relation);
  const svgLabel = tr('Solfjäderdiagram med {0} i mitten', label);
  const legend = focused
    ? [[p.side === 'n' ? tr('Norska sidan') : tr('Svenska sidan'), p.side === 'n' ? 'n' : 's']]
    : fanBranches(p).map((branch, i) => [branch, i === 0 ? 's' : 'n']);
  vtUsed = new Set();
  return `
  <header class="page-head">
    <p class="eyebrow">${tr('Översikt')}</p>
    <h1 id="overview-title" tabindex="-1">${focused ? tr('Anor till {0}', esc(label)) : p.id === ROOT ? tr('Hela släkten på en gång') : tr('Din släktöversikt')}</h1>
    <p class="lead">${focused
      ? `<b>${esc(label)}</b>${relation && relation !== label ? ` (${esc(relation.toLowerCase())})` : ''} ${tr('står i mitten.')} ${tr('Varje ring utåt är en generation längre bakåt. Tryck på en flik i ytterkanten för att fortsätta bakåt.')}`
      : `<b>${esc(label)}</b> ${tr('står i mitten.')} ${hasBranches ?
      tr('Varje ring utåt är en generation längre bakåt i tiden. Tryck på ett fält för att öppna personkortet. Där en linje fortsätter längre bakåt finns en flik i ytterkanten som tar dig vidare. Under diagrammet finns namn, släktskap och kända födelse- och dödsår.') : ''}
      <button type="button" class="linklike" data-open-viewer>${tr('Byt person')}</button>`}
    </p>
  </header>
  <div class="fan-tools">
    <div class="seg" role="group" aria-label="${tr('Ladda ner PDF')}">
      <button type="button" data-ancestry-pdf="complete">${tr('Fullständig anlista (PDF)')}</button>
      <button type="button" data-ancestry-pdf="summary">${tr('Min släktöversikt (PDF)')}</button>
      <button type="button" data-ancestry-pdf="book">${tr('Släktbok (PDF)')}</button>
    </div>
    <span class="muted" role="status" data-pdf-status></span>
  </div>
  ${hasBranches ? `<div class="fan-tools" role="group" aria-label="${tr('Visa')}">
    <div class="seg" role="group" aria-label="${tr('Antal generationer')}">
      ${['5', '7', 'all'].map(g => `<button type="button" data-gens="${g}" aria-pressed="${fanGens === g}">${g === 'all' ? tr('Alla generationer') : g + tr(' generationer')}</button>`).join('')}
    </div>
    <div class="seg" role="group" aria-label="Zoom">
      <button type="button" data-zoom="out" aria-label="${tr('Zooma ut')}">−</button>
      <button type="button" data-zoom="fit">${tr('Hela')}</button>
      <button type="button" data-zoom="in" aria-label="${tr('Zooma in')}">+</button>
    </div>
  </div>` : ''}
  ${focused ? fanTrail(focus) : ''}
  <div class="fan-wrap${hasBranches ? '' : ' fan-center-only'}" id="fan-wrap">
    <svg id="fan" role="group" aria-label="${esc(svgLabel)}"></svg>
  </div>
  ${hasAncestors ? '' : `<p class="tier-empty">${tr('Inga anor finns med i trädet ännu.')}</p>`}
  ${hasBranches ? `<p class="fan-hint">${tr('Dra för att flytta när du har zoomat in. Nypa eller håll Ctrl och scrolla för att zooma.')}</p>
  <ul class="legend">
    ${legend.map(([branch, side]) => `<li><span class="sw sw-${side}"></span>${branch}</li>`).join('')}
    <li><span class="sw sw-u"></span>${tr('Inte hittad ännu')}</li>
    <li data-fan-more-legend hidden><span class="sw sw-more" aria-hidden="true">›</span>${tr('Fler anor: tryck för att fortsätta bakåt')}</li>
    <li><span class="sw sw-d"></span>${tr('Samma person i två linjer')}</li>
  </ul>
  <details class="fan-names" open>
    <summary>${tr('Namn och årtal')}</summary>
    <div id="fan-names"></div>
  </details>` : ''}
  ${viewCloseFamily(p)}`;
}

let measureCtx;
function textW(t, size, serif) {
  measureCtx ||= document.createElement('canvas').getContext('2d');
  measureCtx.font = `${serif ? '600' : '500'} ${size}px ${serif ? 'Georgia, serif' : 'system-ui, sans-serif'}`;
  return measureCtx.measureText(t).width;
}

function drawFanNames(segs, onward) {
  const list = $('#fan-names');
  if (!list) return;
  const generations = new Map();
  for (const { id, g } of segs) {
    if (P[id].unknown) continue;
    if (!generations.has(g)) generations.set(g, new Set());
    generations.get(g).add(id);
  }
  list.innerHTML = [...generations].sort(([a], [b]) => a - b).map(([g, ids]) => `
    <section>
      <h2>${g ? tr('Generation ') + g : tr('Utgångspunkt')}</h2>
      <ul>${[...ids].map(id => {
        const p = P[id];
        const relation = overviewRelation(p);
        const name = overviewName(p, relation);
        const details = [name !== relation ? relation : '', lifeYears(p)].filter(Boolean).join(' · ');
        const more = onward.has(id) ? ` <a class="fan-onward" href="#/oversikt/${id}" aria-label="${tr('Visa anor till {0}', esc(name))}">${tr('fler anor')} ›</a>` : '';
        return `<li><a href="#/person/${id}">${esc(name)}</a>${details ? ` <small>${esc(details)}</small>` : ''}${more}</li>`;
      }).join('')}</ul>
    </section>
  `).join('');
}

function drawFan() {
  const svg = $('#fan');
  if (!svg) return;
  const me = fanFocus(), focused = me !== anchor();
  const counts = new Map();
  let fanMaxGen = 0;
  const countAncestors = (id, g) => {
    counts.set(id, (counts.get(id) || 0) + 1);
    fanMaxGen = Math.max(fanMaxGen, g);
    P[id].parents.forEach(par => countAncestors(par, g + 1));
  };
  countAncestors(me, 0);
  const G = fanGens === 'all' ? fanMaxGen : Math.min(Number(fanGens), fanMaxGen);
  const R0 = 70;
  const widths = [0, 62, 62, 66];
  // efter sjunde generationen blir ringarna glesa: gör dem smala så att de inre ringarna får plats
  const radii = [R0];
  for (let g = 1; g <= G; g++) radii.push(radii[g - 1] + (widths[g] ?? (g > 7 ? 48 : 104)));
  const R = radii[G];
  // flikar i ytterkanten för linjer som fortsätter bortom de visade generationerna
  const TAB = 20;
  const pad = G < fanMaxGen ? TAB + 12 : 14, cx = R + pad, cy = R + pad;

  // vikt per gren: tomma grenar tar mindre plats
  const weight = (id, g) => {
    const p = P[id];
    if (p.unknown) return 0.45;
    if (g >= G || !p.parents.length) return 1;
    return p.parents.reduce((s, par) => s + weight(par, g + 1), 0);
  };
  const segs = [];
  const place = (id, g, a0, a1, side) => {
    segs.push({ id, g, a0, a1, side });
    if (g >= G) return;
    const p = P[id];
    // ingen förälder får mindre än en fjärdedel, så att även tomma grenar syns
    let ws = p.parents.map(par => weight(par, g + 1));
    if (ws.length === 2) { const t0 = ws[0] + ws[1]; ws = ws.map(w => Math.max(0.25, w / t0)); }
    const tot = ws.reduce((s, x) => s + x, 0);
    let a = a0;
    p.parents.forEach((par, i) => {
      const b = a + (a1 - a0) * ws[i] / tot;
      place(par, g + 1, a, b, g > 0 ? side : focused ? (P[me].side === 'n' ? 'n' : 's') : i === 0 ? 's' : 'n');
      a = b;
    });
  };
  place(me, 0, Math.PI, 2 * Math.PI, 'x');

  const pt = (r, a) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  let out = '', defs = '';
  segs.forEach((s, i) => {
    const p = P[s.id];
    const relation = overviewRelation(p);
    const name = overviewName(p, relation);
    const life = lifeYears(p);
    const detail = relation !== name ? relation : '';
    let cls = `fs side-${s.side} g${Math.min(s.g, 8)} st-${status(p)}`;
    if (counts.get(s.id) > 1) cls += ' dup';
    if (s.id === me) cls += ' me';
    let d;
    if (s.g === 0) {
      d = `M${pt(R0, Math.PI)} A${R0} ${R0} 0 0 1 ${pt(R0, 2 * Math.PI)} Z`;
    } else {
      const r0 = radii[s.g - 1], r1 = radii[s.g];
      const large = s.a1 - s.a0 > Math.PI ? 1 : 0;
      d = `M${pt(r0, s.a0)} A${r0} ${r0} 0 ${large} 1 ${pt(r0, s.a1)} L${pt(r1, s.a1)} A${r1} ${r1} 0 ${large} 0 ${pt(r1, s.a0)} Z`;
    }
    let label = '';
    if (s.g === 0) {
      const size = fitFanText(name, 17, 114, true);
      label = `<text class="fl" x="${cx}" y="${cy - (life ? 32 : 26)}" text-anchor="middle" font-size="${size}">${esc(name)}</text>`;
      if (life) label += `<text class="fl fl-sub" x="${cx}" y="${cy - 14}" text-anchor="middle" font-size="12">${esc(life)}</text>`;
    } else {
      const r0 = radii[s.g - 1], r1 = radii[s.g], rm = (r0 + r1) / 2, span = s.a1 - s.a0;
      const ring = r1 - r0;
      const fs = s.g <= 2 ? 15 : s.g <= 3 ? 13.5 : 12.5, sub = fs - 2.5;
      const radialRoom = ring - 14;
      const radialHeight = 2 * (r0 + 7) * Math.sin(span / 2);
      const alongRoom = (r0 + 7) * span - 10;
      const radial = fanNameLayout(name, fs, radialRoom, radialHeight, Boolean(life));
      const along = s.g <= 3 && alongRoom > 0 ? fanNameLayout(name, fs, alongRoom, ring - 12, Boolean(life)) : null;
      const curved = along && along.size >= radial.size;
      const { lines, size } = curved ? along : radial;
      const room = curved ? alongRoom : radialRoom;
      const subtitleSize = Math.min(sub, size * 0.9);
      const withRelation = [detail, life].filter(Boolean).join(' · ');
      const subtitle = s.g === 1 && textW(withRelation, subtitleSize) < room ? withRelation : life;
      const lifeSize = subtitle ? fitFanText(subtitle, subtitleSize, room) : 0;
      const lineHeight = size * 1.2;
      const yearGap = subtitle ? (size + lifeSize) * 0.6 : 0;
      const top = -((lines.length - 1) * lineHeight + yearGap) / 2;
      const rows = lines.map((text, n) => ({ text, y: top + n * lineHeight, size, css: 'fl' }));
      if (subtitle) rows.push({ text: subtitle, y: -top, size: lifeSize, css: 'fl fl-sub' });
      if (curved) {
        label = rows.map((row, n) => {
          const pid = `arc${i}-${n}`;
          const r = rm - row.y - row.size * 0.3;
          defs += `<path id="${pid}" d="M${pt(r, s.a0)} A${r} ${r} 0 0 1 ${pt(r, s.a1)}"/>`;
          return `<text class="${row.css}"><textPath href="#${pid}" startOffset="50%" text-anchor="middle" font-size="${row.size}">${esc(row.text)}</textPath></text>`;
        }).join('');
      } else {
        const am = (s.a0 + s.a1) / 2;
        const rotation = am * 180 / Math.PI + (Math.cos(am) < 0 ? 180 : 0);
        label = `<g transform="translate(${pt(rm, am)}) rotate(${rotation.toFixed(2)})" text-anchor="middle" text-rendering="geometricPrecision">
          ${rows.map(row => `<text class="${row.css}" dominant-baseline="central" y="${row.y}" font-size="${row.size}">${esc(row.text)}</text>`).join('')}
        </g>`;
      }
    }
    const title = [name, detail, p.unknown ? lifeShort(p) : life].filter(Boolean).join(' · ');
    const body = `<path class="${cls}" d="${d}"/>${label}<title>${esc(title)}</title>`;
    const fg = 'fseg fg' + Math.min(s.g, 8);
    out += p.unknown ? `<g class="${fg}">${body}</g>` : `<a class="${fg}" href="#/person/${s.id}" aria-label="${esc(title)}">${body}</a>`;
  });
  // flik utanför ytterringen där linjen fortsätter: leder till en ny solfjäder med den personen i mitten
  const onward = new Set();
  if (G >= 1 && G < fanMaxGen) for (const s of segs) {
    if (s.g !== G || P[s.id].unknown || !hasKnownParents(s.id)) continue;
    const half = Math.min((s.a1 - s.a0) / 2 - 1.5 / R, 15 / R);
    if (half <= 0) continue;
    onward.add(s.id);
    const am = (s.a0 + s.a1) / 2, r0 = R + 3, r1 = R + TAB, b0 = am - half, b1 = am + half;
    const d = `M${pt(r0, b0)} A${r0} ${r0} 0 0 1 ${pt(r0, b1)} L${pt(r1, b1)} A${r1} ${r1} 0 0 0 ${pt(r1, b0)} Z`;
    const name = overviewName(P[s.id], overviewRelation(P[s.id]));
    const k = Math.min(1, half * R / 8);
    out += `<a class="fan-more side-${s.side}" href="#/oversikt/${s.id}" aria-label="${tr('Visa anor till {0}', esc(name))}">
      <path class="fm-tab" d="${d}"/>
      <path class="fm-chev" transform="translate(${pt(R + 3 + TAB / 2 - 1.5, am)}) rotate(${(am * 180 / Math.PI).toFixed(2)}) scale(${k.toFixed(2)})" d="M-2.5 -4.5 L2.5 0 L-2.5 4.5"/>
      <title>${tr('Fler anor: visa anor till {0}', esc(name))}</title></a>`;
  }
  const moreLegend = $('[data-fan-more-legend]');
  if (moreLegend) moreLegend.hidden = !onward.size;
  if (G >= 1 && me === ROOT) {
    out += `<text class="fan-side" x="${cx - R * 0.5}" y="${cy + 32}" text-anchor="middle">← SVERIGE</text>`;
    out += `<text class="fan-side" x="${cx + R * 0.5}" y="${cy + 32}" text-anchor="middle">NORGE →</text>`;
  }
  const W = 2 * (R + pad), H = R + pad + (G >= 1 && me === ROOT ? 46 : pad);
  fanState.full = [0, 0, W, H];
  fanState.vb = [...fanState.full];
  svg.setAttribute('viewBox', fanState.full.join(' '));
  // en liten solfjäder (få kända generationer) ska inte förstoras till hela bredden
  svg.style.maxWidth = Math.round(Math.max(W * 1.5, 420)) + 'px';
  svg.innerHTML = `<defs>${defs}</defs>${out}`;
  drawFanNames(segs, onward);
}
function fitFanText(text, size, room, serif) {
  return Math.min(size, size * room / textW(text, size, serif));
}

function fanNameLayout(name, maxSize, room, height, hasLife) {
  let lines = [name];
  let size = fitFanText(name, Math.min(maxSize, height / (hasLife ? 2.7 : 1.3)), room, true);
  const twoLineSize = Math.min(maxSize, height / (hasLife ? 4 : 2.6));
  if (twoLineSize <= size) return { lines, size };
  for (const { index } of name.matchAll(/ /g)) {
    const split = [name.slice(0, index), name.slice(index + 1)];
    const splitSize = Math.min(...split.map(line => fitFanText(line, twoLineSize, room, true)));
    if (splitSize > size) { lines = split; size = splitSize; }
  }
  return { lines, size };
}

function setFanView(vb) {
  const svg = $('#fan');
  const [fx, fy, fw, fh] = fanState.full;
  const minWidth = Math.min(fw / 8, svg.clientWidth / 3);
  const w = Math.min(fw, Math.max(minWidth, vb[2])), h = w * fh / fw;
  const x = Math.min(fx + fw - w, Math.max(fx, vb[0])), y = Math.min(fy + fh - h, Math.max(fy, vb[1]));
  fanState.vb = [x, y, w, h];
  svg.setAttribute('viewBox', fanState.vb.join(' '));
  $('#fan-wrap').classList.toggle('zoomed', w < fw - 1);
}

function wireFan() {
  const svg = $('#fan'), wrap = $('#fan-wrap');
  if (!svg) return;
  const zoomAt = (f, px = 0.5, py = 0.5) => {
    const [x, y, w, h] = fanState.vb;
    const nw = w / f, nh = h / f;
    setFanView([x + (w - nw) * px, y + (h - nh) * py, nw, nh]);
  };
  document.querySelectorAll('[data-zoom]').forEach(b => b.addEventListener('click', () => {
    const z = b.dataset.zoom;
    if (z === 'fit') setFanView(fanState.full); else zoomAt(z === 'in' ? 1.5 : 1 / 1.5, 0.5, 0.6);
  }));
  document.querySelectorAll('[data-gens]').forEach(b => b.addEventListener('click', () => {
    fanGens = b.dataset.gens; store.set('fan', fanGens);
    document.querySelectorAll('[data-gens]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    drawFan(); setFanView(fanState.full);
  }));
  svg.addEventListener('wheel', e => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const r = svg.getBoundingClientRect();
    zoomAt(Math.exp(-e.deltaY * 0.01), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  }, { passive: false });

  const pointers = new Map();
  let start = null, moved = false, pinch = null;
  svg.addEventListener('pointerdown', e => {
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    moved = false;
    if (pointers.size === 1) start = { x: e.clientX, y: e.clientY, vb: [...fanState.vb] };
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), vb: [...fanState.vb] };
    }
  });
  svg.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    const r = svg.getBoundingClientRect(), k = fanState.vb[2] / r.width;
    if (pointers.size === 2 && pinch) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const mx = ((a[0] + b[0]) / 2 - r.left) / r.width, my = ((a[1] + b[1]) / 2 - r.top) / r.height;
      const f = d / pinch.d, [x, y, w, h] = pinch.vb, nw = w / f, nh = h / f;
      setFanView([x + (w - nw) * mx, y + (h - nh) * my, nw, nh]);
      moved = true; return;
    }
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!moved && Math.hypot(dx, dy) < 6) return;
    if (!wrap.classList.contains('zoomed')) return;
    moved = true;
    svg.setPointerCapture?.(e.pointerId);
    setFanView([start.vb[0] - dx * k, start.vb[1] - dy * k, start.vb[2], start.vb[3]]);
  });
  const end = e => { pointers.delete(e.pointerId); if (pointers.size < 2) pinch = null; if (!pointers.size) start = null; };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
  svg.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true);
}

/* ---- alla personer: registret */

const reg = { q: '', side: 'all', scope: 'all', st: 'all', sort: 'ahnen', dir: 1, notes: false };

function viewRegister() {
  const hp = ALL.filter(historic);
  return `
  <header class="page-head">
    <p class="eyebrow">Register</p>
    <h1>${tr('Alla personer')}</h1>
    <p class="lead">${tr('Hela materialet i en tabell, med anenummer, årtal och vad uppgifterna bygger på. Tryck på ett namn för att öppna personkortet.')}</p>
  </header>
  <div class="reg-tools">
    <label class="field grow"><span>${tr('Sök')}</span><input id="reg-q" type="search" placeholder="${tr('Namn, ort eller år')}" value="${esc(reg.q)}" autocomplete="off"></label>
    <label class="field"><span>${tr('Släktgren')}</span><select id="reg-side">
      <option value="all">${tr('Båda')}</option><option value="s">Sverige</option><option value="n">Norge</option></select></label>
    <label class="field"><span>${tr('Vilka')}</span><select id="reg-scope">
      <option value="all">${tr('Alla ({0})', hp.length)}</option><option value="direct">${tr('Bara raka anor ({0})', hp.filter(p => p.ahnen).length)}</option><option value="coll">${tr('Bara syskon och sidogrenar ({0})', hp.filter(p => !p.ahnen).length)}</option></select></label>
    <label class="field"><span>${tr('Underlag')}</span><select id="reg-st">
      <option value="all">${tr('Alla')}</option><option value="source">${tr('Arkivkälla')}</option><option value="family">${tr('Släktens anteckningar')}</option><option value="caution">${tr('Osäker uppgift')}</option></select></label>
    <label class="check"><input type="checkbox" id="reg-notes" ${reg.notes ? 'checked' : ''}> ${tr('Visa anteckningar och källor')}</label>
  </div>
  <p class="reg-count" id="reg-count" aria-live="polite"></p>
  <div class="table-wrap">
    <table class="reg">
      <thead><tr>
        ${[['ahnen', tr('Anenr')], ['name', tr('Namn')], ['born', tr('Född')], ['died', tr('Död')], ['place', tr('Orter')], ['rel', tr('Släktskap')], ['st', tr('Underlag')]]
          .map(([k, t]) => `<th scope="col" data-sort="${k}"><button type="button">${t}</button></th>`).join('')}
      </tr></thead>
      <tbody id="reg-body"></tbody>
    </table>
  </div>
  <section class="export">
    <h2>${tr('Ladda ner')}</h2>
    <p>${tr('För den som vill arbeta vidare i ett släktforskningsprogram. Nutida personer tas inte med.')}</p>
    <p><button type="button" class="btn" data-export="ged">GEDCOM-fil (.ged)</button> <button type="button" class="btn btn-ghost" data-export="csv">Tabell (.csv)</button> <button type="button" class="btn btn-ghost" onclick="window.print()">Skriv ut</button></p>
  </section>`;
}

function regRows() {
  const t = norm(reg.q.trim());
  const rows = ALL.filter(historic).filter(p =>
    (reg.side === 'all' || p.side === reg.side) &&
    (reg.scope === 'all' || (reg.scope === 'direct' ? p.ahnen : !p.ahnen)) &&
    (reg.st === 'all' || status(p) === reg.st) &&
    (!t || t.split(/\s+/).every(w => norm([p.name, p.place, p.born, p.died, p.note, (p.ahnen || []).join(' ')].join(' ')).includes(w))));
  const key = {
    ahnen: p => p.ahnen ? p.ahnen[0] : 1e9 + (yearOf(p) ?? 9999),
    name: p => norm(p.name),
    born: p => yearOf(p) ?? 99999,
    died: p => diedYear(p) ?? 99999,
    place: p => norm(p.place || 'ö'),
    rel: p => p.gen ?? 99,
    st: p => ['source', 'family', 'caution'].indexOf(status(p))
  }[reg.sort];
  rows.sort((a, b) => { const x = key(a), y = key(b); return (x < y ? -1 : x > y ? 1 : 0) * reg.dir; });
  return rows;
}

function drawRegister() {
  const body = $('#reg-body'); if (!body) return;
  const rows = regRows();
  $('#reg-count').textContent = `${rows.length} ${rows.length === 1 ? 'person' : 'personer'}`;
  document.querySelectorAll('th[data-sort]').forEach(th => th.setAttribute('aria-sort', th.dataset.sort === reg.sort ? (reg.dir > 0 ? 'ascending' : 'descending') : 'none'));
  body.innerHTML = rows.map(p => {
    const st = status(p);
    const main = `<tr class="side-${p.side}">
      <td data-k="${tr('Anenr')}" class="num">${p.ahnen ? p.ahnen.join(', ') : '<span class="muted">–</span>'}</td>
      <td data-k="${tr('Namn')}" class="name"><a href="#/person/${p.id}">${esc(p.name)}</a></td>
      <td data-k="${tr('Född')}" class="num">${esc(p.bornDate || p.born || '')}</td>
      <td data-k="${tr('Död')}" class="num">${esc(p.diedDate || p.died || '')}</td>
      <td data-k="${tr('Orter')}">${esc(p.place || '')}</td>
      <td data-k="${tr('Släktskap')}" class="rel">${esc(relPhrase(p.id))}</td>
      <td data-k="${tr('Underlag')}">${statusChip(st)}${p.sources.length > 1 ? ` <span class="muted">${tr('{0} källor', p.sources.length)}</span>` : ''}</td>
    </tr>`;
    const extra = reg.notes && (p.note || p.sources.length) ? `<tr class="note-row"><td></td><td colspan="6">
      ${p.note ? `<p>${esc(p.note)}</p>` : ''}
      ${p.sources.length ? `<ul class="inline-src">${p.sources.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a> <span class="muted">(${esc(domainLabel(u))})</span></li>`).join('')}</ul>` : ''}
    </td></tr>` : '';
    return main + extra;
  }).join('') || `<tr><td colspan="7" class="empty">${tr('Inga personer matchar. Prova att ta bort ett filter.')}</td></tr>`;
}

function wireRegister() {
  const q = $('#reg-q'); if (!q) return;
  $('#reg-side').value = reg.side; $('#reg-scope').value = reg.scope; $('#reg-st').value = reg.st;
  q.addEventListener('input', () => { reg.q = q.value; drawRegister(); });
  for (const [sel, k] of [['#reg-side', 'side'], ['#reg-scope', 'scope'], ['#reg-st', 'st']]) $(sel).addEventListener('change', e => { reg[k] = e.target.value; drawRegister(); });
  $('#reg-notes').addEventListener('change', e => { reg.notes = e.target.checked; drawRegister(); });
  document.querySelectorAll('th[data-sort] button').forEach(b => b.addEventListener('click', () => {
    const k = b.parentElement.dataset.sort;
    if (reg.sort === k) reg.dir *= -1; else { reg.sort = k; reg.dir = 1; }
    drawRegister();
  }));
  document.querySelectorAll('[data-export]').forEach(b => b.addEventListener('click', () => b.dataset.export === 'ged' ? exportGedcom() : exportCsv()));
  drawRegister();
}

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Ett ensamt föräldra-id kan tillhöra modern.
function exportParents(p) {
  const [first, second] = p.parents;
  return first && !second && P[first].sex === 'f' ? [null, first] : [first, second];
}

function exportCsv() {
  const cols = ['id', 'anenummer', 'generation', 'namn', 'kön', 'född', 'död', 'orter', 'gren', 'underlag', 'far', 'mor', 'anteckning', 'källor'];
  const q = v => `"${String(v ?? '').replaceAll('"', '""')}"`;
  const rows = ALL.filter(historic).map(p => [p.id, (p.ahnen || []).join(' '), p.gen ?? '', p.name, p.sex, p.bornDate || p.born, p.diedDate || p.died, p.place, SIDE[p.side], STATUS[status(p)].label,
    ...exportParents(p).map(id => P[id] && historic(P[id]) ? P[id].name : ''),
    p.note, p.sources.map(([t, u]) => `${t} <${u}>`).join(' | ')].map(q).join(','));
  download('simons-slakt.csv', '﻿' + cols.join(',') + '\n' + rows.join('\n'), 'text/csv;charset=utf-8');
}

function exportGedcom() {
  const people = ALL.filter(historic);
  const ok = new Set(people.map(p => p.id));
  const ref = id => '@I' + id.replace(/[^A-Za-z0-9]/g, '') + '@';
  const L = ['0 HEAD', '1 SOUR SIMONS_SLAKT', '2 NAME Simons släkt', '1 GEDC', '2 VERS 5.5.1', '2 FORM LINEAGE-LINKED', '1 CHAR UTF-8', '1 LANG Swedish'];
  // GEDCOM 5.5.1: rader högst 255 tecken, längre text fortsätter med CONC
  const long = (lvl, tag, text) => {
    const parts = [];
    let s = text;
    while (s.length > 200) {
      let k = 200;
      while (k > 1 && (s[k - 1] === ' ' || s[k] === ' ')) k--; // dela aldrig vid ett mellanslag
      parts.push(s.slice(0, k)); s = s.slice(k);
    }
    parts.push(s);
    L.push(`${lvl} ${tag} ${parts[0]}`);
    for (const x of parts.slice(1)) L.push(`${lvl + 1} CONC ${x}`);
  };
  const GM = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const gDate = (s, iso) => iso ? (([y, m, d]) => `${+d} ${GM[m - 1]} ${y}`)(iso.split('-')) : s ? s.replace(/^ca /, 'ABT ').replace(/^uppgivet /, '') : '';
  const fams = new Map();
  const fam = (f, m) => {
    const k = (f || '') + '|' + (m || '');
    if (!fams.has(k)) fams.set(k, { id: '@F' + (fams.size + 1) + '@', f, m, kids: [] });
    return fams.get(k);
  };
  for (const p of people) {
    const [f, m] = exportParents(p).map(x => ok.has(x) ? x : null);
    if (f || m) fam(f, m).kids.push(p.id);
  }
  // par utan historiska barn (t.ex. föräldrar till en nutida person) blir egna familjer
  for (const p of people) for (const o of p.partners) if (ok.has(o) && p.sex !== 'f') {
    const exists = [...fams.values()].some(F => F.f === p.id && F.m === o);
    if (!exists) fam(p.id, o);
  }
  const sources = new Map();
  const sref = ([t, u]) => { if (!sources.has(u)) sources.set(u, { id: '@S' + (sources.size + 1) + '@', t, u }); return sources.get(u).id; };
  for (const p of people) {
    const w = p.name.split(' ');
    const given = w.length > 1 ? w.slice(0, -1).join(' ') : w[0], sur = w.length > 1 ? w[w.length - 1] : '';
    L.push(`0 ${ref(p.id)} INDI`, `1 NAME ${given} /${sur}/`);
    if (p.sex) L.push(`1 SEX ${p.sex === 'f' ? 'F' : 'M'}`);
    if (p.occupation) L.push(`1 OCCU ${p.occupation}`);
    if (p.born || p.bornDate) { L.push('1 BIRT', `2 DATE ${gDate(p.born, p.bornDate)}`); if (p.bornPlace) L.push(`2 PLAC ${p.bornPlace}`); }
    if (p.died || p.diedDate) { L.push('1 DEAT', `2 DATE ${gDate(p.died, p.diedDate)}`); if (p.diedPlace) L.push(`2 PLAC ${p.diedPlace}`); if (p.cause) L.push(`2 CAUS ${p.cause}`); }
    const notes = [p.place && `Orter: ${p.place}.`, p.note, p.caution && 'Osäker uppgift.', !p.sources.length && 'Källa: familjens sammanställning.'].filter(Boolean).join(' ');
    if (notes) long(1, 'NOTE', notes.replace(/[\r\n]+/g, ' '));
    for (const s of p.sources) L.push(`1 SOUR ${sref(s)}`, `2 PAGE ${s[0]}`);
    for (const F of fams.values()) {
      if (F.kids.includes(p.id)) L.push(`1 FAMC ${F.id}`);
      if (F.f === p.id || F.m === p.id) L.push(`1 FAMS ${F.id}`);
    }
  }
  for (const F of fams.values()) {
    L.push(`0 ${F.id} FAM`);
    if (F.f) L.push(`1 HUSB ${ref(F.f)}`);
    if (F.m) L.push(`1 WIFE ${ref(F.m)}`);
    for (const k of F.kids) L.push(`1 CHIL ${ref(k)}`);
  }
  for (const s of sources.values()) L.push(`0 ${s.id} SOUR`, `1 TITL ${s.t}`, `1 NOTE ${s.u}`);
  L.push('0 TRLR');
  download('simons-slakt.ged', L.join('\r\n') + '\r\n', 'text/plain;charset=utf-8');
}

/* ---- om källorna */

const PHOTO_ICON = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="7" width="24" height="18" rx="2"/><circle cx="11.5" cy="13" r="2"/><path d="m5 23 8-7 4 3 4-5 6 6"/></svg>';
function photoUrl(photo) {
  if (familyImages.has(photo)) return familyImages.get(photo);
  if (!/^[a-z0-9][a-z0-9.-]*\.(png|jpe?g|webp|avif)$/i.test(photo.src || '')) return '';
  return window.SLAKT_IMAGES?.[photo.src] || (PRIV ? `../${photo.src}` : photo.src);
}

function storyPhoto(photo) {
  if (!photo) return '';
  const src = photoUrl(photo);
  const hasSource = /^https:\/\//i.test(photo.href || '');
  if (!src && !hasSource) return '';
  const href = hasSource ? photo.href : src;
  const label = photo.label || (hasSource ? 'Se originalfotot' : 'Visa bilden i full storlek');
  const license = photo.license ? ` · <a href="${esc(photo.license.url)}" target="_blank" rel="noopener noreferrer">${esc(photo.license.name)}</a>` : '';
  const details = `${photo.caption ? `<span>${esc(tr(photo.caption))}</span><br>` : ''}${esc(photo.credit || '')}${license}`;
  if (!src) {
    return `<p class="story-photo-source"><a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(tr(label))}</a>${details ? `<br><small>${details}</small>` : ''}</p>`;
  }
  return `<figure class="story-photo">
    <a class="story-photo-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">
      <img src="${esc(src)}" alt="${esc(tr(photo.alt))}" decoding="async" loading="lazy">
      <span class="story-photo-action">${PHOTO_ICON}<span>${esc(tr(label))}</span>${ICON.ext}</span>
    </a>
    ${details ? `<figcaption>${details}</figcaption>` : ''}
  </figure>`;
}

// Landet härleds från personerna i berättelsen.
function storySide(s) {
  const n = { s: 0, n: 0 };
  for (const id of s.people) if (P[id]?.side) n[P[id].side]++;
  return n.s === n.n ? null : n.s > n.n ? 's' : 'n';
}
let storyFilter = 'all', storyKindFilter = 'all';

function storyAncestor(story, ancestors) {
  return story.people.find(id => id in ancestors && !P[id].unknown);
}

function viewerStories() {
  const ancestors = ups(anchor());
  return SRC.stories.filter(story => storyAncestor(story, ancestors));
}

// Berättelser om raka anor först, sedan de som handlar om släktingar.
const storyKind = story => {
  const lead = story.people[0], ancestors = ups(anchor());
  return !(lead in ancestors) && (storyRelative(story) === lead || !storyAncestor(story, ancestors)) ? 'relatives' : 'direct';
};
function pageStories() {
  const ancestors = ups(anchor());
  const linked = SRC.stories.filter(story => storyAncestor(story, ancestors) || storyRelative(story));
  return ['direct', 'relatives'].flatMap(kind => linked.filter(story => storyKind(story) === kind));
}
function storyRelative(story) {
  return story.people.find(id => isPublicRelative(P[id]) && sideLink(id));
}

function viewGallery() {
  const ancestors = ups(anchor());
  const isAncestor = id => ancestors[id]?.length > 0;
  const stories = viewerStories();
  const photos = [];
  for (const photo of personPhotos) {
    if ((!photo.src && !familyImages.has(photo)) || !photo.people.some(isAncestor)) continue;
    const story = stories.find(story => photo.stories?.includes(story.id));
    photos.push({ photo, people: photo.people, story });
  }
  for (const story of stories) {
    if (story.photo?.gallery && story.photo.src && story.people.some(isAncestor)) {
      photos.push({ photo: story.photo, people: [], story });
    }
  }

  const cards = photos.map(({ photo, people, story }) => `
    <article class="story gallery-card">
      <h2>${people.length
        ? people.map(id => `<a href="#/person/${id}">${esc(personName(P[id]))}</a>`).join(' · ')
        : esc(story.title)}</h2>
      ${storyPhoto(photo)}
      ${story?.id ? `<p class="story-links"><a href="#/berattelser/${esc(story.id)}">${tr('Läs berättelsen')}</a></p>` : ''}
    </article>`).join('');
  return `
    <header class="page-head"><h1 id="gallery-title" tabindex="-1">${tr('Bildgalleri')}</h1></header>
    ${cards ? `<section class="gallery-grid" aria-labelledby="gallery-title">${cards}</section>`
      : `<p>${tr('Det finns inga bilder för det här släktträdet ännu.')}</p>`}`;
}

function storyBranches(stories) {
  const branches = P[anchor()].parents.map((id, i) => {
    const ancestors = ups(id);
    const sex = P[id].sex;
    const label = sex === 'm' ? tr('Pappas sida') : sex === 'f' ? tr('Mammas sida') : tr('Föräldragren {0}', i + 1);
    return { id, label, stories: stories.filter(story => storyAncestor(story, ancestors) ||
      story.people.some(id => isPublicRelative(P[id]) && sideLink(id)?.common in ancestors)) };
  }).filter(branch => branch.stories.length);
  return [{ id: 'all', label: tr('Alla'), stories }, ...branches];
}

function storyPersonLabel(p) {
  if (!p.private) return shortName(p).split(' ')[0];
  return [overviewName(p, overviewRelation(p)), lifeYears(p)].filter(Boolean).join(' · ');
}

function storyConnection(story, ancestors, confirmed) {
  const ancestor = storyAncestor(story, ancestors);
  const relativeId = story.people[0] in ancestors ? null : storyRelative(story);
  if (relativeId && (!ancestor || relativeId === story.people[0])) {
    const { common, side } = sideLink(relativeId);
    const certain = confirmed.has(common) && side.every((id, i) => !i || !isTentative(id, side[i - 1]));
    return [shortName(P[relativeId]), sideRelation(relativeId), certain ? '' : tr('Sannolik släktlänk')].filter(Boolean).join(' · ');
  }
  if (!ancestor) return '';
  const relative = P[ancestor];
  return [
    relative.private ? storyPersonLabel(relative) : shortName(relative),
    relative.private ? '' : overviewRelation(relative),
    confirmed.has(ancestor) ? '' : tr('Sannolik släktlänk')
  ].filter(Boolean).join(' · ');
}

function storyGrid(stories) {
  const ancestors = ups(anchor());
  const confirmed = confirmedAncestors(anchor());
  return `
    <div class="story-grid">
      ${stories.map(s => {
        const side = storySide(s);
        const sideLabel = s.sideLabel ?? SIDE[side];
        const connection = storyConnection(s, ancestors, confirmed);
        return `
        <article class="story side-${side || 'x'}">
          <p class="eyebrow">${esc(s.place)}${sideLabel ? ` <span class="story-side">${esc(tr(sideLabel))}</span>` : ''}</p>
          <h3 lang="sv">${esc(s.title)}</h3>
          ${connection ? `<p class="muted">${esc(connection)}</p>` : ''}
          ${photosForStory(s).map(storyPhoto).join('')}
          ${storyPhoto(s.photo)}
          ${s.text.split('\n\n').map(paragraph => `<p lang="sv">${esc(paragraph)}</p>`).join('')}
          ${s.sources?.length ? `<p class="muted"><small><b>${tr('Källor')}</b><br>${s.sources.map(([label, url]) =>
            url ? `<a lang="sv" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>` : `<span lang="sv">${esc(label)}</span>`
          ).join('<br>')}</small></p>` : ''}
          <p class="story-links">
            ${s.people.map(id => `<a class="btn btn-small" href="#/person/${id}">${tr('Visa {0} i trädet', esc(storyPersonLabel(P[id])))}</a>`).join(' ')}
          </p>
        </article>`;
      }).join('')}
    </div>
  `;
}

function viewStories(storyId, branches) {
  const story = storyId && SRC.stories.find(s => s.id === storyId);
  const stories = story ? [story] : filteredStories(branches);
  const empty = viewer?.id ? tr('Det finns inga berättelser med koppling till dina anor ännu.')
    : tr('Det finns inga berättelser med koppling till Simons anor ännu.');
  return `
    <header class="page-head">
      <p class="eyebrow">${tr('Släkten i arkiven')}</p>
      <h1${story ? ' lang="sv"' : ''}>${story ? esc(story.title) : tr('Berättelser')}</h1>
      ${story ? `<p><a class="btn btn-ghost" href="#/berattelser">${tr('Till berättelserna')}</a></p>`
        : `<p class="lead">${tr('Berättelser med koppling till {0} anor. Källorna finns på personkorten.', viewer?.id ? 'dina' : 'Simons')}</p>`}
    </header>
    ${story ? '' : storyFilterBar(branches)}
    <section class="stories" aria-label="${tr('Berättelser ur arkiven')}" id="story-list">${stories.length ? storyGrid(stories) : `<p>${empty}</p>`}</section>`;
}
function filteredStories(branches, side = storyFilter, kind = storyKindFilter) {
  const { stories } = branches.find(branch => branch.id === side) || branches[0];
  return kind === 'all' ? stories : stories.filter(story => storyKind(story) === kind);
}
function storyFilterBar(branches) {
  if (!branches.some(branch => branch.id === storyFilter)) storyFilter = 'all';
  const button = (attr, id, label, pressed, count) => `<button type="button" ${attr}="${id}" aria-pressed="${pressed}">${esc(label)} <span class="muted">${count}</span></button>`;
  const all = branches[0].stories;
  const sides = branches.length > 2 || (branches.length === 2 && all.length !== branches[1].stories.length);
  const kinds = new Set(all.map(storyKind)).size > 1;
  if (!kinds) storyKindFilter = 'all';
  return `<div class="story-filters">
    ${sides ? `<div class="seg story-filter" role="group" aria-label="${tr('Visa berättelser från')}">
      ${branches.map(({ id, label }) => button('data-story-side', id, label, storyFilter === id, filteredStories(branches, id).length)).join('')}</div>` : ''}
    ${kinds ? `<div class="seg story-filter" role="group" aria-label="${tr('Visa berättelser om')}">
      ${[['all', tr('Alla')], ['direct', tr('Raka anor')], ['relatives', tr('Släktingar')]]
        .map(([id, label]) => button('data-story-kind', id, label, storyKindFilter === id, filteredStories(branches, storyFilter, id).length)).join('')}</div>` : ''}
  </div>`;
}
function wireStoryFilter(root, branches) {
  const bar = $('.story-filters', root);
  bar?.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    const { storySide, storyKind: kind } = button.dataset;
    if (storySide) storyFilter = storySide; else storyKindFilter = kind;
    const next = document.createElement('div');
    next.innerHTML = storyFilterBar(branches);
    bar.innerHTML = next.firstElementChild.innerHTML;
    $(storySide ? `[data-story-side="${storySide}"]` : `[data-story-kind="${kind}"]`, bar)?.focus();
    const stories = filteredStories(branches);
    $('#story-list', root).innerHTML = stories.length ? storyGrid(stories) : `<p>${tr('Inga berättelser passar det här urvalet.')}</p>`;
  });
}

function viewAbout() {
  const c = st => ALL.filter(p => status(p) === st).length;
  return `
  <header class="page-head">
    <p class="eyebrow">${tr('Om källorna')}</p>
    <h1>${tr('Hur vet vi det här?')}</h1>
    <p class="lead">${tr('Varje person har en liten märkning som visar vad uppgifterna bygger på. Ingenting i trädet är gissat utan att det står så.')}</p>
  </header>
  <div class="about-grid">
    <article class="about-card st-source">${ICON.source}<h2>${tr(STATUS.source.label)} <span class="muted">· ${c('source')} personer</span></h2><p>${tr(STATUS.source.text)} ${tr('Länken öppnar originalet hos arkivet, till exempel Digitalarkivet i Norge.')}</p></article>
    <article class="about-card st-family">${ICON.family}<h2>${tr(STATUS.family.label)} <span class="muted">· ${c('family')} personer</span></h2><p>${tr(STATUS.family.text)}</p></article>
    <article class="about-card st-caution">${ICON.caution}<h2>${tr(STATUS.caution.label)} <span class="muted">· ${c('caution')} personer</span></h2><p>${tr(STATUS.caution.text)}</p></article>
    <article class="about-card st-unknown">${ICON.unknown}<h2>${tr(STATUS.unknown.label)}</h2><p>${tr('En förälder som ännu inte har hittats visas som en streckad ruta. Hellre en tom ruta än en gissning.')}</p></article>
  </div>
  <section class="prose">
    <h2>${tr('Sannolika länkar')}</h2>
    <p>${tr('När en koppling är trolig men inte styrkt i en källa står det')} <b>${tr('Sannolik förälder')}</b> ${tr('på kortet.')} ${(() => { const t = ALL.flatMap(p => (p.tentative || []).map(x => tr('{0} som förälder till {1}', esc(displayName(P[x])), esc(displayName(p).toLowerCase())))); return t.length ? tr('Det gäller i dag ') + t.join(', ') + '.' : tr('Just nu finns inga sådana länkar i trädet.'); })()}</p>
    <h2>${tr('Bekräftat av släkten')}</h2>
    <p>${tr('Vissa uppgifter om nyare generationer kommer från släkten själv, till exempel att Mary Ynnej Sylte är mormors mor. Det står i så fall på personkortet.')}</p>
    <h2>${tr('Samma person i två linjer')}</h2>
    <p>${tr('Systrarna Kristin och Maria Svensdotter är båda anor till Simon. Deras föräldrar, Sven Olofsson och Maria Andersdotter, finns därför i två linjer av släktträdet. Det är vanligt i gamla bondesläkter där familjerna bodde nära varandra.')}</p>
    <h2>${tr('Släktens sammanställning')}</h2>
    <p>${tr('Uppgifterna märkta')} <b>${tr('Släktens anteckningar')}</b> ${tr('kommer till stor del från Britt-Marie Apel Lindblads släktsammanställning (MinSläkt, 2021). Där finns datum, gårdar och dödsorsaker för den svenska grenen.')}</p>
    <h2>${tr('Integritet')}</h2>
    ${PRIV
      ? `<p><b>${tr('Det här är den privata familjeutgåvan.')}</b> ${tr('Den innehåller namn och årtal för levande personer, även barn. Dela den bara inom familjen. På den publika webbplatsen visas nyare generationer utan namn.')}</p>`
      : `<p>${tr('Nyare generationer visas utan namn, ibland med födelseår. Källorna öppnas på arkivens egna webbplatser.')}</p>`}
    <h2>${tr('Hittar du ett fel?')}</h2>
    <p>${tr('Säg till Simon. Allt som rättas eller kompletteras med en källa blir bättre för alla som tittar.')}</p>
  </section>`;
}

/* ---------------------------------------------------------------- router */

let depth = 0;
function syncDepth(first) {
  const s = history.state;
  if (s && typeof s.depth === 'number') depth = s.depth;
  else { depth = first ? 0 : depth + 1; history.replaceState({ depth }, ''); }
}
let lastPerson = null;
let closeMap;

function confirmedAncestors(id) {
  const confirmed = new Set();
  const pending = [id];
  while (pending.length) {
    const id = pending.pop();
    if (confirmed.has(id)) continue;
    confirmed.add(id);
    pending.push(...P[id].parents.filter(parent => !P[id].tentative?.includes(parent)));
  }
  return confirmed;
}

function ancestorPeople(id, ancestors = ups(id)) {
  return Object.keys(ancestors).filter(ancestor => ancestor !== id).map(ancestor => P[ancestor]);
}

// Släktbokens berättelser och persontexter har egna översättningar.
// Slå upp hela originaltexten så att ändrade uppgifter aldrig får en gammal översättning.
function bookText(text) {
  if (!text || window.SLAKT_LANG.lang !== 'nb') return text;
  return window.SLAKT_BOOK_NB?.[text] ?? tr(text);
}

// Behåll stavningen av platsnamn. Översätt bara orden som binder ihop uppgifterna.
const bookWords = {
  och: 'og', före: 'før', efter: 'etter', senast: 'senest', tidigast: 'tidligst',
  uppgivet: 'oppgitt', mellan: 'mellom', januari: 'januar', enligt: 'ifølge',
  senare: 'senere', husförhörslängder: 'husforhørslister', äldre: 'eldre',
  Familjens: 'Familiens', familjens: 'familiens', minnesbok: 'minnebok',
  december: 'desember', båda: 'begge', numren: 'utgavene',
  Kristianiapolisen: 'Kristiania-politiet', okänd: 'ukjent', bild: 'bilde'
};
function bookDetail(value) {
  if (!value || window.SLAKT_LANG.lang !== 'nb') return value;
  return String(value)
    .replace(/[\p{L}]+/gu, word => Object.hasOwn(bookWords, word) ? bookWords[word] : word)
    .replace(/\b(\d{1,2}) (januar|februar|mars|april|mai|juni|juli|august|september|oktober|november|desember)\b/g, '$1. $2')
    .replace(/\bca (?=\d)/g, 'ca. ');
}

// I bokmål anges släktsidan uttryckligen. Följ blodsbandet även när
// den första föräldern i registret är ingift.
function bookRelation(p) {
  const role = overviewRelation(p) || sideRelation(p.id);
  if (window.SLAKT_LANG.lang !== 'nb') return role;
  const link = sideLink(p.id);
  if (link?.trunk.length === 3 && [3, 4].includes(link.side.length)) {
    const parent = P[link.trunk[1]], peer = P[link.side[2]];
    const cousin = peer.sex === 'f' ? 'kusine' : peer.sex === 'm' ? 'fetter' : 'søskenbarn';
    const branch = parent.sex === 'f' ? ' på morssiden' : parent.sex === 'm' ? ' på farssiden' : '';
    if (peer.id === p.id) return cap(cousin) + branch;
    const child = p.sex === 'f' ? 'Datter' : p.sex === 'm' ? 'Sønn' : 'Barn';
    return child + ' av ' + cousin + branch;
  }
  if (P[anchor()].partners.includes(p.id)) {
    const children = p.children.filter(id => P[id].parents.includes(anchor()));
    if (children.length === 1 && p.sex && P[children[0]].sex) {
      return (p.sex === 'f' ? 'Mor' : 'Far') + (P[children[0]].sex === 'f' ? ' til datteren din' : ' til sønnen din');
    }
    return 'Partner';
  }
  // Ett gemensamt barn styrker inte i sig att föräldrarna var gifta.
  if (!link && !(p.id in ups(anchor())) && p.children.length === 1 && p.sex) {
    const child = P[p.children[0]];
    const relative = sideLink(child.id);
    if (relative?.side.length === 2 && relative.trunk.length === 3) {
      return (p.sex === 'f' ? 'Mor' : 'Far') + ' til ' + bookRelation(child).toLowerCase();
    }
  }
  const terms = {
    Halvfaster: 'Fars halvsøster', Faster: 'Fars søster', Farbror: 'Fars bror',
    Halvmorbror: 'Mors halvbror', Morbror: 'Mors bror', Moster: 'Mors søster',
    Halvfarbror: 'Fars halvbror', Halvmoster: 'Mors halvsøster',
    'Søsters datter': 'Niese', 'Søsters sønn': 'Nevø', 'Søsters datters sønn': 'Grandnevø',
    'Søsters datters datter': 'Grandniese', 'Farfars fru': 'Farfars kone'
  };
  if (Object.hasOwn(terms, role)) return terms[role];
  return role.replace(/^(Halvmorbror|Halvfaster|Halvfarbror|Halvmoster|Faster|Farbror|Moster|Morbror)s /,
    (_, key) => terms[key] + 's ').replace(/ fru$/, ' kone');
}

// Följ varje anas familj ned till läsaren och vidare till yngre generationer.
// Ta också med syskon och kusiner vid den tredje generationens gräns.
function bookProfiles(ancestors) {
  const limit = 3;
  const members = new Set();
  function descend(id) {
    const p = P[id];
    if (p.unknown || members.has(id)) return;
    members.add(id);
    p.children.forEach(descend);
    p.fosterChildren.forEach(descend);
  }
  for (const [id, path] of Object.entries(ancestors)) {
    if (path.length > limit || P[id].unknown) continue;
    descend(id);
    siblingsOf(P[id]).forEach(descend);
    for (const parent of P[id].parents) {
      if (!P[parent].unknown) siblingsOf(P[parent]).forEach(s => P[s].children.forEach(descend));
    }
  }
  for (const id of [...members]) {
    const p = P[id];
    for (const other of [...p.partners, ...p.fosterParents]) if (!P[other].unknown) members.add(other);
  }
  const name = p => {
    if (p.private && p.id !== anchor() && p.id !== ROOT) {
      return (window.SLAKT_LANG.lang === 'nb' ? bookRelation(p) : overviewRelation(p)) || displayName(p);
    }
    return p.private || p.living ? personName(p) : tr(p.name);
  };
  const known = ids => ids.filter(id => !P[id].unknown);
  const profiles = [];
  for (const id of members) {
    const p = P[id];
    if (ancestors[id]?.length > limit) continue;
    const rows = [];
    const fact = (key, value) => { if (value) rows.push(tr(key) + ' · ' + bookDetail(value)); };
    const event = (date, year, place) => [date ? fmtDate(date) : year, place].filter(Boolean).join(' · ');
    if (p.private) fact('Född', p.born);
    else {
      fact(p.stillborn ? 'Dödfödd' : 'Född', event(p.bornDate, p.born, p.bornPlace));
      if (!p.stillborn) fact('Död', event(p.diedDate, p.died, p.diedPlace));
      if (p.place !== p.bornPlace && p.place !== p.diedPlace) fact('Orter', p.place);
      if (!p.place && !p.bornPlace && !p.diedPlace) fact('Orter', eventPlaces(p).join(', '));
      fact('Yrke', bookText(p.occupation));
      fact('Dödsorsak', bookText(p.cause));
    }
    const relatives = (key, ids) => fact(key, known(ids).map(other => {
      const q = P[other];
      const uncertain = p.tentative?.includes(other) || q.tentative?.includes(id);
      return name(q) + (q.private && q.born ? ' (' + q.born + ')' : '') + (uncertain ? ' (?)' : '');
    }).join(', '));
    relatives('Föräldrar', p.parents);
    relatives('Fosterföräldrar', p.fosterParents);
    relatives(window.SLAKT_LANG.lang === 'nb' && known(p.partners).length === 1 ? 'Partner' : 'Partners', p.partners);
    relatives('Syskon', siblingsOf(p));
    relatives('Barn', p.children);
    relatives('Fosterbarn', p.fosterChildren);
    const title = name(p), role = bookRelation(p);
    profiles.push({ id, title, role: [role !== title && role, p.caution && tr('Osäker uppgift')].filter(Boolean).join(' · '),
      rows, note: p.private ? '' : bookText(p.note || p.highlight),
      order: id === anchor() ? -Infinity : yearOf(p) ?? Number(p.bornDate?.slice(0, 4) || Infinity) });
  }
  // Läsaren först, därefter äldst till yngst. Behåll familjeordningen vid lika eller okänt år.
  return profiles.sort((a, b) => a.order - b.order);
}

function eventPlaces(p) {
  if (p.private || p.living || !SRC.mapEvents?.[p.id]) return [];
  return window.SLAKT_MAP.ancestorPlaces([p], SRC.mapEvents).map(place => place.name);
}

function bookPhotos(isAncestor, stories) {
  const images = new Map();
  const portraits = personPhotos.filter(photo => photo.people.some(isAncestor));
  for (const photo of [...portraits, ...stories.map(s => s.photo).filter(Boolean)]) {
    const src = photoUrl(photo);
    if (!src || images.has(src)) continue;
    const caption = [bookText(photo.caption || photo.alt || ''), bookDetail(photo.credit), photo.license?.name].filter(Boolean).join(' · ');
    images.set(src, { src, caption });
  }
  return [...images.values()];
}

function wireAncestryPdfs(root) {
  const buttons = [...root.querySelectorAll('[data-ancestry-pdf]')];
  const status = $('[data-pdf-status]', root);
  for (const button of buttons) button.addEventListener('click', async () => {
    const id = anchor(), center = P[id], kind = button.dataset.ancestryPdf;
    for (const b of buttons) b.disabled = true;
    status.textContent = tr('Skapar PDF …');
    try {
      const ancestors = ups(id), confirmed = confirmedAncestors(id);
      const book = kind === 'book';
      const isAncestor = key => ancestors[key]?.length > 0 && !P[key].unknown;
      // Första personen är berättelsens huvudperson. En omnämnd ana räcker inte.
      const selected = book ? SRC.stories.filter(s => isAncestor(s.people[0]))
        : kind === 'summary' ? viewerStories().slice(0, 2) : [];
      const stories = selected.map(story => ({
        title: book ? bookText(story.title) : story.title,
        text: book ? bookText(story.text) : story.text,
        place: bookText(story.place), connection: storyConnection(story, ancestors, confirmed)
      }));
      const places = book || kind === 'summary' ? window.SLAKT_MAP.ancestorPlaces(ancestorPeople(id, ancestors), SRC.mapEvents || {}) : [];
      await window.SLAKT_PDF.download(kind, {
        eventPlaces, bookDetail, profiles: book ? bookProfiles(ancestors) : [], photos: book ? bookPhotos(isAncestor, selected) : [],
        center, person: key => P[key], family: Boolean(PRIV), stories, places, lifeYears,
        relation: path => path.length === 1 ? (path[0] === 'f' ? 'Mamma' : 'Pappa') : cap(upTerm(path))
      });
      status.textContent = tr('PDF klar.');
    } catch {
      status.textContent = tr('Det gick inte att skapa PDF-filen. Försök igen.');
    } finally {
      for (const b of buttons) b.disabled = false;
    }
  });
}

function route() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  const [name, arg] = h.split('/');
  if (name === 'person') {
    const id = arg && P[arg] && !P[arg].unknown ? arg : (lastPerson || anchor());
    return { name: 'person', id };
  }
  if (name === 'oversikt') return { name: 'fan', id: arg && P[arg] ? arg : '' };
  if (name === 'karta') return { name: 'map' };
  if (name === 'register') return { name: 'register' };
  if (name === 'berattelser') return { name: 'stories', id: arg && SRC.stories.some(s => s.id === arg) ? arg : '' };
  if (name === 'bildgalleri') return { name: 'gallery' };
  if (name === 'om') return { name: 'about' };
  return { name: 'home' };
}

const TITLES = { home: 'Start', fan: 'Översikt', map: 'Karta', register: 'Alla personer', stories: 'Berättelser', gallery: 'Bildgalleri', about: 'Om källorna' };

function render(opts = {}) {
  syncDepth(opts.first);
  const r = route();
  const m = main();
  const prevRoute = m.dataset.route, prevId = m.dataset.id;
  const paint = () => {
    closeMap?.();
    closeMap = null;
    if (r.name === 'person') { lastPerson = r.id; m.innerHTML = viewPerson(r.id); }
    else if (r.name === 'fan') m.innerHTML = viewFan();
    else if (r.name === 'register') m.innerHTML = viewRegister();
    else if (r.name === 'map') {
      const id = anchor();
      const [father, mother] = ['m', 'f'].map(sex => P[id].parents.find(parent => P[parent].sex === sex));
      const confirmed = confirmedAncestors(id), side = relatives();
      for (const p of side) {
        const link = sideLink(p.id);
        if (confirmed.has(link.common) && link.side.every((x, i) => !i || !isTentative(x, link.side[i - 1]))) confirmed.add(p.id);
      }
      closeMap = window.SLAKT_MAP.mount(m, {
        ancestors: ancestorPeople(id), confirmed,
        relatives: side, commonAncestor: x => sideLink(x).common, relationTo: sideRelation,
        fatherAncestors: father ? ups(father) : {}, motherAncestors: mother ? ups(mother) : {},
        esc, extra: SRC.mapEvents || {}, id, personal: !!viewer?.id
      });
    }
    else if (r.name === 'stories') {
      const branches = storyBranches(pageStories());
      m.innerHTML = viewStories(r.id, branches);
      wireStoryFilter(m, branches);
    }
    else if (r.name === 'gallery') m.innerHTML = viewGallery();
    else if (r.name === 'about') m.innerHTML = viewAbout();
    else m.innerHTML = viewHome();
    m.dataset.route = r.name; m.dataset.id = r.id || '';
    document.title = (r.name === 'person' ? displayName(P[r.id]) : tr(TITLES[r.name])) + ' – ' + tr('Simons släkt');
    document.querySelectorAll('.tabs a').forEach(a => {
      if (a.dataset.route === r.name) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    const tabPerson = $('.tabs a[data-route="person"]'); if (tabPerson) tabPerson.href = '#/person/' + (lastPerson || anchor());
    wireFinders(m);
    if (r.name === 'fan') {
      drawFan();
      wireAncestryPdfs(m);
      if ($('#fan-names')) wireFan();
    }
    if (r.name === 'register') wireRegister();
    m.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => history.back()));
    m.querySelectorAll('[data-open-viewer]').forEach(b => b.addEventListener('click', openViewer));
    const ex = $('[data-expand-trail]', m);
    if (ex) ex.addEventListener('click', () => { const ol = ex.closest('ol'); ol.innerHTML = JSON.parse(ol.dataset.full).join(''); });
  };
  const samePage = prevRoute === r.name && prevId === (r.id || '');
  const animate = !opts.instant && !samePage && prevRoute === 'person' && r.name === 'person' && document.startViewTransition && !reducedMotion();
  if (animate) {
    document.startViewTransition(paint).finished.finally(() => afterNav(r, opts));
  } else { paint(); afterNav(r, { ...opts, fanStep: prevRoute === 'fan' && r.name === 'fan' && !samePage }); }
}

function afterNav(r, opts) {
  if (opts.keepScroll) return;
  if (r.name === 'person') {
    const walk = $('.walk');
    const top = walk ? walk.getBoundingClientRect().top + scrollY - 12 : 0;
    if (scrollY > top || opts.first) scrollTo({ top: opts.first ? 0 : top, behavior: 'instant' });
    if (!opts.first) $('#focus-name')?.focus({ preventScroll: true });
  } else {
    const trail = opts.fanStep && ($('.fan-trail') || $('#fan-wrap'));
    scrollTo({ top: trail ? Math.max(0, trail.getBoundingClientRect().top + scrollY - 12) : 0, behavior: 'instant' });
    if (r.name === 'fan' && !opts.first) $('#overview-title')?.focus({ preventScroll: true });
    if (r.name === 'gallery' && !opts.first) $('#gallery-title')?.focus({ preventScroll: true });
  }
}

/* ---------------------------------------------------------------- viewer dialog */

function openViewer() {
  const d = $('#viewer-dialog');
  updateViewerChoices();
  if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
}
function updateViewerButton() {
  const b = $('#viewer-btn');
  b.innerHTML = `${ICON.private}<span>${tr('Vem tittar?')}</span>`;
  b.setAttribute('aria-label', viewer?.id ? tr('Vem tittar? Vald person: {0}', viewerLabel(viewer)) : tr('Vem tittar?'));
}

function updateViewerChoices() {
  $('#viewer-choices').innerHTML = VIEWERS.map(v => `<button type="button" class="choice" data-viewer="${v.key}" aria-pressed="${v.key === viewer?.key}"><b>${esc(viewerLabel(v))}</b>${v.id ? '' : `<span>${tr('Visa trädet från Simon')}</span>`}</button>`).join('');
}

function init() {
  applyTextSize();
  $('#text-btn').addEventListener('click', () => {
    store.set('text', store.get('text') === 'stor' ? 'normal' : 'stor');
    applyTextSize();
    if (route().name === 'fan') drawFan();
  });
  const d = $('#viewer-dialog');
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-viewer]');
    if (b) {
      const previous = anchor();
      setViewer(b.dataset.viewer);
      if (previous !== anchor()) storyFilter = 'all';
      if (viewer?.id) lastPerson = null;
      d.close();
      updateViewerButton();
      if (location.search.includes('jag=')) history.replaceState(null, '', location.pathname + location.hash);
      const current = route();
      if (current.name === 'stories' && current.id && previous !== anchor() &&
          !viewerStories().some(story => story.id === current.id)) {
        location.hash = '#/berattelser';
        return;
      }
      if (viewer?.id && location.hash !== '#/oversikt' && current.name !== 'map' && current.name !== 'stories' && current.name !== 'gallery') {
        location.hash = '#/oversikt';
        return;
      }
      render({ instant: true, keepScroll: !viewer?.id });
    }
    if (e.target === d) d.close();
  });
  $('[data-close-dialog]', d).addEventListener('click', () => {
    if (!viewer) { setViewer('annan'); updateViewerButton(); render({ instant: true, keepScroll: true }); }
    d.close();
  });
  $('#viewer-btn').addEventListener('click', openViewer);
  bindLanguage(() => {
    relCache.clear();
    updateViewerButton();
    updateViewerChoices();
    const finder = $('[data-finder] input', main());
    const query = finder?.value;
    const fanView = route().name === 'fan' ? fanState.vb : null;
    render({ instant: true, keepScroll: true });
    if (query) {
      const input = $(`#${finder.id}`);
      input.value = query;
      input.dispatchEvent(new Event('input'));
    }
    if (fanView && $('#fan-names')) setFanView(fanView);
  });
  updateViewerButton();

  addEventListener('hashchange', () => render());
  render({ first: true });
  if (!viewer && route().name === 'home') setTimeout(() => {
    if (!viewer && route().name === 'home') openViewer();
  }, 400);
}

init();
})();
