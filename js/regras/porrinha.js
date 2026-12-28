// Porrinha: cada um esconde de 0 a 3 palitos na mao e chuta o total da mesa. Acertou, larga um palito. Quem ficar sem nenhum primeiro ganha.
import { isBot, evento } from './comum.js';
export const id = 'porrinha', lugares = 4, PAL = 3, teto = (g) => g.n.reduce((a, b) => a + b, 0), ESP = 26000, ABRE = 750; // as maos abrem uma de cada vez
export const cabe = (g, i, v) => v >= 0 && v <= teto(g) && !g.p.includes(v);
function rodada(S, C) { const g = S.g; g.nb++; g.h = g.ord.map(() => null); g.p = g.ord.map(() => null); g.bl = g.ord.map(() => null); g.ph = 'esconde'; g.res = null; g.turn = g.pri; g.t = C.now; g.bt = g.ord.map(() => C.now + 1100 + C.rnd() * 1900); evento(S, 'mao', g.nb); }
export function comeca(S, C) { const ord = S.seats.map((s, i) => (s ? i : -1)).filter((i) => i >= 0); if (ord.length < 2) return; S.g = { ord, n: ord.map(() => PAL), nb: 0, pri: (C.rnd() * ord.length) | 0 }; rodada(S, C); }
function abre(S, C) { const g = S.g, tot = g.h.reduce((a, b) => a + b, 0), q = g.p.indexOf(tot); g.ph = 'mostra'; g.res = { tot, q }; g.ta = C.now; g.t = C.now + 5200 + g.ord.length * ABRE; if (q >= 0) { g.n[q]--; g.pri = q; } else g.pri = (g.pri + 1) % g.ord.length; evento(S, 'abre', tot, q < 0 ? -1 : g.ord[q]); if (q >= 0 && g.n[q] === 0) { g.ph = 'over'; g.t = C.now + 9000 + g.ord.length * ABRE; evento(S, 'fim', g.ord[q]); } }
export function acao(S, C, seat, a, d) {
  const g = S.g, i = g ? g.ord.indexOf(seat) : -1, v = d.n; if (i < 0 || !Number.isInteger(v)) return false;
  if (a === 'esconde' && g.ph === 'esconde' && g.h[i] === null && v >= 0 && v <= g.n[i]) { g.h[i] = v; evento(S, 'fechou', seat); if (g.h.every((x) => x !== null)) { g.ph = 'palpite'; g.turn = g.pri; g.t = C.now; g.vb = C.now + 1500 + C.rnd() * 1400; evento(S, 'palpites'); } return true; }
  /* blefe: canta que ta cheio ou de lona; os outros acreditam se quiserem */ if (a === 'blefe' && g.h[i] !== null && ['esconde', 'palpite'].includes(g.ph) && g.bl[i] === null && (v === 0 || v === 3)) { g.bl[i] = v; evento(S, 'blefe', seat, v); return true; }
  if (a === 'chuta' && g.ph === 'palpite' && g.turn === i && cabe(g, i, v)) { g.p[i] = v; evento(S, 'chute', seat, v); if (g.p.every((x) => x !== null)) { g.ph = 'suspense'; g.t = C.now + 1500; } else { g.turn = (g.turn + 1) % g.ord.length; g.t = C.now; g.vb = C.now + 1500 + C.rnd() * 1700; } return true; }
  return false;
}
// o bot sabe o que tem na mao, supoe metade dos palitos dos outros e desconfia dos chutes ja dados
function chute(g, i, C) { const o = teto(g) - g.n[i], ch = g.p.filter((x) => x !== null), md = ch.length ? ch.reduce((a, b) => a + b, 0) / ch.length : null, al = g.h[i] + o * .5 * .7 + (md === null ? o * .5 * .3 : Math.max(0, md - g.h[i]) * .3) + g.bl.reduce((s, b, j) => s + (j === i || b === null ? 0 : (b ? .55 : -.55)), 0) + (C.rnd() - .5) * 1.7; let b = -1, m = 99; for (let v = g.h[i]; v <= g.h[i] + o; v++) if (!g.p.includes(v) && Math.abs(v - al) < m) { m = Math.abs(v - al); b = v; } if (b < 0) for (let v = 0; v <= teto(g); v++) if (!g.p.includes(v)) { b = v; break; } return b; }
export function tique(S, C) {
  const g = S.g; if (!g) return false; const n = C.now, bot = (i) => { const s = S.seats[g.ord[i]]; return !s || isBot(s) || n - g.t > ESP; }; if (g.ph === 'over') { if (n > g.t) { S.g = null; return true; } return false; } if (g.ph === 'mostra') { if (n > g.t) { rodada(S, C); return true; } return false; } if (g.ph === 'suspense') { if (n > g.t) { abre(S, C); return true; } return false; }
  if (g.ph === 'esconde') { for (let i = 0; i < g.ord.length; i++) if (g.h[i] === null && bot(i) && n > g.bt[i]) { const r = acao(S, C, g.ord[i], 'esconde', { n: Math.min(g.n[i], (C.rnd() * (g.n[i] + 1)) | 0) }); if (C.rnd() < .22) { const real = g.h[i] >= g.n[i] / 2 ? 3 : 0; acao(S, C, g.ord[i], 'blefe', { n: C.rnd() < .5 ? real : 3 - real }); } return r; } return false; }
  if (g.ph === 'palpite' && bot(g.turn) && n > g.vb) return acao(S, C, g.ord[g.turn], 'chuta', { n: chute(g, g.turn, C) }); return false;
}
