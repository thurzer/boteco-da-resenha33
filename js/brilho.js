import * as THREE from 'three';
import { MOLHA } from './chuva.js';
// luzes da rua: posicao, cor, forca do reflexo no chao, tamanho do brilho no ar, meia largura do letreiro (ao longo da parede)
/* 0 no modo leve: o reflexo inteiro deixa de ser calculado */ export const ESP = { value: 1 }; const Q = [1, .72, .42], R = [
  [-17.25, 5.5, -7.2, Q, 1, 2.6, 0], [-17.25, 5.5, 7.6, Q, 1, 2.6, 0], [-22.75, 5.5, -9.2, Q, 1, 2.6, 0], [-22.65, 5.5, 9.9, Q, 1, 2.6, 0],
  [-26.8, 3.95, 8.3, [.22, 1, .36], 1.5, 1.7, .9], [-26.8, 3.95, -1.25, [1, .16, .46], 1.6, 1.7, .8], [-26.8, 4.15, -10.95, [.2, .62, 1], 1.4, 1.5, .8],
  [-12.5, 3.97, 16.3, [.1, .62, 1], 1.4, 1.7, .9], [-12.5, 3.95, -10.55, [1, .3, .12], 1.4, 1.6, .8], [-12.55, 3.45, 5.2, [.16, .8, 1], 1.1, 1.2, .3],
  [-13.4, 1.9, 1.2, [1, .62, .3], 1.1, 0, 1.2], [-25.6, 1.7, 5.2, [1, .6, .28], .9, 0, 1]];
