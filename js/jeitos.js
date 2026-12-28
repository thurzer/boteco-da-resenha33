// Jeitos de ficar parado (mao na cintura, bracos cruzados, celular...), mao que alcanca as coisas e brinde encostando os copos.
import * as THREE from 'three'; import { pegada } from './corpo.js';
const V = () => new THREE.Vector3(), sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, a = V();
// maos: [lado (+ direita), frente, altura a partir do ombro]; f = dedos e p = palma, em [direita, frente, cima]; c = quanto fecha a mao
const J = {
  cintura: { d: [6, 11], R: { m: [.235, .02, -.40], f: [-.35, .75, -.45], p: [-.9, -.2, .1], c: .35, alto: 1 } },
  cinturas: { d: [5, 9], R: { m: [.235, .02, -.40], f: [-.35, .75, -.45], p: [-.9, -.2, .1], c: .35, alto: 1 }, L: { m: [-.235, .02, -.40], f: [.35, .75, -.45], p: [.9, -.2, .1], c: .35, alto: 1 } },
  atras: { d: [6, 12], R: { m: [.05, -.19, -.42], f: [-.9, .05, -.35], p: [0, -1, 0], c: .4 }, L: { m: [-.05, -.17, -.40], f: [.9, .05, -.35], p: [0, 1, 0], c: .3 } },
  nuca: { d: [2.2, 3], R: { m: [.10, -.05, .20], f: [-.7, -.35, .55], p: [-.4, .8, -.1], c: .3, alto: 1, coca: 1 }, ol: .12 },
  bolso: { d: [7, 13], R: { m: [.215, .05, -.50], f: [-.25, .3, -.9], p: [-.95, .1, .1], c: .3 }, L: { m: [-.215, .05, -.50], f: [.25, .3, -.9], p: [.95, .1, .1], c: .3 } },
  celular: { d: [6, 12], R: { m: [.10, .30, -.17], f: [-.45, .35, .8], p: [-.15, -.85, .4], c: .55 }, ol: .42, cel: 1 },
  relogio: { d: [1.8, 2.4], L: { m: [.02, .30, -.16], f: [.95, .1, .1], p: [0, .15, -1], c: .3 }, ol: .4 },
  cruza: { d: [6, 12], R: { m: [-.13, .215, -.235], f: [-.9, .05, .3], p: [.1, -1, 0], c: .3 }, L: { m: [.115, .245, -.18], f: [.92, .0, .15], p: [0, -1, .1], c: .3 }, ln: -.03 },
  queixo: { d: [4, 7], R: { m: [.045, .15, .015], f: [-.45, .1, .85], p: [0, -1, .2], c: .7 }, L: { m: [.10, .22, -.27], f: [.92, .1, .1], p: [0, -1, .1], c: .3 }, ol: .06 },
}, LIVRES = Object.keys(J), COPO = ['bolso1', 'cintura1', 'relogio'];
J.bolso1 = { d: J.bolso.d, L: J.bolso.L }; J.cintura1 = { d: J.cintura.d, L: J.cinturas.L };
let gCel, mCel; const celular = () => { gCel ||= new THREE.BoxGeometry(.072, .15, .009); mCel ||= [0, 0, 0, 0, 1, 0].map((t) => t ? new THREE.MeshBasicMaterial({ color: 0x9fc4e8 }) : new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: .3, metalness: .4 })); return new THREE.Mesh(gCel, mCel); };
export class Jeito {
  constructor(p) { this.p = p; this.k = null; this.t = 0; this.esp = 2 + Math.random() * 7; this.v = { R: V(), L: V() }; this.alvo = null; this.br = null; this.olha = 0; }
  dir(o, [r, f, u]) { const y = this.p.yaw, s = Math.sin(y), c = Math.cos(y); return o.set(-c * r + s * f, u, s * r + c * f).normalize(); }
  usa(n, dur) { if (n && !J[n]) return; this.k = n ? J[n] : null; this.nome = n; this.t = dur || (n ? J[n].d[0] + Math.random() * (J[n].d[1] - J[n].d[0]) : 0); if (this.cel && !this.k?.cel) { this.cel.removeFromParent(); this.cel = null; } }
  // estica a mao ate um ponto do mundo
  alcanca(p, o = {}) { const q = this.p; if (q.golpe || q.guarda || q.rag.on || q.sent && !o.sent) return; this.usa(null); this.alvo = { p: p.clone(), t: 0, dur: o.dur || .62, dedo: o.dedo, lado: o.lado || (q.item ? 'L' : 'R') }; }
  brinda(o, bate) { this.usa(null); this.br = { o, t: 0, bate }; }
  livre() { const p = this.p, A = p.av; return !(p.sent || p.trs || A.emote || p.vel > .12 || p.golpe || p.guarda || p.carga || p.segurando || p.corpo.extra || p.bo?.on || p.deitaBase || p.mija || p.ps || p.rag.on || p.salto || (p.eu && (!p.G.jog.terc || p.G.jogo)) || (p.item && (p.item.prato || p.item.meio || p.item.tipo === 'taco' || p.item.tipo === 'remoto')) || p.b > .6); }
  passo(dt) {
    const p = this.p, C = p.corpo; this.saida = null; let ol = 0;
    if (this.br) { const b = this.br, o = b.o; b.t += dt; const u = b.t; if (u > 1.05 || p.rag.on || o.rag?.on) this.br = null; else { const A = p.root.position, B = o.root.position, h = Math.min(A.y + (p.av.hO || 1.4), B.y + (o.av.hO || 1.4)) + (p.sent || o.sent ? .04 : -.04), dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz) || 1, y = Math.atan2(dx, dz), P = pegada(y, .12), k = u < .34 ? sm(u / .34) : u < .5 ? 1 : 1 - sm((u - .5) / .5) * .6, vai = .036 + (1 - k) * .2; const R = this.v.R.set((A.x + B.x) / 2 - dx / d * vai, h - (1 - k) * .16, (A.z + B.z) / 2 - dz / d * vai); R.addScaledVector(P.f, -.082).addScaledVector(P.p, -.044); R.f = P.f; R.p = P.p; R.c = { v: .75, thumb: .5 }; this.saida = { R, ln: .1 * k, rap: 1 }; if (b.bate && u > .34) { b.bate((A.x + B.x) / 2, h + .04, (A.z + B.z) / 2); b.bate = null; } } }
    else if (this.alvo) { const T = this.alvo; T.t += dt; if (T.t > T.dur || p.golpe) this.alvo = null; else { const s = T.lado, R = this.v[s].copy(T.p), O = p.av.bones?.[s + '_UpperArm']; if (O) { O.getWorldPosition(a); const d = R.distanceTo(a); R.f = (this['f' + s] ||= V()).copy(R).sub(a).normalize(); R.p = (this['p' + s] ||= V()).set(0, -1, 0); R.addScaledVector(R.f, -.13); if (d > .74) R.copy(a).addScaledVector(R.f, .6); R.c = T.dedo ? { v: .95, index: .04, thumb: .8 } : { v: .3, thumb: .2 }; this.saida = { [s]: R, ln: Math.min(.3, Math.max(0, d - .45) * .5), rap: 1 }; } } }
    else if (p.item?.tipo === 'remoto' && !p.golpe && !p.guarda && !p.carga && !p.rag.on && !p.av.emote) { /* controle da TV: deitado na palma, braco para a frente; a cada botao a mao avanca um pouco */ this.k = null; this.ap = Math.max(0, (this.ap || 0) - dt); const u = Math.sin(Math.min(1, this.ap / .32) * Math.PI), R = C.no(-.03, .37 + .07 * u, -.17 + .05 * u, this.v.R); R.f = this.dir(this.fR ||= V(), [-.16, 1, .2 + .12 * u]); R.p = this.dir(this.pR ||= V(), [-.42, -.12, .9]); R.c = { v: .62, index: .4, thumb: .35 + .4 * u }; this.saida = { R, ln: .02 * u, rap: 1 }; }
    else if (this.k) { this.t -= dt; if (this.t <= 0 || !this.livre()) { this.usa(null); this.esp = 3 + Math.random() * 9; } else { const K = this.k, S = this.saida = { ln: K.ln || 0 }; for (const s of ['R', 'L']) { const m = K[s]; if (!m) continue; const M = m.coca ? [m.m[0], m.m[1], m.m[2] + Math.sin(performance.now() / 75) * .012] : m.m; const o = C.no(M[0], M[1], M[2], this.v[s]); o.f = this.dir(this['f' + s] ||= V(), m.f); o.p = this.dir(this['p' + s] ||= V(), m.p); o.c = { v: m.c, thumb: .25 }; o.alto = m.alto; S[s] = o; } ol = K.ol || 0; if (K.cel && !this.cel && p.av.ready) { const c = this.cel = celular(), H = p.av.bone('R_Hand'); H.add(c); c.scale.setScalar(100); c.position.set(9.5, 3.2, 0); c.rotation.set(Math.PI / 2, 0, -Math.PI / 2 + .1); } } }
    else if (this.livre()) { this.esp -= dt; if (this.esp <= 0) { const N = p.item ? COPO : p.jeitos || LIVRES; this.usa(N[(Math.random() * N.length) | 0]); } } else if (this.esp < 2) this.esp = 2 + Math.random() * 5;
    this.olha += (ol - this.olha) * (1 - Math.exp(-dt * 6));
  }
  some() { this.usa(null); }
}
