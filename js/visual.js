// Montar o personagem: cor da roupa de cima e de baixo, cor do cabelo, barba e corte.
// Nada de textura nova por pessoa: a mascara de cada boneco (camisa, calca, cabelo) diz onde a cor entra, e a barba e feita de fios em camadas sobre o rosto.
import { contorno } from './brilho.js';
import * as THREE from 'three'; import { CAMADA } from './sombra.js'; import { cortado } from './loja.js'; import { h } from './ui.js';
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
export const ROUPA = [['Original', 0], ['Preto', 0x17181a], ['Branco', 0xcfcdc6], ['Cinza', 0x6b6f73], ['Vermelho', 0x9c1f1a], ['Vinho', 0x54131f], ['Laranja', 0xc25a16], ['Amarelo', 0xd0a016], ['Verde', 0x1f7a3c], ['Verde-escuro', 0x1b3d2b], ['Turquesa', 0x1a8a8c], ['Azul', 0x1d4fa8], ['Azul-marinho', 0x15233f], ['Roxo', 0x5a2a86], ['Rosa', 0xc65a88], ['Marrom', 0x5a3a22], ['Bege', 0xb29a72]];
export const CABELO = [['Original', 0], ['Preto', 0x0d0c0c], ['Castanho', 0x3a2415], ['Mel', 0x7a4c22], ['Ruivo', 0x8e3512], ['Loiro', 0xbd8f45], ['Platinado', 0xcfc3a6], ['Grisalho', 0x85827d], ['Azul', 0x1d56b8], ['Verde', 0x1f8a45], ['Rosa', 0xc8487e], ['Roxo', 0x6a2f9c]];
export const BARBA = ['Original', 'Por fazer', 'Bigode', 'Cavanhaque', 'Barba curta', 'Barbona'];
export const CORTE = ['Original', 'Máquina zero', 'Black power', 'Moicano'];
const LISTAS = [ROUPA, ROUPA, CABELO, BARBA, CORTE]; export const NADA = [0, 0, 0, 0, 0];
export const visualBom = (r) => Array.isArray(r) && r.length === 5 && r.every((x, i) => Number.isInteger(x) && x >= 0 && x < LISTAS[i].length);
// brilho medio de cada parte na textura original (camisa, calca, cabelo): a cor nova troca o tom e guarda as dobras
const MED = { Business_Female_01: [0.0698, 0.0081, 0.0083], Business_Male_05: [0.0185, 0.009, 0.021], Business_Male_07: [0.5577, 0.0926, 0.3716], Construction_Male_04: [0.3095, 0.0431, 0.1137], Delivery_Male_01: [0.0596, 0.1005, 0.021], Female_Adult_01: [0.2062, 0.0797, 0.2235], Female_Adult_03: [0.0809, 0.0166, 0.0066], Female_Adult_04: [0.0348, 0.068, 0.3447], Female_Adult_07: [0.0176, 0.063, 0.0214], Female_Adult_08: [0.2102, 0.0552, 0.0106], Female_Adult_09: [0.0835, 0.0208, 0.0357], Female_Adult_11: [0.0145, 0.0373, 0.0274], Female_Adult_13: [0.061, 0.0384, 0.2882], Female_Adult_14: [0.1901, 0.0615, 0.0323], Female_Adult_15: [0.0681, 0.0221, 0.0666], Female_Adult_17: [0.2716, 0.2736, 0.1993], Female_Party_02: [0.0402, 0.0292, 0.0128], Male_Adult_01: [0.39, 0.2295, 0.0154], Male_Adult_03: [0.0624, 0.0082, 0.1622], Male_Adult_04: [0.0351, 0.0358, 0.0113], Male_Adult_05: [0.176, 0.0338, 0.02], Male_Adult_09: [0.0176, 0.1277, 0.0246], Male_Adult_10: [0.0584, 0.0226, 0.0055], Male_Adult_12: [0.0742, 0.1486, 0.007], Male_Adult_13: [0.1027, 0.0482, 0.0515], Male_Adult_17: [0.1404, 0.036, 0.0087], Male_Adult_18: [0.1545, 0.0163, 0], Sports_Female_02: [0.224, 0.0115, 0.0091], Sports_Male_03: [0.1475, 0.1956, 0.0053], Sports_Male_04: [0.0379, 0.3464, 0.0292], Wood_Male_01: [0.2903, 0.1146, 0.02] };
const FIO = { Business_Male_07: 7, Male_Adult_03: 7, Male_Adult_13: 2, Construction_Male_04: 5, Female_Adult_01: 5, Female_Adult_04: 5, Female_Adult_13: 5, Female_Adult_17: 5, Female_Adult_15: 3 }; // cor dos fios novos quando o cabelo fica como veio
const TAMPA = new Set(['Male_Adult_17', 'Male_Adult_18', 'Wood_Male_01']); // bone ou capuz que nao sai: sem corte novo
export const podeCorte = (info) => !TAMPA.has(info.id), podeCabelo = (info) => info.id !== 'Male_Adult_18';
const masc = {}, LM = 128; function mascara(id) { // alem da textura, guarda uma copia pequena para saber quais pontos da malha sao cabelo
  if (masc[id]) return masc[id]; const t = new THREE.TextureLoader().load(`assets/av/${id}_m.webp`, () => { const c = document.createElement('canvas'); c.width = c.height = LM; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(t.image, 0, 0, LM, LM); const d = g.getImageData(0, 0, LM, LM).data; t.px = new Uint8Array(LM * LM); for (let i = 0; i < t.px.length; i++) t.px[i] = d[i * 4 + 2]; }); return (masc[id] = t);
}
export const ehCabelo = (id, u, v) => { const p = masc[id]?.px; return p ? p[lim(((1 - v) * LM) | 0, 0, LM - 1) * LM + lim((u * LM) | 0, 0, LM - 1)] > 110 : false; };
const cor = (hex) => new THREE.Color(hex);
// ---------- marcos do rosto, no espaco da malha (x lado, z para cima, frente = -y)
const mar = new Map(); function marcos(av) {
  let m = mar.get(av.info.id); if (m) return m; let H; av.model.traverse((o) => { if (o.name === 'head' && o.isSkinnedMesh) H = o; }); const sk = H.skeleton, p = (n) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(sk.boneInverses[sk.bones.findIndex((b) => b.name === 'Bip01_' + n)]).invert());
  const e = p('LEye'), c = p('LMouthCorner'), ls = p('MUpperLip'), li = p('MBottomLip'), n = p('MNose'), k = Math.abs(e.x) / .034, g = H.geometry.userData?.perto || H.geometry, A = g.attributes.position; let q = 1; for (let i = 0; i < A.count; i++) if (Math.abs(A.getX(i)) < .012 * k && A.getY(i) < c.y + .012 * k && A.getY(i) > ls.y - .03 * k) q = Math.min(q, A.getZ(i));
  if (q > li.z - .02 * k || q < li.z - .09 * k) q = li.z - .046 * k; m = { k, e, c: new THREE.Vector3(Math.abs(c.x), c.y, c.z), ls, li, n, q }; mar.set(av.info.id, m); return m;
}
// onde cresce pelo: x = barba (0 a 1). uTp: 1 por fazer, 2 bigode, 3 cavanhaque, 4 curta, 5 barbona
const ONDE = `
uniform vec4 uF0, uF1; uniform vec2 uF2; uniform float uTp; /* uF0: olho.y olho.z canto.x canto.y; uF1: canto.z labio.cima labio.baixo nariz.z; uF2: queixo.z escala */
float hs(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
float pelo(vec3 p) {
  float k = uF2.y, x = abs(p.x) / k, z = (p.z - uF1.x) / k, f = (p.y - uF0.w) / k, qx = (uF2.x - uF1.x) / k, oz = (uF0.y - uF1.x) / k, nz = (uF1.w - uF1.x) / k, cx = uF0.z / k, lc = (uF1.y - uF1.x) / k, lb = (uF1.z - uF1.x) / k;
  float w = (vn(p.xz * 420. / k) - .5) * .006; x += w; z += w * .8 + .0; f += w;
  float lx = x / (cx * 1.02), meio = (lc + lb) * .5, boca = length(vec2(lx, (z - meio) / ((lc - lb) * .5 + .0062))); float foraB = smoothstep(.93, 1.12, boca);
  float tb = nz - .0115 - .0125 * smoothstep(.25, 1.25, lx) + .0015 * smoothstep(.12, .0, lx) * -1., bb = lc - .0012 - .013 * smoothstep(.72, 1.22, lx); float big = smoothstep(tb + .001, tb - .005, z) * smoothstep(bb - .003, bb + .003, z) * smoothstep(cx + .0095, cx + .001, x) * step(f, .05) * mix(1., foraB, .85);
  float cav = smoothstep(cx + .009, cx, x + max(0., -z - .014) * .45) * smoothstep(tb + .001, tb - .005, z) * smoothstep(qx - .012, qx - .004, z) * smoothstep(.05, .035, f) * foraB;
  float cima = mix(-.004, oz - .004, smoothstep(.022, .088, f)), baixo = qx - .008 + (abs(qx) - .012) * smoothstep(.018, .088, f);
  float jaw = smoothstep(cima + .009, cima - .006, z) * smoothstep(baixo - .009, baixo + .005, z) * smoothstep(.095, .08, f) * smoothstep(.081, .076, x) * foraB;
  float ch = max(jaw, cav); return uTp < 1.5 ? ch : uTp < 2.5 ? big : uTp < 3.5 ? cav : ch;
}`;
const TINTA = `uniform sampler2D uM; uniform vec3 uA, uB, uL, uQ; vec3 tinge(vec3 o, vec3 c, float l) { float r = dot(o, vec3(.2126, .7152, .0722)) * l; r = r > 1. ? 1. + (r - 1.) / (1. + .55 * (r - 1.)) * .8 : mix(1., r, .85); return c * r; }\n`;
function pinta(m, tipo, U) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPB = position;');
    const f = tipo === 'body' ? 'vec4 mk = texture2D(uM, vMapUv); if (uQ.x > .5) diffuseColor.rgb = mix(diffuseColor.rgb, tinge(diffuseColor.rgb, uA, uL.x), mk.r); if (uQ.y > .5) diffuseColor.rgb = mix(diffuseColor.rgb, tinge(diffuseColor.rgb, uB, uL.y), mk.g);'
      : tipo === 'head' ? 'float cb = texture2D(uM, vMapUv).b; if (uQ.z > .5) diffuseColor.rgb = mix(diffuseColor.rgb, tinge(diffuseColor.rgb, uA, uL.z), cb); if (uCo > .5) { float ck = smoothstep(.25, .8, cb) * step(uF0.w + .0, vPB.y + .02); vec3 cr = mix(uSk, uP, uCo > 1.5 ? .8 : .52 + .22 * vn(vPB.xz * 900.) ); diffuseColor.rgb = mix(diffuseColor.rgb, cr, ck); } if (uTp > .5) { float pb = pelo(vPB); float g = vn(vPB.xz * 1500.) * .5 + vn(vec2(vPB.x * 2600., vPB.z * 900.)) * .5; diffuseColor.rgb = mix(diffuseColor.rgb, uP * (.6 + .5 * g), pb * (uTp < 1.5 ? .3 + .34 * smoothstep(.35, .7, g) : .55 + .35 * g)); }'
        : 'float ol = step(uCil.w, min(distance(vPB, uCil.xyz), distance(vPB, vec3(-uCil.x, uCil.yz)))); if (uCo > .5 && ol > .5) discard; if (uQ.z > .5) diffuseColor.rgb = mix(diffuseColor.rgb, tinge(diffuseColor.rgb, uA, uL.z), ol);';
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPB;\n' + TINTA + (tipo === 'head' ? 'uniform float uCo; uniform vec3 uP, uSk;' + ONDE : tipo === 'opacity' ? 'uniform float uCo; uniform vec4 uCil;' : '')).replace('#include <map_fragment>', '#include <map_fragment>\n' + f); if (tipo !== 'opacity') contorno(s);
  }; m.customProgramCacheKey = () => 'visual2' + tipo; return m;
}
// fios: a mesma pele repetida em camadas para fora; cada fio some na sua altura
const FIOS = `
varying vec3 vPB; varying float vC;`;
function matFios(U) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .78, envMapIntensity: .45, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aC; uniform vec4 uCp; uniform vec3 uCai;' + FIOS).replace('#include <begin_vertex>', '#include <begin_vertex>\nvPB = position; vC = aC; { vec3 nn = normalize(objectNormal); transformed += (nn * uCp.x + uCai * aC) * aC; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uP; uniform vec4 uCp; uniform vec2 uTopo; uniform sampler2D uM; varying vec2 vUM;' + FIOS + ONDE).replace('#include <map_fragment>', `
      float dn; if (uCp.w > .5) { dn = uTopo.x > .5 ? smoothstep(.0215, .0165, abs(vPB.x) / uF2.y + (vn(vPB.yz * 300.) - .5) * .004) * smoothstep(uTopo.y, uTopo.y + .02, vPB.z) : 1.; dn *= smoothstep(.3, .75, texture2D(uM, vUM).b); } else dn = pelo(vPB);
      vec2 g = vec2(vUM.x, vUM.y) * uCp.y; vec2 ci = floor(g), cf = fract(g) - .5; float r = hs(ci + 3.7), al = (.35 + .65 * r) * smoothstep(.15, .85, dn); float raio = mix(.62, uCp.z, vC); vec2 of = (vec2(hs(ci + 9.1), hs(ci + 5.3)) - .5) * .5 * vC;
      if (dn < .12 || vC > al || (vC > .02 && length(cf - of) > raio)) discard; diffuseColor.rgb = (uP + .012) * (.5 + .95 * vC) * (.6 + .8 * hs(ci + 1.9));`).replace('varying vec2 vUM;', 'varying vec2 vUM;');
    s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvUM = uv;').replace('attribute float aC;', 'attribute float aC; varying vec2 vUM;');
  }; m.customProgramCacheKey = () => 'visualfios'; return m;
}
// so os triangulos da regiao, repetidos em N camadas numa malha so
const gfios = new Map(); function geoFios(av, tipo, N) {
  const k = av.info.id + tipo + N; let G = gfios.get(k); if (G) return G; const m = marcos(av); let H; av.model.traverse((o) => { if (o.name === 'head' && o.isSkinnedMesh) H = o; });
  const q = tipo ? cortado(av) : H.geometry.userData?.perto || H.geometry, P = q.attributes.position, X = q.index.array, dentro = (i) => { const x = Math.abs(P.getX(i)) / m.k, y = (P.getY(i) - m.c.y) / m.k, z = (P.getZ(i) - m.c.z) / m.k; return tipo ? z > (m.e.z - m.c.z) / m.k - .075 && y > .0 && (z > .1 || y > .055) : x < .079 && y < .11 && y > -.05 && z < (m.e.z - m.c.z) / m.k + .012 && z > (m.q - m.c.z) / m.k - .03 && (x > .02 || z < (m.n.z - m.c.z) / m.k - .004); };
  const M = new Map(), I = []; for (let i = 0; i < X.length; i += 3) if (dentro(X[i]) && dentro(X[i + 1]) && dentro(X[i + 2])) for (let j = 0; j < 3; j++) { const v = X[i + j]; if (!M.has(v)) M.set(v, M.size); I.push(M.get(v)); }
  const nv = M.size, ks = [...M.keys()]; G = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) { const a = q.attributes[n], s = a.itemSize, ix = n === 'skinIndex', o = new (ix ? Uint16Array : Float32Array)(nv * N * s); for (let c = 0; c < N; c++) for (let i = 0; i < nv; i++) for (let j = 0; j < s; j++) o[(c * nv + i) * s + j] = a.getComponent(ks[i], j); G.setAttribute(n, new THREE.BufferAttribute(o, s)); }
  if (tipo) { /* o cabelo recolhido virou uma cupula: a normal sai do meio da cabeca */ const p = G.attributes.position, n = G.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i) - (m.e.y + .085 * m.k), p.getZ(i) - (m.e.z + .02 * m.k)).normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
  const C = new Float32Array(nv * N), ii = new Uint16Array(I.length * N); for (let c = 0; c < N; c++) { C.fill(c / (N - 1), c * nv, (c + 1) * nv); for (let i = 0; i < I.length; i++) ii[c * I.length + i] = I[i] + c * nv; } G.setAttribute('aC', new THREE.BufferAttribute(C, 1)); G.setIndex(new THREE.BufferAttribute(nv * N > 65535 ? new Uint32Array(ii) : ii, 1)); gfios.set(k, G); return G;
}
const PELE = new Map(); // tom da pele do rosto, lido uma vez da textura original
function tomPele(id) { if (PELE.has(id)) return PELE.get(id); const c = new THREE.Color(.35, .2, .13); PELE.set(id, c); const i = new Image(); i.onload = () => { try { const t = document.createElement('canvas'); t.width = t.height = 64; const g = t.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, 64, 64); const d = g.getImageData(29, 15, 6, 3).data; let r = 0, v = 0, b = 0; for (let k = 0; k < d.length; k += 4) { r += d[k]; v += d[k + 1]; b += d[k + 2]; } const n = d.length / 4 * 255; c.setRGB(r / n, v / n, b / n, THREE.SRGBColorSpace); } catch { /* fica o tom de reserva */ } }; i.src = `assets/av/${id}_head_c.webp`; return c; }
// ---------- poe o visual numa pessoa. Quem nao mudou nada continua com o material de todo mundo
export function monta(av, r, chapeu = 0) {
  if (!av.ready) return; const k = visualBom(r) && av.info.id in MED ? r.join() : '0,0,0,0,0', kk = k + (chapeu ? 'c' : ''); if (av.vk === kk) return; av.vk = kk; if (visualBom(r) && r[4] && podeCorte(av.info) && !mascara(av.info.id).px) { av.vk = null; r = [...r.slice(0, 4), 0]; } const [a, b, c, d, e0] = (k === '0,0,0,0,0' ? NADA : r), e = podeCorte(av.info) ? e0 : 0, id = av.info.id;
  let V = av.vis; if (k === '0,0,0,0,0') { if (V) { for (const [o, m] of V.orig) o.material = m; V.cb.value = 0; V.tp.value = 0; av.corte = 0; av.rk = null; solta(av); for (const m of V.mats) m.dispose(); av.vis = null; } return; } av.aoSair = () => largaVisual(av);
  if (!V) { const m = marcos(av), M = MED[id], U = { uM: { value: mascara(id) }, uL: { value: new THREE.Vector3(...M.map((x) => 1 / Math.max(x, .008))) }, uF0: { value: new THREE.Vector4(m.e.y, m.e.z, m.c.x, m.c.y) }, uF1: { value: new THREE.Vector4(m.c.z, m.ls.z, m.li.z, m.n.z) }, uF2: { value: new THREE.Vector2(m.q, m.k) }, uCil: { value: new THREE.Vector4(Math.abs(m.e.x), m.e.y - .012 * m.k, m.e.z, .033 * m.k) }, uQ: { value: new THREE.Vector3() }, uTp: { value: 0 }, uCo: { value: 0 }, uP: { value: cor(0) }, uSk: { value: tomPele(id) } }; const A = cor(0), B = cor(0), C = cor(0); V = av.vis = { orig: [], mats: [], U, A, B, C, cb: U.uCo, tp: U.uTp, fios: [] };
    av.model.traverse((o) => { if (!o.isMesh || !['body', 'head', 'opacity'].includes(o.name) || o.userData.fio) return; const n = pinta(o.material.clone(), o.name, { ...U, uA: { value: o.name === 'body' ? A : C }, uB: { value: B } }); V.orig.push([o, o.material]); V.mats.push(n); o.material = n; }); }
  V.U.uQ.value.set(a ? 1 : 0, b ? 1 : 0, c ? 1 : 0); V.A.set(ROUPA[a][1]); V.B.set(ROUPA[b][1]); V.C.set(CABELO[c][1]); V.U.uP.value.set(CABELO[c || FIO[id] || 1][1]); if (!c && !FIO[id]) V.U.uP.value.set(0x241812); V.tp.value = d; V.cb.value = e === 0 ? 0 : e === 2 ? 2 : 1;
  if (av.corte !== e) { av.corte = e; av.rk = null; } solta(av); let H; av.model.traverse((o) => { if (o.name === 'head' && o.isSkinnedMesh && !o.userData.fio) H = o; }); const mk = V.U.uF2.value.y;
  const poe = (tipo, N, comp, dens, fino, topo, cai) => { const g = geoFios(av, tipo, N), mt = matFios({ ...V.U, uCp: { value: new THREE.Vector4(comp * mk, dens, fino, tipo) }, uTopo: { value: topo }, uCai: { value: cai } }), s = new THREE.SkinnedMesh(g, mt); s.bind(H.skeleton, H.bindMatrix); s.name = 'fio'; s.userData.fio = 1; s.frustumCulled = false; s.layers.enable(CAMADA); s.castShadow = false; s.visible = !av.firstPerson; H.parent.add(s); s.position.copy(H.position); s.quaternion.copy(H.quaternion); s.scale.copy(H.scale); av.headParts.push(s); V.fios.push([s, tipo]); };
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z).multiplyScalar(mk), v2 = (x, y) => new THREE.Vector2(x, y);
  if (d > 1) poe(0, d === 5 ? 12 : 8, [0, 0, .0065, .007, .0055, .017][d], d === 5 ? 210 : 260, .34, v2(0, 0), v3(0, 0, d === 5 ? -.016 : -.004));
  if (chapeu) return; if (e === 2) poe(1, 14, .052, 150, .42, v2(0, 0), v3(0, 0, 0)); if (e === 3) poe(1, 16, .062, 230, .3, v2(1, marcos(av).e.z + .03 * mk), v3(0, .012, .01));
}
function solta(av) { for (const [s] of av.vis?.fios || []) { s.removeFromParent(); s.material.dispose(); const i = av.headParts.indexOf(s); if (i >= 0) av.headParts.splice(i, 1); } if (av.vis) av.vis.fios = []; }
export function largaVisual(av) { if (!av.vis) return; solta(av); for (const m of av.vis.mats) m.dispose(); av.vis = null; }
// ---------- a parte da tela: bolinhas de cor e estilos. Serve para o menu e para o provador
export const ABAS = ['Camisa', 'Calça', 'Cabelo', 'Barba'];
export function escolhas(aba, vis, info, muda) {
  const bola = (i, [n, c], k) => h('button', { type: 'button', cls: 'bola' + (vis[k] === i ? ' on' : '') + (i ? '' : ' nada'), title: n, 'aria-label': n, 'aria-pressed': vis[k] === i ? 'true' : 'false', estilo: i ? `--c:#${c.toString(16).padStart(6, '0')}` : null, on: { click: () => muda(k, i) } }), bolas = (L, k) => h('div', { cls: 'bolas' }, ...L.map((x, i) => bola(i, x, k)));
  const est = (L, k) => h('div', { cls: 'grade' }, ...L.map((t, i) => h('button', { type: 'button', cls: 'op' + (vis[k] === i ? ' on' : ''), on: { click: () => muda(k, i) } }, t)));
  if (aba < 2) return [h('p', { cls: 'qual', txt: ROUPA[vis[aba]][0] }), bolas(ROUPA, aba)];
  if (aba === 2) return !podeCabelo(info) ? [h('p', { cls: 'qual', txt: 'O cabelo está dentro do capuz.' })] : [h('p', { cls: 'qual', txt: CABELO[vis[2]][0] }), bolas(CABELO, 2), podeCorte(info) ? est(CORTE, 4) : null];
  return [h('p', { cls: 'qual', txt: 'A barba usa a cor do cabelo.' }), est(BARBA, 3)];
}
export const sorteia = (info) => { const n = (L) => (Math.random() * L.length) | 0; return [n(ROUPA), n(ROUPA), n(CABELO), info.s === 'm' ? n(BARBA) : 0, podeCorte(info) && Math.random() < .35 ? n(CORTE) : 0]; };
