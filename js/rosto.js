// Rosto vivo: olhos que procuram quem esta perto, sobrancelha, palpebra, bochecha, boca que mastiga, careta de cachaca, dor, raiva e riso.
// Eixos da cabeca: x para cima, y para a frente, z para a esquerda da pessoa (em centimetros).
import * as THREE from 'three';
const N = { sobe: 0, sobe1: 1, franze: 2, canto: 3, dentes: 4, boca: 5, bico: 6, aperta: 7, abre: 8, fecha: 9, nariz: 10, triste: 11 }, Q = 12;
const H = { // cada humor: quanto cada musculo trabalha
  neutro: { canto: .16 }, leve: { canto: .5, aperta: .15 }, feliz: { canto: .8, dentes: .42, aperta: .4, sobe: .15 }, ri: { canto: .95, dentes: .85, boca: .42, aperta: .75, sobe: .3 }, grita: { boca: .85, franze: .7, nariz: .5, aperta: .3 },
  bravo: { franze: 1, nariz: .45, aperta: .35, triste: .3 }, dor: { franze: .9, aperta: 1, fecha: .75, nariz: .8, dentes: .5, boca: .22 }, susto: { sobe: 1, sobe1: .3, abre: 1, boca: .34 }, careta: { franze: .8, aperta: 1, fecha: .9, nariz: 1, dentes: .35, triste: .4 },
  gostou: { canto: .75, fecha: .55, sobe: .35, aperta: .2 }, duvida: { sobe1: 1, franze: .25, triste: .25, canto: .1 }, nega: { franze: .5, triste: .7, fecha: .15 }, zonzo: { fecha: .45, boca: .22, sobe: .5, triste: .2 }, dorme: { fecha: 1, boca: .3 }, mira: { franze: .45, aperta: .45 }, triste: { triste: 1, sobe: .35, fecha: .2 },
}, GE = { laugh: 'ri', cheer: 'grito', clap: 'feliz', wave: 'feliz', shrug: 'duvida', sitshrug: 'duvida', deny: 'nega', angry: 'bravo', nervoso: 'bravo', think: 'mira', look: 'neutro', dance1: 'feliz', dance2: 'feliz', dance3: 'feliz', dance4: 'feliz' };
for (const k in H) { const a = new Float32Array(Q); for (const m in H[k]) a[N[m]] = H[k][m]; H[k] = a; }
const v = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), lim = (x, a, b) => (x < a ? a : x > b ? b : x), al = (a, b) => a + Math.random() * (b - a);
const NOMES = ['MMiddleEyebrow', 'LInnerEyebrow', 'RInnerEyebrow', 'LOuterEyebrow', 'ROuterEyebrow', 'LEyeBlinkTop', 'REyeBlinkTop', 'LEyeBlinkBottom', 'REyeBlinkBottom', 'LCheek', 'RCheek', 'LMouthCorner', 'RMouthCorner', 'LCaninus', 'RCaninus', 'MUpperLip', 'LUpperlip', 'RUpperlip', 'MNose', 'MJaw', 'LEye', 'REye', 'LMouthBottom', 'RMouthBottom', 'MBottomLip', 'LMasseter', 'RMasseter', 'MTongue'];
const PISCA = [.95, .25];
export const DOROSTO = new Set(NOMES);
export class Rosto {
  constructor(A) { this.A = A; this.gu = null; this.ld = 0; const B = this.b = {}; for (const n of NOMES) { const o = A.bones[n]; if (o) B[n] = { o, p: o.position.clone(), q: o.quaternion.clone() }; } this.ok = !!(B.MJaw && B.LEye && B.REye); this.e = new Float32Array(Q); this.a = new Float32Array(Q); this.e[N.canto] = .16; this.h = null; this.th = 0; this.masc = 0; this.eng = 0; this.oy = 0; this.op = 0; this.ay = 0; this.ap = 0; this.tm = 0; this.mx = 0; this.my = 0; this.tv = Math.random() * 2; this.quem = null; this.pis = Math.random() * 4; this.dup = 0; this.gosto = Math.random() < .5 ? 1 : 0; this.t = Math.random() * 9; this.longe = 0; this.fala = 0; this.li = 0; this.min = 4 + Math.random() * 6; this.minH = null; this.minT = 0; }
  // humor por um tempo; o de peso maior ganha
  sente(h, t = 1.2, peso = 1) { if (!H[h] || (this.th > 0 && this.peso > peso)) return; this.h = h; this.th = t; this.peso = peso; }
  // deu um gole ou uma mordida (quem esta longe tambem ve, pelo nivel do copo)
  engole(it) { if (it?.com) { this.masc = it.prato ? 2.9 : 2.5; this.atr = it.prato ? .42 : 0; } else { this.eng = .9; const f = it?.alc || 0; if (f > .1) this.dep = { h: 'careta', t: 1.15, em: .85 }; else if (Math.random() < .55) this.dep = { h: 'gostou', t: 1.3, em: .95 }; } }
  mv(n, u, f, l) { const s = this.b[n]; if (s) s.o.position.set(s.p.x + u, s.p.y + f, s.p.z + l); }
  // sinal de truco: 0 ponta da lingua, 1 bochecha cheia, 2 sobrancelhas, 3 pisca um olho so
  sinal(n) { this.sg = n; this.sgt = 1.15; this.sente('neutro', 1.3, 3); }
  // procura para onde olhar: quem fala, quem esta perto, a camera
  acha(p) {
    const G = p.G, A = this.A, Hd = A.bones.Head; let m = null, D = 1e9; const testa = (id, x, y, z, k) => { v.set(x, y, z); const d = Hd.worldToLocal(v), l = d.length() / 100; if (l > 4.6 || l < .25) return; const an = Math.hypot(Math.atan2(d.z, d.y), .8 * Math.atan2(d.x - 11, Math.hypot(d.y, d.z))); if (an > .85) return; const s = an + l * .12 - k; if (s < D) { D = s; m = id; } };
    for (const o of G.todos()) { if (o === p || !o.av?.ready || o.rag?.on) continue; const eu = o.eu, c = G.cam.position; if (eu && !G.jog.terc) testa(o, c.x, c.y, c.z, .25); else testa(o, o.pos.x, o.root.position.y + (o.av.hO || 1.4) + .2, o.pos.z, o.av.talk > 0 || o.av.vol > .02 ? .6 : 0); } return m;
  }
  olhar(dt, p) {
    const A = this.A, l = A.look, Hd = A.bones.Head; this.tv -= dt;
    if (this.tv <= 0) { this.quem = p?.G?.todos && Math.random() < .72 ? this.acha(p) : null; this.tv = this.quem ? al(1.4, 4) : al(.5, 1.7); if (!this.quem) { this.ay = al(-.32, .32); this.ap = al(-.2, .08); } }
    let y = this.ay, b = this.ap; const o = this.quem; if (o) { const G = p.G, c = G.cam.position; if (o.eu && !G.jog.terc) v.copy(c); else v.set(o.pos.x, o.root.position.y + (o.av?.hO || 1.4) + .19, o.pos.z); Hd.worldToLocal(v); v.x -= 11; const y1 = Math.atan2(v.z, v.y), b1 = Math.atan2(v.x, Math.hypot(v.y, v.z)); if (Math.abs(y1) > .95 || Math.abs(b1) > .7) { this.quem = null; this.tv = .2; } else { y = y1; b = b1; } }
    else { y += lim(l.yaw - l.cy, -.6, .6) * .8; } // vai virar a cabeca: o olho chega antes
    if (this.baixo > 0) { this.baixo -= dt; y = 0; b = -.42; }
    this.tm -= dt; if (this.tm <= 0) { this.tm = al(.35, 1.3); this.mx = al(-.035, .035); this.my = al(-.02, .02); } const beb = p?.b || 0; y = lim(y + this.mx, -.52, .52); b = lim(b + this.my, -.42, .3); if (Math.abs(y - this.oy) > .42 && this.pis > .3 && Math.random() < .5) this.pis = .13;
    const k = 1 - Math.exp(-dt * (30 - 22 * Math.min(1, beb))); this.oy += (y - this.oy) * k; this.op += (b - this.op) * k; const w = beb > .7 ? Math.sin(this.t * 1.3) * .05 * beb : 0;
    q.setFromAxisAngle(X, this.oy + w).multiply(q2.setFromAxisAngle(Z, -this.op)); for (const n of ['LEye', 'REye']) { const s = this.b[n]; s.o.quaternion.copy(q).multiply(s.q); }
  }
  // qual humor vale agora
  alvo(dt, p) {
    const A = this.A, E = this.a; this.th -= dt; let h = this.th > 0 ? H[this.h] : null; if (this.dep && (this.dep.em -= dt) <= 0) { this.sente(this.dep.h, this.dep.t, 1); this.dep = null; }
    if (p) { if (p.rag?.on) h = p.rag.sobe ? H.dor : p.rag.t > .5 ? H.dorme : H.dor; else if (p.zonzo > 0) h = H.zonzo; else if (p.preso) h = H.dor; else if (!h) { if (p.golpe) h = H.grita; else if (p.guarda || p.segurando || p.carrega > 0) h = H.bravo; } }
    if (!h && A.emote) { const g = GE[A.emote.name]; h = g === 'grito' ? (Math.sin(this.t * 2.1) > -.2 ? H.ri : H.feliz) : H[g]; }
    if (!h) { this.min -= dt; if (this.min <= 0) { this.min = al(5, 14); this.minH = ['leve', 'duvida', 'leve', 'mira', 'feliz'][(Math.random() * 5) | 0]; this.minT = al(1, 2.6); } if (this.minT > 0) { this.minT -= dt; h = H[this.minH]; } }
    h ||= this.quem && !(p?.guarda) ? H.leve : H.neutro; const b = Math.min(1.2, p?.b || 0); for (let i = 0; i < Q; i++) E[i] = h[i]; if (b > .25) { E[N.fecha] = Math.max(E[N.fecha], .3 * b + .1 * b * Math.sin(this.t * .7)); E[N.sobe] += .35 * b * (.5 + .5 * Math.sin(this.t * .43)); E[N.boca] += .06 * b; }
  }
  // longe: rosto em repouso e nada para calcular
  repousa() { if (this.longe) return; this.longe = 1; for (const n in this.b) { const s = this.b[n]; s.o.position.copy(s.p); s.o.quaternion.copy(s.q); s.o.updateMatrix(); s.o.matrixAutoUpdate = false; } for (const m of this.A.morph) m.morphTargetInfluences.fill(0); }
  passo(dt, p, voz) {
    if (!this.ok) return; if (this.longe) { this.longe = 0; for (const n in this.b) this.b[n].o.matrixAutoUpdate = true; } this.t += dt; const e = this.e, E = this.a, A = this.A; this.alvo(dt, p); this.olhar(dt, p);
    // piscar: fecha rapido, abre devagar, as vezes duas seguidas
    this.pis -= dt; let bl = 0; if (this.pis < .17 && this.pis > 0) { const u = 1 - this.pis / .17; bl = u < .35 ? u / .35 : 1 - (u - .35) / .65; } if (this.pis < 0) this.pis = Math.random() < .16 ? .24 : al(1.7, 5.4);
    const g = this.gu?.v ? this.gu : null; if (g) { g.v = 0; if (g.m > .02) this.masc = Math.max(this.masc, .8 + g.m * .6); this.atr = 0; } let mast = 0, inf = 0, chL = 0, chR = 0; if (this.atr > 0) { this.atr -= dt; E[N.boca] = Math.max(E[N.boca], .7); this.baixo = 0; } else if (this.masc > 0) { this.masc -= dt; const u = this.t * 8.6, f = Math.min(1, this.masc * 2); mast = (.5 - .5 * Math.cos(u)) * .25 * f; this.li = Math.sin(u * .5) * .07 * f; inf = f * .5; { const l = Math.sin(this.t * 1.15); this.ld += ((l > .15 ? 1 : l < -.15 ? -1 : 0) - this.ld) * (1 - Math.exp(-dt * 5)); const p = .24 + .1 * Math.sin(u + .8); chL = f * p * Math.max(0, this.ld); chR = f * p * Math.max(0, -this.ld); } /* a comida passa de uma bochecha para a outra */ E[N.canto] *= .5; E[N.dentes] = 0; E[N.boca] = 0; if (this.masc <= 0) { this.eng = .42; this.sente('gostou', 1.2, .5); } } else this.li *= .8; if (this.eng > 0) { this.eng -= dt; E[N.bico] = .7; E[N.boca] = this.eng > .45 ? .16 : 0; E[N.canto] = 0; E[N.dentes] = 0; E[N.fecha] = Math.max(E[N.fecha], .3); }
    if (g) { if (g.a > .02) { E[N.boca] = Math.max(E[N.boca], 1.05 * g.a); E[N.bico] *= 1 - g.a; E[N.dentes] = Math.max(E[N.dentes], .3 * g.a); E[N.fecha] = Math.max(E[N.fecha], .22 * g.a); mast *= 1 - g.a; chL *= 1 - g.a; chR *= 1 - g.a; } if (g.s > .02) { E[N.bico] = 1 * g.s; E[N.boca] = .1 * g.s; E[N.dentes] = 0; E[N.canto] = 0; E[N.sobe] = Math.max(E[N.sobe], .4 * g.s); chL = chR = Math.max(chL, .34 * g.s * (1 - .5 * (this.sq = Math.min(1, (this.sq || 0) + dt * 1.6)))); } else this.sq = 0; } let sl = 0, bch = 0, sp = 0; if (this.sgt > 0) { this.sgt -= dt; const u = Math.min(1, Math.min(this.sgt, 1.15 - this.sgt) * 7); if (this.sg === 0) { sl = u; E[N.boca] = .16; } else if (this.sg === 1) bch = u; else if (this.sg === 2) { E[N.sobe] = 1.5; E[N.abre] = .8; } else { sp = u; E[N.canto] = .5; } bl = 0; }
    const k = 1 - Math.exp(-dt * (g ? 24 : 13)); for (let i = 0; i < Q; i++) e[i] += (E[i] - e[i]) * k;
    const [so, s1, fr, ca, de, bo, bi, ap, ab, fe, na, tr] = e, mv = (n, u, f, l) => this.mv(n, u, f, l), jaw = Math.min(g ? .4 : .34, bo * .32 + mast * .5 + voz * .2);
    mv('MMiddleEyebrow', so * .45 - fr * .42, 0, 0); for (const s of ['L', 'R']) { const d = s === 'L' ? 1 : -1, um = d === (this.gosto ? 1 : -1) ? s1 : -s1 * .25, sb = so + um; mv(s + 'InnerEyebrow', sb * .62 - fr * .5 + tr * .3, 0, -d * fr * .34); mv(s + 'OuterEyebrow', sb * .6 - fr * .1 - tr * .15, 0, 0); mv(s + 'EyeBlinkTop', ab * .28 + sb * .06 - (d > 0 ? sp * PISCA[0] : 0), 0, 0); mv(s + 'EyeBlinkBottom', ap * .24 + (d > 0 ? sp * PISCA[1] : 0), 0, 0);
      mv(s + 'Cheek', ap * .3 + ca * .16 + inf * .05 + (d > 0 ? sp * .35 : 0), ap * .1 + inf * .22 + (d > 0 ? bch * .5 + chL : chR), d * (inf * .25 + (d > 0 ? bch * .62 + chL * 1.5 : chR * 1.5))); mv(s + 'MouthCorner', ca * .52 - tr * .42 - jaw * .5, -ca * .16 + bi * .34, d * (ca * .42 - bi * .6)); mv(s + 'Caninus', na * .24 + ca * .1, 0, 0); mv(s + 'Upperlip', na * .2 + de * .24, bi * .26 + de * .06, -d * bi * .25); mv(s + 'MouthBottom', 0, 0, -d * bi * .3); mv(s + 'Masseter', 0, 0, d * (mast * .5 + (fr > .6 ? .06 : 0))); }
    mv('MTongue', sl * .1, sl * 2.7, 0); mv('MUpperLip', na * .16 + de * .2, bi * .32 + de * .06, 0); mv('MNose', na * .14, 0, 0); const J = this.b.MJaw; J.o.quaternion.copy(q.setFromAxisAngle(Z, jaw).multiply(q2.setFromAxisAngle(X, this.li))).multiply(J.q);
    const bx = this.op < -.08 ? Math.min(.38, (-.08 - this.op) * 1.05) : 0, lid = Math.min(1, Math.max(bl, fe, bx) + ap * .1);
    for (const m of A.morph) { const D = m.morphTargetDictionary, I = m.morphTargetInfluences; if (D.blink !== undefined) I[D.blink] = lid; if (D.talk !== undefined) I[D.talk] = voz * .5; if (D.o !== undefined) I[D.o] = voz * .45 * (.5 + .5 * Math.sin(this.t * 5.1)) + bi * .12; if (D.smile !== undefined) I[D.smile] = de; }
  }
}
