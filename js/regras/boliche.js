// Boliche: ate 4 por pista, partida curta (5) ou completa (10 quadros).
import { carrega, Pista, PESO } from './fisica-boliche.js'; import { robo, nivel, evento } from './comum.js';
export const id = 'bowl', lugares = 4;
export const bits = (m) => { let n = 0; for (; m; m &= m - 1) n++; return n; };
// fr: lista de quadros [[..],[..]]; devolve acumulado por quadro (null se falta bola)
export function placar(fr, N) { const all = []; const ini = []; fr.forEach((f) => { ini.push(all.length); all.push(...f); }); let s = 0; const out = []; for (let i = 0; i < N; i++) { const f = fr[i]; if (!f || !f.length) { out.push(null); continue; } if (i === N - 1) { const fim = f.length === 3 || (f.length === 2 && f[0] + f[1] < 10); s += f.reduce((a, b) => a + b, 0); out.push(fim ? s : null); continue; } const k = ini[i], st = f[0] === 10, sp = !st && f[0] + (f[1] || 0) === 10; if (!st && f.length < 2) { out.push(null); continue; } const need = st || sp ? 3 : 2, r = all.slice(k, k + need); if (r.length < need) { out.push(null); for (let j = i + 1; j < N; j++) out.push(null); break; } s += r.reduce((a, b) => a + b, 0); out.push(s); } return out; }
export const parcial = (fr) => fr.flat().reduce((a, b) => a + b, 0);
export const pontos = (fr, N) => placar(fr, N).reduce((a, b) => (b === null ? a : Math.max(a, b)), 0);
export function comeca(S, C, modo) { const ord = S.seats.map((s, i) => (s ? i : -1)).filter((i) => i >= 0); S.g = { ord, N: modo === '10' ? 10 : 5, fr: ord.map(() => [[]]), q: 0, turn: 0, pm: 1023, n: 0, ph: 'mira', bt: C.now + 2500, msg: '' }; evento(S, 'comeca'); carrega(); }
export function acao(S, C, seat, a, d) {
  const g = S.g; if (!g || a !== 'joga' || g.ph !== 'mira' || g.ord[g.turn] !== seat) return false; const cl = (v, m) => Math.max(-m, Math.min(m, +v || 0)); const w = d.w === 0 || d.w === 2 ? d.w : 1; g.sh = { w, z: +cl(d.z, .42).toFixed(4), a: +cl(d.a, .09).toFixed(5), v: +Math.max(4, Math.min(10.6, (+d.v || 7) * PESO[w].v)).toFixed(3), e: +cl(d.e, 1).toFixed(3) }; g.ph = 'rola'; g.n++; g.t = C.now + 60000; evento(S, 'joga', seat); const n = g.n;
  carrega().then((R) => { const p = new Pista(R, g.pm); for (let i = 0; i < 20; i++) p.passo(); p.t = 0; p.joga(g.sh); while (p.passo()); if (S.g === g && g.n === n) { g.fim = { m: p.mascara() & g.pm, c: p.canal && !p.caidos }; g.t = C.now + p.t * 1000 + 700; } p.livra(); }); return true;
}
function resolve(S, C) {
  const g = S.g, { m, c } = g.fim; delete g.fim; const der = bits(g.pm) - bits(m), f = g.fr[g.turn][g.q], cheio = g.pm === 1023, ult = g.q === g.N - 1; f.push(der); g.pm = m; let fimQ;
  const st = cheio && der === 10, sp = !st && m === 0; g.msg = st ? 'STRIKE!' : sp ? 'SPARE!' : c ? 'Canaleta...' : der ? `${der} pino${der > 1 ? 's' : ''}` : 'Nada!'; /* strikes seguidos */ g.sq ||= g.ord.map(() => 0); g.sq[g.turn] = st ? g.sq[g.turn] + 1 : 0; evento(S, st ? 'strike' : sp ? 'spare' : c ? 'canal' : 'pinos', g.ord[g.turn], der, g.sq[g.turn]);
  if (!ult) fimQ = f.length === 2 || f[0] === 10; else { fimQ = f.length === 3 || (f.length === 2 && f[0] + f[1] < 10); if (m === 0) g.pm = 1023; }
  if (fimQ) { g.pm = 1023; g.turn++; if (g.turn >= g.ord.length) { g.turn = 0; g.q++; if (g.q >= g.N) { g.q = g.N - 1; g.ph = 'fim'; const p = g.fr.map((x) => pontos(x, g.N)); g.venc = p.indexOf(Math.max(...p)); g.t = C.now + 11000; evento(S, 'fim', g.ord[g.venc]); return; } } g.fr[g.turn][g.q] ||= []; }
  g.ph = 'limpa'; g.novo = fimQ || m === 0 ? 1 : 0; g.t = C.now + 2600; g.bt = C.now + 5200 + C.rnd() * 900;
}
export function tique(S, C) {
  const g = S.g; if (!g) return false; if (g.ph === 'rola' && C.now > g.t) { if (g.fim) resolve(S, C); else g.ph = 'mira'; return true; } if (g.ph === 'limpa' && C.now > g.t) { g.ph = 'mira'; return true; } if (g.ph === 'fim' && C.now > g.t) { S.g = null; return true; }
  if (g.ph === 'mira') { const s = S.seats[g.ord[g.turn]]; if (!s) { if (!g.ord.some((i) => S.seats[i])) return false; g.fr[g.turn][g.q].push(0); g.pm = 1023; let k = g.fr[g.turn][g.q].length; const u = g.q === g.N - 1; if (k >= 2 || u) { if (u) while (g.fr[g.turn][g.q].length < 2) g.fr[g.turn][g.q].push(0); g.turn++; if (g.turn >= g.ord.length) { g.turn = 0; g.q++; if (g.q >= g.N) { g.q = g.N - 1; g.ph = 'fim'; g.venc = 0; g.t = C.now + 8000; return true; } } g.fr[g.turn][g.q] ||= []; } return true; }
    if (robo(S, g.ord[g.turn]) && C.now > g.bt) { const al = []; for (let i = 0; i < 10; i++) if (g.pm >> i & 1) al.push([[0, -.5, .5, -1, 0, 1, -1.5, -.5, .5, 1.5][i] * .3048, i]); const spare = g.pm !== 1023, alvo = spare ? al[0][0] : .06, z = (C.rnd() - .5) * .3, r = (C.rnd() + C.rnd() - 1) * (spare ? .014 : .017) * [3.9, 2, .9][nivel(S)]; return acao(S, C, g.ord[g.turn], 'joga', { z, a: (alvo - z) / 13.6 + r, v: 7 + C.rnd() * 1.6, e: 0, w: spare ? 1 : 1 + (nivel(S) > 1 ? 1 : 0) }); } }
  return false;
}
