// Texas Hold'em: blinds sobem a cada 6 maos, potes paralelos, mostrar o blefe e bots.
import { val, naipe, embaralha, baralho, evento, isBot, nivel } from './comum.js';
export const id = 'poker', lugares = 6, ENTRADA = 1000; export const cegas = (r) => { const k = [1, 2, 3, 5, 10][Math.min(4, ((r - 1) / 6) | 0)]; return [10 * k, 20 * k]; };
const NOMES = ['carta alta', 'par', 'dois pares', 'trinca', 'sequência', 'flush', 'full house', 'quadra', 'straight flush'];
export function avalia(cs) {
  const cnt = Array(15).fill(0), su = [[], [], [], []]; for (const c of cs) { const v = val(c) === 0 ? 14 : val(c) + 1; cnt[v]++; su[naipe(c)].push(v); }
  const seq = (has) => { for (let h = 14; h >= 5; h--) { let ok = true; for (let k = 0; k < 5; k++) { const v = h - k === 1 ? 14 : h - k; if (!has(v)) { ok = false; break; } } if (ok) return h; } return 0; };
  const pk = (cat, a) => { let s = cat; for (let i = 0; i < 5; i++) s = s * 15 + (a[i] || 0); return { s, n: NOMES[cat] }; };
  const fl = su.find((x) => x.length >= 5); if (fl) { const h = seq((v) => fl.includes(v)); if (h) return pk(8, [h]); }
  const by = []; for (let v = 14; v >= 2; v--) if (cnt[v]) by.push([cnt[v], v]); by.sort((a, b) => b[0] - a[0] || b[1] - a[1]); const K = (ex, n) => by.map((x) => x[1]).filter((v) => !ex.includes(v)).sort((a, b) => b - a).slice(0, n);
  if (by[0][0] === 4) return pk(7, [by[0][1], ...K([by[0][1]], 1)]); if (by[0][0] === 3 && by[1]?.[0] >= 2) return pk(6, [by[0][1], by[1][1]]); if (fl) return pk(5, fl.sort((a, b) => b - a).slice(0, 5));
  const st = seq((v) => cnt[v] > 0); if (st) return pk(4, [st]); if (by[0][0] === 3) return pk(3, [by[0][1], ...K([by[0][1]], 2)]); if (by[0][0] === 2 && by[1]?.[0] === 2) return pk(2, [by[0][1], by[1][1], ...K([by[0][1], by[1][1]], 1)]);
  if (by[0][0] === 2) return pk(1, [by[0][1], ...K([by[0][1]], 3)]); return pk(0, K([], 5));
}
// as cinco cartas que valeram
export function melhores(cs) { let m = null, ms = -1; const n = cs.length; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const q = cs.filter((_, i) => i !== a && i !== b), s = avalia(q).s; if (s > ms) { ms = s; m = q; } } return m; }
export function comeca(S, C) { S.g = { st: S.seats.map((s) => (s ? ENTRADA : 0)), btn: (C.rnd() * 6) | 0, ph: 'wait' }; nova(S, C); }
const prox = (S, i, f) => { for (let k = 1; k <= 6; k++) { const j = (i + k) % 6; if (f(j)) return j; } return -1; };
const poe = (g, i, v) => { v = Math.min(v, g.st[i]); g.st[i] -= v; g.bet[i] += v; g.tot[i] += v; return v; };
function nova(S, C) {
  const g = S.g; S.seats.forEach((s, i) => { if (isBot(s) && g.st[i] < cegas((g.r || 0) + 1)[1] * 2) g.st[i] = ENTRADA; if (!s) g.st[i] = 0; else if (g.st[i] === undefined || g.st[i] === null) g.st[i] = ENTRADA; });
  const on = (i) => S.seats[i] && g.st[i] > 0; if (S.seats.filter((_, i) => on(i)).length < 2) { g.ph = 'wait'; g.t = C.now + 1500; return; }
  Object.assign(g, { ph: 'pre', in: S.seats.map((_, i) => (on(i) ? 1 : 0)), bet: Array(6).fill(0), tot: Array(6).fill(0), ac: Array(6).fill(0), bd: [], win: null, mostra: 0, r: (g.r || 0) + 1, say: Array(6).fill(''), m5: null, mb: 0 }); const [SB, BB] = g.bl = cegas(g.r); if (g.r > 1 && cegas(g.r - 1)[1] !== BB) evento(S, 'cegas', SB, BB); g.btn = prox(S, g.btn, (i) => g.in[i]);
  const d = embaralha(baralho(), C.rnd); g.h = S.seats.map((_, i) => (g.in[i] ? [d.pop(), d.pop()] : [])); g.dk = d.slice(0, 5); const n = g.in.filter(Boolean).length; const sb = n === 2 ? g.btn : prox(S, g.btn, (i) => g.in[i]), bb = prox(S, sb, (i) => g.in[i]); poe(g, sb, SB); poe(g, bb, BB); g.cur = BB; g.mr = BB; g.turn = prox(S, bb, (i) => g.in[i] && g.st[i] > 0); g.t = C.now + 30000; g.bt = C.now + 2200; evento(S, 'deal');
}
const ativos = (g) => g.in.reduce((a, v, i) => (v ? [...a, i] : a), []);
function avanca(S, C) {
  const g = S.g, v = ativos(g); if (v.length === 1) return paga(S, C, true); const pend = v.filter((i) => g.st[i] > 0 && (!g.ac[i] || g.bet[i] < g.cur));
  if (pend.length && !(pend.length === 1 && v.filter((i) => g.st[i] > 0).length === 1 && g.bet[pend[0]] >= g.cur)) { g.turn = prox(S, g.turn, (i) => pend.includes(i)); g.t = C.now + 30000; g.bt = C.now + 900 + C.rnd() * 1500; return; }
  g.bet.fill(0); g.ac.fill(0); g.say.fill(''); g.cur = 0; g.mr = g.bl[1]; const i = ['pre', 'flop', 'turn', 'river'].indexOf(g.ph); if (i === 3) return paga(S, C, false);
  g.ph = ['flop', 'turn', 'river'][i]; g.bd = g.dk.slice(0, [3, 4, 5][i]); evento(S, 'bordo', g.bd.length); const pode = v.filter((k) => g.st[k] > 0); if (pode.length < 2) { g.turn = -1; g.mostra = 1; g.t = C.now + 1700; return; }
  g.turn = prox(S, g.btn, (k) => pode.includes(k)); g.t = C.now + 30000; g.bt = C.now + 1500;
}
export const pote = (g) => (g.tot || []).reduce((a, b) => a + b, 0);
function paga(S, C, wo) {
  const g = S.g, v = ativos(g), win = {}; g.turn = -1;
  if (wo) { win[v[0]] = pote(g); g.wn = ''; } else {
    g.mostra = 1; const sc = {}; v.forEach((i) => { sc[i] = avalia([...g.h[i], ...g.bd]); }); const niv = [...new Set(g.tot.filter((x) => x > 0))].sort((a, b) => a - b); let ant = 0, carry = 0;
    for (const n of niv) { let p = carry; carry = 0; g.tot.forEach((t) => { p += Math.max(0, Math.min(t, n) - ant); }); const e = v.filter((i) => g.tot[i] >= n); if (!e.length) { carry = p; ant = n; continue; } const m = Math.max(...e.map((i) => sc[i].s)), w = e.filter((i) => sc[i].s === m); w.forEach((i, k) => { win[i] = (win[i] || 0) + Math.floor(p / w.length) + (k < p % w.length ? 1 : 0); }); ant = n; }
    if (carry) { const k = Object.keys(win)[0]; win[k] += carry; } const b = Object.keys(win).sort((a, c) => sc[c].s - sc[a].s)[0]; g.wn = sc[b].n; g.m5 = melhores([...g.h[b], ...g.bd]); g.nm = Object.fromEntries(v.map((i) => [i, sc[i].n]));
  }
  for (const [i, x] of Object.entries(win)) g.st[i] += x; g.win = win; g.ph = 'show'; g.t = C.now + (wo ? 3200 : 7000); evento(S, 'ganha', +Object.keys(win)[0], Object.values(win)[0]);
}
export function acao(S, C, seat, a, d) {
  const g = S.g; if (!g) return false; if (a === 'recompra' && g.st[seat] <= 0 && !g.in?.[seat]) { g.st[seat] = ENTRADA; return true; }
  if (a === 'mostra' && g.ph === 'show' && !g.mostra && g.win?.[seat] && !g.mb) { g.mb = 1; g.t = Math.max(g.t, C.now + 2600); evento(S, 'blefe', seat, avalia([...g.h[seat], ...g.bd]).n); return true; }
  if (g.turn !== seat || !['pre', 'flop', 'turn', 'river'].includes(g.ph)) return false; const falta = g.cur - g.bet[seat];
  if (a === 'desiste') { g.in[seat] = 0; g.say[seat] = 'desistiu'; evento(S, 'fold', seat); } else if (a === 'paga') { poe(g, seat, falta); g.say[seat] = falta ? (g.st[seat] ? 'pagou' : 'all-in') : 'mesa'; evento(S, falta ? 'ficha' : 'mesa', seat); }
  else if (a === 'aumenta') { const alvo = Math.max(g.cur + g.mr, d.v | 0), antes = g.cur; poe(g, seat, alvo - g.bet[seat]); if (g.bet[seat] > g.cur) { g.mr = Math.max(g.mr, g.bet[seat] - antes); g.cur = g.bet[seat]; g.ac.fill(0); } g.say[seat] = g.st[seat] ? (antes ? 'aumentou p/ ' : 'apostou ') + g.bet[seat] : 'ALL-IN!'; evento(S, g.st[seat] ? 'aumenta' : 'allin', seat, g.bet[seat]); } else return false;
  g.ac[seat] = 1; avanca(S, C); return true;
}
function bot(S, C, i) {
  const g = S.g, r = C.rnd(); const op = ativos(g).length - 1; let win = 0; const N = 70, known = new Set([...g.h[i], ...g.bd]), rest = baralho().filter((c) => !known.has(c));
  for (let k = 0; k < N; k++) { const d = embaralha([...rest], C.rnd), b = [...g.bd]; while (b.length < 5) b.push(d.pop()); const me = avalia([...g.h[i], ...b]).s; let ok = 1; for (let o = 0; o < op; o++) { const x = avalia([d.pop(), d.pop(), ...b]).s; if (x > me) { ok = 0; break; } if (x === me) ok = .5; } win += ok; }
  const eq = win / N, falta = g.cur - g.bet[i], P = pote(g), odds = falta / (P + falta || 1), blefe = r < .07; const forte = eq > 1 / (op + 1) * 1.55;
  if ((forte && r < .6) || (blefe && falta < g.st[i] * .2)) return acao(S, C, i, 'aumenta', { v: g.cur + Math.max(g.mr, Math.round((P * (.35 + C.rnd() * .5)) / 10) * 10) }); if (!falta) return acao(S, C, i, 'paga'); const nv = nivel(S); return acao(S, C, i, eq > odds * [.95, 1.12, 1.22][nv] + (falta > g.st[i] * .3 ? .09 : 0) + op * [0, .02, .025][nv] || (falta <= g.bl[1] && r < [.6, .34, .2][nv]) ? 'paga' : 'desiste');
}
export function tique(S, C) {
  const g = S.g; if (!g) return false; if (g.ph === 'wait') { if (C.now > (g.t || 0)) { nova(S, C); g.t ||= C.now + 1500; return true; } return false; }
  if (g.ph === 'show') { if (C.now > g.t) { nova(S, C); return true; } return false; }
  S.seats.forEach((s, i) => { if (!s && g.in[i]) { g.in[i] = 0; if (g.turn === i || ativos(g).length === 1) avanca(S, C); } }); if (g.ph === 'show') return true;
  if (g.turn === -1) { if (C.now > g.t) { avanca(S, C); return true; } return false; }
  if (isBot(S.seats[g.turn])) { if (C.now > g.bt) return bot(S, C, g.turn); } else if (C.now > g.t) return acao(S, C, g.turn, g.cur > g.bet[g.turn] ? 'desiste' : 'paga'); return false;
}
