/* Книга: разбор текста, страницы, перелистывание, решения, судьбы, сохранение */
(() => {
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)], B = document.body, R = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ZONE = window.ZONE = window.ZONE || {};

/* ───── сохранение ───── */
const KEY = 'into-the-zone-book', fresh = () => ({ ch: 'intro', pos: 0, max: 0, dec: {}, rit: {}, ends: {}, fs: 1, pap: 'day', snd: true, gl: 1, fin: '', glints: [], v: 2 });
let S = fresh(); try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o) S = { ...S, ...o, v: o.v || 1 }; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

/* ───── порядок глав и решений ───── */
BOOK.unshift({ id: 'intro', act: -1, title: '', scene: 'title', text: '' });
const MAIN = BOOK.filter(c => !c.end), byId = id => BOOK.find(c => c.id === id), num = c => MAIN.indexOf(c);
const idx = id => { const c = byId(id); return c.end ? MAIN.length : num(c); };
/* сохранения первой версии книги: там было меньше глав, переводим место чтения на новые номера */
if (S.v < 2) { const O = 'intro closet bus kpp bar wave post school camp towers line flat47 shift park scorcher lab fire funeral slums ring first klondike week3 lena mast olkhovka eve road turbine vanya shield katya hall button'.split(' '); S.max = S.max > 0 ? Math.max(1, idx(O[Math.min(S.max, O.length - 1)])) : 0; S.pos = -1; S.v = 2; save(); }
const DEC = []; for (const c of BOOK) { const re = /\[choice (\w+)\]\n(.+)\n([\s\S]*?)\[\/\]/g; let m; while (m = re.exec(c.text)) DEC.push({ key: m[1], ch: c.id, q: m[2], os: m[3].trim().split('\n').map(l => { const [v, t, s] = l.split('|').map(x => x.trim()); return { v, t, s }; }) }); }
const facts = () => { const d = { ...S.dec }; const a = d.hold === 'spare' && d.slum === 'away', b = d.night === 'look' && d.norin === 'together'; d.canHush = a ? 'yes' : 'no'; d.canHome = b ? 'yes' : 'no'; d.none = a || b ? 'no' : 'yes'; return d; };

