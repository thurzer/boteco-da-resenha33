// Pista de boliche em 3D (Rapier deterministico). x = ao longo da pista, z = largura (0 no meio), y = altura.
let RAP; export const carrega = () => (RAP ||= import('../../lib/rapier.js').then(async (m) => { const r = m.default?.init ? m.default : m; await r.init(); return r; }));
export const FOUL = -4.5, HEAD = 9.2, LW = 1.054, GUT = .235, BR = .1085, DT = 1 / 180;
export const PINOS = [[0, 0], [1, -.5], [1, .5], [2, -1], [2, 0], [2, 1], [3, -1.5], [3, -.5], [3, .5], [3, 1.5]].map(([r, c]) => [HEAD + r * .264, c * .3048]);
export const PERFIL = [[0, .0258], [.012, .0285], [.05, .0425], [.085, .0535], [.114, .0605], [.15, .0573], [.185, .0445], [.215, .0315], [.247, .0236], [.262, .0229], [.285, .0258], [.318, .0318], [.342, .0323], [.365, .0245], [.378, .011], [.381, 0]];
export const AJ = { rest: .2, massa: 5, atr: .45 };
// leve corre e faz mais curva; pesada anda menos e derruba mais
export const PESO = [{ m: 3.6, v: 1.08, c: 1.55 }, { m: AJ.massa, v: 1, c: 1 }, { m: 6.8, v: .9, c: .6 }];
export const CM = .147; // altura do centro de massa do pino
export class Pista {
  constructor(R, mask = 1023) {
    this.R = R; this.w = new R.World({ x: 0, y: -9.81, z: 0 }); this.w.timestep = DT; this.w.integrationParameters.numSolverIterations = 6; this.t = 0; this.ev = []; const st = this.w.createRigidBody(R.RigidBodyDesc.fixed()); const col = (d, f = .3, r = .3) => this.w.createCollider(d.setFriction(f).setRestitution(r), st);
    const xm = (FOUL - 3 + 10.42) / 2, hx = (10.42 - FOUL + 3) / 2, h = LW / 2;
    this.chao = col(R.ColliderDesc.cuboid(hx, .1, h).setTranslation(xm, -.1, 0), .3, .25);
    for (const s of [-1, 1]) { col(R.ColliderDesc.cuboid(hx, .1, GUT / 2).setTranslation(xm, -.19, s * (h + GUT / 2)), .2, .1); col(R.ColliderDesc.cuboid(hx, .16, .03).setTranslation(xm, -.05, s * (h + GUT + .03)), .2, .2); col(R.ColliderDesc.cuboid(.72, .4, .03).setTranslation(9.75, .2, s * (h + GUT + .02)), .3, .35); }
    col(R.ColliderDesc.cuboid(.06, .8, 1.2).setTranslation(11.55, 0, 0), .4, .05); col(R.ColliderDesc.cuboid(.7, .1, 1.2).setTranslation(11.1, -.45, 0), .9, 0);
    this.pin = PINOS.map(([x, z], i) => { if (!(mask >> i & 1)) return null; const b = this.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, CM + .0005, z).setAngularDamping(.35).setLinearDamping(.05).setCanSleep(true)); const pts = []; for (const [y, r] of PERFIL) if (y <= .216) for (let k = 0; k < 10; k++) pts.push(r * COS[k], y - CM, r * SEN[k]);
      const m = AJ.atr; this.w.createCollider(R.ColliderDesc.convexHull(new Float32Array(pts)).setMass(1.5 * .8).setFriction(m).setRestitution(AJ.rest), b); this.w.createCollider(R.ColliderDesc.capsule(.05, .0245).setTranslation(0, .262 - CM, 0).setMass(1.5 * .08).setFriction(m).setRestitution(AJ.rest), b); this.w.createCollider(R.ColliderDesc.ball(.0322).setTranslation(0, .342 - CM, 0).setMass(1.5 * .12).setFriction(m).setRestitution(AJ.rest), b); return b; });
    this.bola = null; this.bateu = 0; this.canal = 0; this.caidos = 0; this.pos = 0;
  }
  // z: posicao lateral (m), a: angulo (tangente), v: m/s, e: efeito -1..1
  joga({ z, a, v, e, w = 1 }) { const R = this.R, b = this.bola = this.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(FOUL + .1, BR + .03, z).setLinvel(v, -.3, v * a).setAngvel({ x: e * 26 * PESO[w].c, y: e * -5, z: -v / BR * .45 }).setCcdEnabled(true).setAngularDamping(.02)); this.cb = this.w.createCollider(R.ColliderDesc.ball(BR).setMass(PESO[w].m).setFriction(.05).setRestitution(.12).setFrictionCombineRule(R.CoefficientCombineRule.Min), b); }
  passo() {
    this.w.step(); this.t += DT; const p = this.bola?.translation(); if (p) { this.cb.setFriction(p.x < 3.2 ? .035 : .2); if (!this.canal && !this.bateu && p.y < BR - .03 && p.x < 9) { this.canal = 1; this.ev.push(['canal', this.t]); } if (!this.saiu && p.x > 10.6) { this.saiu = this.t; } if (p.x > 11.1) this.bola.setLinearDamping(4); }
    let n = 0; for (let i = 0; i < 10; i++) { const b = this.pin[i]; if (b && !this.emPe(i)) n++; } if (n > this.caidos) { if (!this.bateu) { this.bateu = this.t; } this.ev.push(['pino', this.t, n - this.caidos]); this.caidos = n; }
    const fim = this.saiu || (this.canal && p.x > 9.5 ? this.t : 0); return !((fim && this.t > (this.bateu || this.saiu || this.t) + 3.6) || this.t > 14);
  }
  emPe(i) { const b = this.pin[i]; if (!b) return false; const q = b.rotation(), t = b.translation(), up = 1 - 2 * (q.x * q.x + q.z * q.z); return up > .82 && t.y > CM - .06 && Math.abs(t.z) < LW / 2 + .02; }
  mascara() { let m = 0; for (let i = 0; i < 10; i++) if (this.emPe(i)) m |= 1 << i; return m; }
  livra() { this.w.free(); this.w = null; }
}
// cos/sen de 36 em 36 graus, escritos a mao p/ nao depender do navegador
const COS = [1, .809017, .309017, -.309017, -.809017, -1, -.809017, -.309017, .309017, .809017], SEN = [0, .587785, .951057, .951057, .587785, 0, -.587785, -.951057, -.951057, -.587785];
