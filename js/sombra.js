// Sombra de gente e cadeira no chao, por cima da luz assada: um mapa de profundidade inclinado que acompanha quem joga.
import * as THREE from 'three'; import { estado } from './dia.js';
export const CAMADA = 3, LANCA = new Set(); // quem faz sombra: raizes de avatar e moveis
const LADO = 14, N = 1024, L = new THREE.Vector3(.27, 1, .17).normalize();
export const U = { mSo: { value: null }, uSm: { value: new THREE.Matrix4() }, uSk: { value: 0 }, uSl: { value: L } };
// caixa do salao, para o reflexo do piso cair no lugar certo
export const CAIXA = { uBa: { value: new THREE.Vector3(-12.2, 0, -8) }, uBb: { value: new THREE.Vector3(12.2, 3.9, 8) }, uBp: { value: new THREE.Vector3(0, 1.9, 1.6) } };
const VP = 'varying vec3 vWP, vSp;\n#include <common>', VS = '#include <common>\nuniform mat4 uSm; varying vec3 vWP, vSp;', VM = '#include <project_vertex>\n{ vec4 wq = modelMatrix * vec4(transformed, 1.); vWP = wq.xyz; vSp = (uSm * wq).xyz; }';
const FP = `#include <common>
varying vec3 vWP, vSp; uniform highp sampler2DShadow mSo; uniform float uSk; uniform vec3 uSl, uBa, uBb, uBp;
float luzDe(vec3 nw) { if (uSk <= 0.) return 1.; vec2 b = abs(vSp.xy - .5) * 2.; float m = max(b.x, b.y), f = uSk * smoothstep(.05, .5, dot(nw, uSl)); if (m > 1. || f <= 0.) return 1.; f *= 1. - smoothstep(.8, 1., m);
  float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, s = 0.; for (int i = 0; i < 9; i++) { float q = float(i), a = q * 2.39996 + g, r = sqrt((q + .5) / 9.) * .0042; s += texture(mSo, vec3(vSp.xy + r * vec2(cos(a), sin(a)), vSp.z - .0009)); } return 1. - f * (1. - s / 9.); }
vec3 naCaixa(vec3 d) { if (vWP.z > 8.1 || vWP.x < -12.3) return d; vec3 t = max((uBa - vWP) / d, (uBb - vWP) / d); return vWP + d * max(min(t.x, min(t.y, t.z)), .05) - uBp; }`;
export function sombreia(s, dentro = 1) {
  Object.assign(s.uniforms, U, CAIXA); s.vertexShader = s.vertexShader.replace('#include <common>', VS).replace('#include <project_vertex>', VM);
  let f = s.fragmentShader.replace('#include <common>', FP); if (dentro) f = f.replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec,', 'vec4 envMapColor = textureLod( envMap, envMapRotation * naCaixa(reflectVec),'));
  s.fragmentShader = f;
}
// depois de somar o lightmap: escurece a luz e o reflexo onde tem sombra
export const LFS = '\n{ vec3 nwS = normalize((vec4(nonPerturbedNormal, 0.) * viewMatrix).xyz); float so = luzDe(nwS); irradiance *= so; radiance *= (.35 + .65 * so) * clamp(.22 + dot(irradiance, vec3(.33)) * 1.1, 0., 1.); }\n';
export class Sombra {
  constructor(r) { this.r = r; const d = new THREE.DepthTexture(N, N, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.d = d; this.rt = new THREE.WebGLRenderTarget(N, N, { depthTexture: d, format: THREE.RedFormat, generateMipmaps: false }); this.cam = new THREE.OrthographicCamera(-LADO / 2, LADO / 2, LADO / 2, -LADO / 2, .5, 22); this.cam.layers.set(CAMADA); this.cena = new THREE.Scene(); this.cena.matrixWorldAutoUpdate = false; this.cena.overrideMaterial = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }); this.v = new THREE.Vector3(); this.c = new THREE.Vector3(); this.n = 0; this.bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); }
  // q = qualidade (0 desliga); base = altura do chao de quem ve
  passo(q, cam, base, eu) {
    if (!q) { U.uSk.value = 0; return; } if (q === 1 && this.n++ % 2) return; if (cam.position.x < -12.05 || cam.position.z > 24) L.copy(estado.dir); else L.set(.27, 1, .17).normalize(); const C = this.cam, c = this.c, v = this.v; cam.getWorldDirection(v); v.y = 0; v.normalize(); c.copy(cam.position).addScaledVector(v, 4.6); c.y = base;
    C.position.copy(c).addScaledVector(L, 11); C.up.set(0, 0, 1); C.lookAt(c); C.updateMatrixWorld(true); v.copy(c).applyMatrix4(C.matrixWorldInverse); const w = LADO / N; v.set(Math.round(v.x / w) * w - v.x, 0, 0); // (a grade anda de pixel em pixel para a borda nao tremer)
    const e = C.matrixWorld.elements, px = C.position.x * e[0] + C.position.y * e[1] + C.position.z * e[2], py = C.position.x * e[4] + C.position.y * e[5] + C.position.z * e[6], ax = Math.round(px / w) * w - px, ay = Math.round(py / w) * w - py; C.position.x += ax * e[0] + ay * e[4]; C.position.y += ax * e[1] + ay * e[5]; C.position.z += ax * e[2] + ay * e[6]; C.updateMatrixWorld(true);
    const F = this.cena.children; F.length = 0; for (const o of LANCA) { if (!o.parent) continue; if (o.isInstancedMesh || (o.visible && Math.hypot(o.position.x - c.x, o.position.z - c.z) < 9.5)) F.push(o); } const hp = eu?.av?.ready && eu.av.firstPerson ? eu.av.headParts : null; if (hp) for (const m of hp) m.visible = true;
    const r = this.r, rt = r.getRenderTarget(), ac = r.autoClear; r.autoClear = true; r.setRenderTarget(this.rt); r.render(this.cena, C); r.setRenderTarget(rt); r.autoClear = ac; if (hp) for (const m of hp) m.visible = false; F.length = 0;
    U.uSm.value.copy(this.bias).multiply(C.projectionMatrix).multiply(C.matrixWorldInverse); U.mSo.value = this.d; U.uSk.value = .62;
  }
}