/* ───── разбор текста ───── */
const hy = (() => { const x = '[йьъ]', g = '[аеёиоуыэюя]', s = '[бвгджзклмнпрстфхцчшщ]', l = '[а-яё]'; const R = [[x, l + l], [g, g + l], [g + s, s + g], [s + g, s + g], [g + s, s + s + g], [g + s + s, s + s + g]].map(([a, b]) => new RegExp(`(${a})(${b})`, 'gi')); return t => t.replace(/[а-яё]{5,}/gi, w => { for (let k = 0; k < 2; k++) for (const r of R) w = w.replace(r, '$1\u00AD$2'); return w; }); })();
const typo = t => hy(t).replace(/^— /, '—\u00A0').replace(/ — /g, '\u00A0— ').replace(/(^|[\s(«])([а-яё]{1,2}) /gi, '$1$2\u00A0').replace(/ (я|мы|он|ты)([.,…!?])/g, '\u00A0$1$2');
const inl = t => esc(typo(t)).replace(/\*(.+?)\*/g, '<em>$1</em>');
function parse(text) {
  const D = facts(), ok = c => c.split('&').every(p => { const [k, v] = p.split('='); return D[k] === v; }), out = [], st = [], L = text.trim().split('\n');
  for (let i = 0; i < L.length; i++) { const l = L[i].trim(); let m;
    if (m = l.match(/^\[if (.+)\]$/)) { st.push(ok(m[1])); continue; } if (l === '[else]') { st.push(!st.pop()); continue; } if (l === '[end]') { st.pop(); continue; }
    const live = st.every(Boolean);
    if (m = l.match(/^\[(letter|note|pad|choice)(?: (.+))?\]$/)) { const b = []; while (L[++i].trim() !== '[/]') b.push(L[i].trim()); if (!live) continue;
      if (m[1] === 'choice') { const d = DEC.find(x => x.key === m[2]); if (S.dec[d.key]) out.push({ t: 'mark', d }); else { out.push({ t: 'choice', d }); return out; } } else out.push({ t: m[1], h: m[2] || '', b: b.filter(Boolean) }); continue; }
    if (!live || !l) continue;
    if (m = l.match(/^\[scene (\w+)\]$/)) out.push({ t: 'scene', v: m[1] }); else if (m = l.match(/^\[fx (\w+)\]$/)) out.push({ t: 'fx', v: m[1] });
    else if (m = l.match(/^\[ritual (\w+)\]$/)) { if (S.rit[m[1]]) continue; out.push({ t: 'ritual', v: m[1] }); return out; }
    else if (l === '***') out.push({ t: 'sep' }); else if (m = l.match(/^\{(\w+)\} (.+)$/)) out.push({ t: 'p', x: m[2], v: m[1] }); else out.push({ t: 'p', x: l }); }
  return out;
}
const WAVE = '<svg class="ic" viewBox="0 0 12 10" aria-hidden="true"><path d="M1 4v2M3.5 2v6M6 0v10M8.500 2.500v5M11 4v2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
let ch, items, flow, N = 1, cur = 0, dual = true, cw = 0, busy = false, mode = 'cover';
function build() {
  const f = document.createElement('div'); f.className = 'flow'; f.lang = 'ru';
  if (ch.id === 'intro') { items = []; f.innerHTML = `<p class="first" style="margin-top:36%;text-align:center;font-style:italic;font-size:1.12em;line-height:1.7">Раз. Два. Три. Четыре. Пять.<br>Кто не спрятался,<br>я\u00A0не\u00A0виноват.</p><div style="break-after:column"></div><h2 style="margin-bottom:.7em">Как читать</h2><p class="first">${inl('Листай страницы: стрелками, пробелом, нажатием на край или пальцем. Книга сама запоминает место.')}</p><p>${inl('Почти всё здесь произойдёт без твоего участия, как и положено в книге. Но двенадцать раз страница кончится, и дальше не будет, пока ты не решишь. Подсказок нет. Правильных ответов тоже.')}</p><p>${WAVE.replace('margin', '')} ${inl('Таким значком отмечены реплики, у которых есть голос. Нажми на них.')}</p><p>${inl('Жетон на цепочке хранит имена. Открывай, если не боишься.')}</p>`; f.querySelector('p .ic').style.cssText = 'width:.95em;height:.8em;color:var(--red);vertical-align:-.03em'; return f; }
  items = parse(ch.text); let h = `<h2 data-i="-1">${esc(ch.title)}</h2><p class="pl">${esc(ch.place)}</p><canvas class="plate" width="900" height="504"></canvas>`, first = true;
  items.forEach((it, i) => { const a = ` data-i="${i}"`;
    if (it.t === 'p') { const cap = first && /^[А-ЯЁ]/.test(it.x); if (it.v) h += `<p class="v${first ? ' first' : ''}"${a} data-v="${it.v}" role="button" tabindex="-1" aria-label="Слушать: ${esc(it.x)}">${inl(it.x).split(' ').map(w => `<span class="w">${w}</span>`).join(' ')}${WAVE}</p>`; else h += `<p${a}${first ? ` class="first${cap ? ' cap' : ''}"` : ''}>${inl(it.x)}</p>`; first = false; }
    else if (it.t === 'sep') h += `<p class="sep"${a}>∗∗∗</p>`; else if (it.t === 'scene' || it.t === 'fx') h += `<i${a} data-${it.t}="${it.v}"></i>`;
    else if (it.t === 'letter' || it.t === 'note' || it.t === 'pad') h += `<div class="${it.t}"${a}>${it.h ? `<b>${esc(it.h)}</b>` : ''}${it.b.map(p => `<p>${inl(p)}</p>`).join('')}</div>`;
    else if (it.t === 'mark') { const v = S.dec[it.d.key]; h += `<p class="mark"${a} data-mark="${it.d.key}">${it.d.os.filter(o => o.v !== v).slice(0, 1).map(o => `<s>${esc(o.t)}</s>`).join('')}<b>${esc(it.d.os.find(o => o.v === v).t)}</b></p>`; }
    else if (it.t === 'choice') h += `<p class="turn"${a}>Дальше решаешь ты</p>`; else if (it.t === 'ritual' && it.v === 'loop') h += ''; });
  f.innerHTML = h; return f;
}

/* ───── размеры и вёрстка ───── */
const book = $('#book'), pages = $('#pages'), meas = $('#meas');
function metrics() {
  const W = innerWidth, H = innerHeight; const low = H <= 520 && W > H && W >= 560; /* телефон боком */ dual = low || W >= 900 && W / H > 1.12; const top = low ? 46 : W < 760 ? 56 : 62; let ph = Math.min(H - top - (low ? 12 : 34), 900), pw = low ? Math.min((W - 44) / 2, ph * 1.45) : ph * .705; const mw = low ? pw : dual ? (W - 90) / 2 : W - 22; if (pw > mw) { pw = mw; if (dual) ph = Math.min(ph, pw / .66); }
  pw = Math.round(pw); ph = Math.round(ph); const fs = clamp(Math.min(ph / 41, pw / 26.5), 15, 20) * S.fs; R.style.setProperty('--pw', pw + 'px'); R.style.setProperty('--ph', ph + 'px'); R.style.setProperty('--fs', fs.toFixed(2) + 'px'); B.classList.toggle('solo', !dual); B.classList.toggle('low', low);
}
const pageOf = el => Math.max(0, Math.floor((el.getBoundingClientRect().left - flow.getBoundingClientRect().left + 4) / (cw + 40)));
let marks = [];
function layout() {
  meas.innerHTML = ''; flow = build(); const p = document.createElement('div'); p.className = 'page'; p.innerHTML = '<div class="view"></div>'; p.style.overflow = 'visible'; p.firstChild.style.overflow = 'visible'; p.firstChild.append(flow); meas.append(p);
  cw = flow.clientWidth; N = Math.max(1, Math.round((flow.scrollWidth + 40) / (cw + 40))); marks = $$('[data-i]', flow).map(e => ({ i: +e.dataset.i, p: pageOf(e), sc: e.dataset.scene, fx: e.dataset.fx, mk: e.dataset.mark })); drain();
}
const snap = p => dual ? p - p % 2 : p;
const posOf = p => { let r = -1; for (const m of marks) if (m.p <= p + (dual ? 1 : 0)) r = m.p >= p ? (r < 0 || r < m.i && !posOf.f ? m.i : r) : m.i; return r; };
const firstOn = p => { const m = marks.find(m => m.p >= p); return m ? m.i : -1; };
const pageFor = i => { let r = 0; for (const m of marks) if (m.i <= i) r = Math.max(r, m.p); return clamp(r, 0, N - 1); };

let plate = null;
function mk(p, side) { // страница p: l или r
  const d = document.createElement('div'); d.className = 'page ' + side; const has = p >= 0 && p < N;
  if (has) { const v = document.createElement('div'); v.className = 'view'; const f = flow.cloneNode(true); f.style.transform = `translateX(${-p * (cw + 40)}px)`; const c = f.querySelector('canvas'), src = plate || $('canvas', flow); if (c) { if (p) { const s = document.createElement('div'); s.className = 'plate'; c.replaceWith(s); } else if (src && src.width) { c.width = src.width; c.height = src.height; try { c.getContext('2d').drawImage(src, 0, 0); } catch (e) {} } } v.append(f); d.append(v);
    if (ch.id !== 'intro') { const t = document.createElement('div'); t.className = 'foot'; t.innerHTML = `<span>${p + 1}</span><span>${p ? esc(ch.title) : ''}</span>`; d.append(t); } }
  if (p >= N && ch.id !== 'intro') d.innerHTML = '<svg class="nil" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><path d="M16 2v28M4 9l24 14M28 9L4 23M13 4l3 3 3-3M13 28l3-3 3 3M3.5 12.5l4-.6-1.5-3.8M28.5 19.5l-4 .6 1.5 3.8M28.5 12.5l-4-.6 1.5-3.8M3.5 19.5l4 .6-1.5 3.8"/></svg>';
  d.insertAdjacentHTML('beforeend', '<div class="tex"></div><div class="gut"></div>'); return d;
}
function show(p) {
  cur = clamp(snap(p), 0, Math.max(0, snap(N - 1))); pages.innerHTML = ''; plate = null; if (dual) pages.append(mk(cur, 'l'), mk(cur + 1, 'r')); else pages.append(mk(cur, 'r')); arrive();
}
function arrive() { // страница легла
  plate = cur === 0 ? $('#pages canvas.plate') : null; drain(); busy = false;
  const last = cur + (dual ? 1 : 0); let sc = ch.scene; for (const m of marks) if (m.sc && m.p <= last) sc = m.sc; if (mode === 'read') { world(sc); for (const m of marks) if (m.fx && m.p >= cur && m.p <= last && !fired.has(ch.id + m.i)) { fired.add(ch.id + m.i); setTimeout(() => { if (mode !== 'read') return; if (m.fx === 'clicks') SND.clicks(); if (m.fx === 'giggle') SND.voice('621'); }, 900); } S.ch = ch.id; S.pos = firstOn(cur); S.max = Math.max(S.max, idx(ch.id)); save(); }
  const k = clamp((idx(ch.id) + cur / N) / MAIN.length, 0, 1); $('.edge.l').style.width = 2 + k * 11 + 'px'; $('.edge.r').style.width = 13 - k * 11 + 'px'; clearTimeout(pre); pre = setTimeout(() => { if (!busy && mode === 'read') prep(); }, 260);
}
const fired = new Set(); let pre = 0, leafN = null; const drain = () => { if (leafN) leafN.root.remove(); leafN = null; };

/* ───── гнущийся лист ───── */
const STR = () => dual ? 8 : 6;
function leaf(front, back) {
  const n = STR(), pw = parseFloat(getComputedStyle(R).getPropertyValue('--pw')), w = pw / n, root = document.createElement('div'); root.className = 'leaf'; let par = root; const st = [];
  for (let i = 0; i < n; i++) { const s = document.createElement('div'); s.className = 'st'; s.style.width = w + 'px'; s.style.left = i ? w + 'px' : 0;
    const a = document.createElement('div'), b = document.createElement('div'); a.className = 'fc'; b.className = 'fc b'; a.style.right = b.style.left = i < n - 1 ? '-.7px' : 0; const f = i ? copy(front) : front, k = i ? copy(back) : back; f.style.left = -i * w + 'px'; k.style.left = -(pw - (i + 1) * w) + (i < n - 1 ? .7 : 0) + 'px'; a.append(f); b.append(k); const sa = document.createElement('div'), sb = document.createElement('div'); sa.className = sb.className = 'sh'; a.append(sa); b.append(sb); s.append(a, b); par.append(s); par = s; st.push({ s, sa, sb }); }
  const cl = $('.cast.l'), cr = $('.cast.r');
  return { root, set(t) { const tot = -180 * t, bend = -74 * Math.sin(2 * Math.PI * t), d = bend / (n - 1), a0 = clamp(tot - bend / 2, -180, 0); const sh = a => (Math.pow(Math.abs(Math.sin(a * Math.PI / 180)), 1.35) * .44).toFixed(3); st.forEach((q, i) => { q.s.style.transform = i ? `rotateY(${d}deg)` : `translateZ(.6px) rotateY(${a0}deg)`; const a = a0 + d * i, x = sh(a - d / 2), y = sh(a + d / 2); q.sa.style.background = `linear-gradient(90deg,rgba(0,0,0,${x}),rgba(0,0,0,${y}))`; q.sb.style.background = `linear-gradient(270deg,rgba(0,0,0,${x}),rgba(0,0,0,${y}))`; }); cr.style.opacity = Math.sin(Math.PI * Math.min(1, t * 1.15)) * .55 * (t < .87 ? 1 : 0); cl.style.opacity = t > .4 ? Math.sin(Math.PI * t) * .5 : 0; }, end() { root.remove(); cl.style.opacity = cr.style.opacity = 0; } };
}
const copy = p => { const c = p.cloneNode(true), a = $$('canvas', p), b = $$('canvas', c); b.forEach((x, i) => { try { x.getContext('2d').drawImage(a[i], 0, 0); } catch (e) {} }); return c; };
/* лист следующего перелистывания собирается заранее и ждёт невидимым */
function prep() { if (!leafN && cur + (dual ? 2 : 1) < N) { leafN = dual ? leaf(mk(cur + 1, 'r'), mk(cur + 2, 'l')) : leaf(mk(cur, 'r'), mk(-1, 'l')); leafN.root.style.visibility = 'hidden'; book.append(leafN.root); } }
function startFlip(dir) {
  const st = dual ? 2 : 1; if (dir > 0 ? cur + st >= N : cur - st < 0) return null; busy = true; SND.stop(); const was = cur; let L;
  if (dir > 0) { prep(); L = leafN; const a = $$('canvas.plate', L.root); if (plate) a.forEach(c => { try { c.getContext('2d').drawImage(plate, 0, 0); } catch (e) {} }); L.set(0); L.root.style.visibility = ''; const r = $('#pages .r'), nr = mk(cur + (dual ? 3 : 1), 'r'); r.replaceWith(nr); } else { L = dual ? leaf(mk(cur - 1, 'r'), mk(cur, 'l')) : leaf(mk(cur - 1, 'r'), mk(-1, 'l')); L.set(1); book.append(L.root); if (dual) $('#pages .l').replaceWith(mk(cur - 2, 'l')); }
  plate = null; leafN = null; L.done = ok => { L.end(); cur = was; if (ok) show(was + dir * st); else show(was); }; return L;
}
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function run(L, from, to, ms, cb) { const t0 = performance.now(); const f = now => { const k = Math.min(1, (now - t0) / ms); L.set(from + (to - from) * ease(k)); k < 1 ? requestAnimationFrame(f) : cb(); }; requestAnimationFrame(f); }
function turn(dir) {
  if (busy || mode !== 'read') return; const st = dual ? 2 : 1;
  if (dir > 0 && cur + st >= N) return edge(); if (dir < 0 && cur - st < 0) return back(); if (calm) { show(cur + dir * st); return; }
  const L = startFlip(dir); if (!L) return; SND.page(); run(L, dir > 0 ? 0 : 1, dir > 0 ? 1 : 0, dual ? 880 : 640, () => L.done(true));
}
function edge() { const e = items[items.length - 1]; if (e && e.t === 'choice') return choose(e.d); if (e && e.t === 'ritual') return ritual(e.v); const n = after(ch); n ? open(n) : finish(); }
const burnt = c => c.act === 5 ? .95 : idx(c.id) >= idx('fire') ? .5 : 0; // обгоревший край страниц
const after = c => c.end ? null : c.id === 'button' ? S.dec.final : MAIN[num(c) + 1].id;
function back() { if (ch.end) return open('button', 1e9, true); const i = num(ch); if (i > 1) open(MAIN[i - 1].id, 1e9, true); }

/* ───── мир ───── */
const cv = $('#world'); let stage = null, want = 'title', fade = 0, fadeTo = 1, soft = 0, softTo = 0, dim = 1, dimTo = 1, live = '';
try { stage = ZONE.stage = new ZKit.Stage(cv); } catch (e) { B.classList.add('nogl'); }
function world(n) { SND.set(n); want = n; }
let lastT = 0, acc = 0, slow = 0, fr = 0, pl = 0;
function tick(now) {
  requestAnimationFrame(tick); if (!stage || document.hidden || ZONE.hold) return; const dt = Math.min(.1, (now - lastT) / 1000); lastT = now; acc += dt; const read = mode === 'read' || mode === 'dlg'; if (read && acc < (S.gl ? 1 / 32 : .5)) return; const d = acc; acc = 0;
  if (live !== want) { fade = Math.max(0, fade - d * 2.6); if (fade <= 0) { stage.use(want); live = want; stage.enter = read ? .45 : 0; } } else fade += (fadeTo - fade) * Math.min(1, d * 2.2);
  soft += (softTo - soft) * Math.min(1, d * 3); dim += (dimTo - dim) * Math.min(1, d * 3); const t0 = performance.now(); pl++; if (stage.s) stage.frame(d, { fade, soft: soft < .02 ? 0 : soft, dim, plate: plate && mode === 'read' && (pl % 2 === 0) ? plate : null, enterT: 8 });
  const ms = performance.now() - t0; if (!read) { fr++; slow += dt > .03 || ms > 26 ? 1 : 0; if (fr > 70) { if (slow > 42 && stage.scale > .5) { stage.scale *= .8; stage.size(); } fr = slow = 0; } }
  if (mode === 'cover') pose(now / 1000);
}
function pose(t) { const s = $('#slot').getBoundingClientRect(), pw = book.offsetWidth / (dual ? 2 : 1), ph = book.offsetHeight, k = Math.min(1, s.width * .84 / pw, s.height * .8 / ph), cx = s.left + s.width / 2 - innerWidth / 2 - (dual ? pw * k / 2 : 0), cy = s.top + s.height / 2 - innerHeight / 2, m = stage || { sx: 0, sy: 0 }; book.style.transform = `translate3d(${cx}px,${cy + Math.sin(t * .9) * 7}px,0) scale(${k}) rotateX(${7 - m.sy * 9 + Math.sin(t * .7) * 1.4}deg) rotateY(${-23 + m.sx * 16 + Math.sin(t * .5) * 2.4}deg) rotateZ(${1.2 + Math.sin(t * .6) * .5}deg)`; R.style.setProperty('--gl', 50 + m.sx * 60 + Math.sin(t * .5) * 16 + '%'); }
addEventListener('pointermove', e => { if (stage && e.pointerType !== 'touch') { stage.mx = e.clientX / innerWidth * 2 - 1; stage.my = e.clientY / innerHeight * 2 - 1; } });

/* ───── главы ───── */
const inter = $('#inter');
const letters = t => t.split(' ').map(w => `<span class="wd">${[...w].map(c => `<span class="ch">${esc(c)}</span>`).join('')}</span>`).join(' ');
async function open(id, pos = -1, quick = false) { SND.pack(id);
  busy = true; mode = 'inter'; SND.stop(); clearTimeout(pre); ch = byId(id); B.classList.add('quiet'); book.classList.add('down'); $('#fin').hidden = true;
  SND.whole(idx(id) > idx('fire')); world(ch.scene); softTo = 0; dimTo = quick ? .5 : 1; R.style.setProperty('--burn', burnt(ch)); await wait(quick ? 420 : 700); layout();
  if (!quick) {
    const A = ACTS[ch.act]; $('.a', inter).textContent = ch.end ? 'Концовка' : `${A.n}. «${A.t}»`; const h = $('h2', inter); h.innerHTML = letters(ch.title); h.setAttribute('aria-label', ch.title); $$('.ch', h).forEach((c, i) => c.style.animationDelay = .35 + i * .045 + 's'); $('.p', inter).textContent = ch.place; inter.classList.remove('off', 'rdy'); glint(); const T = setTimeout(() => inter.classList.add('rdy'), 1500); await new Promise(r => { inter.onclick = () => r(); skip = r; }); clearTimeout(T); inter.onclick = skip = null; SND.init(); inter.classList.add('off');
  }
  mode = 'read'; show(pos > 1e8 ? N - 1 : pageFor(pos)); up();
}
let skip = null;
function up() { mode = 'read'; softTo = 1; dimTo = .85; book.style.transform = ''; book.classList.remove('down'); B.classList.remove('quiet'); busy = false; }
/* тайна: пять мест, где слышно, как Лёшка сдерживает смех. Видно только после концовки «Пять» */
const GL = { closet: [22, 58], camp: [78, 60], scorcher: [66, 26], klondike: [18, 64], vanya: [84, 40] };
function glint() { const o = $('#glint'); if (o) o.remove(); const g = GL[ch.id]; if (!g || !S.ends.five || S.glints.includes(ch.id)) return; const b = document.createElement('button'); b.id = 'glint'; b.setAttribute('aria-label', 'Кто-то хихикает'); b.style.left = g[0] + '%'; b.style.top = g[1] + '%'; b.onclick = e => { e.stopPropagation(); SND.init(); SND.voice('621'); S.glints.push(ch.id); save(); b.remove(); if (S.glints.length >= 5) found(); }; inter.append(b); }
async function found() { const r = $('#ritual'); r.hidden = false; r.innerHTML = '<p class="big"></p><p class="t"></p>'; r.style.background = '#050506'; r.classList.remove('off'); for (let i = 1; i < 6; i++) { $('.big', r).textContent = CNT[i - 1]; SND.voice('l' + i); await wait(1500); } $('.big', r).textContent = 'Нашёл'; await wait(1600); $('.t', r).textContent = '«Долго ты», — сказал кто-то совсем рядом, очень довольный. После этого выбросы в Зоне снова начинались обычной сиреной.'; const b = document.createElement('button'); b.className = 'btn o'; b.textContent = 'Дальше'; b.onclick = () => { r.classList.add('off'); setTimeout(() => { r.hidden = true; r.style.background = ''; }, 700); }; r.append(b); b.focus(); }

/* ───── решение ───── */
const box = $('#choice'); let idle = 0;
async function choose(d) {
  busy = true; mode = 'choice'; SND.stop(); SND.init(); B.classList.add('quiet'); book.classList.add('down'); softTo = 0; dimTo = 1.1; if (stage) stage.enter = Math.min(stage.enter, .5); const F = facts();
  const os = d.key === 'final' ? d.os.filter(o => o.v === 'five' || o.v === 'hush' && F.canHush === 'yes' || o.v === 'home' && F.canHome === 'yes') : d.os; $('.q', box).textContent = d.q; const w = $('.os', box); w.className = 'os'; w.innerHTML = os.map(o => `<button class="op" data-v="${o.v}"><i></i><b>${esc(o.t)}</b><span>${esc(o.s)}</span></button>`).join(''); await wait(650); box.hidden = false; box.offsetWidth; box.classList.remove('off'); SND.heart(true);
  const v = await new Promise(res => { const fin = o => { clearTimeout(idle); w.classList.add('done'); res(o.dataset.v); };
    if (d.key === 'final') idle = setTimeout(() => { S.dec.silent = 'yes'; fin($('.op', w)); }, 60000);
    $$('.op', w).forEach(o => { let raf = 0, t0 = 0, k = 0, key = false; const stop = () => { cancelAnimationFrame(raf); raf = 0; w.classList.remove('held'); o.classList.remove('hot'); const dn = () => { if (raf) return; k = Math.max(0, k - .06); o.style.setProperty('--h', k); if (k > 0) requestAnimationFrame(dn); }; dn(); };
      const go = () => { if (raf || w.classList.contains('done')) return; w.classList.add('held'); o.classList.add('hot'); t0 = performance.now() - k * 1200; const f = n => { k = Math.min(1, (n - t0) / 1200); o.style.setProperty('--h', k); if (stage) stage.shake = k * .03; if (k < 1) raf = requestAnimationFrame(f); else fin(o); }; raf = requestAnimationFrame(f); };
      o.addEventListener('pointerdown', e => { if (e.button) return; try { o.setPointerCapture(e.pointerId); } catch (x) {} go(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) o.addEventListener(n, () => k < 1 && stop()); o.addEventListener('contextmenu', e => e.preventDefault());
      o.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) { key = true; go(); } } }); o.addEventListener('keyup', e => { if (key && k < 1) stop(); key = false; }); o.addEventListener('click', e => { if (e.detail === 0 && !key && !raf && k < 1 && !e.pointerType) { o.style.setProperty('--h', 1); fin(o); } }); }); });
  SND.heart(false); SND.thump(40, .9, 0, .9); SND.burn(); if (stage) stage.shake = 0; S.dec[d.key] = v; save(); await Promise.all($$('.op', w).filter(o => o.dataset.v !== v).map(burn)); await wait(500); box.classList.add('off'); setTimeout(() => box.hidden = true, 700);
  if (d.key === 'final') return open(v); layout(); const m = marks.find(m => m.mk === d.key); show(m ? m.p : cur); await wait(300); up();
}
/* невыбранное сгорает */
function burn(o) {
  if (calm) { o.style.opacity = 0; return wait(300); } const r = o.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = W; c.height = H; x.fillStyle = '#141416'; x.fillRect(0, 0, W, H); x.strokeStyle = '#55555a'; x.strokeRect(.5, .5, W - 1, H - 1); x.fillStyle = '#fff'; x.textBaseline = 'top';
  for (const e of $$('b,span', o)) { const cs = getComputedStyle(e), q = e.getBoundingClientRect(), lh = parseFloat(cs.lineHeight); x.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; let y = q.top - r.top + 2, l = ''; for (const wd of e.textContent.split(' ')) { if (x.measureText(l + wd).width > q.width + 2 && l) { x.fillText(l, q.left - r.left, y); y += lh; l = ''; } l += wd + ' '; } x.fillText(l, q.left - r.left, y); }
  const im = x.getImageData(0, 0, W, H), src = new Uint8ClampedArray(im.data), D = im.data, nz = new Float32Array(W * H), sx = Math.random() * 50; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) nz[j * W + i] = .5 * ZKit.n2(i / 46 + sx, j / 46) + .28 * ZKit.n2(i / 17 + sx, j / 17) + .12 * ZKit.n2(i / 6, j / 6) + .42 * (1 - j / H) - .1;
  o.style.background = 'none'; o.style.borderColor = 'transparent'; $$('b,span,i', o).forEach(e => e.style.visibility = 'hidden'); o.append(c);
  return new Promise(res => { const t0 = performance.now(); const f = n => { const k = Math.min(1, (n - t0) / 1650), th = k * 1.42 - .12; for (let p = 0, a = 0; p < nz.length; p++, a += 4) { const e = nz[p] - th; if (e > .13) { D[a] = src[a]; D[a + 1] = src[a + 1]; D[a + 2] = src[a + 2]; D[a + 3] = 235; } else if (e > .045) { const q = (e - .045) / .085; D[a] = src[a] * q; D[a + 1] = src[a + 1] * q * .8; D[a + 2] = src[a + 2] * q * .6; D[a + 3] = 235; } else if (e > 0) { const q = 1 - e / .045; D[a] = 255; D[a + 1] = 70 + 170 * q; D[a + 2] = 20 + 110 * q * q; D[a + 3] = 255; } else D[a + 3] = 0; } x.putImageData(im, 0, 0); k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
}

/* ───── действия читателя ───── */
const CNT = ['Раз.', 'Два.', 'Три.', 'Четыре.', 'Пять.'], rit = $('#ritual');
const press = (el, n, cb) => new Promise(r => { let i = 0; el.onclick = async e => { if (i >= n) return; i++; await cb(i, e); if (i >= n) r(); }; });
async function ritual(v) {
  busy = true; mode = 'ritual'; SND.stop(); SND.init(); B.classList.add('quiet'); book.classList.add('down'); softTo = 0; dimTo = v === 'count' ? 1 : .7; await wait(700); rit.hidden = false;
  if (v === 'count') { rit.innerHTML = '<p class="big" aria-live="assertive"></p><p class="t">Он считает. Иди к выходу и не оборачивайся.</p><button class="btn o">Идти</button>'; rit.offsetWidth; rit.classList.remove('off'); const b = $('button', rit); b.focus(); let lock = false;
    await new Promise(r => { let i = 0; b.onclick = async () => { if (lock || i > 4) return; lock = true; i++; $('.big', rit).textContent = CNT[i - 1]; SND.voice('l' + i); SND.thump(36, .8, 0, 1.2); if (stage && stage.s) { stage.s.step = i; stage.shake = .1 + i * .05; setTimeout(() => stage.shake = .01, 500); } $('.t', rit).textContent = ['Взрыв сдвинулся на шаг.', 'Плиты прошли над головой.', 'Голос у него дрожит. Он считает дальше.', 'Дверь. Ветер. Рука на косяке.', ''][i - 1]; await wait(1250); lock = false; if (i === 5) r(); }; });
    b.remove(); $('#white').style.opacity = 1; SND.boom(); await wait(1900); S.rit.count = 1; world('ash'); }
  if (v === 'clicks') { rit.innerHTML = '<p class="t">Рация отца. Нажми, считая про себя.</p><button class="radio">Вызов</button><div class="tally" aria-hidden="true"><u></u><u></u><u></u><u></u><u></u></div>'; rit.offsetWidth; rit.classList.remove('off'); const b = $('.radio', rit); b.focus(); await press(b, 5, i => { SND.click(); SND.thump(70, .25); const r = document.createElement('div'); r.className = 'ring'; b.append(r); setTimeout(() => r.remove(), 1700); $$('.tally u', rit)[i - 1].classList.add('on'); }); await wait(900); $('.t', rit).textContent = '«Держать тишину»'; SND.voice('081'); await wait(2400); S.rit.clicks = 1; }
  if (v === 'sign') { rit.innerHTML = '<p class="t">Поднеси палец к губам</p><button class="radio">Тихо</button><p class="t" style="font-size:17px;opacity:.8">Нажми и держи</p>'; rit.offsetWidth; rit.classList.remove('off'); const b = $('.radio', rit); b.focus();
    await new Promise(r => { let t = 0; const dn = e => { if (e.repeat || e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); b.classList.add('dn'); clearTimeout(t); t = setTimeout(r, 1100); }, up = () => { b.classList.remove('dn'); clearTimeout(t); }; b.onpointerdown = b.onkeydown = dn; b.onpointerup = b.onpointerleave = b.onkeyup = up; b.oncontextmenu = e => e.preventDefault(); b.onclick = e => { if (e.detail === 0 && !e.pointerType) r(); }; });
    b.onpointerdown = b.onkeydown = b.onpointerup = b.onkeyup = b.onpointerleave = null; b.classList.remove('dn'); $$('.t', rit)[0].textContent = 'Теперь ладонью по груди. Три раза'; $$('.t', rit)[1].textContent = ''; b.textContent = 'Я дома'; await press(b, 3, i => { SND.thump(62, .8, 0, .3); const r = document.createElement('div'); r.className = 'ring'; b.append(r); $$('.t', rit)[1].textContent = CNT[i - 1]; }); await wait(1100); S.rit.sign = 1; }
  if (v === 'loop') { world('closet'); rit.innerHTML = '<p class="big" style="font-size:clamp(44px,9vw,120px)"></p><p class="t"></p><button class="btn o" style="visibility:hidden">Пап?</button>'; rit.classList.remove('off'); const g = $('.big', rit), t = $('.t', rit), b = $('button', rit); for (let k = 0; k < 3; k++) { g.textContent = ''; t.textContent = 'Темно. Щель света между дверцами. Шаги.'; await wait(k ? 700 : 1500); SND.voice('005'); await wait(k ? 2600 : 5600); g.textContent = 'Нашёл!'; SND.voice('2079'); t.textContent = ''; b.textContent = k < 2 ? 'Пап?' : 'Да куда я денусь'; b.style.visibility = 'visible'; b.focus(); await press(b, 1, () => {}); b.style.visibility = 'hidden'; } S.rit.loop = 1; save(); rit.classList.add('off'); await wait(600); rit.hidden = true; return finish(); }
  save(); rit.classList.add('off'); const old = N; layout(); show(Math.min(old - (dual ? old % 2 : 0), N - 1)); setTimeout(() => { rit.hidden = true; }, 700); if (v === 'count') { await wait(500); $('#white').style.opacity = 0; await wait(900); } up();
}

/* ───── финал ───── */
const ENDS = [['five', 'Пять', 'Взрыв. Лёшка водит.', ''], ['hush', 'Тишина', 'Реактор застыл за секунду до. Внутри прошло три недели.', 'Закрыта. О ней помнят тот, кто тащил раненого на градирне, и те, кому оставляли хлеб.'], ['home', 'Я дома', 'Никто не умер. Никто не ушёл.', 'Закрыта. Её знают пятое место у пульта, где стёрто лицо, и отец, который опоздал в субботу.']];
function finish() {
  mode = 'fin'; busy = true; SND.stop(); const e = ch.end; S.ends[e] = 1; S.fin = e; save(); B.classList.remove('quiet'); book.classList.add('down'); softTo = .6; dimTo = .7; const f = $('#fin'), n = Object.keys(S.ends).length, E = ENDS.find(x => x[0] === e);
  const say = { five: 'Он держал взрыв, пока ты не вышел. Каждый выброс с тех пор начинается с его счёта.', hush: 'Каждую ночь в 01:23 кто-то пять раз нажимает кнопку рации. Каждый вечер кто-то приходит к куполу и считает до пяти.', home: 'Вечер двадцать пятого апреля. Он очень хороший. Завтра он будет таким же.' }[e];
  f.innerHTML = `<div><h2>${E[1]}</h2><p class="s">${say}</p><ul class="ends">${ENDS.map(x => `<li class="${S.ends[x[0]] ? 'on' : ''}"><b>${S.ends[x[0]] ? x[1] : '?'}</b><span>${S.ends[x[0]] ? x[2] : x[0] === 'five' || facts()[x[0] === 'hush' ? 'canHush' : 'canHome'] === 'yes' ? 'Открыта, но не прочитана. Измени последнее решение.' : x[3]}</span></li>`).join('')}</ul><div class="row"><button class="btn w" data-a="re">Изменить решение</button><button class="btn o" data-a="who">Судьбы</button><button class="btn o" data-a="new">С первой страницы</button><a class="btn o" href="https://quizix20002909-max.github.io/anomaly-zone-extended/" target="_blank" rel="noopener">О моде</a></div></div>`; f.hidden = false; f.offsetWidth; f.classList.remove('off');
  f.onclick = ev => { const a = ev.target.dataset && ev.target.dataset.a; if (a === 're') toc(true); if (a === 'who') who(); if (a === 'new') again(); }; if (n === 3) say3();
}
const say3 = () => note('Ты прочитал все три концовки');
function again() { S.dec = {}; S.rit = {}; S.ch = 'closet'; S.pos = -1; S.max = 1; save(); closeFin(); open('closet'); }
const closeFin = () => { const f = $('#fin'); f.classList.add('off'); setTimeout(() => f.hidden = true, 600); };
let nt = 0; const note = t => { const e = $('#say'); e.textContent = t; e.classList.add('on'); clearTimeout(nt); nt = setTimeout(() => e.classList.remove('on'), 3200); };

/* ───── оглавление, судьбы, вид ───── */
const dlg = (id, pre) => { pre && pre(); const d = $(id); d.showModal(); };
function toc(re) {
  const b = $('#dToc .body'); $('#hToc').textContent = re ? 'Изменить решение' : 'Оглавление'; let h = '';
  if (re) { h = '<p style="margin:0 0 8px;color:#b9b9b9">Книга откроется на этом месте. Всё, что было решено позже, забудется.</p>' + DEC.filter(d => S.dec[d.key]).map(d => `<button class="cl" data-d="${d.key}"><span>${esc(byId(d.ch).title)}</span><em>${esc(d.os.find(o => o.v === S.dec[d.key]).t)}</em></button>`).join(''); }
  else { let a = -1; MAIN.slice(1).forEach((c, i) => { if (c.act !== a) { a = c.act; h += `<h4>${ACTS[a].n}. «${ACTS[a].t}»</h4>`; } const on = i + 1 <= S.max, d = DEC.filter(x => x.ch === c.id && S.dec[x.key]); h += `<button class="cl${ch && ch.id === c.id ? ' now' : ''}" data-c="${c.id}"${on ? '' : ' disabled'}><i>${i + 1}</i><span>${on ? esc(c.title) : '· · ·'}</span>${d.length ? `<em>${d.map(x => esc(x.os.find(o => o.v === S.dec[x.key]).t)).join(', ')}</em>` : ''}</button>`; }); const E = BOOK.filter(c => c.end && S.ends[c.end]); if (E.length) h += '<h4>Концовки</h4>' + E.map(c => `<button class="cl" data-c="${c.id}"${S.dec.final === c.id ? '' : ' disabled'}><i>∗</i><span>${esc(c.title)}</span></button>`).join(''); if (Object.keys(S.dec).length) h += '<div style="margin-top:20px"><button class="btn o" data-re="1">Изменить решение</button></div>'; }
  b.innerHTML = h; const d = $('#dToc'); if (!d.open) d.showModal(); const n = $('.now', b); n && n.scrollIntoView({ block: 'center' });
}
$('#dToc').addEventListener('click', e => { const t = e.target.closest('[data-c],[data-d],[data-re]'); if (!t) return; if (t.dataset.re) return toc(true); $('#dToc').close(); closeFin(); leave(); if (t.dataset.c) return open(t.dataset.c); redo(t.dataset.d); });
function redo(k) { const i = DEC.findIndex(d => d.key === k); DEC.slice(i).forEach(d => delete S.dec[d.key]); delete S.dec.silent; S.rit = {}; S.max = Math.min(S.max, idx(DEC[i].ch)); save(); open(DEC[i].ch, 1e9, true); }
const PPL = [['Дядя Паша', 'kpp', (d, i) => i > idx('kpp') ? ['x', 'не договорил анекдот'] : ['a', 'ведёт домой']], ['Тимка', 'run', d => d.knock ? d.knock === 'open' ? ['a', 'жив, носит матери чай'] : ['x', 'стучал по четыре раза'] : 0], ['Степан Игнатьич, отец Марты', 'shift', () => ['x', 'смену сдал']], ['Струна', 'bar', d => d.fire ? ['x', 'доиграл до конца'] : ['a', 'бросает песню на том же месте']], ['Гвоздь, Оля и ещё двое', 'fire', d => d.fire ? d.fire === 'shut' ? ['x', 'не добежали до двери'] : ['a', 'успели'] : 0], ['Семеро в лазарете', 'fire', d => d.fire ? d.fire === 'shut' ? ['a', 'целы'] : ['x', 'потолок'] : 0], ['Рубль', 'bar', d => d.ruble ? d.ruble === 'dead' ? ['x', 'операция была в четверг'] : ['a', 'обещал всё вернуть'] : ['a', 'достанет что угодно']],
  ['Люди из трущоб', 'slums', (d, i) => d.slum ? d.slum === 'away' ? ['a', 'ушли на юг'] : i > idx('ring') ? ['x', 'вернулись восемь из шестнадцати'] : ['a', 'взяли ружья и топоры'] : 0], ['Седьмой', 'seventh', () => ['u', 'думал, что он ваш']], ['Боцман', 'ferry', (d, i) => i > idx('ring') ? ['x', 'а утро-то какое'] : ['a', 'хоть на Луну']], ['Компас', 'game', (d, i) => i >= idx('debts') ? ['a', 'уехал с колонной'] : ['a', 'нога срастается']], ['Капитан Ветров', 'first', (d, i) => i > idx('first') ? ['x', 'был дома'] : 0], ['Лена', 'lena', (d, i) => i > idx('lena') ? ['x', 'вышла на минуту'] : 0],
  [i => i >= idx('olkhovka') ? 'Ваня Гончар, № 047' : 'Немой, № 047', 'towers', (d, i) => i > idx('vanya') ? ['x', 'говорил с ротой'] : ['a', 'пишет в блокноте']], ['Кузнец', 'bar', (d, i) => i > idx('turbine') ? d.ruble === 'dead' ? ['x', 'открыл дверь'] : ['a', 'открыл дверь'] : ['a', 'сидит в углу']], ['Зимин', 'zimin', (d, i) => i > idx('turbine') ? d.ruble === 'dead' ? ['x', 'держал створку'] : ['a', 'держал створку'] : ['a', 'боится и идёт']], ['Седой', 'beast', d => d.shield ? ['x', d.shield === 'key' ? 'держал дверь' : 'держал дверь, не один'] : ['a', 'никого не хочет хоронить']], ['Виктор Норин', 'line', d => d.norin ? d.norin === 'shot' ? ['x', 'опоздал на двадцать пять лет'] : ['a', 'отвечает дочери'] : ['a', 'никогда не врёт']], ['Марта', 'bar', () => ['a', 'ставит на всех']], ['Фантик', 'hike', (d, i) => i > idx('list') ? ['a', 'не нашёл себя в списке'] : ['a', 'ходил туда и обратно']], ['Женя', 'newbie', () => ['a', 'с третьего раза']], ['Барон Второй', 'mug', () => ['a', 'рычит на закрытые шкафы']],
  ['Сойка', 'bar', d => d.soyka ? d.soyka === 'led' ? ['x', 'была не в баре'] : ['a', 'пока не может говорить'] : ['a', 'на своей волне']], ['Лёшка', 'tape', d => S.rit.count ? ['x', 'водит'] : d.final === 'hush' ? ['a', 'теперь близко живёт'] : ['a', 'рядом']], ['Двенадцатый', 'kpp', d => d.final === 'hush' ? ['a', 'дома'] : ['a', 'это ты']]];
function who() { const d = S.dec, i = ch && ch.id !== 'intro' ? idx(ch.id) : S.max, H = d.final === 'home' && ch && ch.end; const L = PPL.filter(p => i >= idx(p[1])); $('#dWho .body').innerHTML = L.length ? L.map(p => { const r = H ? ['a', 'дома. И завтра тоже'] : p[2](d, i) || ['u', 'ещё не решено']; return `<div class="who ${r[0]}"><b>${typeof p[0] === 'function' ? p[0](i) : p[0]}</b><span>${r[1]}</span></div>`; }).join('') : '<p style="font:400 18px/1.5 var(--serif);color:#c9c9c9">Пока здесь пусто. Имена появятся, когда ты встретишь этих людей.</p>'; $('#dWho').showModal(); }
$$('dialog').forEach(d => { $('.x', d).onclick = () => d.close(); d.addEventListener('click', e => { if (e.target === d) d.close(); }); });
const setUI = () => { $$('#sFs button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === S.fs)); $$('#sPap button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.pap)); $$('#sGl button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === +S.gl)); $('#bSnd').setAttribute('aria-pressed', S.snd); $('.son').toggleAttribute('hidden', !S.snd); $('.soff').toggleAttribute('hidden', S.snd); SND.on = S.snd; const n = S.pap === 'night'; for (const [k, v] of n ? [['--paper', '#1d1c1a'], ['--pi', '#d3cec2'], ['--pm', '#8f8a7e'], ['--red', '#e8705c']] : [['--paper', ''], ['--pi', ''], ['--pm', ''], ['--red', '']]) R.style.setProperty(k, v); };
const relay = () => { metrics(); if (stage) stage.size(); if (mode === 'cover') { ch = byId('intro'); layout(); show(0); return; } if (!ch) return; const p = firstOn(cur); if (mode === 'read') { layout(); show(pageFor(p)); } };
$('#sFs').onclick = e => { const v = e.target.dataset.v; if (v) { S.fs = +v; save(); setUI(); relay(); } }; $('#sPap').onclick = e => { const v = e.target.dataset.v; if (v) { S.pap = v; save(); setUI(); } }; $('#sGl').onclick = e => { const v = e.target.dataset.v; if (v) { S.gl = +v; save(); setUI(); } };
$('#bReset').onclick = () => { const k = { fs: S.fs, pap: S.pap, snd: S.snd, gl: S.gl }; S = { ...fresh(), ...k }; save(); $('#dSet').close(); leave(); toCover(); };
$('#bToc').onclick = () => toc(); $('#bWho').onclick = $('#tag').onclick = () => who(); $('#bSet').onclick = () => $('#dSet').showModal(); $('#bSnd').onclick = () => { S.snd = !S.snd; save(); setUI(); if (S.snd) SND.init(); };
const leave = () => { SND.stop(); SND.heart(false); clearTimeout(idle); for (const q of ['#choice', '#ritual', '#inter']) { const e = $(q); e.classList.add('off'); if (q !== '#inter') e.hidden = true; } };

/* ───── титул ───── */
function coverUI() { const c = S.max > 0, k = c && byId(S.ch); $('#bGo').textContent = c ? `Продолжить: ${k.title || 'начало'}` : 'Открыть книгу'; $('#bNew').hidden = !c; }
function toCover() { leave(); closeFin(); mode = 'cover'; busy = true; world('title'); softTo = 0; dimTo = 1; B.classList.add('quiet'); ch = byId('intro'); layout(); show(0); busy = true; book.classList.remove('down', 'open', 'gone'); book.classList.add('shut'); coverUI(); $('#cover').classList.remove('off'); }
async function start(neu) {
  if (mode !== 'cover') return; SND.init(); if (neu) { S.dec = {}; S.rit = {}; S.max = 0; S.ch = 'intro'; } const go = S.max > 0 ? S.ch : 'intro', pos = S.pos; mode = 'opening'; $('#cover').classList.add('off'); SND.page(); SND.thump(60, .4);
  if (go !== 'intro') { SND.pack(go); ch = byId(go); layout(); show(pageFor(pos)); world(ch.scene); R.style.setProperty('--burn', burnt(ch)); }
  book.style.transform = ''; await wait(120); book.classList.remove('shut'); book.classList.add('open'); await wait(calm ? 60 : 1750); book.classList.add('gone'); if (go === 'intro') { mode = 'read'; S.ch = 'intro'; up(); } else { SND.whole(idx(go) > idx('fire')); up(); arrive(); }
}
$('#bGo').onclick = () => start(false); $('#bNew').onclick = () => start(true); $('#slot').onclick = () => start(false); $('#bHome').onclick = () => { if (mode === 'opening') return; toCover(); };

/* ───── управление ───── */
let karF = 0; function speak(p) { const n = p.dataset.v, all = $$('.w', p); SND.init(); const was = p.classList.contains('play'); $$('.v.play').forEach(e => e.classList.remove('play')); cancelAnimationFrame(karF); SND.stop(); if (was) return; if (!S.snd) return note('Звук выключен'); const L = all.map(w => w.textContent.replace(/\u00AD/g, '').length + 1), T = L.reduce((a, b) => a + b, 0); all.forEach(w => w.classList.remove('on')); p.classList.add('play'); const a = SND.voice(n, ok => { cancelAnimationFrame(karF); p.classList.remove('play'); if (!ok) note('Голос не загрузился'); }); const f = () => { if (!a) return; const k = a.duration ? (a.currentTime + .12) / a.duration * T : 0; let c = 0; all.forEach((w, i) => { w.classList.toggle('on', c < k); c += L[i]; }); karF = requestAnimationFrame(f); }; f(); }
let dr = null; book.addEventListener('pointerdown', e => { if (mode !== 'read' || busy || e.button || e.target.closest('.tag')) return; dr = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId, L: null, el: e.target }; });
addEventListener('pointermove', e => { if (!dr || e.pointerId !== dr.id) return; const dx = e.clientX - dr.x, dy = e.clientY - dr.y, w = book.offsetWidth; if (!dr.L) { if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.2 || e.pointerType === 'mouse' && !dr.el.closest('.nx')) return; dr.dir = dx < 0 ? 1 : -1; if (calm) return; dr.L = startFlip(dr.dir); if (!dr.L) { dr.edge = 1; return; } try { getSelection().removeAllRanges(); } catch (x) {} SND.page(); } dr.k = clamp(Math.abs(dx) / w * 1.25 * (Math.sign(dx) === -dr.dir ? 1 : 0), 0, 1); dr.L.set(dr.dir > 0 ? dr.k : 1 - dr.k); });
const drop = e => { if (!dr || e.pointerId !== dr.id) return; const d = dr, dx = e.clientX - d.x; dr = null; if (d.L) { const ok = d.k > .33 || d.k > .04 && e.timeStamp - d.t < 320, a = d.dir > 0 ? d.k : 1 - d.k, b = (d.dir > 0) === ok ? 1 : 0; let t0 = performance.now(); const f = n => { const q = Math.min(1, (n - t0) / (ok ? 420 : 260)), z = 1 - (1 - q) ** 3; d.L.set(a + (b - a) * z); q < 1 ? requestAnimationFrame(f) : d.L.done(ok); }; requestAnimationFrame(f); return; } if (e.type === 'pointercancel') return; if (d.edge || calm && Math.abs(dx) > 40) return turn(dx < 0 ? 1 : -1);
  if (Math.abs(dx) > 8 || String(getSelection()).length > 1) return; const under = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.closest && x.closest('.v')); if (under) return speak(under.closest('.v')); const r = book.getBoundingClientRect(), q = (e.clientX - r.left) / r.width; if (q > (dual ? .62 : .4)) turn(1); else if (q < (dual ? .38 : .3)) turn(-1); };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop); book.addEventListener('dragstart', e => e.preventDefault());
