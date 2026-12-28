// Efeitos: gotas, faiscas, fumaca e lascas.
import * as THREE from 'three';
const N = 700, rnd = (a = 1) => (Math.random() * 2 - 1) * a;
export class Particulas {
  constructor(G) {
    this.G = G; const g = this.geo = new THREE.BufferGeometry(); this.p = new Float32Array(N * 3); this.c = new Float32Array(N * 4); this.s = new Float32Array(N * 2); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('cor', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('tam', new THREE.BufferAttribute(this.s, 2)); this.d = Array.from({ length: N }, () => ({ v: [0, 0, 0], t: 0, m: 1 })); this.i = 0;
    this.u = { esc: { value: 600 } }; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'attribute vec4 cor;attribute vec2 tam;varying vec4 vC;varying float vT;uniform float esc;void main(){vC=cor;vT=tam.y;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(160.,tam.x*esc/max(.05,-q.z));}', fragmentShader: `varying vec4 vC;varying float vT;void main(){vec2 p=gl_PointCoord-.5;float r=length(p),a;if(vT<.5)a=smoothstep(.5,.38,r);else if(vT<1.5)a=smoothstep(.5,.0,r)*.6;else{float g=atan(p.y,p.x)-1.5708;float k=cos(2.5132741*floor(.5+g/1.2566371)*.5-g);float w=mod(g+.6283185,1.2566371)-.6283185;float R=.46*cos(.6283185*1.9)/max(.2,cos(abs(w)-.6283185*1.9));a=smoothstep(R+.03,R-.03,r);}if(a*vC.a<.01)discard;gl_FragColor=vec4(vC.rgb,vC.a*a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); this.pts = new THREE.Points(g, m); this.pts.frustumCulled = false; this.pts.renderOrder = 6; G.scene.add(this.pts);
  }
  // forma: 0 gota, 1 fumaca, 2 estrela
  solta(x, y, z, o = {}) { const i = this.i = (this.i + 1) % N, d = this.d[i], c = o.cor || [1, 1, 1]; this.p.set([x, y, z], i * 3); this.c.set([c[0], c[1], c[2], o.a ?? 1], i * 4); this.s.set([o.tam || .03, o.forma || 0], i * 2); d.v[0] = o.vx || 0; d.v[1] = o.vy || 0; d.v[2] = o.vz || 0; d.g = o.g ?? 9.8; d.t = d.m = o.vida || .8; d.a = o.a ?? 1; d.cresce = o.cresce || 0; d.chao = o.chao; d.arr = o.arrasto || 0; }
  jato(n, x, y, z, o = {}) { for (let k = 0; k < n; k++) { const f = o.f || 2; this.solta(x + rnd(o.e || .03), y + rnd(o.e || .03), z + rnd(o.e || .03), { ...o, vx: (o.vx || 0) + rnd(f), vy: (o.vy || 0) + Math.random() * f, vz: (o.vz || 0) + rnd(f), vida: (o.vida || .7) * (.6 + Math.random() * .7), tam: (o.tam || .03) * (.6 + Math.random() * .8) }); } }
  update(dt, cam, alt) {
    this.u.esc.value = alt / (2 * Math.tan(cam.fov * Math.PI / 360)); let viva = 0; const p = this.p, c = this.c, s = this.s;
    for (let i = 0; i < N; i++) { const d = this.d[i]; if (d.t <= 0) { if (c[i * 4 + 3]) c[i * 4 + 3] = 0; continue; } viva++; d.t -= dt; const j = i * 3; d.v[1] -= d.g * dt; if (d.arr) { const k = Math.exp(-d.arr * dt); d.v[0] *= k; d.v[1] *= k; d.v[2] *= k; } p[j] += d.v[0] * dt; p[j + 1] += d.v[1] * dt; p[j + 2] += d.v[2] * dt; if (d.g > 1 && p[j + 1] < .012) { p[j + 1] = .012; d.v[0] = d.v[1] = d.v[2] = 0; d.t = Math.min(d.t, .25); } if (d.cresce) s[i * 2] += d.cresce * dt; c[i * 4 + 3] = Math.max(0, d.a * Math.min(1, d.t / d.m * 2)); }
    this.pts.visible = viva > 0; if (viva || this.foi) { for (const k of ['position', 'cor', 'tam']) this.geo.attributes[k].needsUpdate = true; } this.foi = viva;
  }
}
