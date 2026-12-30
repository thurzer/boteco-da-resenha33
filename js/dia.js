// Dia e noite: pelo relogio, igual para todo mundo. O sol e o ceu ja vem calculados num mapa de luz (vermelho = sol da manha, verde = ceu, azul = sol da tarde); aqui so se escolhe quanto de cada um.
import * as THREE from 'three'; import { MOLHA } from './chuva.js';
export const CICLO_D = 1800; // meia hora: uns quinze minutos de dia, o resto de noite
const V = (x, y, z) => new THREE.Vector3(x, y, z), lim = (x, a, b) => Math.max(a, Math.min(b, x)), sua = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, U = (v) => ({ value: v }), C = (r, g, b) => U(new THREE.Color(r, g, b));
export const SOL_A = V(.57, .59, .57).normalize(), SOL_B = V(-.57, .59, .57).normalize(), ESCALA = 1.5;
// uDia: 0 noite, 1 dia; uPo: postes e letreiros acesos; uFog: cor do longe
export const DIA = { uDia: U(0), uPo: U(1), uNoi: U(1), uSolA: C(0, 0, 0), uSolB: C(0, 0, 0), uCeuL: C(0, 0, 0), uFog: C(.105, .056, .066), uHor: C(0, 0, 0), uZen: C(0, 0, 0), uSolD: U(V(0, 1, 0)), uPor: U(0), uNub: U(0) };
const VAZIO = (() => { const t = new THREE.DataTexture(new Uint8Array([0, 90, 0, 255]), 1, 1); t.needsUpdate = true; return t; })();
export const estado = { h: 22, v: 0, dir: V(.27, 1, .17).normalize(), modo: 0 };
// hora do relogio do jogo: o dia (5h as 19h) ocupa 52% do ciclo
export const hora = (T = Date.now() / 1000) => { const f = (T / CICLO_D) % 1; return f < .52 ? 5 + f / .52 * 14 : (19 + (f - .52) / .48 * 10) % 24; };
const DECL = 'uniform float uDia, uPo, uNoi, uPor, uNub; uniform vec3 uSolA, uSolB, uCeuL, uHor, uZen, uSolD;\nvec3 ceuDia(vec3 d) { float y = d.y; vec3 c = mix(uHor, uZen, pow(clamp(y, 0., 1.), .55)); c = mix(c, uHor * vec3(.42, .40, .38), smoothstep(.03, -.12, y)); float s = max(0., dot(d, uSolD)); return c + (uSolA + uSolB) * (pow(s, 60.) * .9 + pow(s, 6.) * .06) * (1. - uNub); }\n';
const poeU = (s) => { for (const k of ['uDia', 'uPo', 'uNoi', 'uPor', 'uNub', 'uSolA', 'uSolB', 'uCeuL', 'uHor', 'uZen', 'uSolD']) s.uniforms[k] = DIA[k]; if (!/uniform float uDia,/.test(s.fragmentShader)) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + DECL); };
// cenario com luz assada: soma o sol e o ceu, apaga os postes e reflete o ceu
export const LFD = (LFM) => LFM.replace('irradiance += lightMapIrradiance;', 'irradiance += lightMapIrradiance; vec3 dLuz = uDia > 0. ? texture2D(tDia, vLightMapUv).rgb : vec3(0.);').replace(/#endif\s*$/, '') + '\nif (uDia > 0.) { irradiance = irradiance * uNoi + PI * (dLuz.r * uSolA + dLuz.g * uCeuL + dLuz.b * uSolB); vec3 rD = (vec4(reflect(-geometryViewDir, geometryNormal), 0.) * viewMatrix).xyz; radiance = mix(radiance, ceuDia(normalize(rD)) * min(1., dLuz.g * 1.6 + .1) * (1. - .65 * roughnessFactor), uDia); }\n#endif\n';
export const comDia = (s, t) => { poeU(s); s.uniforms.tDia = t; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tDia;'); };
// lataria: o ceu no lugar do reflexo da rua de noite
export const ceuNaLata = (s) => { poeU(s); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nif (uDia > 0.) { vec3 rD = (vec4(reflect(-geometryViewDir, geometryNormal), 0.) * viewMatrix).xyz, wD = (vec4(geometryPosition, 0.) * viewMatrix).xyz + cameraPosition; if (wD.x < -12.05 || wD.z > 24.) radiance = mix(radiance, ceuDia(normalize(rD)) * .85, uDia); }'); };
// coisa pintada com a cor da noite (casas do fundo, folhas, gente parada): de dia clareia. k = quanto; neon = letreiro que so perde forca
export function diaBasico(m, k = 1, neon) {
  const a = m.onBeforeCompile, ch = m.customProgramCacheKey?.() || ''; m.onBeforeCompile = (s, r) => { a?.call(m, s, r); poeU(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', neon ? 'outgoingLight = mix(min(outgoingLight, vec3(.9)) * .5, outgoingLight, uPo);\n#include <opaque_fragment>' : `if (uDia > 0.) outgoingLight = mix(outgoingLight, pow(max(outgoingLight, vec3(0.)), vec3(.8)) * (uCeuL * .9 + (uSolA + uSolB) * .3) * ${k.toFixed(2)}, uDia);\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => ch + 'dia' + k + (neon ? 'n' : ''); return m;
}
// some no longe, na cor do ceu de agora
export const some = (s, a, b) => { s.uniforms.uFog = DIA.uFog; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFog;').replace('#include <opaque_fragment>', `outgoingLight = mix(outgoingLight, uFog, smoothstep(${a}., ${b}., 1. / gl_FragCoord.w));\n#include <opaque_fragment>`); };
// ---------- sol e ceu para o que se mexe (gente, carro, movel): duas luzes que existem sempre, e so contam na rua
{
  const K = THREE.ShaderChunk, a = K.lights_fragment_begin, i = a.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), f = '#pragma unroll_loop_end\n#endif', j = a.indexOf(f, i) + f.length, dir = a.slice(i, j), FORA = 'vec3 wpD = (vec4(geometryPosition, 0.) * viewMatrix).xyz + cameraPosition; if (directionalLights[ 1 ].color.g > 0. && (wpD.x < -12.05 || wpD.z > 24.))';
  if (i < 0) console.warn('luz do dia: trecho nao achado'); else K.lights_fragment_begin = (a.slice(0, i) + `#if ( NUM_DIR_LIGHTS == 2 ) && defined( RE_Direct )\n{ ${FORA} { directLight.direction = directionalLights[ 0 ].direction; directLight.color = directionalLights[ 0 ].color; directLight.visible = true; RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); } }\n#else\n${dir}\n#endif` + a.slice(j)).replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );', `vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );\n#if NUM_DIR_LIGHTS == 2\n{ ${FORA} irradiance += directionalLights[ 1 ].color * (.62 + .38 * dot(geometryNormal, directionalLights[ 1 ].direction)); }\n#endif`);
}
const MAPAS = {}; let tex_ = null;
// mapa do dia de cada folha de luz: entra vazio e so baixa quando o dia vem chegando
export const mapaDia = (l) => (MAPAS[l] ||= { value: VAZIO, l });
const baixa = () => { for (const k in MAPAS) { const m = MAPAS[k]; if (m.t || !tex_) continue; const t = m.t = tex_(`assets/tex/ld_${k}.webp`, { srgb: true, repeat: false, mips: false, pri: 4 }); t.channel = 1; const v = () => (t.pronta ? (m.value = t) : setTimeout(v, 120)); v(); } };
export class Dia {
  constructor(G, tex) {
    this.G = G; tex_ = tex; estado.modo = G.modoDia | 0; const s = this.s = new THREE.DirectionalLight(0xffffff, 0), c = this.c = new THREE.DirectionalLight(0xffffff, 0); for (const l of [s, c]) { l.target.position.set(0, 0, 0); l.color.setRGB(0, 0, 0); l.intensity = 1; G.scene.add(l, l.target); } c.position.set(0, 1, 0); this.t = 0; this.aplica();
  }
  aplica() {
    const m = estado.modo, h = this.fixa ?? (m === 1 ? 23 : m === 2 ? 10 : hora()), D = DIA, nub = Math.min(1, MOLHA.uMo.value * 1.1), a = sua(5.3, 7.6, h) * (1 - sua(16.6, 18.9, h)); estado.h = h; estado.v = a;
    const sol = sua(6.1, 8.2, h) * (1 - sua(15.9, 18.1, h)), tarde = sua(11, 13.4, h), por = Math.max(sua(5.2, 6.6, h) * (1 - sua(6.8, 8.8, h)), sua(15.6, 17.4, h) * (1 - sua(17.9, 19, h))), quente = 1 - Math.min(sua(6.3, 9.3, h), 1 - sua(14.8, 17.9, h)), f = sol * (1 - nub * .92) * 4.6 * ESCALA;
    D.uDia.value = a; D.uPo.value = 1 - sua(.25, .6, a); D.uNoi.value = 1 - .9 * a; D.uPor.value = por * (1 - nub * .7); D.uNub.value = nub; const r = 1, g = .93 - .36 * quente, b = .80 - .56 * quente; D.uSolA.value.setRGB(r, g, b).multiplyScalar(f * (1 - tarde)); D.uSolB.value.setRGB(r, g, b).multiplyScalar(f * tarde);
    const k = a * a * (1 - .34 * nub) * ESCALA; D.uCeuL.value.setRGB(.60 + .12 * nub + .16 * por, .74 + .02 * nub - .06 * por, .98 - .16 * nub - .16 * por).multiplyScalar(k * .8);
    const n = nub; D.uHor.value.setRGB(.62 + .55 * por, .80 - .22 * por, 1.0 - .62 * por).lerp(this.k1 ||= new THREE.Color(.55, .58, .62), n * .85).multiplyScalar(a * (1 - .3 * n)); D.uZen.value.setRGB(.11 + .06 * por, .27 - .07 * por, .72 - .28 * por).lerp(this.k2 ||= new THREE.Color(.36, .39, .44), n * .85).multiplyScalar(a * (1 - .3 * n)); D.uFog.value.setRGB(.105, .056, .066).multiplyScalar(1 - a).add(D.uHor.value);
    const az = Math.PI * lim((h - 5.6) / 12.8, 0, 1), d = D.uSolD.value.set(Math.cos(az), Math.sin(az) * .85, .57).normalize(); if (h < 5.6 || h > 18.4) d.y = -.2; /* a sombra segue o sol que foi assado */ const e = estado.dir; if (a > .3 && sol > .1) e.copy(SOL_A).lerp(SOL_B, tarde).normalize(); else e.set(.27, 1, .17).normalize();
    const S = this.s, q = f / ESCALA * Math.PI * .42; S.position.copy(SOL_A).lerp(SOL_B, tarde).normalize().multiplyScalar(10); S.color.setRGB(r * q, g * q, b * q); this.c.color.copy(D.uCeuL.value).multiplyScalar(Math.PI / ESCALA * 1.05); if (a <= 0) this.c.color.setRGB(0, 0, 0); this.G.scene.background.copy(D.uFog.value).multiplyScalar(a > .02 ? 1 : .35);
    if (!this.pede && tex_ && (a > 0 || m !== 1 && ((h > 3.4 && h < 6) || m === 2))) { this.pede = 1; } if (this.pede && this.G.jogando) baixa();
  }
  passo(dt) { if ((this.t -= dt) > 0) return; this.t = .1; this.aplica(); }
}
