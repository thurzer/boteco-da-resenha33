// Fisica da mesa de sinuca em 2D com efeito. So + - * / e sqrt: da o mesmo resultado em qualquer navegador.
export const L = 1.12, W = .56, R = .0285; const MC = .073, MS = .064, G = 9.81, MU = .2, MUR = .0125, EB = .955, EC = .78, DT = 1 / 1000, D2 = 4 * R * R; export { DT };
export const CACAPAS = [[-1.146, -.586, .066], [-1.146, .586, .066], [1.146, -.586, .066], [1.146, .586, .066], [0, -.608, .06], [0, .608, .06]];
const BICOS = []; for (const sz of [-1, 1]) for (const sx of [-1, 1]) BICOS.push([sx * MS, sz * W], [sx * (L - MC), sz * W], [sx * L, sz * (W - MC)]);
export const PE = -.56; // marca da bola branca
export function rack(rnd) { // 0 branca, 1-7 lisas, 8 preta, 9-15 listradas
  const o = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15]; const a = [1, 2, 3, 4, 5, 6, 7], b = [9, 10, 11, 12, 13, 14, 15]; const mix = (v) => { for (let i = v.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [v[i], v[j]] = [v[j], v[i]]; } }; mix(a); mix(b);
  const t = [a, b, a, b, 8, a, b, a, a, b, b, a, a, b, b], out = Array(16); out[0] = [PE, 0]; let k = 0; const dx = R * 1.7325 + .0002;
  for (let r = 0; r < 5; r++) for (let i = 0; i <= r; i++) { const s = t[k++]; const n = s === 8 ? 8 : s.length ? s.pop() : (a.length ? a : b).pop(); out[n] = [+(.56 + r * dx).toFixed(5), +((i - r / 2) * (2 * R + .0003)).toFixed(5)]; }
  return out;
}
export class Mesa {
  constructor(b) { this.x = new Float64Array(16); this.z = new Float64Array(16); this.vx = new Float64Array(16); this.vz = new Float64Array(16); this.wx = new Float64Array(16); this.wy = new Float64Array(16); this.wz = new Float64Array(16); this.on = new Uint8Array(16); this.mv = new Uint8Array(16); b.forEach((p, i) => { if (p) { this.on[i] = 1; this.x[i] = p[0]; this.z[i] = p[1]; } }); this.t = 0; this.ev = []; this.prim = -1; this.caiu = []; this.tab = 0; this.folga = 0; }
  // d: direcao unitaria, v: m/s, sx: efeito lateral, sy: alto(+)/baixo(-) em fracao do raio (-.6 .. .6)
  tacada([dx, dz], v, [sx, sy] = [0, 0]) { const n = Math.sqrt(dx * dx + dz * dz); dx /= n; dz /= n; this.vx[0] = dx * v; this.vz[0] = dz * v; const k = 2.5 * v / R; this.wz[0] = -dx * k * sy; this.wx[0] = dz * k * sy; this.wy[0] = k * sx; this.mv[0] = 1; this.folga = 0; }
  // quantos passos da para andar sem nenhuma bola alcancar outra: conta exata, so pula o que nao pode bater
  longe() { const { x, z, vx, vz, on, mv } = this; let v2 = 0, g2 = 9; for (let i = 0; i < 16; i++) if (on[i] && mv[i]) { const q = vx[i] * vx[i] + vz[i] * vz[i]; if (q > v2) v2 = q; } for (let i = 0; i < 16; i++) if (on[i]) for (let j = i + 1; j < 16; j++) if (on[j] && (mv[i] || mv[j])) { const dx = x[j] - x[i], dz = z[j] - z[i], d2 = dx * dx + dz * dz; if (d2 < g2) g2 = d2; } const n = ((Math.sqrt(g2) - 2 * R - .003) / ((2 * Math.sqrt(v2) + .4) * DT)) | 0; return n > 60 ? 60 : n; }
  passo() {
    const { x, z, vx, vz, wx, wy, wz, on, mv } = this; let vivo = false; this.t += DT;
    for (let i = 0; i < 16; i++) {
      if (!on[i] || !mv[i]) continue; const ux = vx[i] + R * wz[i], uz = vz[i] - R * wx[i], u = Math.sqrt(ux * ux + uz * uz), s = Math.sqrt(vx[i] * vx[i] + vz[i] * vz[i]);
      if (u > .012) { const a = MU * G * DT, fx = -ux / u * a, fz = -uz / u * a; vx[i] += fx; vz[i] += fz; const q = 2.5 / R; wx[i] += -q * fz; wz[i] += q * fx; }
      else { const a = MUR * G * DT; if (s <= a * 1.5) { vx[i] = vz[i] = wx[i] = wz[i] = 0; if (Math.abs(wy[i]) < 1) { wy[i] = 0; mv[i] = 0; continue; } } else { const f = (s - a) / s; vx[i] *= f; vz[i] *= f; wz[i] = -vx[i] / R; wx[i] = vz[i] / R; } }
      wy[i] -= wy[i] > 0 ? Math.min(wy[i], 11 * DT) : Math.max(wy[i], -11 * DT); if (s === 0 && u <= .012) wy[i] *= .98; x[i] += vx[i] * DT; z[i] += vz[i] * DT; vivo = true;
    }
    if (this.folga > 0) this.folga--; else { for (let i = 0; i < 16; i++) if (on[i]) for (let j = i + 1; j < 16; j++) if (on[j] && (mv[i] || mv[j])) {
      const dx = x[j] - x[i], dz = z[j] - z[i], d2 = dx * dx + dz * dz; if (d2 >= D2 || d2 === 0) continue; const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, o = (2 * R - d) / 2; x[i] -= nx * o; z[i] -= nz * o; x[j] += nx * o; z[j] += nz * o;
      const vn = (vx[i] - vx[j]) * nx + (vz[i] - vz[j]) * nz; if (vn <= 0) continue; const J = vn * (1 + EB) / 2; vx[i] -= J * nx; vz[i] -= J * nz; vx[j] += J * nx; vz[j] += J * nz; mv[i] = mv[j] = 1; if (this.prim < 0 && i === 0) this.prim = j; if (vn > .03) this.ev.push(['b', i, j, vn, this.t]);
    } this.folga = this.longe(); }
    for (let i = 0; i < 16; i++) {
      if (!on[i] || !mv[i]) continue; let f = 0; const zz = z[i];
      if (zz > .519 || zz < -.519) for (const [cx, cz, cr] of CACAPAS) { const dx = x[i] - cx, dz = z[i] - cz; if (dx * dx + dz * dz < cr * cr) { f = 1; on[i] = 0; mv[i] = 0; this.caiu.push(i); this.ev.push(['c', i, CACAPAS.findIndex((p) => p[0] === cx && p[1] === cz), Math.sqrt(vx[i] * vx[i] + vz[i] * vz[i]), this.t]); break; } } if (f) continue;
      const ax = Math.abs(x[i]), az = Math.abs(z[i]);
      if (az > W - R && ax > MS && ax < L - MC) this.bate(i, 0, z[i] > 0 ? 1 : -1, az - W + R); else if (ax > L - R && az < W - MC) this.bate(i, x[i] > 0 ? 1 : -1, 0, ax - L + R);
      else if (az > W - R * 1.6 || ax > L - R * 1.6) for (const [bx, bz] of BICOS) { const dx = bx - x[i], dz = bz - z[i], d2 = dx * dx + dz * dz; if (d2 < R * R && d2 > 0) { const d = Math.sqrt(d2); this.bate(i, dx / d, dz / d, R - d); break; } }
      if (ax > L + .12 || az > W + .12) { on[i] = 0; mv[i] = 0; this.caiu.push(i); this.ev.push(['c', i, 0, 1, this.t]); }
    }
    return vivo;
  }
  bate(i, nx, nz, o) { // n aponta p/ fora
    this.x[i] -= nx * o; this.z[i] -= nz * o; const vn = this.vx[i] * nx + this.vz[i] * nz; if (vn <= 0) return; const tx = -nz, tz = nx, vt = this.vx[i] * tx + this.vz[i] * tz, sl = vt - this.wy[i] * R; let dv = -sl * 2 / 7; const lim = .16 * vn * (1 + EC); dv = dv > lim ? lim : dv < -lim ? -lim : dv;
    const e = vn > 3 ? EC - .08 : EC; this.vx[i] += -nx * vn * (1 + e) + tx * dv; this.vz[i] += -nz * vn * (1 + e) + tz * dv; this.wy[i] -= dv * 2.5 / R * .8; this.wx[i] *= .55; this.wz[i] *= .55; if (this.prim >= 0 || i) this.tab++; if (vn > .05) this.ev.push(['t', i, 0, vn, this.t]);
  }
  tudo(max = 25000) { let n = 0; while (n++ < max && this.passo()); return this; }
  estado() { return Array.from({ length: 16 }, (_, i) => (this.on[i] ? [+this.x[i].toFixed(5), +this.z[i].toFixed(5)] : 0)); }
}
