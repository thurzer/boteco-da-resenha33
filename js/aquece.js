// Prepara aos pouquinhos o que ainda nao apareceu (malha, material, textura, reflexo do porao), um pedaco por quadro: nada trava na primeira vez que entra na tela.
import * as THREE from 'three';
const CAM = 31, vp = new THREE.Vector4(), sc = new THREE.Vector4();
export class Aquece {
  constructor(G) {
    this.G = G; this.ok = new WeakSet(); this.mt = new WeakSet(); this.ge = new WeakSet(); this.fila = []; this.obra = []; this.t = 0; this.n = 0; this.liga = 0;
    const c = this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 9); c.layers.set(CAM); c.updateMatrixWorld();
  }
  // g: gerador; cada yield deixa passar um quadro (yield promessa espera ela)
  faz(g) { this.obra.push(g); }
  // objetos fora da cena (comidas, armas): ficam prontos antes do primeiro uso
  guarda(f) { this.faz((function* (A) { let g = null; try { g = f(); } catch (e) { console.warn(e); } if (!g) return; g.visible = false; A.G.scene.add(g); const L = []; g.traverse((o) => { if (o.isMesh) L.push(o); }); while (L.length) { yield* A.lote(L); } g.removeFromParent(); g.traverse((o) => { if (o.isMesh && !o.geometry.fixo) o.geometry.dispose(); }); })(this)); }
  acha() { const L = []; this.G.scene.traverse((o) => { if ((o.isMesh || o.isPoints) && !this.ok.has(o) && o.material && o.geometry) { if (this.sabe(o)) this.ok.add(o); else L.push(o); } }); return L; }
  // malha e material que ja passaram pela placa nao precisam passar de novo
  sabe(o) { if (o.isInstancedMesh || o.isSkinnedMesh || !this.ge.has(o.geometry)) return false; for (const m of [o.material].flat()) if (m && !this.mt.has(m)) return false; return true; }
  // tira um punhado da lista, compila o que e novo em segundo plano e desenha num pontinho que ninguem ve
  * lote(L) {
    const M = [], nv = []; let tri = 0; while (L.length && M.length < 14 && tri < 3e4 && nv.length < 2) { const o = L.shift(); if (this.ok.has(o)) continue; this.ok.add(o); if (this.sabe(o)) continue; let r = o; while (r.parent) r = r.parent; if (r !== this.G.scene) continue; M.push(o); this.ge.add(o.geometry); tri += (o.geometry.index?.count || o.geometry.attributes.position?.count || 0) / 3; for (const m of [o.material].flat()) if (m && !this.mt.has(m)) { this.mt.add(m); nv.push(m); } }
    if (!M.length) return; const R = this.G.rend; if (nv.length && R.extensions.has('KHR_parallel_shader_compile')) { const f = { traverse: (q) => M.forEach(q), traverseVisible() {} }; yield this.como(() => R.compileAsync(f, this.cam, this.G.scene)); } else if (this.n++ % 2) yield; this.como(() => this.pinta(M)); yield;
  }
  // mesmas condicoes do desenho de verdade: na tela, ou no quadro intermediario quando o brilho esta ligado
  como(f) { const G = this.G, R = G.rend, S = G.scene, L = []; S.traverseVisible((o) => { if (o.isLight && !o.layers.isEnabled(CAM)) { o.layers.enable(CAM); L.push(o); } }); const a = R.getRenderTarget(); if (G.qual?.() === 2) R.setRenderTarget(this.rt ||= new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 })); try { return f(); } catch (e) { console.warn(e); } finally { R.setRenderTarget(a); for (const o of L) o.layers.disable(CAM); } }
  pinta(M) {
    const S = this.G.scene, R = this.G.rend, vis = [], cul = []; for (const o of M) { o.layers.enable(CAM); if (o.frustumCulled) { cul.push(o); o.frustumCulled = false; } for (let p = o; p; p = p.parent) if (!p.visible) { p.visible = true; vis.push(p); } }
    const au = S.matrixWorldAutoUpdate, rt = R.getRenderTarget(); S.matrixWorldAutoUpdate = false; R.getViewport(vp); if (!rt) R.setViewport(0, 0, 1, 1); try { R.render(S, this.cam); } finally { S.matrixWorldAutoUpdate = au; if (!rt) R.setViewport(vp); for (const o of M) o.layers.disable(CAM); for (const o of cul) o.frustumCulled = true; for (const p of vis) p.visible = false; }
  }
  // chamado antes de cada desenho; pes: o ultimo quadro foi demorado
  passo(pes) {
    if (!this.liga) return; if (pes && ++this.t % 3) return; const g = this.obra[0]; if (this.esp) return;
    if (g) { let r; try { r = g.next(); } catch (e) { console.warn(e); r = { done: true }; } if (r.value?.then) { this.esp = 1; r.value.then(() => { this.esp = 0; }, () => { this.esp = 0; }); setTimeout(() => { this.esp = 0; }, 3000); } if (r.done) this.obra.shift(); return; }
    if (!this.fila.length) { const T = performance.now(); if (T - (this.tA || 0) < 1200) return; this.tA = T; this.fila = this.acha(); if (!this.fila.length) return; } this.faz(this.lote(this.fila));
  }
}
// reflexo de um ambiente feito em varios quadros: materiais um a um, depois cada lado do cubo, depois a filtragem
export function* reflexo(R, g, { sigma = 0, perto = .1, longe = 40, pos }, pronto) {
  const pm = new THREE.PMREMGenerator(R); pm._setSize(256); const alvo = pm._allocateTarget(), src = pm._getSourceTarget(true), cc = new THREE.CubeCamera(perto, longe, src); cc.position.copy(pos); cc.coordinateSystem = R.coordinateSystem; cc.updateCoordinateSystem(); cc.updateMatrixWorld(); if (sigma) src.texture.mipmapsAutoUpdate = false;
  const lado = (i, f) => { const a = R.getRenderTarget(), v = g.visible; g.visible = true; R.setRenderTarget(src, i); try { return f(); } finally { R.setRenderTarget(a); g.visible = v; } }, L = []; g.traverse((o) => { if (o.isMesh) L.push(o); }); const M = [...new Set(L.map((o) => o.material))], par = R.extensions.has('KHR_parallel_shader_compile');
  if (par) for (const m of M) { const o = L.find((q) => q.material === m); yield lado(0, () => R.compileAsync({ traverse: (f) => f(o), traverseVisible() {} }, cc.children[0], g)); }
  for (const m of M) { const es = L.filter((o) => o.visible && o.material !== m); lado(0, () => { es.forEach((o) => { o.visible = false; }); const cu = L.filter((o) => o.material === m && o.frustumCulled); cu.forEach((o) => { o.frustumCulled = false; }); try { R.render(g, cc.children[0]); } finally { es.forEach((o) => { o.visible = true; }); cu.forEach((o) => { o.frustumCulled = true; }); } }); yield; }
  for (let i = 0; i < 6; i++) { lado(i, () => { const a = R.autoClear; R.autoClear = true; R.render(g, cc.children[i]); R.autoClear = a; }); yield; }
  const alvo0 = (f) => { const a = R.getRenderTarget(); f(); R.setRenderTarget(a); }; if (sigma) { src.texture.mipmapsAutoUpdate = true; alvo0(() => pm._blur(alvo, sigma)); yield; } { const F = pm._cubeMapGenerator, r0 = F.render, C = []; F.render = (t, l, m) => { C.push([t, l, m, Object.fromEntries(Object.entries(m.uniforms).map(([k, u]) => [k, u.value]))]); }; pm._applyPMREM(alvo); F.render = r0; for (const [t, l, m, U] of C) { for (const k in U) m.uniforms[k].value = U[k]; alvo0(() => F.render(t, l, m)); yield; } } pronto(alvo.texture); pm.dispose();
}
