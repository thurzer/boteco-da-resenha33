// 21 (blackjack): crupie para no 17, 21 natural paga 3:2, da para dobrar, dividir par e fazer seguro contra as da banca.
import { val, embaralha, baralho, evento, isBot } from './comum.js';
export const id = 'bj', lugares = 5;
export function soma(h) { let s = 0, a = 0; for (const c of h) { const v = val(c); if (v === 0) { a++; s += 11; } else s += Math.min(10, v + 1); } while (s > 21 && a) { s -= 10; a--; } return { s, mole: a > 0 }; }
export const natural = (h) => h.length === 2 && soma(h).s === 21;
const novo = () => ({ ph: 'bet', b: [0, 0, 0, 0, 0], h: [[], [], [], [], []], st: ['', '', '', '', ''], m2: [0, 0, 0, 0, 0], sg: [0, 0, 0, 0, 0], dl: [], turn: -1, t: 0, res: null });
// quanto a pessoa ja pos na mesa nesta rodada (as duas maos e o seguro)
export const posto = (g, i) => g.b[i] + (g.m2?.[i]?.b || 0) + (g.sg?.[i] || 0);
const peso = (c) => Math.min(10, val(c) + 1); export const podeDividir = (g, i) => g.h[i].length === 2 && !g.m2?.[i] && peso(g.h[i][0]) === peso(g.h[i][1]), podeSeguro = (g, i) => val(g.dl[0]) === 0 && g.h[i].length === 2 && !g.sg?.[i] && !g.m2?.[i];
export function comeca(S) { S.g = novo(); S.g.r = 1; }
const compra = (g, C) => { if (!g.sh || g.sh.length < 60) g.sh = embaralha(baralho(3), C.rnd); return g.sh.pop(); };
function proximo(S, C) { const g = S.g, i2 = g.turn, m = i2 >= 0 && g.m2[i2]; if (m && !m.jo) { /* dividiu: agora a segunda mao */ g.m2[i2] = { h: g.h[i2], b: g.b[i2], st: g.st[i2], jo: 1 }; g.h[i2] = m.h; g.b[i2] = m.b; g.st[i2] = ''; g.t = C.now + 25000; g.bt = C.now + 1300; if (soma(m.h).s < 21) return; g.st[i2] = 'parou'; } for (let i = g.turn + 1; i < 5; i++) if (g.b[i] && !g.st[i]) { g.turn = i; g.t = C.now + 25000; g.bt = C.now + 1100; return; } g.turn = -1; g.ph = 'dealer'; g.t = C.now + 900; }
export function acao(S, C, seat, a, d) {
  const g = S.g; if (!g) return false;
  if (a === 'aposta' && g.ph === 'bet' && d.v > 0 && d.v <= 5000) { if (!g.b[seat]) evento(S, 'ficha', seat); g.b[seat] = d.v | 0; const hum = S.seats.filter((s) => s && !isBot(s)).length, ap = S.seats.filter((s, i) => s && !isBot(s) && g.b[i]).length; g.t = ap >= hum ? C.now + 1800 : g.t || C.now + 11000; return true; }
  if (g.ph === 'play' && g.turn === seat) {
    const h = g.h[seat];
    if (a === 'carta' || (a === 'dobra' && h.length === 2)) { if (a === 'dobra') { g.b[seat] *= 2; evento(S, 'ficha', seat); } h.push(compra(g, C)); evento(S, 'carta', seat); const s = soma(h).s; if (s > 21) { g.st[seat] = 'estourou'; evento(S, 'estourou', seat); proximo(S, C); } else if (s === 21 || a === 'dobra') { g.st[seat] = 'parou'; proximo(S, C); } else { g.t = C.now + 25000; g.bt = C.now + 1100; } return true; }
    if (a === 'divide' && podeDividir(g, seat)) { g.m2[seat] = { h: [h.pop(), compra(g, C)], b: g.b[seat], st: '', jo: 0 }; h.push(compra(g, C)); evento(S, 'ficha', seat); evento(S, 'divide', seat); g.t = C.now + 25000; g.bt = C.now + 1400; if (soma(h).s === 21) { g.st[seat] = 'parou'; proximo(S, C); } return true; }
    if (a === 'seguro' && podeSeguro(g, seat)) { g.sg[seat] = Math.max(1, g.b[seat] >> 1); evento(S, 'ficha', seat); g.t = C.now + 25000; return true; }
    if (a === 'para') { g.st[seat] = 'parou'; proximo(S, C); return true; }
  }
  return false;
}
export function tique(S, C) {
  const g = S.g; if (!g) return false;
  if (g.ph === 'bet') { let m = false; S.seats.forEach((s, i) => { if (isBot(s) && !g.b[i] && g.t) { g.b[i] = [20, 50, 100][(C.rnd() * 3) | 0]; m = true; } if (!s && g.b[i]) { g.b[i] = 0; m = true; } });
    if (g.t && C.now > g.t) { if (!g.b.some(Boolean)) { g.t = 0; return true; } g.ph = 'play'; for (let k = 0; k < 2; k++) { g.b.forEach((b, i) => b && g.h[i].push(compra(g, C))); g.dl.push(compra(g, C)); } g.b.forEach((b, i) => { if (b && natural(g.h[i])) g.st[i] = '21!'; }); evento(S, 'deal'); g.turn = -1; proximo(S, C); if (g.turn >= 0) g.bt = C.now + 2600; else g.t = C.now + 2600; return true; } return m; }
  if (g.ph === 'play') { const s = S.seats[g.turn]; if (!s || C.now > g.t) { g.st[g.turn] = 'parou'; proximo(S, C); return true; } if (isBot(s) && C.now > g.bt) { const { s: v } = soma(g.h[g.turn]), up = Math.min(10, val(g.dl[0]) + 1), p0 = peso(g.h[g.turn][0]); if (podeDividir(g, g.turn) && (p0 === 1 || p0 === 8 || (p0 === 9 && up < 7))) return acao(S, C, g.turn, 'divide', {}); if (g.h[g.turn].length === 2 && (v === 11 || (v === 10 && up < 10 && up > 1))) return acao(S, C, g.turn, 'dobra', {}); return acao(S, C, g.turn, v < 12 || (v < 17 && (up >= 7 || up === 1)) ? 'carta' : 'para'); } return false; }
  if (g.ph === 'dealer' && C.now > g.t) {
    const vivos = g.b.some((b, i) => b && ((g.st[i] !== 'estourou' && g.st[i] !== '21!') || (g.m2[i] && g.m2[i].st !== 'estourou'))); g.vira = 1; const { s } = soma(g.dl);
    if (vivos && s < 17) { g.dl.push(compra(g, C)); evento(S, 'carta', -1); g.t = C.now + 900; return true; }
    const nd = natural(g.dl), mao = (b, h, st) => { const v = soma(h).s; if (st === '21!') return nd ? b : (b * 2.5) | 0; if (v > 21 || nd) return 0; return s > 21 || v > s ? b * 2 : v === s ? b : 0; }; g.res = g.b.map((b, i) => (!b ? null : mao(b, g.h[i], g.st[i]) + (g.m2[i] ? mao(g.m2[i].b, g.m2[i].h, g.m2[i].st) : 0) + (nd ? g.sg[i] * 3 : 0))); g.ph = 'pay'; g.t = C.now + 5200; evento(S, 'paga'); return true;
  }
  if (g.ph === 'pay' && C.now > g.t) { const r = g.r + 1, sh = g.sh; S.g = novo(); S.g.r = r; S.g.sh = sh; return true; }
  return false;
}
