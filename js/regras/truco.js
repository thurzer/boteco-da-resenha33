// Truco 2x2 ou mano a mano, ate 12, com sinal para o parceiro. Dois jeitos: mineiro (manilhas fixas, mao vale 2, mao de dez) e paulista (vira, mao vale 1, mao de onze).
// No mineiro nao tem vira: g.vira fica em -1, e e isso que diz qual dos dois esta na mesa.
import { val, naipe, embaralha, isBot, robo, nivel, evento } from './comum.js';
export const id = 'truco', lugares = 4;
const ORD = [3, 4, 5, 6, 11, 10, 12, 0, 1, 2]; // 4 5 6 7 Q J K A 2 3
const FIXA = { '4,3': 103, '7,2': 102, '1,1': 101, '7,0': 100 }; // zap, copas, espadilha, sete de ouros
export const manilha = (vira) => ORD[(ORD.indexOf(val(vira)) + 1) % 10];
export const forca = (c, vira) => (c < 0 ? -1 : vira < 0 ? FIXA[(val(c) + 1) + ',' + naipe(c)] ?? ORD.indexOf(val(c)) : val(c) === manilha(vira) ? 100 + naipe(c) : ORD.indexOf(val(c)));
const SOBE = [{ 1: 3, 3: 6, 6: 9, 9: 12 }, { 2: 4, 4: 6, 6: 10, 10: 12 }]; export const mineiro = (g) => g.vira < 0, prox = (g, v) => SOBE[mineiro(g) ? 1 : 0][v], limite = (g) => (mineiro(g) ? 10 : 11), NOME = { 3: 'TRUCO', 4: 'TRUCO', 6: 'SEIS', 9: 'NOVE', 10: 'DEZ', 12: 'DOZE' };
export const equipe = (i) => i % 2;
// sinais da mesa, pela forca da manilha: ouros mostra a lingua, espadas enche a bochecha, copas sobe a sobrancelha, zap pisca
export const SINAL = ['Ouros', 'Espadilha', 'Copas', 'Zap'], temSinal = (h, vira) => h.filter((c) => forca(c, vira) >= 100).map((c) => forca(c, vira) - 100).sort((a, b) => b - a);
export function comeca(S, C, modo) {
  let ord = S.seats.map((s, i) => (s ? i : -1)).filter((i) => i >= 0);
  const m = String(modo || ''); if (m.startsWith('x1')) ord = ord.slice(0, 2); else ord = [0, 1, 2, 3];
  S.g = { ord, pts: [0, 0], d: (C.rnd() * ord.length) | 0, vira: m.endsWith('p') ? 0 : -1 }; mao(S, C);
}
function mao(S, C) {
  const g = S.g, n = g.ord.length; g.d = (g.d + 1) % n; const b = embaralha(Array.from({ length: 52 }, (_, i) => i).filter((c) => ORD.includes(val(c))), C.rnd);
  g.h = g.ord.map((_, i) => b.slice(i * 3, i * 3 + 3)); const mi = mineiro(g), lim = limite(g); g.vira = mi ? -1 : b[12]; g.tk = []; g.w = []; g.v = mi ? 2 : 1; g.rt = -1; g.ask = null; g.turn = g.lead = (g.d + 1) % n; g.ph = 'play'; g.res = null; g.hist = []; g.sn = {}; g.fe = 0; g.sb = g.ord.map(() => C.now + 2600 + C.rnd() * 5200);
  g.nb = (g.nb || 0) + 1; g.bt = C.now + 1600; evento(S, 'deal');
  const o = g.pts.map((p) => p === lim); if (o[0] !== o[1]) { g.ph = 'onze'; g.ot = o[0] ? 0 : 1; g.v = mi ? 4 : 3; } else if (o[0]) { g.fe = 1; evento(S, 'ferro'); }
}
export const podeTrucar = (g, i) => g.ph === 'play' && g.v < 12 && g.rt !== equipe(i) && !g.pts.includes(limite(g));
function fimMao(S, C, t, pts) { const g = S.g; g.ph = 'end'; g.res = t; g.ask = null; if (t >= 0) { g.pts[t] = Math.min(12, g.pts[t] + pts); evento(S, 'mao', t, pts); } else evento(S, 'mao', -1, 0); g.t = C.now + 3600; if (g.pts[t] >= 12) { g.ph = 'over'; g.t = C.now + 9000; evento(S, 'fim', t); } }
export function vencedor(w) { if (!w.length) return null; if (w[0] === -1) { if (w.length > 1 && w[1] !== -1) return w[1]; if (w.length > 2) return w[2]; return null; } if (w.length > 1 && (w[1] === w[0] || w[1] === -1)) return w[0]; if (w.length > 2) return w[2] === -1 ? w[0] : w[2]; return null; }
export function acao(S, C, seat, a, d) {
  const g = S.g; if (!g) return false; const i = g.ord.indexOf(seat); if (i < 0) return false; const t = equipe(i);
  if (a === 'joga' && g.ph === 'play' && g.turn === i) {
    const k = g.h[i].indexOf(d.c); if (k < 0) return false; const cob = d.x && g.w.length > 0 ? 1 : 0; g.h[i].splice(k, 1); g.tk.push([i, d.c, cob]); evento(S, 'carta', seat, d.c, cob);
    if (g.tk.length < g.ord.length) { g.turn = (g.turn + 1) % g.ord.length; g.bt = C.now + 900 + C.rnd() * 1300; return true; }
    const f = g.tk.map(([, c, x]) => (x ? -1 : forca(c, g.vira))), m = Math.max(...f), top = g.tk.filter((_, k2) => f[k2] === m), eq = new Set(top.map((x) => equipe(x[0]))); const w = eq.size > 1 ? -1 : [...eq][0];
    g.w.push(w); g.lead = top[0][0]; g.ph = 'trk'; g.t = C.now + 1700; evento(S, 'vaza', w, g.ord[top[0][0]]); return true;
  }
  if (a === 'truco' && ((g.ph === 'play' && g.turn === i && podeTrucar(g, i)))) { g.ask = { by: i, t, v: prox(g, g.v) }; g.ph = 'ask'; g.bt = C.now + 1500 + C.rnd() * 1500; evento(S, 'grito', seat, NOME[prox(g, g.v)]); return true; }
  if (g.ph === 'ask' && t !== g.ask.t) {
    if (a === 'aceita') { g.v = g.ask.v; g.rt = g.ask.t; g.ask = null; g.ph = 'play'; g.bt = C.now + 1200; evento(S, 'fala', seat, 'CAI!'); return true; }
    if (a === 'corre') { evento(S, 'fala', seat, 'Corri...'); fimMao(S, C, g.ask.t, g.v); return true; }
    if (a === 'truco' && g.ask.v < 12) { g.v = g.ask.v; g.rt = g.ask.t; g.ask = { by: i, t, v: prox(g, g.v) }; g.bt = C.now + 1500 + C.rnd() * 1500; evento(S, 'grito', seat, NOME[g.ask.v]); return true; }
  }
  if (a === 'sinal' && g.ord.length === 4 && !g.fe && ['play', 'ask', 'onze'].includes(g.ph)) { const s = d.s | 0; if (s < 0 || s > 3 || g.sn[i]?.includes(s) || g.h[i].length < 1) return false; (g.sn[i] ||= []).push(s); evento(S, 'sinal', seat, s); return true; }
  if (g.ph === 'onze' && t === g.ot) { if (a === 'aceita') { g.ph = 'play'; g.bt = C.now + 1200; evento(S, 'fala', seat, 'Vamo jogar!'); return true; } if (a === 'corre') { evento(S, 'fala', seat, 'Essa não dá...'); fimMao(S, C, 1 - t, mineiro(g) ? 2 : 1); return true; } }
  return false;
}
const nota = (h, vira, jog = []) => { const f = h.map((c) => forca(c, vira)).sort((a, b) => b - a); const s = (x) => (x === undefined ? 0 : x >= 100 ? .74 + (x - 100) * .085 : x >= 9 ? .55 : x >= 8 ? .42 : x >= 7 ? .3 : .06); return s(f[0]) * .62 + s(f[1]) * .38 + (f.length > 2 ? s(f[2]) * .08 : 0); };
// o que o parceiro avisou e ainda nao jogou
function doPar(g, i) { if (g.ord.length < 4) return 0; const p = (i + 2) % 4, L = g.sn[p]; if (!L?.length) return 0; const foi = [...g.hist.flat(), ...g.tk].filter(([k]) => k === p).map(([, c]) => forca(c, g.vira) - 100), m = Math.max(-1, ...L.filter((s) => !foi.includes(s))); return m < 0 ? 0 : .12 + m * .055; }
function bot(S, C, i) {
  const g = S.g, seat = g.ord[i], h = g.h[i], t = equipe(i), r = C.rnd(), nv = nivel(S); if (g.fe && g.ph === 'play') return acao(S, C, seat, 'joga', { c: h[(r * h.length) | 0] }); const ganhou = g.w[0] === t ? .28 : g.w[0] === -1 ? .06 : g.w.length ? -.12 : 0; const n = nota(h, g.vira) + ganhou + doPar(g, i) + (nv === 0 ? (C.rnd() - .5) * .3 : 0);
  if (g.ph === 'onze') return acao(S, C, seat, n > .3 || r < .15 ? 'aceita' : 'corre');
  if (g.ph === 'ask') { const k = n + (r - .5) * (nv === 2 ? .12 : .22); if (k > .74 && g.ask.v < 12 && C.rnd() < .55) return acao(S, C, seat, 'truco'); return acao(S, C, seat, k > .40 + (g.ask.v - 3) * .016 ? 'aceita' : 'corre'); }
  if (podeTrucar(g, i) && (n > .66 ? r < .5 : n > .5 ? r < .16 : r < (nv === 2 && g.w[0] !== 1 - t ? .08 : .045))) return acao(S, C, seat, 'truco');
  const mesa = g.tk.map(([k, c, x]) => [k, x ? -1 : forca(c, g.vira)]), m = Math.max(-2, ...mesa.map((x) => x[1])), dono = mesa.find((x) => x[1] === m); const s = [...h].sort((a, b) => forca(a, g.vira) - forca(b, g.vira));
  let c; if (!mesa.length) c = g.w.length ? s[s.length - 1] : s[s.length > 2 ? 1 + ((r * 2) | 0) : s.length - 1]; else if (equipe(dono[0]) === t && (m >= 8 || mesa.length === g.ord.length - 1 || (nv === 2 && m >= 7 && g.w.length))) c = s[0]; else c = s.find((x) => forca(x, g.vira) > m) ?? (g.w.length === 1 && g.w[0] === t ? s.find((x) => forca(x, g.vira) === m) : undefined) ?? s[0];
  return acao(S, C, seat, 'joga', { c });
}
export function tique(S, C) {
  const g = S.g; if (!g) return false;
  if (g.ph === 'trk' && C.now > g.t) { const v = vencedor(g.w); g.hist.push(g.tk); g.tk = []; if (v !== null || g.w.length === 3) { fimMao(S, C, v ?? -1, g.v); return true; } g.turn = g.lead; g.ph = 'play'; g.bt = C.now + 700; return true; }
  if (g.ph === 'end' && C.now > g.t) { mao(S, C); return true; } if (g.ph === 'over' && C.now > g.t) { S.g = null; return true; }
  /* robo avisa o parceiro quando tem manilha */ if (g.ord.length === 4 && !g.fe && (g.ph === 'play' || g.ph === 'onze')) for (let i = 0; i < 4; i++) if (isBot(S.seats[g.ord[i]]) && g.sb?.[i] && C.now > g.sb[i]) { g.sb[i] = 0; const L = temSinal(g.h[i], g.vira); if (L.length && acao(S, C, g.ord[i], 'sinal', { s: L[0] })) return true; }
  if (C.now > (g.bt || 0)) {
    if (g.ph === 'play' && robo(S, g.ord[g.turn])) return bot(S, C, g.turn);
    if (g.ph === 'ask' || g.ph === 'onze') { const tm = g.ph === 'ask' ? 1 - g.ask.t : g.ot, q = g.ord.map((_, i) => i).filter((i) => equipe(i) === tm); if (q.every((i) => isBot(S.seats[g.ord[i]])) || C.now - (g.bt || 0) > 45000) return bot(S, C, q[(C.rnd() * q.length) | 0]); }
  }
  return false;
}
