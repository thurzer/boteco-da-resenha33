// Avatares humanos (Microsoft Rocketbox, MIT): carga, animacoes por camada (pernas/tronco), IK de bracos, rosto.
import { contorna } from './brilho.js';
import { Rosto, DOROSTO } from './rosto.js'; import * as THREE from 'three'; import { CAMADA, LANCA } from './sombra.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { parseGLB, tex, b64buf, cedo } from './world.js'; import { soltaTex } from './texturas.js';

export const CAST = [
  { id: 'Male_Adult_01', nome: 'Zeca', s: 'm', o: 1, d: 'Só veio tomar uma. Isso faz três horas.' }, { id: 'Male_Adult_04', nome: 'Tião', s: 'm', o: 1, d: 'Dono da pista. Dança até com o rodízio de música ruim.' }, { id: 'Male_Adult_09', nome: 'Beto', s: 'm', o: 1, d: 'Rock no peito e palheta no bolso.' }, { id: 'Male_Adult_12', nome: 'Davi', s: 'm', d: 'Quieto até o truco começar.' },
  { id: 'Sports_Male_03', nome: 'Juninho', s: 'm', o: 1, d: 'Veio da pelada, jura que fez três gols.' }, { id: 'Delivery_Male_01', nome: 'Barba', s: 'm', d: 'Entrega tudo, menos o placar.' },
  { id: 'Female_Adult_01', nome: 'Bia', s: 'f', o: 1, d: 'Sabe a letra de todas do karaokê.' }, { id: 'Female_Adult_03', nome: 'Rita', s: 'f', o: 1, d: 'Ri antes de contar a piada.' }, { id: 'Female_Adult_08', nome: 'Lu', s: 'f', o: 1, d: 'Limpa a mesa de sinuca sem suar.' }, { id: 'Female_Adult_13', nome: 'Nanda', s: 'f', o: 1, d: 'Ninguém blefa perto dela.' },
  { id: 'Female_Adult_17', nome: 'Carol', s: 'f', o: 1, d: 'Só mais uma saideira. A quinta.' }, { id: 'Female_Party_02', nome: 'Jade', s: 'f', o: 1, d: 'Chegou, a festa começou.' },
  { id: 'Construction_Male_04', nome: 'Edmilson', s: 'm', e: 1, d: 'Pedreiro. Veio direto da obra, de capacete e tudo.' }, { id: 'Male_Adult_05', nome: 'Nelson', s: 'm', o: 1, d: 'Pescador. O peixe era desse tamanho.' }, { id: 'Business_Male_05', nome: 'Sandro', s: 'm', d: 'Pagodeiro de terno. Chega com o pandeiro na cabeça.' }, { id: 'Wood_Male_01', nome: 'Chico', s: 'm', b: 1, d: 'Marceneiro. Diz que a mesa está torta.' },
  { id: 'Male_Adult_17', nome: 'Digão', s: 'm', d: 'Motoca na porta, agasalho no corpo.' }, { id: 'Male_Adult_18', nome: 'Jota', s: 'm', b: 2, d: 'De capuz até no calor. Joga dominó calado.' }, { id: 'Male_Adult_10', nome: 'Kenji', s: 'm', o: 1, d: 'Rei do fliperama da rodoviária.' }, { id: 'Business_Male_07', nome: 'Gerson', s: 'm', d: 'Saiu do escritório e esqueceu de voltar.' },
  { id: 'Sports_Male_04', nome: 'Léo', s: 'm', d: 'Academia em dia. Queda de braço também.' }, { id: 'Male_Adult_13', nome: 'Osvaldo', s: 'm', d: 'Joga bingo com três cartelas.' }, { id: 'Male_Adult_03', nome: 'Arnaldo', s: 'm', o: 1, d: 'Aposentado. A cadeira do canto é dele.' },
  { id: 'Female_Adult_11', nome: 'Dandara', s: 'f', o: 1, d: 'Samba no pé e resposta na ponta da língua.' }, { id: 'Female_Adult_07', nome: 'Duda', s: 'f', o: 1, d: 'Jaqueta de couro, nervos de aço.' }, { id: 'Female_Adult_04', nome: 'Renata', s: 'f', o: 1, d: 'Estrada, bota e boliche.' }, { id: 'Sports_Female_02', nome: 'Tati', s: 'f', o: 1, d: 'Personal. Cobra dez flexões por chope.' },
  { id: 'Business_Female_01', nome: 'Simone', s: 'f', o: 1, d: 'Advogada. Lê a regra do truco em voz alta.' }, { id: 'Female_Adult_15', nome: 'Vanessa', s: 'f', o: 1, d: 'Professora. Corrige o cardápio de caneta.' }, { id: 'Female_Adult_14', nome: 'Lívia', s: 'f', o: 1, d: 'Veio pelo café, ficou pela resenha.' }, { id: 'Female_Adult_09', nome: 'Márcia', s: 'f', o: 1, d: 'Síndica. Já pediu pra abaixar o som.' },
];
export const STAFF = { bar: { id: 'Business_Male_06', s: 'm' }, dealer: { id: 'Business_Male_04', s: 'm' }, porta: { id: 'Security_Male_01', s: 'm', e: 1 }, coz: { id: 'Chef_Female_01', s: 'f' } };
const BY = Object.fromEntries([...CAST, ...Object.values(STAFF)].map((c) => [c.id, c]));

