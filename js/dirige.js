// Direcao dos carros da rua: motor e cambio de verdade (tuning.js), aderencia, freio de mao e batida em parede, poste, carro, movel e gente.
import { ficha, puxa, val } from './tuning.js';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), I = 1.5, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// caixa girada: {x, z, s, c, hx, hz}; frente = (s, c), lado esquerdo = (c, -s)
const cx = (x, z, w, hx, hz) => ({ x, z, s: Math.sin(w), c: Math.cos(w), hx, hz });
// a caixa de um carro: o meio dela nem sempre cai no meio das medidas (oz)
const cxc = (o, x, z, w, e = 0) => cx(x + Math.sin(w) * o.oz, z + Math.cos(w) * o.oz, w, o.hx + e, o.hz + e);
const cantos = (b) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([p, q]) => [b.x + b.c * b.hx * p + b.s * b.hz * q, b.z - b.s * b.hx * p + b.c * b.hz * q]);
const dentro = (b, x, z, e = .03) => { const p = x - b.x, q = z - b.z; return Math.abs(b.c * p - b.s * q) < b.hx + e && Math.abs(b.s * p + b.c * q) < b.hz + e; };
// menor empurrao que separa A de B: [nx, nz, fundo, px, pz] (n aponta para A)
export function separa(A, B) {
  const dx = A.x - B.x, dz = A.z - B.z; let D = 1e9, N = null; for (const [ax, az] of [[A.s, A.c], [A.c, -A.s], [B.s, B.c], [B.c, -B.s]]) { const r = (b) => b.hx * Math.abs(b.c * ax - b.s * az) + b.hz * Math.abs(b.s * ax + b.c * az), d = dx * ax + dz * az, f = r(A) + r(B) - Math.abs(d); if (f <= 0) return null; if (f < D) { D = f; const k = d < 0 ? -1 : 1; N = [ax * k, az * k]; } }
  let px = 0, pz = 0, n = 0; for (const [p, q] of cantos(A)) if (dentro(B, p, q)) { px += p; pz += q; n++; } for (const [p, q] of cantos(B)) if (dentro(A, p, q)) { px += p; pz += q; n++; } if (n) { px /= n; pz /= n; } else { let m = 1e9; for (const [p, q] of cantos(A)) { const e = p * N[0] + q * N[1]; if (e < m) { m = e; px = p; pz = q; } } } return [N[0], N[1], D, px, pz];
}
export function redondo(A, x, z, r) { const p = x - A.x, q = z - A.z, a = A.c * p - A.s * q, b = A.s * p + A.c * q, u = lim(a, -A.hx, A.hx), v = lim(b, -A.hz, A.hz); let da = u - a, db = v - b, d = Math.hypot(da, db), f; if (d > 1e-5) { f = r - d; if (f <= 0) return null; da /= d; db /= d; } else { const e = A.hx - Math.abs(a), g = A.hz - Math.abs(b); if (e < g) { da = a > 0 ? -1 : 1; db = 0; f = r + e; } else { da = 0; db = b > 0 ? -1 : 1; f = r + g; } } return [A.c * da + A.s * db, -A.s * da + A.c * db, f, A.x + A.c * u + A.s * v, A.z - A.s * u + A.c * v]; }
export class Direcao {
  constructor(G, F) {
    this.G = G; this.F = F; const L = G.L; this.B = []; this.R = []; for (const [a, b, x, z, h, , bs = 0] of L.cols) if (x > -28 && a < -11.8 && z > -18.5 && b < 19 && h > .1 && bs < 1.3 && bs > -1 && a > -900) this.B.push(cx((a + x) / 2, (b + z) / 2, 0, (x - a) / 2, (z - b) / 2));
    for (const [a, b, x, z] of [[-23, -19.5, -16.8, -17.3], [-27.6, -12.9, -26.95, -8.7], [-27.4, 17.35, -12, 19]]) this.B.push(cx((a + x) / 2, (b + z) / 2, 0, (x - a) / 2, (z - b) / 2)); this.B.at(-1).fim = 1; /* pe da escadaria, vao da oficina e os cones do fim da rua */ for (const [x, z, r, bs = 0, , k] of L.circ) if (!k && x > -28 && x < -11.8 && z > -18.5 && bs < 1.3 && bs > -1) this.R.push([x, z, Math.max(r, .12)]);
  }
  zera(c) { c.v = c.u = c.r = 0; c.mar = 0; c.gira = 0; c.nitro = 0; }
  // comandos do motorista: dir -1..1 (+ esquerda), gas 0..1, freio 0..1 (parado vira re), mao = freio de mao, nitro
  passo(c, dt, K) {
    { const cd = this.G.cid, p = cd?.ok && c.z > 24 ? cd.peca(c.x, c.z) : null; c.liso = p?.q === 'T' && cd.local(p, c.x, c.z)[0] > 9.4 ? 1 : 0; /* piso do patio do drift: a traseira sai facil */ }
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(c.v || 0) * dt / .12, dt / .02))); for (let i = 0; i < n; i++) this.sub(c, dt / n, K); c.bat_ = Math.max(0, (c.bat_ || 0) - dt);
  }
  sub(c, h, K) {
    this.quem = c;     const kT = c.t.join(); if (c.kF !== kT) { c.kF = kT; c.fi = ficha(c.t, c.mod); c.tan = c.fi.nitT; } const F = c.fi, on = K.on; c.v ||= 0; c.u ||= 0; c.r ||= 0; c.mar ||= 0; let a = 0; const v = c.v, av = Math.abs(v);
    const nit = K.nitro && c.tan > 0 && on && v > 1 ? 1 : 0; c.nitro = nit; if (nit) c.tan = Math.max(0, c.tan - h); else c.tan = Math.min(F.nitT, c.tan + h * .22);
    if (on && K.gas > .04 && v > -.4) { let p = puxa(F, Math.max(0, v), c.mar, K.gas, nit); if (p.r > F.mx * .92 && c.mar < 3) { c.mar++; c.tTr = F.troca; } else if (c.mar && p.r < F.rp * .42) c.mar--; if (c.tTr > 0) { c.tTr -= h; a = 0; } else a = p.a * 1.35 + nit * 1.6; c.giro = lim(p.r / F.mx, .16, 1.04); c.pat = p.patina && K.gas > .85; } else { c.pat = 0; if (av < 6) c.mar = 0; c.giro = on ? lim(.17 + av * .035 / (1 + c.mar * .6), .16, .9) : 0; if (av > .02) a -= Math.sign(v) * (on ? 1.1 : .5) * Math.min(1, av); }
    if (K.gas > .04 && v < -.05) a += 7.5; if (K.freio > .04) { if (v > .25) a -= 9.2 * K.freio; else if (on && v > -3.6) { a -= 2.9 * K.freio * (1 + v / 3.6 * .8); c.giro = .3 + .35 * K.freio; } } if (K.mao && av > .02) a -= Math.sign(v) * Math.min(c.liso ? 2.6 : 5.2, av / h);
    c.v += a * h; if (!K.gas && !K.freio && Math.abs(c.v) < .05 || (K.mao && Math.abs(c.v) < .12)) c.v = 0;
    const est = c.dirA * .6 / (1 + (av / 11) ** 2), ad = F.ader * 9.81 * 1.05, rm = av > .3 ? ad / av : 9, rt = lim(c.v * Math.tan(est) / c.M.eixo * (K.mao && av > 2 ? 1.75 : 1) * (c.liso ? 1.3 : 1), -rm * (c.liso ? 2 : 1.3), rm * (c.liso ? 2 : 1.3)); c.r += (rt - c.r) * (1 - Math.exp(-h * (K.mao ? 5 : 10)));
    // a massa continua reta; o pneu e que puxa de volta
    let X = c.s * c.v + c.c * c.u, Z = c.c * c.v - c.s * c.u, w = c.w + c.r * h, s = Math.sin(w), k = Math.cos(w); c.v = X * s + Z * k; c.u = X * k - Z * s; { const g = (K.mao ? .32 : c.liso ? .5 : 1) * ad * 1.5 * h, q = c.u * (1 - Math.exp(-h * (K.mao ? c.liso ? 1.2 : 2.2 : c.liso ? K.gas > .5 ? 1.7 : 3.4 : 11))); c.u -= lim(q, -g, g); if (Math.abs(c.u) < .004) c.u = 0; }
    X = s * c.v + k * c.u; Z = k * c.v - s * c.u; const A = cxc(c, c.x + X * h, c.z + Z * h, w); let r = c.r; for (let i = 0; i < 3; i++) { const m = this.toca(c, A, X, Z); if (!m) break; const [nx, nz, f, px, pz] = m; if (m[6]) { /* gente segura o carro, mas nao empurra */ if (X * nx + Z * nz >= -.02 && Math.abs(r) < .3) break; A.x = c.x + c.s * c.oz; A.z = c.z + c.c * c.oz; A.s = c.s; A.c = c.c; w = c.w; s = c.s; k = c.c; } else { const e = m[7] && this.arrasta(m[7], nx, nz, f, px, pz) ? .4 : 1; A.x += nx * (f * e + .002); A.z += nz * (f * e + .002); } const W = m[8], rx = px - A.x, rz = pz - A.z, vn = (X - (W?.vx || 0) + r * rz) * nx + (Z - (W?.vz || 0) - r * rx) * nz; if (vn < 0) { const rn = rz * nx - rx * nz, j = -(1.18 * vn) / (1 + rn * rn / I); X += j * nx; Z += j * nz; r += j * rn / I; if (-vn > .7) { this.bateu(c, -vn, px, pz, m[5]); if (W) this.G.trans?.bateram(W.car, -vn); } } }
    if (!Number.isFinite(A.x + A.z + X + Z + r)) { this.zera(c); return; } c.v = X * s + Z * k; c.u = X * k - Z * s; c.r = lim(r, -4, 4); this.F.move(c, A.x - s * c.oz, A.z - k * c.oz, w);
  }
  toca(c, A) {
    const Q = this.G.cid?.ok && A.z > 14 ? this.G.cid.cela(A.x, A.z) : null, BB = Q ? A.z > 24 ? [Q.B] : [this.B, Q.B] : [this.B], RR = Q ? A.z > 24 ? [Q.R] : [this.R, Q.R] : [this.R]; if (Q && this.G.cid.V.length) BB.push(this.G.cid.V); let m = null; const v = (q, t) => { if (q && (!m || q[2] > m[2])) { m = q; m[5] = t; } }; for (const L of BB) for (const b of L) if (Math.abs(b.x - A.x) < b.hx + 2.45 && Math.abs(b.z - A.z) < b.hz + 2.45) { const q = separa(A, b); v(q, 0); if (q && m === q) m[8] = b.car ? b : null; } for (const L of RR) for (const [x, z, r] of L) if (Math.abs(x - A.x) < 2.9 && Math.abs(z - A.z) < 2.9) v(redondo(A, x, z, r), 0); for (const o of this.F.C) if (o !== c && Math.abs(o.x - A.x) < 5 && Math.abs(o.z - A.z) < 5) { const q = separa(A, cxc(o, o.x, o.z, o.w)); v(q, 0); if (q && m === q) m[7] = o; }
    if (!m) for (const [p, x, z, r] of this.gente) if (Math.abs(x - A.x) < 2.6 && Math.abs(z - A.z) < 2.6) { const q = redondo(A, x, z, r); if (q) { v(q, p); if (m === q) m[6] = 1; } } return m;
  }
  // carro parado, sem ninguem no volante, cede um pouco quando leva um empurrao (senao dois carros estacionados trancam a rua)
  arrasta(o, nx, nz, f, px, pz) {
    if (o.y > .05 || this.F.dono(o, 0) || this.G.oficina?.dono === o.i) return false; const x = o.x - nx * f * .62, z = o.z - nz * f * .62, rx = px - o.x, rz = pz - o.z, w = o.w - lim((rz * nx - rx * nz) * f * .34, -.05, .05), A = cxc(o, x, z, w), Q = this.G.cid?.ok && z > 14 ? this.G.cid.cela(x, z) : null; for (const b of Q ? z > 24 ? Q.B : [...this.B, ...Q.B] : this.B) if (Math.abs(b.x - x) < b.hx + 2.6 && Math.abs(b.z - z) < b.hz + 2.6 && separa(A, b)) return false; for (const [a, b, r] of Q ? z > 24 ? Q.R : [...this.R, ...Q.R] : this.R) if (redondo(A, a, b, r)) return false; for (const p of this.F.C) if (p !== o && Math.abs(p.x - x) < 5 && Math.abs(p.z - z) < 5 && p !== this.quem && separa(A, cxc(p, p.x, p.z, p.w))) return false;
    this.F.move(o, x, z, w); o.emp = 1; return true;
  }
  bateu(c, f, x, z, quem) {
    const G = this.G; if (c.bat_ > 0 && f < (c.batF || 0) * 1.5) return; c.bat_ = .28; c.batF = f; if (quem) { if (performance.now() - (this.tQ || 0) > 2600) { this.tQ = performance.now(); quem.fala?.(['Ô, tá maluco?', 'Olha por onde anda, pô!', 'Isso aqui é carro, não é carrinho de feira!', 'Quem te deu carteira?'][(Math.random() * 4) | 0]); } if (f < 1.6) return; }
    this.F.amassa(c, f, x, z); G.net.manda('btc', [c.i, +f.toFixed(1), +x.toFixed(2), +z.toFixed(2)]);
  }
  // uma vez por quadro: quem esta no caminho (parado vira obstaculo) e o que voa longe
  antes(c, meus) {
    const G = this.G, L = this.gente = [], j = G.jog, vv = Math.hypot(c.v || 0, c.u || 0), X = c.s * (c.v || 0) + c.c * (c.u || 0), Z = c.c * (c.v || 0) - c.s * (c.u || 0), A = cxc(c, c.x, c.z, c.w, .12); if (G.cao?.pos && Math.abs(G.cao.pos.x - c.x) < 4) L.push([null, G.cao.pos.x, G.cao.pos.z, .34]);
    for (const p of G.todos()) { if (p.eu || p.fu || p.rag?.on || Math.abs(p.pos.x - c.x) > 4 || Math.abs(p.pos.z - c.z) > 4 || Math.abs(p.pos.y) > .5) continue; const bot = p.id?.[0] === '#', cai = vv > 2.4 && !p.sent && !p.protegido && (!bot || G.briga.sou()); if (cai) { if (bot && redondo(A, p.pos.x, p.pos.z, .26)) { G.briga.npcCai(p, [X * .85, 1.8 + vv * .12, Z * .85], 1.6); G.som.toca('tombo', p.pos, .9); this.F.amassa(c, 1.4, p.pos.x, p.pos.z); c.v *= .8; } } else L.push([p, p.pos.x, p.pos.z, .3]); }
    const T = performance.now(); for (const o of G.moveis?.o || []) { if (o.q || o.mao || (o.pos.x > -12 && c.z < 24) || o.pos.y > 1.3 || Math.abs(o.pos.x - c.x) > 3 || Math.abs(o.pos.z - c.z) > 3) continue; const q = redondo(A, o.pos.x, o.pos.z, Math.max(.06, o.T.r * .9)); if (!q) continue; if (G.moveis.ocupada(o)) continue; if (vv < .25 || T - (o.tCar || 0) < 320) continue; const vn = -(X * q[0] + Z * q[1]); if (vn < .2) continue; o.tCar = T; const f = vn * (1.15 + Math.random() * .25); G.moveis.empurra(o, [-q[0] * f + X * .25, .5 + vn * .22, -q[1] * f + Z * .25], vv > 3.4 ? 16 : vv > 1.8 ? 5 : 0); c.v *= o.T.vidro ? .995 : .95; }
  }
}
