// Pes no chao de verdade: ficam plantados com a pessoa parada, dao passinhos para virar e pisam em cada degrau da escada.
import * as THREE from 'three'; import { QF } from './avatar.js';
const f = { L: new THREE.Vector3(), R: new THREE.Vector3() }, q = { L: new THREE.Quaternion(), R: new THREE.Quaternion() }, a = new THREE.Vector3(), qy = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), ang = (x) => Math.atan2(Math.sin(x), Math.cos(x)), sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const novo = () => ({ on: 0, x: 0, z: 0, w: 0, t: 1, fx: 0, fz: 0, fw: 0, fy: 0, h: 0, dur: .22 });
export class Passos {
  constructor(av, solo) { this.av = av; this.solo = solo; this.P = { L: novo(), R: novo() }; this.w = 0; this.drop = 0; this.s = Math.random() * 9; }
  // altura do piso embaixo do pe inteiro (ponta e calcanhar)
  piso(x, z, w, t) { const s = Math.sin(w), c = Math.cos(w); return Math.max(this.solo(x + s * .13, z + c * .13), this.solo(x - s * t, z - c * t)); }
  passo(dt, trs) {
    const A = this.av, L = A.loc, B = A.bones, R = A.root, P = this.P, sit = /^sit/.test(A.base), quer = trs ? 1 : sit || (A.emote && !A.emote.upper) || L.posA > .05 || A.solto ? 0 : 1 - sm(L.W / .28); this.w = quer > this.w ? Math.min(quer, this.w + dt * 9) : Math.max(quer, this.w - dt * 5); const w = this.w;
    if (w < .01) { P.L.on = P.R.on = 0; if (sit || (A.emote && !A.emote.upper)) { this.drop = 0; return; } }
    const ry = R.position.y, yaw = R.rotation.y; this.s += dt; if (w > .5 && !trs) { const g = Math.sin(this.s * .37) + .6 * Math.sin(this.s * .83 + 1), x = Math.max(-1, Math.min(1, g * 1.3)) * 2.4 * w; B.Bip01.position.x += x; B.Bip01.position.y -= Math.abs(x) * .18; } // muda o peso de perna
    R.updateWorldMatrix(true, true); let baixo = w > .5 && !trs ? -.2 : 0, mexe = w > .01;
    for (const [s, g, o] of [['L', 1, 'R'], ['R', -1, 'L']]) {
      const F = B[s + '_Foot'], v = F.getWorldPosition(f[s]), p = P[s], O = P[o], cy = v.y - ry; F.getWorldQuaternion(q[s]); let x = v.x, z = v.z, tw = yaw, lev = 0;
      if (w > .01) {
        if (!p.on) { p.on = 1; p.x = x; p.z = z; p.w = yaw; p.t = 1; if (cy > .13) { p.t = 0; p.fx = x; p.fz = z; p.fw = yaw; p.dur = .2; } }
        const d = Math.hypot(p.x - x, p.z - z), dy = Math.abs(ang(p.w - yaw)); if (d > 1) { p.x = x; p.z = z; p.w = yaw; p.t = 1; }
        if (p.t >= 1) { if ((d > .12 || dy > .34) && O.t > .7 && (O.t < 1 || !O.on || d + dy * .3 >= Math.hypot(O.x - f[o].x, O.z - f[o].z) * .9 + Math.abs(ang(O.w - yaw)) * .27 || s === 'R')) { p.t = 0; p.fx = p.x; p.fz = p.z; p.fw = p.w; p.dur = d > .4 || dy > 1 ? .15 : .24; } }
        if (p.t < 1) { p.t = Math.min(1, p.t + dt / p.dur); const k = sm(p.t); p.x = p.fx + (x - p.fx) * k; p.z = p.fz + (z - p.fz) * k; p.w = p.fw + ang(yaw - p.fw) * k; lev = Math.sin(p.t * Math.PI) * .065; }
        x += (p.x - x) * w; z += (p.z - z) * w; tw = yaw + ang(p.w - yaw) * w;
      }
      const h = this.piso(x, z, tw, .05 - .055 * w) - ry, sob = sit && !trs ? 0 : Math.max(-.45, Math.min(.45, h)); p.h += (sob - p.h) * (1 - Math.exp(-dt * (sob > p.h ? 30 : 17))); if (Math.abs(p.h) > .004) mexe = true; const noAr = Math.max(0, cy - .1) + lev; if (!trs) baixo = Math.max(baixo, -(p.h + noAr)); v.set(x, ry + p.h + Math.max(cy, .06) + lev, z); if (Math.abs(ang(tw - yaw)) > .002) q[s].premultiply(qy.setFromAxisAngle(Y, ang(tw - yaw)));
    }
    this.drop += (Math.min(.24, baixo) - this.drop) * (1 - Math.exp(-dt * 13)); if (!mexe && Math.abs(this.drop) < .003) return; if (Math.abs(this.drop) > .002) { B.Bip01.position.y -= this.drop * 100; B.Bip01.updateWorldMatrix(false, true); }
    for (const [s, g] of [['L', 1], ['R', -1]]) { QF.copy(q[s]); A.leva(s, a.copy(f[s]), yaw + (A.qy || 0) + ang(P[s].w - yaw) * .5 * w + g * .14); }
  }
}