const animCache = {}, baseCache = {}, uso = {}, larga = {}, roupa = {};
const LOW = /^Bip01(_Pelvis|_Spine|_[LR]_(Thigh|Calf|Foot))?$/;
function loadAnims(sex) {
  return animCache[sex] ||= cedo(`assets/anim_${sex}.json`).then((r) => r.json()).then((d) => {
    const q = new Int16Array(b64buf(d.data)), nb = d.bones.length, out = {}; const baseY = d.clips.idle.p[1];
    for (const [k, c] of Object.entries(d.clips)) {
      const times = Float32Array.from({ length: c.n }, (_, i) => i / (c.n - 1) * c.dur), lo = [], up = [];
      d.bones.forEach((b, bi) => {
        const v = new Float32Array(c.n * 4); for (let i = 0; i < c.n; i++) for (let j = 0; j < 4; j++) v[i * 4 + j] = q[c.off + (i * nb + bi) * 4 + j] / 32767;
        (LOW.test(b) ? lo : up).push(new THREE.QuaternionKeyframeTrack(b + '.quaternion', times, v));
      });
      lo.push(new THREE.VectorKeyframeTrack('Bip01.position', times, Float32Array.from(c.p)));
      out[k] = { lo: new THREE.AnimationClip(k + '_lo', c.dur, lo), up: new THREE.AnimationClip(k + '_up', c.dur, up), dur: c.dur, loop: !!c.loop, speed: c.speed || 0 };
    }
    return { clips: out, baseY };
  });
}
function loadBase(id, pri = 5) {
  if (baseCache[id]) return baseCache[id]; const esp = [];
  const c = BY[id], P = (p, k, srgb) => { let t; esp.push(new Promise((ok) => { t = tex(`assets/av/${id}_${p}_${k}.webp`, { srgb, aniso: 4, flipY: true, fim: ok, pri }); })); return t; };
  const skin = (p, r) => contorna(new THREE.MeshStandardMaterial({ map: P(p, 'c', true), normalMap: P(p, 'n'), roughnessMap: P(p, 'r'), roughness: r, envMapIntensity: .7 }));
  const mats = { body: skin('body', 1.05), head: skin('head', .92) };
  if (c.e) mats.extra = contorna(new THREE.MeshStandardMaterial({ map: P('extra', 'c', true), normalMap: P('extra', 'n'), roughness: .7, envMapIntensity: .7 }));
  if (c.o) mats.opacity = new THREE.MeshStandardMaterial({ map: P('opacity', 'c', true), roughness: .62, transparent: true, alphaTest: .12, side: THREE.DoubleSide, envMapIntensity: .6 });
  return baseCache[id] = parseGLB(`assets/av/${id}.json`).then(async (g) => {
    g.scene.traverse((o) => { if (o.isMesh) { const k = /extra/.test(o.name + o.material.name) ? 'extra' : /opacity/.test(o.name + o.material.name) ? 'opacity' : /head/.test(o.name + o.material.name) ? 'head' : 'body'; o.material = mats[k] || mats.body; o.name = k; o.frustumCulled = false; if (k === 'opacity') o.renderOrder = 2; if (g.lod?.[k]) { const b = b64buf(g.lod[k]), l = new THREE.BufferGeometry(), G = o.geometry; for (const a in G.attributes) l.setAttribute(a, G.attributes[a]); l.morphAttributes = G.morphAttributes; l.morphTargetsRelative = G.morphTargetsRelative; l.boundingSphere = G.boundingSphere; l.setIndex(new THREE.BufferAttribute(new Uint16Array(b), 1)); G.userData = { longe: l, perto: G }; l.userData = G.userData; } } });
    await Promise.race([Promise.all(esp), new Promise((ok) => setTimeout(ok, 15000))]); roupa[id] = Object.values(mats); return g.scene; // so aparece vestido
  }).catch((e) => { delete baseCache[id]; throw e; });
}
// quem saiu do bar continua guardado por um tempo; acima do limite, o que esta parado ha mais tempo sai da memoria
export const limite = { sobra: 3 };
function usa(id, n) { uso[id] = (uso[id] || 0) + n; larga[id] = performance.now(); if (n < 0) setTimeout(faxina, 4000); }
export function faxina() {
  const L = Object.keys(baseCache).filter((id) => !uso[id] && larga[id]).sort((a, b) => larga[a] - larga[b]); let n = L.length - limite.sobra, falta = 0;
  for (const id of L) { if (n <= 0) break; n--; const g = baseCache[id]; g.then((s) => { if (uso[id] || baseCache[id] !== g) return; const M = roupa[id] || [], T = M.flatMap((m) => [m.map, m.normalMap, m.roughnessMap]).filter(Boolean); if (T.some((t) => !t.pronta)) { falta = 1; return; } delete baseCache[id]; delete larga[id]; const vai = () => { const R = T.filter((t) => !soltaTex(t)); if (R.length) { T.length = 0; T.push(...R); setTimeout(vai, 2500); } }; vai(); s.traverse((o) => { if (!o.isMesh) return; const u = o.geometry.userData; o.geometry.dispose(); u?.longe?.dispose(); u?.perto?.dispose(); }); for (const m of M) m.dispose(); delete roupa[id]; }).catch(() => {}); }
  if (falta) setTimeout(faxina, 5000);
}
export const emUso = () => ({ usados: Object.keys(uso).filter((k) => uso[k]), guardados: Object.keys(baseCache) });
const _q = new THREE.Quaternion(), _h = new THREE.Vector3(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _a = new THREE.Vector3(), _e = new THREE.Vector3(), _m = new THREE.Matrix4(), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), YY = new THREE.Vector3(0, 1, 0);
const CORRE = { v: .62, thumb: .7 }, _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _p0 = new THREE.Vector3(), _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3(), _p3 = new THREE.Vector3(), _p4 = new THREE.Vector3(), _p5 = new THREE.Vector3(), _p6 = new THREE.Vector3(), _qf = new THREE.Quaternion();
const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.62)'); r.addColorStop(.5, 'rgba(0,0,0,.3)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
export const blobMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
const blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
export const blob = (s) => { const m = new THREE.Mesh(blobGeo, blobMat); m.scale.setScalar(s); m.renderOrder = 1; return m; };

