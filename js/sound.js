/* Звук: ветер, гул, огонь, рация и гитара синтезируются на лету, голоса лежат в audio/ */
(() => {
let A = null, out, wind, windG, humG, fireG, padG, pads = [], on = true, tm = 0, mood = '', whole = false;
const noise = (sec, f) => { const b = A.createBuffer(1, A.sampleRate * sec, A.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) d[i] = f(i, Math.random() * 2 - 1, d); return b; };
const MOOD = { // ветер, гул, огонь, гармония
  closet: [.0, .02, 0, .5], home: [0, .02, 0, .6], bus: [.16, .3, 0, .25], redforest: [.7, .5, .25, .5], cellar: [.35, .5, .05, .2], barfire: [.4, .2, 1, .3], camp: [.1, 0, .4, .4], campfire2: [.14, .1, .4, .3], bar: [.08, .02, .2, .45], bar2: [.12, 0, .22, .5],
  masts: [.35, .35, 0, .6], lab: [.04, .5, 0, .3], pump: [.06, .6, .2, .3], turbine: [.12, .5, 0, .25], dark: [.12, .3, 0, .4], panel: [.03, .4, 0, .25], reels: [.02, .3, 0, .5], reactor: [.06, .75, 0, .4], blast0: [0, .15, 0, .7], domein: [0, 0, 0, .55], chaes: [.5, .55, .1, .4], klondike: [.22, .05, 0, .7], plats: [0, 0, 0, .7], domeout: [.2, 0, 0, .7], ash: [.35, 0, 0, .5], zonehome: [.2, .15, 0, .7], dugatop: [.75, .35, 0, .3], kitchen: [.03, .06, 0, .55], barin: [.05, .02, .22, .45], burnt: [.3, 0, .12, .5], field: [.3, .12, 0, .35], locker: [.08, .1, .04, .5], sawmill: [.22, .08, .35, .3], apiary: [.1, .34, .05, .35], archive: [.1, .2, 0, .35], lens: [.02, .08, 0, .45], workshop: [.2, .1, 0, .5], labyrinth: [0, 0, 0, .3], slope: [.05, .05, 0, .75], bunker: [.2, .2, 0, .25],
  hunters: [.14, 0, .4, .35], tanker: [.25, .5, 0, .2], mortar: [.4, .1, 0, .3], ferry: [.08, .3, 0, .5], hangar: [.1, .2, .2, .25], fence: [.4, .45, 0, .25], cinema: [0, .1, 0, .6], fountain: [.06, 0, 0, .8], dugayard: [.45, .25, 0, .35], stop: [.2, 0, 0, .5], skeleton: [.25, .2, .18, .6], duga: [.35, .4, 0, .4], mast: [.5, .1, 0, .35] };
function init() {
  if (A) { A.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C(); out = A.createGain(); out.gain.value = on ? .8 : 0; out.connect(A.destination);
  let l = 0; const br = noise(6, (i, r) => { l = (l + .02 * r) / 1.02; return l * 3.2; });
  const loop = (b, g, fr, q, ty) => { const s = A.createBufferSource(); s.buffer = b; s.loop = true; const f = A.createBiquadFilter(); f.type = ty || 'lowpass'; f.frequency.value = fr; f.Q.value = q || .7; const G = A.createGain(); G.gain.value = 0; s.connect(f).connect(G).connect(out); s.start(); return [G, f]; };
  [windG, wind] = loop(br, 0, 520, 1.1); const lf = A.createOscillator(), lg = A.createGain(); lf.frequency.value = .09; lg.gain.value = 260; lf.connect(lg).connect(wind.frequency); lf.start();
  [humG] = loop(br, 0, 95, 3); for (const f of [50, 100.4]) { const o = A.createOscillator(), g = A.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.value = .06; o.connect(g).connect(humG); o.start(); }
  [fireG] = loop(noise(5, (i, r, d) => (Math.random() < .0009 ? r * 1.4 : (d[i - 1] || 0) * .86) + r * .012), 0, 5200, .5);
  padG = A.createGain(); padG.gain.value = 0; const pf = A.createBiquadFilter(); pf.type = 'lowpass'; pf.frequency.value = 520; padG.connect(pf).connect(out);
  for (const [f, g] of [[73.42, .1], [110, .07], [146.83, .05], [174.61, .045], [220.4, .03]]) { const o = A.createOscillator(), G = A.createGain(), v = A.createOscillator(), vg = A.createGain(); o.type = 'triangle'; o.frequency.value = f; G.gain.value = g; v.frequency.value = .05 + Math.random() * .08; vg.gain.value = g * .6; v.connect(vg).connect(G.gain); o.connect(G).connect(padG); o.start(); v.start(); pads.push(o); }
  set(mood, true); song();
}
const to = (p, v, t = 2.4) => { p.cancelScheduledValues(A.currentTime); p.setTargetAtTime(v, A.currentTime, t / 3); };
function set(m, force) { if (m === mood && !force) return; mood = m; if (!A) return; const [w, h, f, p] = MOOD[m] || [.3, .06, 0, .4]; to(windG.gain, w * .5); to(humG.gain, h * .5); to(fireG.gain, f * .6); to(padG.gain, p * .42, 5); }
/* струна: Карплус-Стронг */
function pluck(f, t, g = .2) { const n = Math.round(A.sampleRate / f), len = A.sampleRate * 3.2, b = A.createBuffer(1, len, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; for (let i = n; i < len; i++) d[i] = (d[i - n] + d[i - n + 1 < 0 ? 0 : i - n + 1]) * .4975; const s = A.createBufferSource(), G = A.createGain(), L = A.createBiquadFilter(); L.type = 'lowpass'; L.frequency.value = 2100; G.gain.value = g; s.buffer = b; s.connect(L).connect(G).connect(out); s.start(t); }
/* песня Струны: до пожара она всегда обрывается на одном и том же месте */
const TUNE = [146.8, 220, 261.6, 293.7, 261.6, 220, 174.6, 196, 220, 146.8, 0, 174.6, 220, 261.6, 220, 196, 174.6, 164.8], END = [146.8, 0, 220, 174.6, 146.8, 110, 146.8];
function song() { clearTimeout(tm); tm = setTimeout(() => { if (A && on && !document.hidden && !quiet) { const t = A.currentTime + .1, n = whole ? TUNE.concat(END) : TUNE; let k = 0; for (const f of n) { if (f) pluck(f, t + k, .11); k += .46 + (Math.random() - .5) * .03; } } song(); }, 38000 + Math.random() * 42000); }
let quiet = false;
const burst = (dur, f0, f1, g, q = 1, ty = 'bandpass', at = 0) => { if (!A || !on) return; const s = A.createBufferSource(); s.buffer = noise(dur, (i, r) => r); const f = A.createBiquadFilter(), G = A.createGain(), t = A.currentTime + at; f.type = ty; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); G.gain.setValueAtTime(0, t); G.gain.linearRampToValueAtTime(g, t + dur * .25); G.gain.linearRampToValueAtTime(0, t + dur); s.connect(f).connect(G).connect(out); s.start(t); };
const thump = (f = 58, g = .5, at = 0, d = .28) => { if (!A || !on) return; const o = A.createOscillator(), G = A.createGain(), t = A.currentTime + at; o.frequency.setValueAtTime(f * 1.7, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(G).connect(out); o.start(t); o.stop(t + d + .05); };
const click = (at = 0) => { burst(.035, 2600, 1500, .5, 2, 'bandpass', at); burst(.02, 700, 400, .5, 2, 'bandpass', at + .045); };
/* голоса: старые лежат файлами в audio/, новые пачкой на главу в voice/ */
window.VOX = {}; const packs = {}; let last = null; const HAS = 'beast blind blood dawn debts ferry freq game hike kulik list newbie next reply reverse ring road run senya seventh slums suit talk thursday turbine vault yard zimin'.split(' ');
const pack = id => { if (!HAS.includes(id)) return last = null; if (!packs[id]) packs[id] = new Promise(r => { const s = document.createElement('script'); s.src = 'voice/' + id + '.js'; s.onload = r; s.onerror = () => { packs[id] = null; r(); }; document.head.append(s); }); return last = packs[id]; };
const src = n => { const v = VOX[n]; if (!v) return 'audio/' + n + '.mp3'; if (v.slice(0, 5) === 'blob:') return v; const b = atob(v), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return VOX[n] = URL.createObjectURL(new Blob([u], { type: 'audio/mpeg' })); };
let cur = null; const voice = (n, cb) => { if (cur) { cur.pause(); cur = null; } if (!on) { cb && cb(0); return null; } const a = cur = new Audio(); a.volume = .95; if (VOX[n] || !last) a.src = src(n); if (cb) { a.onended = () => cb(1); a.onerror = () => cb(0); } const go = () => { if (cur !== a) return; const p = a.play(); p && p.catch(() => cb && cur === a && cb(0)); }; if (a.src) go(); else last.then(() => { if (cur === a) { a.src = src(n); go(); } }); if (A) { to(out.gain, .38, .3); const back = () => to(out.gain, on ? .8 : 0, 1.5); a.addEventListener('ended', back); a.addEventListener('pause', back); } return a; };
let hb = 0;
window.SND = { init, set, voice, pack, click, thump, burst,
  page: () => { burst(.34, 900, 3400, .13, .6); burst(.16, 3800, 1700, .07, .8, 'bandpass', .3); },
  clicks: () => { for (let i = 0; i < 5; i++) click(i * .62); },
  heart: v => { clearInterval(hb); if (v) { const b = () => { thump(50, .55); thump(46, .38, .2); }; b(); hb = setInterval(b, 1060); } },
  burn: () => { burst(1.6, 600, 2600, .22, .4); for (let i = 0; i < 16; i++) burst(.03, 3000, 1800, .3, 2, 'bandpass', Math.random() * 1.4); },
  boom: () => { thump(34, .9, 0, 1.8); burst(2.6, 900, 60, .6, .4, 'lowpass'); },
  whole: v => { whole = v; }, quiet: v => { quiet = v; }, stop: () => { if (cur) { cur.pause(); cur = null; } },
  get on() { return on; }, set on(v) { on = v; if (!v && cur) cur.pause(); if (A) to(out.gain, v ? .8 : 0, .5); } };
document.addEventListener('visibilitychange', () => { if (A) document.hidden ? A.suspend() : A.resume(); });
})();
