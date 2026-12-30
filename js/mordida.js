// Comer de verdade, do prato a boca: soprar o que esta quente, morder, puxar, mastigar, cortar com faca, tirar a carne do espeto e limpar a boca.
// Uma linha do tempo so serve para quem come (pelos proprios olhos) e para quem olha de fora. Tudo em metros e segundos.
import * as THREE from 'three'; import { faca, aco, geo, mat } from './comida.js';
const V = () => new THREE.Vector3(), lim = (x, a, b) => (x < a ? a : x > b ? b : x), sm = (x) => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); }, UP = new THREE.Vector3(0, 1, 0), PI = Math.PI;
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m1 = new THREE.Matrix4();
const novaPose = () => ({ w: V(), f: V(), p: V() });
// jeito de cada um. inc: quanto deita rumo a boca; duas: segura com as duas maos; croc: casquinha que estala; fio: queijo que estica; cor: farelo; pinga: molho; q: sai fumacinha
const CROSTA = [.86, .6, .26], JEITO = {
  pastel: { inc: 1.05, croc: 1, fio: 1, cor: CROSTA, q: 1, puxa: 1.25 }, coxinha: { inc: .95, croc: .8, cor: CROSTA, q: 1, gira: 1 }, pao: { inc: 1, cor: [.95, .85, .6], q: 1, fio: .6 }, xtudo: { inc: .5, duas: 1, fio: 1, cor: [.8, .55, .28], pinga: 1, q: 1, puxa: 1.1 },
  dogs: { dog: 1, duas: 1, cor: [.86, .66, .36], pinga: 1, q: 1 }, dogao: { dog: 1, duas: 1, cor: [.88, .7, .3], pinga: 1, q: 1 }, dogp: { dog: 1, duas: 1, cor: [.88, .7, .3], pinga: 1, q: 1 }, dogx: { dog: 1, duas: 1, croc: .5, fio: 1, cor: [.8, .55, .28], q: 1 },
  pipoca: { inc: 1, croc: 1.2, cor: [.98, .95, .86], fio: 0 }, churros: { inc: 1.05, croc: 1, cor: [.8, .55, .25], q: 1, puxa: .8 },
  batata: { croc: .7, cor: [.92, .74, .3] }, torres: { croc: 1.2, cor: [.85, .56, .24] }, calab: { mini: 1, cor: [.75, .3, .15] }, bolin: { croc: .8, cor: CROSTA }, passar: { croc: .9, puxa: 1.3, cor: CROSTA }, mandi: { croc: .5, cor: [.93, .8, .45] }, isca: { croc: 1, cor: CROSTA }, dadin: { mini: 1, croc: .5, cor: CROSTA }, kibe: { croc: .7, cor: [.5, .3, .14] }, coalho: { fio: 1, puxa: 1.2, cor: [.95, .85, .6] }, pizza: { fio: 1.5, puxa: 1.6, cor: CROSTA }, brig: { mini: 1, cor: [.24, .12, .06] },
}, NADA = { cor: [.85, .7, .45] };
export const jeito = (id) => JEITO[id] || NADA;
const guardaG = () => geo('guardaM', () => { const g = new THREE.PlaneGeometry(.092, .082, 14, 12), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setZ(i, Math.max(0, .0062 * Math.sin(x * 96 + y * 41) + .0055 * Math.sin(y * 121 - x * 37) + .003 * Math.sin(x * 210 + y * 170)) - 2.4 * x * x - 1.6 * y * y); } g.rotateX(PI / 2); g.computeVertexNormals(); return g; });
const guardaM = () => mat('guardaM', { vertexColors: false, color: 0xd9d3c4, roughness: .95, side: THREE.DoubleSide }), queijoM = () => mat('queijoM', { vertexColors: false, color: 0xe9b23c, roughness: .34 });
// fio de queijo entre a boca e a mordida: estica, afina, faz barriga e arrebenta
const FN = 9, FM = 5;
function fio() { const g = new THREE.BufferGeometry(), I = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FN * FM * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(FN * FM * 3), 3)); for (let i = 0; i < FN - 1; i++) for (let j = 0; j < FM; j++) { const a = i * FM + j, b = i * FM + (j + 1) % FM; I.push(a, b, a + FM, b, b + FM, a + FM); } g.setIndex(I); const o = new THREE.Mesh(g, queijoM()); o.frustumCulled = false; o.visible = false; return o; }
function estica(o, a, b, r, barriga) { const P = o.geometry.attributes.position, N = o.geometry.attributes.normal, d = a1.subVectors(b, a), e = a2.crossVectors(d, UP).normalize(), h = a3.crossVectors(e, d).normalize(); for (let i = 0; i < FN; i++) { const k = i / (FN - 1), rr = r * (.42 + .9 * (2 * k - 1) ** 2), y = -barriga * 4 * k * (1 - k); for (let j = 0; j < FM; j++) { const t = j / FM * 6.2832, c = Math.cos(t), s = Math.sin(t), n = i * FM + j; N.setXYZ(n, e.x * c + h.x * s, e.y * c + h.y * s, e.z * c + h.z * s); P.setXYZ(n, a.x + d.x * k + N.getX(n) * rr, a.y + d.y * k + y + N.getY(n) * rr, a.z + d.z * k + N.getZ(n) * rr); } } P.needsUpdate = N.needsUpdate = true; o.visible = true; }