export { _qf as QF }; export class Avatar {
  constructor(id) {
    this.id = id; this.info = BY[id] || CAST[0]; usa(this.info.id, 1); this.root = new THREE.Group(); this.inner = new THREE.Group(); this.inner.scale.setScalar(.01); this.root.add(this.inner);
    this.shadow = blob(.85); this.shadow.position.y = .006; this.root.add(this.shadow);
    this.ready = false; this.base = 'idle'; this.lay = { lo: null, up: null }; this.emote = null; this.talk = 0; this.look = { yaw: 0, pitch: 0, cy: 0, cp: 0 };
    this.ik = { L: { w: 0, on: false, pos: new THREE.Vector3(), pole: new THREE.Vector3(0, -1, 0), f: null, p: null, curl: null }, R: { w: 0, on: false, pos: new THREE.Vector3(), pole: new THREE.Vector3(0, -1, 0), f: null, p: null, curl: null } };
    this.loc = { v: 0, ang: 0, angC: 0, sent: 1, W: 0, f: Math.random(), s: 1, beb: 0, pos: 0, posA: 0, vira: 0, w: {}, cima: 1, baixa: 0 }; this.t = Math.random() * 10; this.lean = 0; this.leanC = 0; this.firstPerson = false; this.load();
  }
  async load() {
    const [scene, an] = await Promise.all([loadBase(this.info.id), loadAnims(this.info.s)]); if (this.dead) return;
    const g = SkeletonUtils.clone(scene); this.inner.add(g); this.model = g; this.bones = {}; this.rest = {}; this.morph = [];
    g.traverse((o) => { if (o.isBone || /^Bip01/.test(o.name)) { this.bones[o.name.replace('Bip01_', '')] = o; this.rest[o.name.replace('Bip01_', '')] = o.quaternion.clone(); } if (o.isMesh && o.morphTargetDictionary && o.name === 'head') this.morph.push(o); if (o.isMesh && o.name === 'opacity' && o.morphTargetDictionary) this.morph.push(o); });
    this.root.updateWorldMatrix(true, true); this.bones.L_UpperArm.getWorldPosition(_v); this.root.getWorldPosition(_v2); this.hO = _v.y - _v2.y; this.headParts = []; g.traverse((o) => { if (!o.isMesh) return; o.layers.enable(CAMADA); if (o.name !== 'body') this.headParts.push(o); }); LANCA.add(this.root); this.rosto = new Rosto(this);
    this.anims = an.clips; this.fase0 = an.fase0 ||= this.medeFases(g, an.clips); this.k = this.bones.Bip01.position.y / an.baseY; this.mixer = new THREE.AnimationMixer(g); this.acts = {}; this.ready = true; this.setFirstPerson(this.firstPerson); this.play('lo', this.base, 0); this.play('up', this.base, 0); this.mixer.update(Math.random() * 3); this.onready?.();
  }
  // acha em cada passada o momento em que o pe esquerdo esta mais a frente: assim andar, trotar e correr misturam no mesmo passo
  medeFases(g, C) { const mx = new THREE.AnimationMixer(g), r = {}, B = this.bones; for (const n of ['walk', 'run', 'corre', 'dwalk']) { const a = mx.clipAction(C[n].lo); a.play(); let m = -9, f = 0; for (let i = 0; i < 40; i++) { a.time = i / 40 * C[n].dur; mx.update(0); this.root.updateWorldMatrix(true, true); const z = this.root.worldToLocal(B.L_Foot.getWorldPosition(_v)).z - this.root.worldToLocal(B.R_Foot.getWorldPosition(_v2)).z; if (z > m) { m = z; f = i / 40; } } r[n] = f; a.stop(); } mx.stopAllAction(); mx.uncacheRoot(g); return r; }
  dispose() { this.aoSair?.(); if (!this.dead) usa(this.info.id, -1); this.dead = true; LANCA.delete(this.root); this.root.removeFromParent(); this.mixer?.stopAllAction(); }
  setFirstPerson(v) { this.firstPerson = v; this.headParts?.forEach((m) => { m.visible = !v; }); }
  act(layer, name) { const k = layer + name; if (!this.acts[k]) { const c = this.anims[name], a = this.mixer.clipAction(c[layer]); a.setLoop(c.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = true; this.acts[k] = a; } return this.acts[k]; }
  play(layer, name, fade = .28, rate = 1) {
    if (!this.ready) return; const cur = this.lay[layer]; if (cur?.name === name) { cur.a.timeScale = rate; return; }
    const a = this.act(layer, name); a.reset(); a.timeScale = rate; if (this.anims[name].loop && layer === 'up' && this.lay.lo?.name === name) a.time = this.lay.lo.a.time;
    a.setEffectiveWeight(1); if (fade > 0 && cur) { a.fadeIn(fade); cur.a.fadeOut(fade); } a.play(); this.lay[layer] = { name, a };
  }
  // estado de base: idle, walk, run, dwalk, didle, sit, hold...
  setBase(name, rate = 1, fade = .22) { this.base = name; this.rate = rate; if (!this.ready || this.emote) { if (this.ready && this.emote?.upper) this.play('lo', name, Math.max(.25, fade), rate); return; } this.play('lo', name, fade, rate); this.play('up', this.upBase && /idle|sit|hold/.test(name) ? this.upBase : name, fade, rate); }
  doEmote(name, dur) { if (!this.ready || !this.anims[name]) return; const seated = /^sit/.test(this.base), mov = this.loc.W > .3; this.emote = { name, t: dur || Math.min(this.anims[name].dur, 9), upper: seated || mov }; if (!this.emote.upper) this.play('lo', name, .3); this.play('up', name, .3); }
  stopEmote() { if (!this.emote) return; this.emote = null; this.setBase(this.base, this.rate); }
  bone(n) { return this.bones[n]; }
  /* dobra o quadril para a frente sem mexer nas pernas (a coxa pode ser filha da bacia ou da coluna) */
  quadril(a) { const B = this.bones, P = B.Spine?.parent, C = B.R_Thigh; if (!P || !C) return; const naCol = C.parent === B.Spine; if (!naCol && C.parent !== P) return; _q.setFromAxisAngle(_h.copy(Z).applyQuaternion(B.Spine.quaternion), a); P.quaternion.multiply(_q); if (naCol) _q.setFromAxisAngle(Z, -a); else _q.conjugate(); C.quaternion.premultiply(_q); B.L_Thigh.quaternion.premultiply(_q); }
  torce(yaw, lean, lado, pe) { for (const [n, w] of [['Spine', .3], ['Spine1', .35], ['Spine2', .35]]) { const B = this.bones[n]; if (yaw) B.quaternion.multiply(_q.setFromAxisAngle(X, -yaw * w)); if (lean) B.quaternion.multiply(_q.setFromAxisAngle(Z, lean * w)); if (lado) B.quaternion.multiply(_q.setFromAxisAngle(YY, lado * w)); } /* a coxa presa na coluna nao acompanha a inclinacao: o pe fica no chao */ if (pe && (lean || lado)) for (const n of ['R_Thigh', 'L_Thigh']) { const C = this.bones[n]; if (C?.parent !== this.bones.Spine) continue; C.quaternion.premultiply(_q.setFromAxisAngle(Z, -lean * .3)); if (lado) C.quaternion.premultiply(_q.setFromAxisAngle(YY, -lado * .3)); } }
  aim(bone, child, dir) { child.getWorldPosition(_v2); bone.getWorldPosition(_v3); _v2.sub(_v3).normalize(); _q.setFromUnitVectors(_v2, dir); bone.getWorldQuaternion(_q2); _q.multiply(_q2); bone.parent.getWorldQuaternion(_q2).invert(); bone.quaternion.copy(_q2.multiply(_q)); bone.updateWorldMatrix(false, true); }
  solveArm(s) {
    const k = this.ik[s]; if (k.w < .01) return; const B = this.bones, u = B[s + '_UpperArm'], f = B[s + '_Forearm'], h = B[s + '_Hand'];
    const q0 = u.quaternion.clone(), q1 = f.quaternion.clone(), q2 = h.quaternion.clone();
    u.getWorldPosition(_a); const l1 = f.position.length() * .01, l2 = h.position.length() * .01; const to = _v.copy(k.pos).sub(_a); let d = to.length(); const dir = to.normalize().clone(); d = Math.min(d, (l1 + l2) * .995); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const pole = k.pole.clone().addScaledVector(dir, -k.pole.dot(dir)).normalize(); _e.copy(_a).addScaledVector(dir, x).addScaledVector(pole, y); const E = _e.clone();
    this.aim(u, f, E.clone().sub(_a).normalize()); const T = _a.clone().addScaledVector(dir, d); f.getWorldPosition(E); this.aim(f, h, T.sub(E).normalize());
    if (k.f) { const xa = k.f.clone().normalize(), ya = k.p.clone().addScaledVector(xa, -k.p.dot(xa)).normalize(), za = _v3.crossVectors(xa, ya); _m.makeBasis(xa, ya, za); _q.setFromRotationMatrix(_m); f.getWorldQuaternion(_q2).invert(); h.quaternion.copy(_q2.multiply(_q)); }
    if (k.w < .999) { u.quaternion.slerpQuaternions(q0, u.quaternion.clone(), k.w); f.quaternion.slerpQuaternions(q1, f.quaternion.clone(), k.w); h.quaternion.slerpQuaternions(q2, h.quaternion.clone(), k.w); } u.updateWorldMatrix(false, true);
  }
  curlHand(s, c, w) { // c: 0 aberto .. 1 punho; [indicador] opcional
    for (let i = 0; i < 5; i++) for (const j of ['', '1', '2']) {
      const n = `${s}_Finger${i}${j}`, b = this.bones[n]; if (!b) continue; const r = this.rest[n]; const v = i === 0 ? c.thumb ?? .35 : i === 1 && c.index !== undefined ? c.index : c.v; _q.setFromAxisAngle(Z, i === 0 ? v * .55 : v * (j === '' ? 1.05 : j === '1' ? 1.45 : .8)); _q2.copy(r).multiply(_q); b.quaternion.slerp(_q2, w);
    }
  }
  setIK(s, on, pos, pole, f, p, curl) { const k = this.ik[s]; k.on = on; if (on) { k.pos.copy(pos); if (pole) k.pole.copy(pole); k.f = f || null; k.p = p || null; k.curl = curl || null; } }
  // passada: mistura andar/trotar/correr na mesma fase, com cadencia igual a velocidade real
  passada(dt) {
    const L = this.loc, livre = this.emote && !this.emote.upper ? 0 : 1, v = L.v, sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, alvo = livre * (v > .1 ? sm(.25 + v / .7) : L.vira ? .55 : 0); L.W += (alvo - L.W) * (1 - Math.exp(-dt * (alvo > L.W ? 11 : 8))); if (L.W < .004) { L.W = 0; if (L.toca) { L.toca = 0; for (const n of ['walk', 'run', 'corre', 'dwalk']) for (const l of ['lo', 'up']) this.acts[l + n]?.stop(); for (const l of ['lo', 'up']) if (this.lay[l]) this.lay[l].a.weight = 1; } return; }
    const C = this.anims, a = C.walk.speed, b = C.run.speed, c = C.corre.speed, w = L.w, k = 1 - Math.exp(-dt * 7), beb = L.beb ? Math.max(0, Math.min(1, (2.3 - v) / .5)) : 0, /* andar e andar: o trote so entra depois de 2,3 m/s, senao o passo vira um agachadinho */ ini = 2.3, fim = 3, x = v <= ini ? [1, 0, 0] : v <= fim ? [1 - (v - ini) / (fim - ini), (v - ini) / (fim - ini), 0] : [0, Math.max(0, 1 - (v - fim) / 2.2), Math.min(1, (v - fim) / 2.2)]; const q = { walk: x[0] * (1 - beb), run: x[1] * (1 - beb), corre: x[2] * (1 - beb), dwalk: beb }; let pas = 0; for (const n in q) { w[n] = (w[n] || 0) + (q[n] - (w[n] || 0)) * (L.toca ? k : 1); pas += w[n] * C[n].speed * C[n].dur; }
    const cId = v < b ? .98 + (v - a) * .34 : 1.3 + (v - b) * .1, s = L.vira && v <= .1 ? .16 : v > a * 1.15 ? Math.max(.72, Math.min(1.04 + .16 * (w.walk || 0), v / (cId * pas))) : Math.max(.42, Math.min(1, v / (a * .92))); L.s += (s - L.s) * k; const cad = L.vira && v <= .1 ? 1.25 : Math.min(2.1, v / (pas * L.s)); L.f = (((L.f + cad * dt * L.sent) % 1) + 1) % 1; L.toca = 1; const emC = this.emote?.upper ? 0 : this.upBase ? .22 : 1; L.cima += (emC - L.cima) * k;
    for (const l of ['lo', 'up']) { const W = l === 'lo' ? L.W : L.W * L.cima; for (const n in q) { const p = W * w[n]; let z = this.acts[l + n]; if (p < .003) { if (z?.isScheduled()) z.stop(); continue; } z = this.act(l, n); if (!z.isScheduled()) { z.reset(); z.play(); } z.timeScale = 0; z.weight = p; z.time = ((L.f + this.fase0[n]) % 1) * C[n].dur; } if (this.lay[l]) this.lay[l].a.weight = Math.max(.0001, 1 - W); }
  }
  // pernas: leva a passada pro rumo certo (lado, diagonal, re), encurta o passo devagar e abre a base na guarda
  pernas(dt) {
    const L = this.loc, B = this.bones; this.qy = 0; L.angC += Math.atan2(Math.sin(L.ang - L.angC), Math.cos(L.ang - L.angC)) * (1 - Math.exp(-dt * 10)); L.posA += (L.pos - L.posA) * (1 - Math.exp(-dt * 9)); if ((L.W < .01 && L.posA < .01 && L.baixa < .002) || (this.emote && !this.emote.upper) || /^sit/.test(this.base)) return; const R = this.root, W = L.W, ps = L.posA; const Dp = (.075 * ps + L.baixa) * 100; if (Dp > .05) B.Bip01.position.y -= Dp; /* correndo: o quadril vira para o rumo da corrida (as pernas nunca cruzam nem abrem de lado) e sobe um pouco, para a perna de apoio esticar */ const cr = Math.min(1, (L.w.run || 0) + (L.w.corre || 0)) * W, hip = Math.max(-1.05, Math.min(1.05, L.angC)) * cr, res = L.angC - hip, Up = cr * (.028 + .016 * (L.w.corre || 0)), cur = 1 - .5 * cr * Math.min(1, Math.abs(res)); if (Up > .001) B.Bip01.position.y += Up * 100; R.updateWorldMatrix(true, true); const pel = R.worldToLocal(B.Pelvis.getWorldPosition(_p0)); const yR = R.rotation.y, sn = Math.sin(res), cs = Math.cos(res);
    for (const [s, g] of [['L', 1], ['R', -1]]) {
      const T = B[s + '_Thigh'], C = B[s + '_Calf'], F = B[s + '_Foot']; const f = R.worldToLocal(F.getWorldPosition(_p1)); f.y -= Up; const x0 = g * .085, dx = f.x - pel.x - x0, dz = f.z - pel.z, e = (1 + (L.s - 1) * W) * cur; let nx = x0 + dx * (1 + (cs - 1) * W) + sn * dz * e * W, nz = dz * (1 + (cs * e - 1) * W) - sn * dx * W; const y0 = .095; let ny = f.y > y0 ? y0 + (f.y - y0) * (1 + (.35 + .65 * L.s - 1) * W) : f.y; if (Dp > .05) ny = Math.max(ny, Math.min(y0, f.y + Dp / 100)); nx += g * .045 * ps; nz += g * .15 * ps * (1 - W * .55);
      F.getWorldQuaternion(_qf); if (ps > .02) _qf.premultiply(_q3.setFromAxisAngle(YY, g * .18 * ps - (g < 0 ? .3 * ps : 0))); if (Math.abs(res) > .02) _qf.premultiply(_q3.setFromAxisAngle(YY, res * .35 * W)); _p1.set(pel.x + nx, ny, pel.z + nz); R.localToWorld(_p1); this.leva(s, _p1, yR + res * .35 * W + g * (.12 - .07 * cr + .25 * ps));
    }
    if (cr > .01) { const b = B.Bip01, u = _p1.copy(YY).applyQuaternion(b.parent.getWorldQuaternion(_q2).invert()); if (Math.abs(hip) > .004) b.quaternion.premultiply(_q3.setFromAxisAngle(u, hip)); this.qy = hip; const ln = cr * (this.firstPerson ? .03 : .05 + .035 * (L.w.corre || 0)); for (const n of ['Spine1', 'Spine2']) B[n].quaternion.multiply(_q3.setFromAxisAngle(X, -hip * .5)).multiply(_q3.setFromAxisAngle(Z, ln)); B.Neck.quaternion.multiply(_q3.setFromAxisAngle(Z, -ln * .9)); b.updateWorldMatrix(false, true); }
  }
  // leva o tornozelo ate um ponto do mundo com o joelho apontando para yj; _qf = giro do pe
  leva(s, alvo, yj) { const B = this.bones, T = B[s + '_Thigh'], C = B[s + '_Calf'], F = B[s + '_Foot']; T.getWorldPosition(_p3); const l1 = C.position.length() * .01, l2 = F.position.length() * .01; _p4.copy(alvo).sub(_p3); let d = _p4.length(); _p4.multiplyScalar(1 / d); d = Math.min(d, (l1 + l2) * .997); const u = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - u * u)); _p5.set(Math.sin(yj), 0, Math.cos(yj)); _p5.addScaledVector(_p4, -_p5.dot(_p4)).normalize(); _p6.copy(_p4).multiplyScalar(u).addScaledVector(_p5, h).normalize(); this.aim(T, C, _p6.clone()); C.getWorldPosition(_p2); _p6.copy(_p3).addScaledVector(_p4, d).sub(_p2).normalize(); this.aim(C, F, _p6.clone()); C.getWorldQuaternion(_q2).invert(); F.quaternion.copy(_q2.multiply(_qf)); F.updateWorldMatrix(false, true); }
  // pes apoiados no aro do banquinho: [altura do tornozelo, distancia a frente, abertura]
  apoia() { const R = this.root, [y, z, x] = this.pes; R.updateWorldMatrix(true, true); for (const [s, g] of [['L', 1], ['R', -1]]) { this.bones[s + '_Foot'].getWorldQuaternion(_qf); _p1.set(g * x, y, z); R.localToWorld(_p1); this.leva(s, _p1, R.rotation.y + g * .22); } }
  // bracos: na corrida (e andando com copo na mao) o balanco e desenhado aqui, igual dos dois lados e no contratempo das pernas
  balanca(dt) {
    const L = this.loc, w = L.w, ocup = this.emote || this.ik.L.on || this.ik.R.on; L.bw = (L.bw || 0) + ((ocup ? 0 : 1) - (L.bw || 0)) * (1 - Math.exp(-dt * 9)); const r = Math.min(1, (w.run || 0) + (w.corre || 0)), kr = (w.corre || 0), copo = this.upBase ? 1 : 0; if (L.W < .02 || L.bw < .02) return; const B = this.bones; B.Spine2.updateWorldMatrix(true, true); B.L_UpperArm.getWorldPosition(_p0); B.R_UpperArm.getWorldPosition(_p1); _p2.copy(_p1).sub(_p0).setY(0).normalize(); _p3.crossVectors(YY, _p2); const f = L.f * 6.2832 * 1 - .25, mix = (a, b, c) => a + (b - a) * r + (c - b) * kr;
    for (const [s, g] of [['L', -1], ['R', 1]]) { const W = L.W * L.bw * (copo ? (s === 'R' ? 0 : 1) : r); if (W < .02) continue; const q = g * Math.cos(f), a = mix(.02, -.3, -.4) + mix(.34, .46, .62) * q, E = mix(.42 + .16 * q, 1.45 + .14 * q, 1.62 + .16 * q), ab = mix(.13, .2, .22), U = B[s + '_UpperArm'], F = B[s + '_Forearm'], H = B[s + '_Hand']; const q0 = _qa.copy(U.quaternion), q1 = _qb.copy(F.quaternion);
      _p4.copy(YY).multiplyScalar(-Math.cos(a)).addScaledVector(_p3, Math.sin(a)).addScaledVector(_p2, g * ab).normalize(); this.aim(U, F, _p4); const e = a + E; _p4.copy(YY).multiplyScalar(-Math.cos(e)).addScaledVector(_p3, Math.sin(e)).addScaledVector(_p2, -g * mix(.05, .1 + .06 * q, .1 + .08 * q)).normalize(); this.aim(F, H, _p4);
      if (W < .995) { U.quaternion.slerpQuaternions(q0, _qc.copy(U.quaternion), W); F.quaternion.slerpQuaternions(q1, _qc.copy(F.quaternion), W); } U.updateWorldMatrix(false, true); if (r > .3) this.curlHand(s, CORRE, W * r * .8); }
  }
  // de longe usa a malha leve (mesmos vertices, menos triangulos)
  detalhe(d) { const l = this.lng ? d > 6 : d > 7.5; if (l === this.lng || !this.ready) return; this.lng = l; for (const [f, t] of this.vis?.fios || []) if (!t) f.visible = !l && !this.firstPerson; this.model.traverse((o) => { const u = o.isMesh && o.geometry.userData; if (u?.longe) o.geometry = l ? u.longe : u.perto; }); }
  // o mixer so escreve num osso quando o valor da animacao muda: num trecho parado, tudo que e somado depois (quadril, pescoco, tronco) iria se acumulando.
  // por isso a pose pura da animacao e guardada (g=1) e devolvida (g=0) a cada quadro
  crua(b, g) { const O = this.osl ||= [...new Set(Object.entries(this.bones).filter(([n]) => !DOROSTO.has(n)).map(([, o]) => o))].filter((o) => o?.quaternion), n = O.length, M = this.pura; if (g) { const m = M || (this.pura = new Float32Array(n * 4 + 3)); for (let i = 0, j = 0; i < n; i++, j += 4) { const q = O[i].quaternion; m[j] = q._x; m[j + 1] = q._y; m[j + 2] = q._z; m[j + 3] = q._w; } m[n * 4] = b.position.x; m[n * 4 + 1] = b.position.y; m[n * 4 + 2] = b.position.z; } else if (M) { for (let i = 0, j = 0; i < n; i++, j += 4) { const q = O[i].quaternion; q._x = M[j]; q._y = M[j + 1]; q._z = M[j + 2]; q._w = M[j + 3]; } b.position.set(M[n * 4], M[n * 4 + 1], M[n * 4 + 2]); } }
  so(dt) { const b = this.bones.Bip01; this.crua(b, 0); this.mixer.update(dt); this.crua(b, 1); }
  update(dt) {
    if (!this.ready) return; this.t += dt;
    if (this.emote) { this.emote.t -= dt; if (this.emote.t <= 0) this.stopEmote(); }
    this.passada(dt); const b = this.bones.Bip01; this.crua(b, 0); this.mixer.update(dt); this.crua(b, 1); b.position.multiplyScalar(this.k); if (!this.semPernas) this.pernas(dt); if (this.pes && /^sit/.test(this.base)) this.apoia(); if (this.passos && !this.lng && !this.semPernas) this.passos.passo(dt, this.trs);
    // cabeca e tronco
    const l = this.look, kk = 1 - Math.exp(-dt * 9); l.cy += (THREE.MathUtils.clamp(l.yaw, -1.1, 1.1) - l.cy) * kk; l.cp += (THREE.MathUtils.clamp(l.pitch, -.7, .8) - l.cp) * kk; this.leanC += (this.lean - this.leanC) * kk;
    if (!this.emote || this.emote.upper) { const N = this.bones.Neck, H = this.bones.Head; if (Math.abs(l.cy) + Math.abs(l.cp) > .01) for (const [B, w] of [[N, .4], [H, .6]]) { B.quaternion.multiply(_q.setFromAxisAngle(X, l.cy * w)); B.quaternion.multiply(_q.setFromAxisAngle(Z, l.cp * w)); } }
    if (this.leanC > .01) { this.bones.Spine1.quaternion.multiply(_q.setFromAxisAngle(Z, this.leanC * .5)); this.bones.Spine2.quaternion.multiply(_q.setFromAxisAngle(Z, this.leanC * .5)); }
    this.antes?.(dt); this.balanca(dt);
    // bracos
    const any = this.ik.L.on || this.ik.R.on || this.ik.L.w > .01 || this.ik.R.w > .01;
    if (any) { this.root.updateWorldMatrix(true, true); for (const s of ['L', 'R']) { const k = this.ik[s]; k.w += ((k.on ? 1 : 0) - k.w) * (1 - Math.exp(-dt * 10)); if (k.w > .01) { this.solveArm(s); if (k.curl) this.curlHand(s, k.curl, k.w); } } }
    this.depois?.(dt);
    // rosto (js/rosto.js): de longe fica em repouso
    this.talkC = (this.talkC || 0) + ((this.talk > 0 ? 1 : 0) - (this.talkC || 0)) * (1 - Math.exp(-dt * 12)); if (this.talk > 0) this.talk -= dt; if (this.firstPerson || this.lng) { this.rosto.repousa(); return; }
    this.rosto.passo(dt, this.dono, this.vol !== undefined && this.vol > .01 ? Math.min(1, this.vol * 5) : this.talkC * (.5 + .5 * Math.sin(this.t * 17)) * (.6 + .4 * Math.sin(this.t * 7.3)));
  }
  headPos(v) { if (this.ready) { this.bones.Head.getWorldPosition(v); v.y += .2; } else v.copy(this.root.position).setY(this.root.position.y + 1.75); return v; }
}
export const preload = (id, pri) => Promise.all([loadBase(id, pri), loadAnims(BY[id].s)]);