let wh = 0; addEventListener('wheel', e => { if (mode !== 'read' || $('dialog[open]') || e.timeStamp - wh < 700 || Math.abs(e.deltaY) < 12) return; wh = e.timeStamp; turn(e.deltaY > 0 ? 1 : -1); }, { passive: true });
addEventListener('keydown', e => { if ($('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key, f = ['ArrowRight', 'PageDown', ' ', 'Enter'].includes(k), b = ['ArrowLeft', 'PageUp'].includes(k); if (!f && !b) return; if (/BUTTON|A/.test(document.activeElement.tagName) && (k === ' ' || k === 'Enter') && !document.activeElement.classList.contains('nx')) return; if (mode === 'inter' && f && skip) { e.preventDefault(); return skip(); } if (mode === 'cover' && f) return start(false); if (mode === 'read') { e.preventDefault(); turn(f ? 1 : -1); } });
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(relay, 180); });

/* ───── бумага, ткань, гарь ───── */
function textures() {
  const mkc = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h); f(im.data, w, h); x.putImageData(im, 0, 0); return c; }, n = ZKit.n2, url = (c, t = 'image/jpeg', q = .8) => `url(${c.toDataURL(t, q)})`;
  R.style.setProperty('--tex', url(mkc(512, 720, (d, w, h) => { for (let j = 0, a = 0; j < h; j++) for (let i = 0; i < w; i++, a += 4) { const v = 238 + (n(i / 90, j / 90) - .5) * 20 + (n(i / 9, j / 2.2) - .5) * 9 + (Math.random() - .5) * 13 - (Math.random() < .0009 ? 60 : 0); d[a] = v; d[a + 1] = v - 1.5; d[a + 2] = v - 5; d[a + 3] = 255; } })));
  R.style.setProperty('--cloth', url(mkc(256, 256, (d, w, h) => { for (let j = 0, a = 0; j < h; j++) for (let i = 0; i < w; i++, a += 4) { const v = 17 + ((i % 4 < 2) !== (j % 4 < 2) ? 7 : 0) + (Math.random() - .5) * 8 + (n(i / 32, j / 32) - .5) * 7; d[a] = d[a + 1] = v; d[a + 2] = v + 2; d[a + 3] = 255; } })));
  R.style.setProperty('--char', url(mkc(260, 368, (d, w, h) => { for (let j = 0, a = 0; j < h; j++) for (let i = 0; i < w; i++, a += 4) { const e = Math.min(i + 60, w - i, j, h - j) / 58, q = n(i / 26, j / 26) * .7 + n(i / 8, j / 8) * .35, k = clamp(1 - e - q * .75 + .22, 0, 1), c = clamp((k - .55) * 2.6, 0, 1); d[a] = 96 - 82 * c; d[a + 1] = 62 - 52 * c; d[a + 2] = 30 - 22 * c; d[a + 3] = 255 * Math.pow(k, 1.35); } }), 'image/png'));
  let s = ''; const g = '#aeb3b8'; for (let i = 0; i < 9; i++) { const x = 38 + i * 28; s += `<path d="M${x} 74V268M${x + 8} 74V268"/>`; for (let y = 74; y < 262; y += 15) s += `<path d="M${x} ${y}l8 15M${x + 8} ${y}l-8 15"/>`; if (i < 8) for (let y = 82; y < 262; y += 15) s += `<path d="M${x + 8} ${y}h20"/><path d="M${x + 15} ${y + 2}v8M${x + 21} ${y + 2}v8" stroke-width="2"/>`; }
  $('.lid svg.art').innerHTML = `<defs><linearGradient id="foil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6e7378"/><stop offset=".35" stop-color="#f1f3f5"/><stop offset=".6" stop-color="#8b9096"/><stop offset="1" stop-color="#d5d8db"/></linearGradient></defs><g fill="none" stroke="url(#foil)" stroke-width=".75" opacity=".92">${s}<path d="M20 268H280" stroke-width="1.4"/><rect x="16" y="16" width="268" height="392" rx="3" stroke-width="1"/><rect x="20" y="20" width="260" height="384" rx="2" stroke-width=".5"/></g><g stroke="url(#foil)" stroke-width="1.4" stroke-linecap="round" fill="none" transform="translate(138 32) scale(.75)"><path d="M16 2v28M4 9l24 14M28 9L4 23"/></g><g fill="#c9cdd1"><path d="M146 268v-9h-1v-6h3v-4h4v4h3v6h-1v9h-3v-7h-2v7z"/><path d="M160 268v-8h-1v-6h3v-4h4v4h3v6h-1v8h-3v-6h-2v6z"/></g>`;
}
async function boot() {
  textures(); setUI(); metrics(); const F = document.fonts; if (F && F.load) await Promise.race([Promise.all(['400 17px Literata', '600 17px Literata', 'italic 400 17px Literata', '400 17px "Marck Script"', '600 17px Caveat', '400 17px "PT Mono"', '800 40px Unbounded'].map(f => F.load(f, 'Абв'))).catch(() => {}), wait(3500)]);
  $('#lt').textContent = 'Четыре.'; ch = byId('intro'); layout(); show(0); busy = true; coverUI(); world('title'); requestAnimationFrame(t => { lastT = t; tick(t); }); await wait(60); $('#lt').textContent = 'Пять.'; await wait(420); const l = $('#load'); l.style.opacity = 0; setTimeout(() => l.remove(), 1000);
}
Object.assign(ZONE, { S: () => S, st: () => ({ mode, ch: ch && ch.id, cur, N, busy, dual, live, want }), open, turn, show, layout, startFlip, burn, run, parse, finish, choose, redo, DEC, BOOK, MAIN, set: o => { Object.assign(S, o); } });
boot();
})();
