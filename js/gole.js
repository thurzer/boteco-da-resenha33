// Beber de corpo inteiro (o que os amigos e a camera de fora veem): a borda do copo encosta na boca e a cabeca vai para tras. Comer mora em mordida.js.
import * as THREE from 'three'; import { pegada } from './corpo.js'; import { Mordida } from './mordida.js'; import { ITEM } from './itens.js';
const V = () => new THREE.Vector3(), lim = (x, a, b) => (x < a ? a : x > b ? b : x), sm = (x) => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
const cA = V(), cE = V(), cF = V(), cR = V(), cP = V(), cT = V(), cZ = V(), UP = new THREE.Vector3(0, 1, 0), DN = new THREE.Vector3(0, -1, 0);
// ---------- parado com o prato: mao esquerda segura (ou ele fica na mesa) e a colher espera do lado
export function posePrato(E, dd, y, olho, m) {
  cE.copy(olho); cF.set(Math.sin(y), 0, Math.cos(y)); cR.set(-Math.cos(y), 0, Math.sin(y)); const p = (f, r, a, o) => o.copy(cE).addScaledVector(cF, f).addScaledVector(cR, r).setY(cE.y + a), L = E.L?.isVector3 ? E.L : (E.L = V()), R = E.R?.isVector3 ? E.R : (E.R = V()); L.f ||= V(); R.f ||= V(); R.p ||= V();
  if (!m) { p(.36, -.17, -.37, L); L.f.copy(cF).multiplyScalar(.6).addScaledVector(cR, .8); L.p = UP; L.c = { v: .12, thumb: .2 }; } else { L.copy(m.p).addScaledVector(cF, -.1).addScaledVector(cR, -.2); L.y += .035; L.f.copy(cF).addScaledVector(cR, .55).normalize(); L.p = DN; L.c = { v: .25, thumb: .3 }; }
  R.f.copy(cF).multiplyScalar(.72).addScaledVector(cR, -.6).addScaledVector(UP, -.12).normalize(); R.p.crossVectors(UP, R.f).normalize(); if (m) { cT.copy(m.p).addScaledVector(cR, .17).addScaledVector(cF, -.03); cT.y += .1; R.copy(cT).addScaledVector(R.f, dd ? -.104 : -.19).addScaledVector(R.p, dd ? -.052 : -.034); if (dd) R.addScaledVector(cZ.crossVectors(R.f, R.p), -.019); } else p(.33, .25, -.36, R); R.c = dd ? { v: .34, thumb: .22 } : { v: .8, thumb: .9 };
}
// ---------- medidas de cada copo: ponto que encosta na boca, no espaco do item
const MED = {}, GAR = { cerva: .0145, agua: .0145, guara: .026 }, cx = new THREE.Box3(), m4 = new THREE.Matrix4();
function mede(it) {
  const k = it.tipo; if (MED[k]) return MED[k]; let can = null; const inv = new THREE.Matrix4(); it.updateWorldMatrix(true, true); inv.copy(it.matrixWorld).invert(); const t = new THREE.Box3(); it.traverse((o) => { if (!o.isMesh || !o.geometry) return; const P = o.geometry.parameters; if (/Cylinder/.test(o.geometry.type) && P?.radiusTop < .004 && P.height > .1) can = new THREE.Vector3(0, P.height / 2, 0).applyMatrix4(o.matrixWorld).applyMatrix4(inv); o.geometry.boundingBox || o.geometry.computeBoundingBox(); t.union(cx.copy(o.geometry.boundingBox).applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld))); });
  const c = t.getCenter(V()), h = t.getSize(V()).multiplyScalar(.5); return (MED[k] = { can, c, h, topo: t.max.y, raio: GAR[k] || Math.min(h.x, h.z) });
}
export class Gole {
  constructor(p) { this.p = p; this.m = new Mordida(p); this.t = -1; this.cab = 0; this.R = V(); this.R.f = V(); this.R.p = V(); this.R.c = { v: .75, thumb: .5 }; this.i = { w: V(), f: V(), p: V() }; this.E = {}; }
  get on() { return this.t >= 0 || this.m.on; }
  // comida: d vem de quem esta comendo (1 quente, 2 molho, 4 ultima, 8.. quantas ja foram). acha o prato na mesa se for o caso
  come(d) { const p = this.p, I = p.item, id = I.tipo.replace('dd_', ''); let it = ITEM[id], m = null; if (!I.prato && (I.tipo === 'talher' || I.tipo === 'garfo' || I.tipo.startsWith('dd_'))) { let D = 1.3; for (const c of p.G.copos?.m?.values?.() || []) { const k = Math.hypot(c.p.x - p.pos.x, c.p.z - p.pos.z); if (k < D && c.g.alvo && (it ? c.it === it : c.it?.com && !c.it.dedo && !c.it.garfo === (I.tipo !== 'garfo'))) { D = k; m = c; } } if (!m) return false; it = m.it; } if (!it?.com) return false; return this.m.comeca(it, { quente: d & 1, mo: d & 2, ult: d & 4, n: d >> 3 || Math.max(0, Math.round((1 - ((m ? m.niv : p.niv) ?? 1)) * it.gole)), m }); }
  comeca(it) { const p = this.p; if (!p.item || !p.av.ready || p.rag.on || p.corpo.extra) return false; const H = p.av.bones.R_Hand; H.updateWorldMatrix(true, false); const i = this.i, e = H.matrixWorld.elements; p.root.worldToLocal(i.w.setFromMatrixPosition(H.matrixWorld)); const q = p.root.quaternion.clone().invert(); i.f.set(e[0], e[1], e[2]).normalize().applyQuaternion(q); i.p.set(e[4], e[5], e[6]).normalize().applyQuaternion(q); this.it = it; this.t = 0; this.b = null; p.jeito?.usa(null); return true; }
  para() { this.t = -1; this.cab = 0; this.m.para(); }
  passo(dt) {
    if (this.m.on) { const E = this.m.passo(dt); this.cab = this.m.cab; if (E) return E; } if (this.t < 0) { this.cab *= Math.exp(-dt * 8); return null; } const p = this.p, I = p.item; if (!I || p.rag.on || p.golpe || p.segurando) { this.para(); return null; } this.t += dt; return this.copo(I); }
  copo(I) {
    const p = this.p, t = this.t, com = this.it?.com; if (t > 1.62) { this.para(); return null; } const s = sm(t / .44) * (1 - sm((t - 1.04) / .5)), M = mede(I), y = p.yaw, seg = sm((t - .4) / .55) * (1 - sm((t - 1.02) / .35)), vz = 1 - lim(p.niv, 0, 1), inc = com ? .12 * s : M.can ? .3 * s : s * .62 + seg * (.28 + .62 * vz);
    this.cab = com ? -.1 * s + .16 * Math.sin(lim((t - .5) / .3, 0, 1) * 3.14) * -1 : M.can ? -.1 * s : s * .1 + seg * (.16 + .34 * vz); const P = pegada(y, inc), R = this.R, H = p.av.bones.Head; cF.set(Math.sin(y), 0, Math.cos(y));
    // deslocamento do punho ate o ponto que encosta na boca, com a mao ja na pose final
    const f = P.f.clone().normalize(), pl = P.p.clone().addScaledVector(f, -P.p.dot(f)).normalize(), z = cP.crossVectors(f, pl); const q = I.quaternion; cT.copy(cF).negate(); cA.set(cT.dot(f), cT.dot(pl), cT.dot(z)).applyQuaternion(q.clone().invert()); // rumo do rosto no espaco do item
    if (M.can) cA.copy(M.can); else if (com) cA.set(M.c.x + Math.sign(cA.x) * M.h.x * Math.abs(cA.x) * .55, M.c.y + M.h.y * .1, M.c.z + Math.sign(cA.z) * M.h.z * Math.abs(cA.z) * .55); else { const l = Math.hypot(cA.x, cA.z) || 1; cA.set(cA.x / l * M.raio, M.topo - .004, cA.z / l * M.raio); }
    cA.applyQuaternion(q).add(cE.copy(I.position).multiplyScalar(.01)); cT.set(com ? 4.9 : 5.3, M.can || M.raio < .03 ? 12.7 : 11.7, 0); H.localToWorld(cT); cT.addScaledVector(f, -cA.x).addScaledVector(pl, -cA.y).addScaledVector(z, -cA.z);
    const i = this.i; cE.copy(i.w); p.root.localToWorld(cE); R.lerpVectors(cE, cT, s); R.addScaledVector(cF, .07 * Math.sin(s * 3.14)); cE.copy(i.f).applyQuaternion(p.root.quaternion); R.f.lerpVectors(cE, f, s).normalize(); cE.copy(i.p).applyQuaternion(p.root.quaternion); R.p.lerpVectors(cE, pl, s).normalize(); R.c.v = .75; R.rp = s > .6 ? 1 : 0; this.E.R = R; this.E.L = null; this.E.ln = com ? .05 * s : -.05 * seg; return this.E;
  }
}
