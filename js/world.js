// Carrega o salao (geometria do Blender + luz assada) e cuida das luzes que so afetam objetos moveis.
import { espelhaRua } from './brilho.js'; import { DIA, LFD, comDia, mapaDia, diaBasico } from './dia.js';
import * as THREE from 'three'; import { longe as longePeca, reparte } from './longe.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { tex } from './texturas.js'; import { sombreia, LFS } from './sombra.js'; import { pocas } from './chuva.js'; import { criaCeu } from './ceu.js'; export { tex };

export const b64buf = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
// o que o index.html ja comecou a baixar
export const cedo = (u) => { const C = globalThis.cedo, p = C?.[u]; if (!p) return fetch(u); delete C[u]; return p.then((r) => r, () => fetch(u)); };
export async function parseGLB(url) {
  const r = await cedo(url); if (!r.ok) throw new Error('falhou ' + url);
  const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder);
  const j = await r.json(), g = await l.parseAsync(b64buf(j.glb), ''); g.lod = j.lod; g.info = j.info; return g;
}
// material do cenario: usa lightmap + reflexo do ambiente e ignora as luzes dinamicas
const LFB = THREE.ShaderChunk.lights_fragment_begin.replace(/NUM_(POINT|SPOT|DIR|RECT_AREA|HEMI)_LIGHTS/g, '0');
// joelho: a luz assada nunca passa de um teto, entao nada branco estoura
const LFM = THREE.ShaderChunk.lights_fragment_maps.replace('vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;', 'vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity; { float lk = max(lightMapIrradiance.r, max(lightMapIrradiance.g, lightMapIrradiance.b)) / PI; float lt = lk < .62 ? lk : .62 + (1. - exp(-(lk - .62) / .5)) * .5; lightMapIrradiance *= lt / max(lk, 1e-4); }');
export function bakeOnly(m, dentro, molha, dia) {
  m.onBeforeCompile = (s) => { sombreia(s, dentro); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', LFB).replace('#include <lights_fragment_maps>', (dia ? LFD(LFM) : LFM) + LFS); if (dia) comDia(s, dia); if (molha) pocas(s); };
  m.customProgramCacheKey = () => 'assado' + (dentro ? 1 : 0) + (molha ? 'm' : '') + (dia ? 'd' : ''); return m;
}
const TC = {}, FORA = /calcada|asfalto|reboco/, T = (k, o = {}) => ({ ...(TC[k] ||= ((pri) => ({ map: tex(`assets/tex/${k}_c.webp`, { srgb: true, pri }), normalMap: tex(`assets/tex/${k}_n.webp`, { pri }), roughnessMap: tex(`assets/tex/${k}_r.webp`, { pri }) }))(FORA.test(k) ? 4 : 2)), roughness: 1, ...o });
// piso encerado: o reflexo das lampadas estica no chao conforme o olhar (raio refletido contra cada lampada, sem desenhar a cena de novo)
function encera(m, L, f) {
  const P = [...L.globos.map((p) => new THREE.Vector4(p[0], p[1], p[2], 1)), ...L.lamps.filter((l) => l[0] > -12 && l[1] < 2.15 && l[2] < 5).map((l) => new THREE.Vector4(l[0], l[1] + .03, l[2], .45))].slice(0, 22), a = m.onBeforeCompile, ch = m.customProgramCacheKey?.() || '';
  m.onBeforeCompile = (s, r) => { a?.call(m, s, r); s.uniforms.lpE = { value: P }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPe;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvPe = (modelMatrix * vec4(transformed, 1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vPe; uniform vec4 lpE[${P.length}];`).replace('#include <opaque_fragment>', `{ vec3 V = normalize(vPe - cameraPosition), N = normalize(vec3(0., 1., 0.) + (vec4(normal - normalize(vNormal), 0.) * viewMatrix).xyz * .12), R = reflect(V, N); float fr = .035 + .965 * pow(1. - max(0., -V.y), 5.), sg = .23, q = 0.; for (int i = 0; i < ${P.length}; i++) { vec3 D = lpE[i].xyz - vPe; float t = max(0., dot(D, R)), w = sg * (.55 + t * .16); vec3 d = D - R * t; q += lpE[i].w * exp(-dot(d, d) / (w * w)) * .26 / (w * w + .03); } outgoingLight += vec3(1., .66, .36) * min(q, 9.) * (fr * 1.9 + .3) * (1. - smoothstep(.2, .75, roughnessFactor) * .6) * ${f.toFixed(2)}; }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => ch + 'encera' + P.length + f;
}
export { LFB, LFM }; export const DEF = {
  tabua: () => T('tabua', { normalScale: new THREE.Vector2(.5, .5), envMapIntensity: 1.2 }), metro: () => T('metro', { normalScale: new THREE.Vector2(.8, .8), envMapIntensity: 1.4 }),
  ladrilho: () => T('ladrilho', { normalScale: new THREE.Vector2(.5, .5), roughness: .85 }), taco: () => T('taco', { normalScale: new THREE.Vector2(.45, .45), roughness: .85 }), parede: () => T('parede', { normalScale: new THREE.Vector2(.5, .5) }), forro: () => T('forro', { normalScale: new THREE.Vector2(.6, .6) }), signs5: () => ({ map: tex('assets/tex/signs5_c.webp', { srgb: true, repeat: false, pri: 2 }), roughness: .6 }),
  azulejo: () => T('azulejo'), darkwood: () => T('darkwood'), midwood: () => T('midwood'), lane: () => T('lane', { normalScale: new THREE.Vector2(.25, .25) }), brick: () => T('brick'),
  felt: () => T('felt', { vertexColors: true, roughnessMap: null, roughness: .96, envMapIntensity: .3 }), leather: () => T('leather', { vertexColors: true }),
  areia: () => ({ map: tex('assets/tex/areia_c.webp', { srgb: true, pri: 4 }), normalMap: tex('assets/tex/areia_n.webp', { pri: 4 }), normalScale: new THREE.Vector2(.8, .8), vertexColors: true, roughness: .96, envMapIntensity: .4 }), grama: () => ({ map: tex('assets/tex/grama_c.webp', { srgb: true, pri: 4 }), normalMap: tex('assets/tex/grama_n.webp', { pri: 4 }), vertexColors: true, roughness: .95, envMapIntensity: .4 }),
  paint: () => ({ vertexColors: true, roughness: .82 }), gloss: () => ({ vertexColors: true, roughness: .24 }), metal: () => ({ vertexColors: true, roughness: .24, metalness: 1 }), mirror: () => ({ color: 0x9aa0a6, roughness: .1, metalness: 1 }),
  glass: () => ({ vertexColors: true, roughness: .06, transparent: true, opacity: .72, depthWrite: true, envMapIntensity: 1.6 }), cloth: () => ({ vertexColors: true, roughness: .9, side: THREE.DoubleSide }), leaf: () => ({ vertexColors: true, roughness: .55, side: THREE.DoubleSide }),
  calcada: () => T('calcada', { normalScale: new THREE.Vector2(.6, .6) }), asfalto: () => T('asfalto', { normalScale: new THREE.Vector2(.6, .6) }), tile: () => T('tile'), piso: () => T('piso', { normalScale: new THREE.Vector2(.4, .4) }), reboco: () => T('reboco', { vertexColors: true, normalScale: new THREE.Vector2(.5, .5) }), signs2: () => ({ map: tex('assets/tex/signs2_c.webp', { srgb: true, repeat: false }), roughness: .7 }),
  tinta: () => ({ map: tex('assets/tex/signs4_c.webp', { srgb: true, repeat: false, pri: 4 }), roughness: .85, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), signs3: () => ({ map: tex('assets/tex/signs3_c.webp', { srgb: true, repeat: false, pri: 2 }), roughness: .5 }), signs: () => ({ map: tex('assets/tex/signs_c.webp', { srgb: true, repeat: false }), roughness: .7 }),
};

export const neonMat = (rua) => { const n = new THREE.MeshBasicMaterial({ vertexColors: true }); n.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ float mx = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); outgoingLight *= min(1., 1.45 / max(mx, 1e-4)); outgoingLight = mix(outgoingLight, vec3(1.45), smoothstep(5., 30., mx) * .12); }\n#include <opaque_fragment>'); }; n.customProgramCacheKey = () => 'neon'; return rua ? diaBasico(n, 1, 1) : n; };
export async function loadWorld(renderer, scene, step = () => {}) {
  const [layout, ...partes] = await Promise.all([cedo('assets/layout.json').then((r) => r.json()), parseGLB('assets/bar.json').then((g) => { step(); return g; }), parseGLB('assets/salao.json'), parseGLB('assets/rua.json')]);
  const LM = {}; for (const k of 'ABGCD') { LM[k] = tex(`assets/tex/lm_${k}.webp`, { srgb: true, repeat: false, mips: false, pri: 'ABG'.includes(k) ? 1 : 3 }); LM[k].channel = 1; }
  const mats = {}, root = new THREE.Group(); root.name = 'bar'; const meshes = []; for (const g of partes) { g.scene.updateMatrixWorld(true); g.scene.traverse((o) => o.isMesh && meshes.push(o)); }
  let neon; const detalhe = [];
  for (const o of meshes) {
    const [atl, k] = (o.material.name || o.name).split('#')[0].split('|');
    const id = atl + k;
    if (!mats[id]) {
      if (k === 'emit') { mats[id] = neonMat('CDL'.includes(atl)); if (atl !== 'G') neon = mats[id]; }
      else if (atl === 'L') mats[id] = diaBasico(new THREE.MeshBasicMaterial(k === 'folha' ? { map: tex('assets/tex/folha_c.webp', { srgb: true, repeat: false, pri: 4 }), vertexColors: true, alphaTest: .42, side: THREE.DoubleSide } : { vertexColors: true, side: k === 'pano' ? THREE.DoubleSide : THREE.FrontSide }), k === 'folha' ? .8 : 1); // ja vem com a cor da noite
      else if (k === 'shade') mats[id] = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, .78, .45) });
      else if (k === 'signs_e') { mats[id] = new THREE.MeshBasicMaterial({ map: tex('assets/tex/signs_c.webp', { srgb: true, repeat: false }) }); mats[id].color.setScalar(1.02); }
      else if (k === 'signs2_e') { mats[id] = new THREE.MeshBasicMaterial({ map: tex('assets/tex/signs2_c.webp', { srgb: true, repeat: false }) }); mats[id].color.setScalar(.92); }
      else mats[id] = bakeOnly(new THREE.MeshStandardMaterial({ ...DEF[k](), lightMap: LM[atl], lightMapIntensity: Math.PI * 4 }), 'ABG'.includes(atl), 'CD'.includes(atl) && (k === 'asfalto' || k === 'calcada'), 'CD'.includes(atl) && mapaDia(atl)); if ('CD'.includes(atl) && (k === 'asfalto' || k === 'calcada')) espelhaRua(mats[id]); if (/^A(tabua|taco)$/.test(id)) encera(mats[id], layout, k === 'taco' ? .16 : .8);
    }
    const m = new THREE.Mesh(o.geometry, mats[id]); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); m.name = id; m.receiveShadow = false; m.fora = 'CDL'.includes(atl); const nt = (m.geometry.index?.count ?? 0) / 3; root.add(...('CD'.includes(atl) && nt > 3000 ? reparte(m, atl === 'D' ? (a) => (a.x < -17 ? 0 : 1) : (a) => (a.x > 11.9 ? 2 : a.x < -17 ? 0 : a.x < -11.9 ? 1 : 3)) : [m])); if (/^[BG]glass$/.test(id)) detalhe.push([m, .016, 4.8, null, true]);
  }
  scene.add(root); for (const q of detalhe) longePeca(...q); const ceu = criaCeu(scene);
  // luzes dinamicas (so personagens e objetos moveis)
  scene.add(new THREE.AmbientLight(0xffe0c4, .5)); // (HemisphereLight gera NaN no r188)
  const L = layout.lamps.map(([x, y, z, w]) => ({ p: new THREE.Vector3(x, y + .42, z), c: new THREE.Color(1, .76, .5), i: w * .145 }));
  L.push({ p: new THREE.Vector3(-7.5, 3.2, -6.1), c: new THREE.Color(.95, .8, .85), i: 9 }, { p: new THREE.Vector3(9.9, 1.35, -6.95), c: new THREE.Color(1, .95, .88), i: 3.2 }, { p: new THREE.Vector3(9.9, 1.35, -5.25), c: new THREE.Color(1, .95, .88), i: 3.2 }, { p: new THREE.Vector3(0, 3, -6.1), c: new THREE.Color(.55, .35, 1), i: 8 },
    { p: new THREE.Vector3(-6, 2.4, 7.2), c: new THREE.Color(1, .6, .3), i: 6 }, { p: new THREE.Vector3(-10.4, 2.6, 2), c: new THREE.Color(.8, .75, 1), i: 6 }, { p: new THREE.Vector3(3, 3.4, 2.6), c: new THREE.Color(1, .78, .56), i: 8 }, { p: new THREE.Vector3(-3, 3.4, 2.4), c: new THREE.Color(1, .78, .56), i: 8 }, { p: new THREE.Vector3(9.6, 3.2, 3), c: new THREE.Color(1, .78, .56), i: 8 });
  for (const [x, y, z, r, g, b, i] of layout.luzes || []) L.push({ p: new THREE.Vector3(x, y, z), c: new THREE.Color(r, g, b), i });
  const slots = []; const setLights = (n) => { while (slots.length > n) scene.remove(slots.pop().l); while (slots.length < n) { const l = new THREE.PointLight(0xffffff, 0, 9, 1.6); scene.add(l); slots.push({ l, s: null, k: 0 }); } };
  // de dentro do bar, o casario e o ceu so entram no desenho quando a janela ou a porta aparecem na tela
  const longe = root.children.filter((m) => /^[DL]/.test(m.name)).concat(ceu), VAO = new THREE.Box3(new THREE.Vector3(-12.4, 0, -3.1), new THREE.Vector3(-11.9, 3.1, 3)), PM_ = new THREE.Matrix4(), todos = () => { for (const m of longe) m.visible = true; vendo = true; }, FR_ = new THREE.Frustum(); let vendo = true; const vista = (v) => { if (v === vendo) return; vendo = v; for (const m of longe) m.visible = v; };
  // da rua, o que esta la dentro so entra no desenho com a porta ou a janela na tela e por perto; de longe, um clarao faz as vezes do salao
  const VAOS = [[-3, .95, .8, 3.05], [1.5, 0, 2.9, 2.35]], DT = 5, din = new Map(), CX = new THREE.Box3(), clarao = new THREE.Group(); { const cg = (z0, y0, z1, y1) => { const g = new THREE.PlaneGeometry(z1 - z0, y1 - y0); g.setAttribute('color', new THREE.Float32BufferAttribute([.36, .17, .055, .36, .17, .055, .13, .055, .02, .13, .055, .02], 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); m.rotation.y = -Math.PI / 2; m.position.set(-11.9, (y0 + y1) / 2, (z0 + z1) / 2); clarao.add(m); }; cg(...VAOS[0]); cg(...VAOS[1]); clarao.visible = false; clarao.userData.pessoa = 1; scene.add(clarao); }
  const separa = () => { (function desce(o) { if (o.userData.pessoa || o.isLight) return; if (o.isMesh && !o.isSkinnedMesh) { let q = din.get(o); if (!q) din.set(o, q = { v: -1, f: 0 }); const g = o.geometry, v = o.isInstancedMesh ? o.instanceMatrix.version : 0, e = o.matrixWorld.elements; if (q.v !== v || q.x !== e[12] || q.z !== e[14] || q.g !== g) { q.v = v; q.x = e[12]; q.z = e[14]; q.g = g; if (o.isInstancedMesh) { o.computeBoundingBox(); CX.copy(o.boundingBox); } else { if (!g.boundingBox) g.computeBoundingBox(); CX.copy(g.boundingBox); } CX.applyMatrix4(o.matrixWorld); q.f = CX.min.x > -12.15 && CX.max.x < 1e3 ? 1 : 0; } if (q.f) { o.layers.disable(0); o.layers.enable(DT); } else if (o.layers.isEnabled(DT)) { o.layers.disable(DT); o.layers.enable(0); } } for (const c of o.children) desce(c); })(scene); };
  const junta = () => { for (const o of din.keys()) if (o.layers.isEnabled(DT)) { o.layers.disable(DT); o.layers.enable(0); } din.clear(); clarao.visible = false; }; let tSep = 0, foraD = false;
  const daRua = (dt, cam) => { const p = cam.position; if (p.z > 24.6 && api.luzCid) return; if (p.x > -12.4) { if (foraD) { foraD = false; junta(); cam.layers.disable(DT); } return; } if (!foraD) { foraD = true; tSep = 0; } if ((tSep -= dt) <= 0) { tSep = 1.5; separa(); } const lg = Math.hypot(p.x + 12.2, p.z) > 15.5, vz = FR_.intersectsBox(VAO); clarao.visible = lg && vz; if (!lg && vz) cam.layers.enable(DT); else cam.layers.disable(DT); };
  // de dentro, cada pedaco da rua so e desenhado se couber no que a porta ou a janela deixa ver dali
  const RUA = root.children.filter((m) => m.fora).map((m) => { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); return { m, b: m.geometry.boundingBox.clone().applyMatrix4(m.matrix), l: longe.includes(m) }; }).filter((o) => o.b.max.x < -11), FRE = VAOS.map(([z0, y0, z1, y1]) => ({ q: [[y0 - .06, z0 - .06], [y0 - .06, z1 + .06], [y1 + .06, z1 + .06], [y1 + .06, z0 - .06]].map(([y, z]) => new THREE.Vector3(-12, y, z)), c: new THREE.Vector3(-12, (y0 + y1) / 2, (z0 + z1) / 2), n: [0, 1, 2, 3].map(() => new THREE.Vector3()) })), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), cp_ = new THREE.Vector3(9, 9, 9); let dentroD = false;
  const mira = (p) => { cp_.copy(p); for (const F of FRE) F.n.forEach((n, i) => { n.crossVectors(e1.copy(F.q[i]).sub(p), e2.copy(F.q[(i + 1) % 4]).sub(p)); if (n.dot(e1.copy(F.c).sub(p)) < 0) n.negate(); }); }, naFresta = (b) => !dentroD || (vendo && FRE.some((F) => F.n.every((n) => n.x * ((n.x > 0 ? b.max.x : b.min.x) - cp_.x) + n.y * ((n.y > 0 ? b.max.y : b.min.y) - cp_.y) + n.z * ((n.z > 0 ? b.max.z : b.min.z) - cp_.z) >= 0)));
  let lado = 0; function update(dt, cam) { ceu.material.uniforms.t.value += dt; const PX = api.luzCid && cam.position.z > 17 && cam.position.x < 40 ? -20 : cam.position.x; PM_.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FR_.setFromProjectionMatrix(PM_); daRua(dt, cam); if (PX > -12) { vista(cam.position.z < 8.05 && FR_.intersectsBox(VAO)); } else vista(true); if (vendo) for (const m of longe) if (m.cx) m.visible = FR_.intersectsBox(m.cx); const dn = PX > -12; if (dn && !api.semFresta) { dentroD = true; mira(cam.position); for (const o of RUA) { const k = naFresta(o.b); if (!o.l) o.m.visible = k; else if (!k) o.m.visible = false; else if (!o.m.cx) o.m.visible = true; } } else if (dentroD) { dentroD = false; for (const o of RUA) o.m.visible = true; }
    const f = PX < -12 ? 1 : 2; if (f !== lado) { lado = f; for (const m of root.children) m.renderOrder = m.material.transparent ? 0 : m.fora === (f === 1) ? -2 : -1; } // o que esta perto primeiro: o resto nem gasta pixel
    const ab = cam.position.z > 8.1 && PX > -3 && cam.position.x < 9 ? 1 : 0, LS = api.luzCid || L; for (const s of LS) s.d = s.p.distanceToSquared(cam.position) - (s.i0 || s.i) * .3 + ((s.por || 0) === ab ? 0 : 1e5); const want = [...LS].sort((a, b) => a.d - b.d).slice(0, slots.length);
    for (const sl of slots) {
      if (sl.s && !want.includes(sl.s)) { sl.k -= dt * 3; if (sl.k <= 0) sl.s = null; } else if (sl.s) sl.k = Math.min(1, sl.k + dt * 3);
      if (!sl.s) { const f = want.find((w) => !slots.some((q) => q.s === w)); if (f) { sl.s = f; sl.k = 0; sl.l.position.copy(f.p); sl.l.color.copy(f.c); } }
      if (sl.s?.por) sl.l.color.copy(sl.s.c); sl.l.intensity = sl.s ? sl.s.i * Math.max(0, sl.k) * (sl.s.p.x < -12.2 || sl.s.p.z > 24 ? DIA.uPo.value : 1) : 0;
    }
  }
  for (const m of longe) if (m.geometry.index) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); if (m !== ceu) m.cx = m.geometry.boundingBox.clone().applyMatrix4(m.matrix); }
  function bakeEnv() { todos();
    const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(scene, .015, .1, 40, { size: 256, position: new THREE.Vector3(0, 1.9, 1.6) }).texture;
    scene.environment = t; scene.environmentIntensity = .85; pm.dispose();
  }
  // reflexo proprio da rua (predios e neons): fotografa so a rua, com material simples, para nao engasgar o jogo
  let jaR = 0, tRua = null; const ruaPronta = () => Object.entries(mats).every(([k, m]) => k[0] !== 'C' || [m.map, m.lightMap].every((t) => !t || t.pronta)); function envRua() { todos();
    if (jaR) return; jaR = 1; const pm = new THREE.PMREMGenerator(renderer), sc = new THREE.Scene(), B = new Map(); sc.background = scene.background; for (const o of root.children) { if (!o.fora) continue; const a = o.material; let b = B.get(a); if (!b) { b = new THREE.MeshBasicMaterial({ map: a.map || null, lightMap: a.lightMap || null, lightMapIntensity: a.lightMapIntensity ?? 1, vertexColors: a.vertexColors, side: a.side, alphaTest: a.alphaTest, transparent: a.transparent, depthWrite: a.depthWrite }); b.color.copy(a.color || b.color); B.set(a, b); } const c = new THREE.Mesh(o.geometry, b); c.matrixAutoUpdate = false; c.matrix.copy(o.matrix); sc.add(c); }
    const t = pm.fromScene(sc, .01, .1, 50, { size: 256, position: new THREE.Vector3(-17.5, 1.5, .5) }).texture; tRua = t; for (const [k, m] of Object.entries(mats)) if (k[0] === 'C' && m.isMeshStandardMaterial) { m.envMap = t; m.envMapIntensity *= .85; } for (const b of B.values()) b.dispose(); pm.dispose();
  }
  const ready = () => new Promise((res) => { const im = [LM.A, LM.B, LM.G, ...Object.entries(mats).filter(([k]) => /^[ABG]/.test(k)).flatMap(([, m]) => [m.map, m.normalMap, m.roughnessMap])].filter(Boolean); /* a rua termina de chegar atras do menu */ const chk = () => im.every((t) => t.pronta) ? res() : setTimeout(chk, 40); chk(); setTimeout(res, 25000); });
  const api = { layout, root, ceu, mats, naFresta, neon, luzes: L, slots, update, setLights, bakeEnv, envRua, ruaPronta, ready, get tRua() { return tRua; } }; return api;
}
