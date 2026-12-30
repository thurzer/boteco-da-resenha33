// Ceu da noite na rua: degrade com clarao da cidade, nuvens, lua e poucas estrelas. Fica sempre atras de tudo e so gasta onde aparece.
import * as THREE from 'three'; import { DIA } from './dia.js';
export function criaCeu(scene) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: 0 }, uDia: DIA.uDia, uPor: DIA.uPor, uNub: DIA.uNub, uHor: DIA.uHor, uZen: DIA.uZen, uSolD: DIA.uSolD, uSolA: DIA.uSolA, uSolB: DIA.uSolB },
    vertexShader: 'varying vec3 d; void main() { d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; gl_Position.z *= .99999; }',
    fragmentShader: `varying vec3 d; uniform float t, uDia, uPor, uNub; uniform vec3 uHor, uZen, uSolD, uSolA, uSolB;
float h(vec2 p) { p = fract(p * vec2(127.34, 311.7)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
void main() {
  vec3 v = normalize(d); float y = max(v.y, 0.); vec3 c = mix(vec3(.085, .046, .072), vec3(.0045, .0085, .030), smoothstep(0., .62, pow(y, .72)));
  c += vec3(.10, .045, .018) * exp(-y * 9.);
  const vec3 L = vec3(-.5267, .6019, -.6003); float q = dot(v, L); float lua = smoothstep(.99885, .99905, q);
  vec2 u = v.xz / (y + .22) * 1.7 + vec2(t * .006, t * .002); float nv = n(u) * .55 + n(u * 2.13 + 7.) * .28 + n(u * 4.7 + 3.) * .17; nv = smoothstep(.46, .80, nv) * smoothstep(.02, .22, y);
  vec2 g = v.xz / (y + .35) * 46.; vec2 id = floor(g); float s = h(id), k = h(id + 9.7); vec2 o = fract(g) - .5 - (vec2(k, h(id + 3.1)) - .5) * .7; c += vec3(.8, .86, 1.) * step(.955, s) * smoothstep(.0040, .0004, dot(o, o)) * (.15 + k * .75) * smoothstep(.08, .4, y) * (1. - nv);
  float man = n(v.xy * 34. + 4.) * .6 + n(v.yz * 70.) * .4; c = mix(c, vec3(1.0, .93, .78) * (.62 + .42 * smoothstep(.3, .62, man)), lua * (1. - nv * .55));
  c += vec3(.36, .36, .42) * (pow(max(q, 0.), 420.) * .42 + pow(max(q, 0.), 46.) * .085) * (1. - lua);
  c = mix(c, vec3(.058, .042, .062) + vec3(.09, .088, .10) * pow(max(q, 0.), 22.) + vec3(.05, .024, .012) * exp(-y * 5.), nv * .78);
  c = mix(c, vec3(.010, .011, .022), smoothstep(.015, -.09, v.y)); /* abaixo do horizonte, a cidade no escuro */
  if (uDia > 0.) { /* de dia: azul, sol, nuvem branca; no por do sol, laranja do lado do sol */
    float s = max(dot(v, uSolD), 0.); vec3 g = mix(uHor, uZen, smoothstep(0., .75, pow(y, .8))); vec3 sl = uSolA + uSolB; float l = max(sl.r, .001);
    g = mix(g, vec3(1.25, .50, .16), uPor * exp(-y * 3.2) * (.25 + .75 * pow(s, 3.)));
    float nd = n(u * .8 + 2.) * .5 + n(u * 1.9 + 7.) * .3 + n(u * 4.3 + 3.) * .2; nd = smoothstep(mix(.52, .30, uNub), mix(.78, .56, uNub), nd) * smoothstep(.015, .20, y); float so = n(u * 1.9 + 7. - uSolD.xz * .5) - n(u * 1.9 + 7.);
    vec3 nb = mix(vec3(.98, 1., 1.04), vec3(1.25, .74, .50), uPor) * mix(1.05 - so * .55, .52, uNub); g = mix(g, nb, nd * .88); g += sl * (smoothstep(.99935, .9997, s) * 3. + pow(s, 350.) * .5 + pow(s, 14.) * .07) * (1. - nd * .75) * (1. - uNub) * step(0., uSolD.y + .05);
    g = mix(g, uHor * .9, smoothstep(.01, -.03, v.y)); c = mix(c, g, uDia);
  }
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 20), m); o.frustumCulled = false; o.renderOrder = .5; o.name = 'ceu'; o.matrixAutoUpdate = false; scene.add(o); return o;
}
