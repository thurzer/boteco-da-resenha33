// Alto-falantes de verdade na frente das caixas: borda de borracha, cone e domo que pulam na batida.
import * as THREE from 'three'; import { lat, cor } from './itens.js';
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
export class Caixas {
  constructor(G) {
    this.G = G; const D = this.d = []; for (const x of [1.725, 4.125]) D.push([x, .45, 7.522, .148, 0, -1], [x, .79, 7.522, .082, 0, -1]); const z0 = G.L.paredao[2], x0 = G.L.paredao[0]; for (const a of [-.62, .62]) D.push([x0 + .004, .62, z0 + a, .485, 1, 0]); for (const a of [-.95, -.32, .32, .95]) D.push([x0 + .004, 1.62, z0 + a, .248, 1, 0]);
    const g = [[[1, 0], [1, .06], [.97, .1], [.9, .105], [.86, .07], [.84, .055]], [[.85, .055], [.6, .035], [.34, .012], [.3, .01]], [[.32, .01], [.3, .05], [.2, .085], [.1, .1], [0, .104]]], c = [cor(0x26262c, .55), cor(0x5c5f69, .5), cor(0xc9ccd4, .25, .9)];
    this.im = g.map((a, i) => { const k = new THREE.InstancedMesh(lat(a, 36), c[i], D.length); k.frustumCulled = false; G.scene.add(k); return k; }); this.pinta(0);
  }
  pinta(b, c = b) { this.d.forEach(([x, y, z, r, dx, dz], i) => { q.setFromUnitVectors(Y, d.set(dx, 0, dz)); this.im.forEach((k, j) => { const o = j ? (dx ? c : b) * r * .16 : 0; k.setMatrixAt(i, m.compose(p.set(x + dx * o, y, z + dz * o), q, s.setScalar(r))); }); }); for (const k of this.im) k.instanceMatrix.needsUpdate = true; }
  // o par do palco segue a vitrola; o paredao da rua segue a TV quando ela esta passando por ele
  passo() { const G = this.G, S = G.som, t = S.dk === 0 ? -1 : S.batida(), b = t >= 0 ? Math.exp(-(t % 1) * 5.5) : 0, c = G.jog?.x > -8 ? 0 : G.cine?.noPar ? G.cine.pulso() : G.gl?.pa?.[0] ? b : 0; if (b === this.b && c === this.c) return; this.b = b; this.c = c; this.pinta(b, c); }
}