export class Mordida {
  constructor(p) { this.p = p; this.t = -1; this.E = { R: V(), L: V(), ln: 0 }; this.nL = this.E.L; this.R = novaPose(); this.de = novaPose(); this.i = novaPose(); this.cab = 0; this.P = {}; this.O = V(); this.F = V(); this.D = V(); this.U = V(); this.M = V(); this.kc = V(); }
  get on() { return this.t >= 0; }
  get livre() { return this.t < 0 || this.t > this.solta; } // ja da para emendar a proxima mordida
  get espera() { return this.t >= 0 && !this.ja[this.mao || this.esp ? 'morde' : 'pega']; } // a tela do amigo so tira o pedaco quando os dentes chegam
  solta1() { const n = this.nvp; if (n == null) return; this.nvp = null; if (this.p.item) this.p.nivel(n); }
  get eu1() { return this.p.eu && !this.p.G.jog.terc; }
  // onde estao os olhos, a boca e os rumos de quem come. mao = a comida acompanha o olhar; no prato fica reto
  quadro(mao) {
    const p = this.p, G = p.G, j = G.jog;
    if (this.eu1) {
      const c = G.cam; if (mao) { c.matrixWorld.extractBasis(this.D, this.U, this.F); this.F.negate(); this.O.copy(c.position); } else { const y = j.modo === 'senta' && j.as ? lim(Math.atan2(Math.sin(j.yaw - j.as.yaw), Math.cos(j.yaw - j.as.yaw)), -.7, .7) + j.as.yaw : j.yaw; this.F.set(Math.sin(y), 0, Math.cos(y)); this.D.set(-Math.cos(y), 0, Math.sin(y)); this.U.copy(UP); this.O.set(j.x, j.ch + j.py + (j.altC || 1.6), j.z).addScaledVector(this.F, j.modo === 'senta' ? .14 : .02); }
      this.M.copy(c.position); c.matrixWorld.extractBasis(a1, a2, a3); this.M.addScaledVector(a2, -.088).addScaledVector(a3, -.1);
    } else { const y = p.sent && p.sy != null ? p.sy : p.yaw, H = p.av.bones.Head; this.F.set(Math.sin(y), 0, Math.cos(y)); this.D.set(-Math.cos(y), 0, Math.sin(y)); this.U.copy(UP); this.O.setFromMatrixPosition(H.matrixWorld); this.O.y += .115; this.O.addScaledVector(this.F, .05); H.localToWorld(this.M.set(4.9, 12.9, 0)); }
  }
  // ponto e direcao no quadro de quem come: f frente, r direita, u cima
  pt(o, B, f, r, u) { return o.copy(B).addScaledVector(this.F, f).addScaledVector(this.D, r).addScaledVector(this.U, u); }
  dir(o, f, r, u) { return o.set(0, 0, 0).addScaledVector(this.F, f).addScaledVector(this.D, r).addScaledVector(this.U, u).normalize(); }
  foto(o) { const H = this.p.av.bones.R_Hand; H.updateWorldMatrix(true, false); a1.setFromMatrixPosition(H.matrixWorld).sub(this.O); const c = (v, d) => d.set(v.dot(this.F), v.dot(this.D), v.dot(this.U)); c(a1.clone(), o.w); const e = H.matrixWorld.elements; c(a2.set(e[0], e[1], e[2]).normalize(), o.f); c(a2.set(e[4], e[5], e[6]).normalize(), o.p); }
  revela(o, P) { this.pt(P.w, this.O, o.w.x, o.w.y, o.w.z); this.dir(P.f, o.f.x, o.f.y, o.f.z); this.dir(P.p, o.p.x, o.p.y, o.p.z); return P; }
  // o: quente (sopra antes), mo (passa no molho), ult (limpa a boca), n (quantas ja comeu), N, m (prato na mesa), ev(nome)
  comeca(it, o = {}) {
    const p = this.p, I = p.item; if (!I || !p.av.ready || p.rag.on || !it) return false; const mao = !it.prato; if (!mao) { this.m = o.m || null; this.q = o.m ? o.m.g : I.prato ? I : null; if (!this.q?.alvo) return false; }
    const emenda = this.on && this.it === it; if (this.on) { this.arruma(); this.t = -1; this.solta1(); } this.it = it; this.J = jeito(it.id); this.o = o; this.mao = mao; this.quadro(mao); this.foto(this.de); if (!emenda) { this.i.w.copy(this.de.w); this.i.f.copy(this.de.f); this.i.p.copy(this.de.p); this.wq = 0; } p.jeito?.usa(null); this.t = 0; if (!emenda) this.lm = 0; this.ja = {}; this.lado = Math.random() < .5 ? 1 : -1;
    const J = this.J, T = [[0, '0']], L = []; let t = 0; const vai = (d, k) => { t += d; T.push([t, k]); }, ev = this.ev = []; this.sop = null; this.boc = []; this.fioT = null; this.serra = null; this.mast = [];
    const sopra = (d) => { vai(d, 'S'); this.sop = [t + .12, t + .8]; ev.push([t + .12, 'sopra']); vai(.86, 'S'); }, morde = (k) => { vai(.09, 'D'); this.boc.push(t); ev.push([t, 'morde', k]); vai(.13, 'D'); this.fioT = J.fio || k === 'fio' ? t : this.fioT; };
    if (mao) { const g = J.puxa || 1; if (o.quente) sopra(emenda ? .3 : .42); vai(emenda ? .24 : .36, 'C'); morde(1); vai(.17 * g, 'T'); vai(.26, 'N'); this.mast.push(this.boc[0] + .16); this.solta = t + .28; vai(.75, 'N'); vai(.36, 'A'); }
    else {
      const e = this.q.partes?.c, n = o.n | 0, kk = this.kk = this.q.alvo(n, this.alvo ||= V()) || 'a'; this.esp = kk === 'c' && e?.ped ? e : null; this.dd = !!it.dedo; this.corta = !!(it.garfo && kk === 'n' && this.m); vai(emenda ? .27 : .34, 'B');
      if (this.esp) { vai(.1, 'B'); ev.push([t - .02, 'agarra']); if (o.quente) sopra(.42); vai(.4, 'C'); morde(1); vai(.4, 'T'); this.mast.push(this.boc[0] + .3); vai(.38, 'B'); ev.push([t, 'larga']); this.solta = t; vai(.3, 'A'); }
      else {
        if (this.corta) { this.serra = [t + .05, t + .78]; ev.push([t + .05, 'serra'], [t + .42, 'serra']); vai(.84, 'B'); } else { vai(.07, 'b'); vai(.09, 'B'); } ev.push([t - .05, 'pega']); if (o.mo && this.q.molho) { vai(.27, 'M'); vai(.09, 'm'); ev.push([t, 'molha']); vai(.12, 'M'); }
        if (o.quente) sopra(.32); vai(.32, 'C'); morde(kk === 'n' || kk === 'e' ? 'fio' : 1); this.mast.push(this.boc[0] + .15);
        if (this.dd && !J.mini) { vai(.18 * (J.puxa || 1), 'T'); vai(.22, 'N'); vai(.42, 'N'); vai(.24, 'C'); morde(2); vai(.16, 'T'); this.solta = t + .06; vai(.34, 'A'); } else { vai(.2, 'T'); this.solta = t + .1; vai(.34, 'A'); }
      }
    }
    if (o.ult) { const a = this.limpa = [t - .3, t + 1.15]; ev.push([a[0] + .3, 'limpa']); t = a[1] + .12; T.push([t, 'A']); this.solta = t; } else this.limpa = null; this.T = T; this.fim = t; ev.sort((a, b) => a[0] - b[0]); this.L = L; return true;
  }
  // devolve o espeto ao prato e guarda faca, guardanapo e fio
  arruma() { const e = this.esp; if (e && this.eO) { e.position.copy(this.eO.p); e.quaternion.copy(this.eO.q); this.eO = null; this.q.come?.(this.q.feito); if (this.p.tl) this.p.tl.visible = true; } this.esp = null; this.preso = 0; for (const k of ['fc', 'gd', 'fl']) if (this[k]) this[k].visible = false; }
  para() { if (this.t < 0) return; this.t = -1; this.arruma(); this.solta1(); const p = this.p, I = p.item; if (I && this.mao && I.tipo?.startsWith('dog')) this.encaixa(I, 0); if (!I?.prato && p.tl) p.tl.visible = true; if (!this.it?.prato || p.tl?.poe) p.tl?.poe?.(null); if (this.eu1) p.G.jog.nod = 0; if (this.mast?.length) { const r = p.av.rosto; if (r) r.masc = Math.max(r.masc, .9); } }
  some() { this.para(); for (const k of ['fc', 'gd', 'fl']) { const o = this[k]; if (o) { o.removeFromParent(); if (k === 'fl') o.geometry.dispose(); this[k] = null; } } }
  // dogao: atravessado na mao parada, de ponta para a boca na hora de comer
  encaixa(I, k) { q1.setFromAxisAngle(a1.set(1, 0, 0), PI / 2 - .12); q2.setFromAxisAngle(UP, PI); I.quaternion.slerpQuaternions(q1, q2, k); I.position.set(8.2, 4.4 + (I.raio || 0) * 100 * (1 - .35 * k), .5); }
  // ---------- salgado, lanche e dogao: k = ponto da mordida, inc = quanto deita para a boca
  poeMao(P, K, inc, lado) {
    const I = this.p.item, J = this.J, { F, D, U } = this; if (J.dog) { const a = .3 + inc; P.f.copy(D).negate().addScaledVector(F, .22 + lado).normalize(); a5.copy(U).multiplyScalar(Math.cos(a)).addScaledVector(F, Math.sin(a)); P.p.copy(a5).addScaledVector(P.f, -a5.dot(P.f)).normalize(); }
    else { a5.copy(U).multiplyScalar(Math.cos(inc)).addScaledVector(F, -Math.sin(inc)).addScaledVector(D, lado).normalize(); P.f.copy(F).multiplyScalar(.85).addScaledVector(D, -.5); P.f.addScaledVector(a5, -P.f.dot(a5)).normalize(); P.p.crossVectors(a5, P.f); }
    const z = a4.crossVectors(P.f, P.p); a5.copy(this.kc).applyQuaternion(I.quaternion).addScaledVector(I.position, .01); P.w.copy(K).addScaledVector(P.f, -a5.x).addScaledVector(P.p, -a5.y).addScaledVector(z, -a5.z); return P;
  }
  poseMao(k, P) {
    const J = this.J, M = this.M, g = J.puxa || 1, o = a3; if (k === '0') return this.revela(this.de, P); if (k === 'A') { if (!this.eu1) return this.revela(this.i, P); const c = this.p.G.cam; c.localToWorld(P.w.set(.27, -.25, -.43)); const f = this.dir(P.f, .85, -.5, 0); P.p.crossVectors(a1.copy(this.U), f).normalize(); return P; }
    const e = this.eu1 ? 1 : 0, i = J.inc || 0; if (k === 'S') return this.poeMao(P, this.pt(o, M, e ? .15 : .105, .012, e ? .002 : -.012), J.dog ? 0 : i * .62, 0); if (k === 'C') return this.poeMao(P, this.pt(o, M, .028, 0, -.004), i, 0); if (k === 'D') return this.poeMao(P, this.pt(o, M, e ? -.012 : -.016, 0, 0), i, 0);
    if (k === 'T') return this.poeMao(P, this.pt(o, M, .085 * g, .012 * this.lado, -.03 * g), i - (J.dog ? -.1 : .34), .13 * this.lado * (J.gira ? 1.8 : 1)); return this.poeMao(P, this.pt(o, M, e ? .2 : .15, .06, e ? -.055 : -.13), J.dog ? .05 : i * .34, 0);
  }
  // ---------- prato: ponta da colher, do garfo ou da pinca dos dedos no lugar certo. l = comprimento do pedaco na pinca
  ponta(P, t, l = 0) { P.p.crossVectors(UP, P.f).normalize(); const dd = this.dd || this.esp; P.w.copy(t).addScaledVector(P.f, dd ? -.104 : -.19).addScaledVector(P.p, dd ? -.052 : -.034); if (dd) { P.w.addScaledVector(a4.crossVectors(P.f, P.p), -.019); if (l) P.w.addScaledVector(P.f, -.717 * l).addScaledVector(P.p, -.697 * l); } return P; }
  // espeto: a mao segura o cabo e a carne da vez fica no ponto K. a = rumo da ponta
  poeEsp(P, K, a) { const x = this.cabo - this.xc; this.dir(P.f, .1, -.78, .06); P.p.crossVectors(UP, P.f).normalize(); (P.a ||= V()).copy(a); a4.crossVectors(P.f, P.p); P.w.copy(K).addScaledVector(a, -x).addScaledVector(P.f, -.104).addScaledVector(P.p, -.052).addScaledVector(a4, -.019); return P; }
  posePrato(k, P) {
    const { O, M, q, m } = this, o = a3, e = this.eu1 ? 1 : 0, g = this.J.puxa || 1; if (k === '0') return this.revela(this.de, P);
    if (k === 'A') { this.dir(P.f, .72, -.6, -.12); if (m) return this.ponta(P, this.pt(o, m.p, -.03, .17, .1)); P.p.crossVectors(UP, P.f).normalize(); this.pt(P.w, O, .33, .25, -.36); return P; }
    if (this.esp) { if (k === 'B') { this.dir(P.f, .3, -.72, -.45); this.esp.localToWorld(o.set(this.cabo, .004, 0)); if (this.eO) { m1.compose(this.eO.p, this.eO.q, a5.set(1, 1, 1)); o.set(this.cabo, .004, 0).applyMatrix4(m1); q.localToWorld(o); } const r = this.ponta(P, o); (P.a ||= V()).copy(this.eA || a5.set(-1, 0, 0)); return r; } const a = this.dir(a2, -.34, -.93, .05).clone(); if (k === 'S') return this.poeEsp(P, this.pt(o, M, .1, 0, -.012), a); if (k === 'C') return this.poeEsp(P, this.pt(o, M, .02, .0, -.002), a); if (k === 'D') return this.poeEsp(P, this.pt(o, M, .004, 0, 0), a); return this.poeEsp(P, this.pt(o, M, .055, .13, -.02), this.dir(a2, -.2, -.96, .14).clone()); }
    const l = this.dd ? this.lp || 0 : 0; if (k === 'B' || k === 'b') { this.dir(P.f, .3, -.62, -.6); o.copy(this.alvo); if (k === 'b') o.y -= this.dd ? .006 : .013; return this.ponta(P, o); } if (k === 'M' || k === 'm') { q.localToWorld(o.set(...q.molho)); o.y += k === 'M' ? .035 : .006; this.dir(P.f, .3, -.5, -.72); return this.ponta(P, o, l * .55); }
    if (k === 'S') { this.dir(P.f, -.34, -.9, .04); return this.ponta(P, this.pt(o, M, e ? .13 : .1, .01, e ? .004 : -.012), l); } this.dir(P.f, -.52, -.8, k === 'T' ? -.02 : .1); if (k === 'C') return this.ponta(P, this.pt(o, M, .024, 0, -.006), l); if (k === 'D') return this.ponta(P, this.pt(o, M, this.dd ? -.01 : -.018, 0, 0), l); if (k === 'T') return this.ponta(P, this.pt(o, M, .075 * g, .02, -.03 * g), l); return this.ponta(P, this.pt(o, M, e ? .17 : .13, .05, e ? -.045 : -.1), l);
  }
  // ---------- mao esquerda
  esquerda(t, dt) {
    const E = this.E, L = this.nL, p = this.p, G = p.G, { F, D, U, M, O, m } = this; L.f ||= V(); L.p ||= V(); L.rp = 1; E.L = L; L.c = L.c0 ||= { v: .3, thumb: .3 }; const W = this.limpa, lp = W ? sm((t - W[0]) / .34) * (1 - sm((t - W[1] + .34) / .34)) : 0, livre = this.mao || m;
    // guardanapo: vem de baixo, passa de um lado ao outro da boca e some
    if (lp > .001 && livre) { const e = this.eu1 ? .05 : .03, s = Math.sin((t - W[0] - .34) * 11.5) * .024 * lp; if (!this.gd) { this.gd = new THREE.Mesh(guardaG(), guardaM()); } const H = p.av.bones.L_Hand; if (this.gd.parent !== H) { H.add(this.gd); this.gd.scale.setScalar(100); this.gd.position.set(10.2, 4.6, 0); } this.gd.visible = true; this.dir(L.f, -.12, .86, .42); this.dir(L.p, -1, -.08, 0); L.p.addScaledVector(L.f, -L.p.dot(L.f)).normalize(); this.pt(a1, M, e, s, -.012 + Math.abs(s) * .3).addScaledVector(L.f, -.1).addScaledVector(L.p, -.05); this.pt(a2, O, .2, -.27, -.5); L.lerpVectors(a2, a1, lp); L.c.v = .08; L.c.thumb = .12; return; }
    if (this.gd) this.gd.visible = false;
    if (this.mao) { // lanche grande: a outra mao e o espelho desta
      const k = this.J.duas ? this.wq : 0; if (k < .02) { E.L = null; return; } const R = this.R, I = p.item; a4.crossVectors(R.f, R.p); a5.copy(I.position).multiplyScalar(.01); a1.copy(R.w).addScaledVector(R.f, a5.x).addScaledVector(R.p, a5.y).addScaledVector(a4, a5.z); const vira = (v, o) => o.copy(v).addScaledVector(D, -2 * v.dot(D)); a2.subVectors(R.w, a1); vira(a2, L).add(a1); vira(R.f, L.f); vira(R.p, L.p); if (this.J.dog) L.addScaledVector(F, .05).addScaledVector(U, .004); else L.addScaledVector(D, -.012); L.addScaledVector(U, -.2 * (1 - k)).addScaledVector(D, -.12 * (1 - k)); L.c.v = this.J.dog ? .5 : .42; L.c.thumb = .35; return;
    }
    if (!m) { const sb = .03 * Math.sin(lim(t / 1.3, 0, 1) * PI); this.pt(L, O, .36, -.17, -.37 + sb); this.dir(L.f, .6, .8, 0); L.p.copy(UP); L.c.v = .12; L.c.thumb = .2; return; }
    this.pt(a1, m.p, -.1, -.2, .035); this.dir(L.f, 1, .55, 0); L.p.set(0, -1, 0); L.c.v = .25; L.c.thumb = .3; const S = this.serra; if (S) {
      const k = sm((t - S[0] + .3) / .3) * (1 - sm((t - S[1]) / .4)), on = t > S[0] && t < S[1], vv = on ? Math.sin((t - S[0]) * 17) * .017 : 0; if (!this.fc) { this.fc = new THREE.Mesh(faca(), aco()); } const H = p.av.bones.L_Hand; if (this.fc.parent !== H) { H.add(this.fc); this.fc.scale.setScalar(100); this.fc.position.set(8.8, 3.3, 0); this.fc.rotation.set(0, 0, -PI / 2); } this.fc.visible = true;
      this.dir(a4, .58, .62, -.52); L.f.lerp(a4, k).normalize(); a2.crossVectors(L.f, UP).normalize(); L.p.lerp(a2, .85).addScaledVector(L.f, -L.p.dot(L.f)).normalize(); a5.copy(this.alvo).addScaledVector(D, -.012); a5.y += .004 - (on ? .006 * (t - S[0]) : 0); a5.addScaledVector(L.f, -.2 + vv).addScaledVector(L.p, -.033); L.lerpVectors(a1, a5, k); L.y += .035 * Math.sin(k * PI); L.c.v = .82; L.c.thumb = .8; if (t > S[1] + .4) this.fc.visible = true; return;
    } L.copy(a1);
  }
  passo(dt) {
    if (this.t < 0) return null; const p = this.p, G = p.G, I = p.item, o = this.o; if (!I || p.rag.on || p.golpe || p.segurando || (!this.mao && !this.q?.parent) || (this.m && Math.hypot(this.m.p.x - p.pos.x, this.m.p.z - p.pos.z) > 1.5)) { this.para(); return null; }
    this.t += dt; const t = this.t; if (t >= this.fim) { this.para(); o.ev?.('fim'); return null; } this.quadro(this.mao); const T = this.T, J = this.J; for (const e of this.ev) if (!e.ok && t >= e[0]) { e.ok = 1; this.acontece(e[1], e[2]); if (this.t < 0) return null; }
    if (this.mao) { const ez = sm(t / .34) * (1 - sm((t - this.fim + .36 + (this.limpa ? 1.27 : 0)) / .36)); this.wq = Math.max(this.wq > ez && t < .4 ? this.wq : 0, ez); if (J.dog) this.encaixa(I, this.wq); const b = I.boca; if (b) { if (t <= dt * 1.01) this.kc.copy(b); else this.kc.lerp(b, 1 - Math.exp(-dt * 9)); } } else if (!this.esp && t < this.boc[0] - .5 && !this.ja.pega) this.q.alvo(o.n | 0, this.alvo);
    if (this.esp && !this.eO) { this.cabo = .1; const v = this.esp.ped.find((x) => x.visible); this.xc = v ? v.position.x : -.098; }
    let i = 0; while (i < T.length - 2 && t > T[i + 1][0]) i++; const [ta, ka] = T[i], [tb, kb] = T[i + 1], k = sm((t - ta) / Math.max(.001, tb - ta)), Z = (n) => { const P = (this.P[n] ||= novaPose()); return this.mao ? this.poseMao(n, P) : this.posePrato(n, P); }, A = Z(ka), B = ka === kb ? A : Z(kb), R = this.R; R.w.lerpVectors(A.w, B.w, k); R.f.lerpVectors(A.f, B.f, k).normalize(); R.p.lerpVectors(A.p, B.p, k); R.p.addScaledVector(R.f, -R.p.dot(R.f)).normalize();
    const d = A.w.distanceTo(B.w); if (d > .1 && ka !== 'D') { const h = Math.sin(k * PI); R.w.addScaledVector(this.U, (this.mao ? -.012 : .02) * h).addScaledVector(this.D, .035 * h); } if (this.serra && t > this.serra[0] && t < this.serra[1]) R.w.y += .0015 * Math.sin((t - this.serra[0]) * 34);
    // espeto na mao: acompanha os dedos e volta para o lugar
    if (this.preso) { const e = this.esp, a = a1.lerpVectors(A.a || a2.set(-1, 0, 0), B.a || a2, k).normalize().clone(); a4.crossVectors(R.f, R.p); a5.copy(R.w).addScaledVector(R.f, .104).addScaledVector(R.p, .052).addScaledVector(a4, .019).addScaledVector(a, this.cabo); this.q.worldToLocal(a5); const w = this.q.getWorldQuaternion(q1).invert(); a.applyQuaternion(w); q2.setFromUnitVectors(a3.set(-1, 0, 0), a); if (e.parent === this.q) { e.position.copy(a5); e.quaternion.copy(q2); } if (kb === 'B' && !this.larg) { e.position.lerp(this.eO.p, k * k); e.quaternion.slerp(this.eO.q, k * k); } }
    const E = this.E; E.R.copy(R.w); E.R.f = R.f; E.R.p = R.p; E.R.rp = 1; const pin = this.dd || this.esp, seg = t > T[1][0] && t < this.boc.at(-1); E.R.c = E.R.c0 ||= {}; if (this.mao) { E.R.c.v = J.dog ? .75 - .22 * this.wq : .75; E.R.c.thumb = J.dog ? .5 - .2 * this.wq : .5; } else { E.R.c.v = pin ? seg || this.preso ? .54 : .34 : .8; E.R.c.thumb = pin ? seg || this.preso ? .5 : .22 : .9; } this.esquerda(t, dt);
    this.cara(t, dt); if (this.m) this.debruca(E, dt); this.puxaFio(t, dt); return E;
  }
  // o prato ficou longe na mesa: o tronco se inclina ate a mao alcancar e volta quando ela sobe
  debruca(E, dt) { const B = this.p.av.bones; let q = -.3; for (const [o, H, r] of [[E.R, B.R_UpperArm, .5], [this.serra && this.t < this.serra[1] + .1 ? E.L : null, B.L_UpperArm, .5]]) if (o) q = Math.max(q, a1.setFromMatrixPosition(H.matrixWorld).distanceTo(o) - r); this.lm = lim((this.lm || 0) + (q > 0 ? q * 13 : q < -.05 ? Math.max(-2.8, (q + .05) * 14) : 0) * dt, 0, .62); E.ln += this.lm; this.cab += .62 * this.lm; }
  // rosto, cabeca, tronco e a camera de quem come
  cara(t, dt) {
    const p = this.p, G = p.G, r = p.av.rosto, S = this.sop, sp = S ? sm((t - S[0]) / .1) * (1 - sm((t - S[1] + .12) / .12)) : 0; let ab = 0, bt = 0, mv = 0; for (const b of this.boc) { ab = Math.max(ab, sm((t - b + .26) / .16) * (1 - sm((t - b) / .07))); const u = t - b; bt += u > -.1 && u < .34 ? Math.sin(sm((u + .1) / .44) * PI) : 0; } for (const m of this.mast) if (t > m) mv = sm((t - m) / .15) * (1 - ab); if (this.limpa && t > this.limpa[0] + .2) mv *= .3; if (r) { const g = (r.gu ||= {}); g.v = 1; g.a = ab; g.s = sp; g.m = mv; }
    const perto = this.mao ? this.wq : lim(sm((t - this.boc[0] + .5) / .35) * (1 - sm((t - this.boc.at(-1) - .1) / .3)), 0, 1); this.cab = -.09 * perto - .13 * bt + .02 * mv * Math.sin(t * 8.6); this.E.ln = .045 * perto + .035 * bt - .02 * sp; if (this.eu1) G.jog.nod = -.03 * bt - .012 * perto + .0026 * mv * Math.sin(t * 8.6) + .006 * sp;
    // fumacinha enquanto esta quente; o sopro leva ela embora
    if (this.o.quente && t < this.boc[0] - .1 && (this.tf = (this.tf || 0) - dt) <= 0) { const c = G.cam.position; this.tf = sp > .2 ? .045 : .15; if (c.distanceToSquared(p.pos) < 40) { const a = this.noPonto(a1), F = this.F, k = sp > .2 ? 1 : 0; G.fx.solta(a.x + (Math.random() - .5) * .03, a.y + .008, a.z + (Math.random() - .5) * .03, { forma: 1, cor: [.95, .93, .9], a: k ? .5 : .36, tam: .026, cresce: .1, vida: k ? .5 : .85, g: 0, arrasto: 1.6, vx: F.x * k * .75 + (Math.random() - .5) * .05, vy: k ? .06 : .13, vz: F.z * k * .75 + (Math.random() - .5) * .05 }); } }
  }
  // onde a comida esta agora
  noPonto(o) { const p = this.p, R = this.R; if (this.mao) { const I = p.item; a4.crossVectors(R.f, R.p); a5.copy(this.kc).applyQuaternion(I.quaternion).addScaledVector(I.position, .01); return o.copy(R.w).addScaledVector(R.f, a5.x).addScaledVector(R.p, a5.y).addScaledVector(a4, a5.z); } a4.crossVectors(R.f, R.p); if (this.dd || this.esp) { o.copy(R.w).addScaledVector(R.f, .104).addScaledVector(R.p, .052).addScaledVector(a4, .019); if (this.esp) return o.copy(this.M); return o.addScaledVector(R.f, .717 * (this.lp || 0)).addScaledVector(R.p, .697 * (this.lp || 0)); } return o.copy(R.w).addScaledVector(R.f, .19).addScaledVector(R.p, .034); }
  puxaFio(t, dt) {
    const u = this.fioT === null ? -1 : t - this.fioT, f = this.fl; if (u < 0 || u > .75) { if (f) f.visible = false; return; } const b = this.noPonto(a4.clone()), M = this.M, d = b.distanceTo(M); if (this.rompe || d < .006) { if (f && this.rompe) f.visible = false; if (u < .05) this.rompe = 0; return; } const mx = .15 * Math.min(1.2, this.J.fio || .8); if (d > mx || u > .55) { this.rompe = 1; if (f) f.visible = false; return; } if (!f) { this.fl = fio(); p_add(this.p.G, this.fl); } estica(this.fl, this.eu1 ? a5.copy(M).addScaledVector(this.U, -.012) : M, b, .0034 * (1 - .62 * d / mx), .012 + .05 * u * (1 - d / mx));
  }
  acontece(k, v) {
    const p = this.p, G = p.G, o = this.o, J = this.J, som = G.som, pos = p.eu ? null : p.pos, vol = p.eu ? 1 : .7, al = () => .92 + Math.random() * .16; this.ja[k] = 1;
    if (k === 'sopra') som.toca('sopro', pos, .6 * vol, al()); else if (k === 'serra') som.toca('serra', pos, .5 * vol, al()); else if (k === 'limpa') som.toca('papel', pos, .5 * vol, al()); else if (k === 'molha') som.toca('mexe', pos, .3 * vol, .8);
    else if (k === 'agarra') { const e = this.esp; if (!e) return; this.eO = { p: e.position.clone(), q: e.quaternion.clone() }; e.getWorldQuaternion(q1); this.eA = V().set(-1, 0, 0).applyQuaternion(q1); this.preso = 1; if (p.tl) p.tl.visible = false; som.toca('mexe', pos, .25 * vol, 1.1); }
    else if (k === 'larga') this.arruma(); else if (k === 'pega') { this.solta1(); p.tl?.poe?.(this.kk); p.tl?.morde?.(1); this.lp = p.tl?.comp || 0; som.toca(this.dd ? 'mexe' : 'garfo', pos, .35 * vol, al()); o.ev?.('pega'); }
    else if (k === 'morde') {
      this.solta1(); const ult = v === 2 || this.boc.length < 2 || this.mao; this.rompe = 0; const a = this.noPonto(a4.clone()); if (!this.mao && !this.esp) { if (ult) p.tl?.poe?.(null); else { p.tl?.morde?.(.5); this.lp *= .5; } } if (this.esp) o.ev?.('pega'); if (J.croc) som.toca('croc', pos, .62 * vol * Math.min(1, J.croc), al() * (1.1 - .12 * J.croc)); else som.toca('nhac', pos, .5 * vol, al()); som.toca('mastiga', pos, .62 * vol, .92 + Math.random() * .2, false, .24);
      if (G.cam.position.distanceToSquared(p.pos) < 60 && (this.mao || this.dd)) { G.fx.jato(J.croc ? 9 : 5, a.x, a.y - .006, a.z, { cor: J.cor, tam: .0055, f: .28, e: .012, vida: .55 }); if (J.pinga && Math.random() < .7) G.fx.jato(2, a.x, a.y - .02, a.z, { cor: [.72, .08, .04], tam: .009, f: .05, e: .01, vida: .7 }); } o.ev?.('morde', ult);
    }
  }
}
const p_add = (G, o) => { o.layers.enable?.(0); G.scene.add(o); };