/* uma lista so para chao e lataria: na avenida do racha entram os postes de la */ const V4 = (r) => new THREE.Vector4(r[0], r[1], r[2], r[6]), V3 = (r) => new THREE.Vector3(...r[3]).multiplyScalar(r[4]); export const LP = { value: R.map(V4) }, LC = { value: R.map(V3) }, luzesRua = () => R.forEach((r, i) => { LP.value[i].copy(V4(r)); LC.value[i].copy(V3(r)); });
// o chao da rua devolve a luz dos postes e dos neons; com chuva devolve muito mais. So conta de raio, nada e desenhado de novo
export function espelhaRua(m) {
  const a = m.onBeforeCompile, ch = m.customProgramCacheKey?.() || '', n = R.length;
  m.onBeforeCompile = (s, r) => { a?.call(m, s, r); s.uniforms.lpR = LP; s.uniforms.lcR = LC; s.uniforms.uMo = MOLHA.uMo; s.uniforms.uEsp = ESP; s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${/float uMo/.test(s.fragmentShader) ? '' : 'uniform float uMo; '}uniform float uEsp; uniform vec4 lpR[${n}]; uniform vec3 lcR[${n}];`).replace('#include <opaque_fragment>', `if (uEsp > 0.) { vec3 V = normalize(vWP - cameraPosition), N = normalize(vec3(0., 1., 0.) + (vec4(normal - normalize(vNormal), 0.) * viewMatrix).xyz * .16), R = reflect(V, N), q = vec3(0.), e = vec3(0.); float fr = .04 + .96 * pow(1. - max(0., -V.y), 4.), ls = 1. - smoothstep(.35, 1., roughnessFactor), sg = mix(.62, .2, max(ls, uMo * .8)); for (int i = 0; i < ${n}; i++) { vec3 D = lpR[i].xyz - vWP; float t = max(0., dot(D, R)), w = sg * (.5 + t * .1), wy = .2 - .14 * uMo; vec3 d = D - R * t; d.z = max(0., abs(d.z) - lpR[i].w); d.y *= wy; D.z = max(0., abs(D.z) - lpR[i].w); float l2 = dot(D, D); e += lcR[i] * D.y * D.y / (l2 * l2); float g = dot(d, d) / (w * w); q += lcR[i] * mix(exp(-g), 1. / (1. + g * g * 1.6 + g), uMo * .6) / (w * w + .12) * (1. - uMo * .68); } outgoingLight = outgoingLight * .8 + diffuseColor.rgb * e * 1.5 + min(q, vec3(6.)) * (fr * 1.35 + .03) * (.3 + ls * .5 + uMo * .6); }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => ch + 'luzrua' + n; return m;
}
// pintura e cromado dos carros: os mesmos postes e neons correm pela lataria
export function lustra(s) {
  const n = R.length; s.uniforms.uEsp = ESP; s.uniforms.lpR = LP; s.uniforms.lcR = LC;
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uEsp; uniform vec4 lpR[${n}]; uniform vec3 lcR[${n}];`).replace('#include <opaque_fragment>', `if (uEsp > 0. && roughnessFactor < .5) { vec3 dV = (vec4(-vViewPosition, 0.) * viewMatrix).xyz, wP = dV + cameraPosition; if (uEsp > 1.5 || wP.x > -27.2 && wP.x < -12.) { vec3 V = normalize(dV), N = normalize((vec4(normal, 0.) * viewMatrix).xyz), R = reflect(V, N), q = vec3(0.); float fr = .05 + .95 * pow(1. - max(0., -dot(V, N)), 5.), a = .035 + roughnessFactor * .3; fr = mix(fr, 1., metalnessFactor * .5); for (int i = 0; i < ${n}; i++) { vec3 D = lpR[i].xyz - wP; float t = dot(D, R); if (t < 0.) continue; vec3 d = D - R * t; d.z = max(0., abs(d.z) - lpR[i].w - .25); float w = .1 + t * a; q += lcR[i] * exp(-dot(d, d) / (w * w)) * min(1., .5 / w); } outgoingLight += min(q * 2.6, vec3(3.)) * (fr + .075) * (1. - smoothstep(.2, .5, roughnessFactor)); } }\n#include <opaque_fragment>`);
}
// luz de contorno: destaca a pessoa do fundo, mais forte nos ombros e no cabelo
export const contorno = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ vec3 cv = normalize(vViewPosition); float cf = 1. - max(0., dot(normal, cv)); vec3 cn = (vec4(normal, 0.) * viewMatrix).xyz; outgoingLight += (diffuseColor.rgb * .8 + .035) * mix(vec3(.34, .42, .7), vec3(1., .7, .4), smoothstep(-.2, .7, cn.y)) * cf * cf * cf * smoothstep(-.6, .8, cn.y) * smoothstep(.5, 1.3, vViewPosition.z) * .9; }\n#include <opaque_fragment>'); };
export const contorna = (m) => { m.onBeforeCompile = contorno; m.customProgramCacheKey = () => 'contorno'; return m; };
// o ar brilha em volta das lampadas da rua: um desenho so para todas
export class Brilho {
  constructor(G) {
    this.G = G; const L = []; for (const [x, y, z, c, , t, w] of R) { if (!t) continue; const k = w ? 3 : 1; for (let i = 0; i < k; i++) L.push([x, y, z + (k > 1 ? (i - 1) * w * .75 : 0), c, t, k > 1 ? .3 : .5]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.flatMap((l) => l.slice(0, 3)), 3)); g.setAttribute('cor', new THREE.Float32BufferAttribute(L.flatMap((l) => l[3].map((v) => v * l[5])), 3)); g.setAttribute('tam', new THREE.Float32BufferAttribute(L.map((l) => l[4]), 1));
    const m = this.m = new THREE.ShaderMaterial({ uniforms: { alt: { value: 400 }, mo: MOLHA.uMo }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float tam; attribute vec3 cor; uniform float alt, mo; varying vec3 vk; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vk = cor * smoothstep(.8, 3.5, -p.z) * (1. + mo * .7); p.z += .35; gl_Position = projectionMatrix * p; gl_PointSize = min(360., alt * tam * (1. + mo * .35) * projectionMatrix[1][1] / max(.4, -p.z)); }', fragmentShader: 'varying vec3 vk; void main(){ float a = max(0., 1. - length(gl_PointCoord - .5) * 2.); gl_FragColor = vec4(vk * a * a * (.35 + a * .65), 1.); }' });
    this.o = new THREE.Points(g, m); this.o.renderOrder = 8; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(-19.7, 4, 2.5), 17); G.scene.add(this.o);
  }
  passo(cam) { const p = cam.position; this.o.visible = p.y > -.9 && (p.x < -2 || p.z > 24) && p.z < 62; this.m.uniforms.alt.value = this.G.rend.domElement.height * .5; }
}
