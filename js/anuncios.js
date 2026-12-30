// Patrocinadores: um quadro no bar e outdoors na cidade. Tudo vem de anuncios.json (quem cuida do jogo edita no GitHub, sem mexer no codigo).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { h, painel, bt, aviso } from './ui.js';
const SITE = 'https://thurzer.github.io/boteco-da-resenha33/', TROCA = 15000, CORES = ['#b3251e', '#1f5c3a', '#1d3f7a', '#6a2a7a', '#8a4b10', '#0f5e66'];
// onde fica cada outdoor: [x, z, para onde a frente olha]
export const PLACAS = [[-97, 279.4, Math.PI], [-262, 279.4, Math.PI], [-124, 222, -Math.PI / 2], [-136.5, 60, Math.PI / 2], [-25.4, 57, Math.PI / 2]];
const txt = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '';
// limpa o que veio do arquivo: nada de codigo, so texto curto, link http e imagem comum
export function limpa(j, base, hoje = new Date().toISOString().slice(0, 10)) {
  const L = []; for (const a of Array.isArray(j?.anuncios) ? j.anuncios : []) { const nome = txt(a?.nome, 32); if (!nome || txt(a.ate, 10) && txt(a.ate, 10) < hoje) continue; const i = txt(a.imagem, 200), l = txt(a.link, 300), c = txt(a.cor, 7); L.push({ nome, frase: txt(a.frase, 70), link: /^https?:\/\/\S+$/i.test(l) ? l : '', img: /^https:\/\/\S+$/i.test(i) ? i : /^[\w\- ./]+\.(png|jpe?g|webp)$/i.test(i) && !i.includes('..') && i[0] !== '/' ? base + encodeURI(i) : '', cor: /^#[0-9a-f]{6}$/i.test(c) ? c : CORES[L.length % CORES.length] }); if (L.length === 12) break; }
  return { L, contato: txt(j?.contato, 60), pix: txt(j?.pix, 90), vitrine: j?.anuncie !== false };
}
function quebra(g, t, larg) { const o = []; let l = ''; for (const p of t.split(/\s+/)) { const q = l ? l + ' ' + p : p; if (l && g.measureText(q).width > larg) { o.push(l); l = p; } else l = q; } if (l) o.push(l); return o; }
export class Anuncios {
  constructor(G) {
    this.G = G; this.d = { L: [], contato: '', pix: '', vitrine: true }; this.T = []; this.P = []; this.k = -1;
    const c = G.cid; c.prontos = [...(c.prontos || []), () => this.cidade()]; c.opsL = [...(c.opsL || []), (r, x, z, ad) => { for (const p of this.P) if (p.rua) { const d = Math.hypot(p.x - x, p.z - z); if (d < 6) ad(d + .8, p.x, p.z, this.rotulo(p), () => this.abre(p)); } }];
    this.pinta(); this.bar();
    Promise.all(['40px Lobster', '40px Bungee', '700 40px Barlow', '900 40px Barlow'].map((f) => document.fonts?.load(f).catch(() => 0))).then(() => this.le()).then((r) => { if (r) this.d = limpa(r.j, r.base); this.pinta(); }).catch((e) => console.warn('anuncios', e));
    this.t = setInterval(() => this.gira(), 1000);
  }
  async le() {
    // no site e no programa, o arquivo do site vale na hora (sem lancar versao nova); dentro do Claude so existe o que veio junto
    for (const base of window.claude ? [''] : [SITE, '']) { try { const r = await fetch(base + 'anuncios.json', { cache: 'no-cache' }); if (r.ok) return { base, j: await r.json() }; } catch { /* tenta o proximo */ } }
    return null;
  }
  // ---------- desenho ----------
  tela() { const c = document.createElement('canvas'); c.width = 1024; c.height = 576; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, g: c.getContext('2d'), t }; }
  cartaz(T, a) {
    const { g } = T, W = 1024, H = 576; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = a ? a.cor : '#f2c33a'; g.fillRect(0, 0, W, H); g.strokeStyle = a ? '#f6ead2' : '#8f1f18'; g.lineWidth = 16; g.strokeRect(26, 26, W - 52, H - 52);
    const ajusta = (t, fam, px, larg) => { do g.font = fam.replace('#', px); while (g.measureText(t).width > larg && (px -= 4) > 28); };
    if (a) { let y = 250; ajusta(a.nome, '#px Lobster', 170, 900); const f = a.frase; if (!f) y = 288; g.fillStyle = '#fff5df'; g.fillText(a.nome, W / 2, y); if (f) { g.font = '700 54px Barlow'; quebra(g, f, 860).slice(0, 2).forEach((l, i) => g.fillText(l, W / 2, 390 + i * 62)); } g.font = '700 30px Barlow'; g.fillStyle = '#ffffffaa'; g.fillText('PATROCINADOR', W / 2, 92); }
    else { g.fillStyle = '#8f1f18'; ajusta('ANUNCIE AQUI', '#px Bungee', 118, 900); g.fillText('ANUNCIE AQUI', W / 2, 215); g.fillStyle = '#2a1a10'; g.font = '900 52px Barlow'; g.fillText('Seu negócio no Boteco da Resenha', W / 2, 355); const c = this.d.contato || 'Fale com quem te chamou pra jogar'; ajusta(c, '700 #px Barlow', 46, 880); g.fillText(c, W / 2, 440); }
    T.t.needsUpdate = true;
  }
  pinta() {
    const d = this.d, lista = d.L.slice(); if (!lista.length || d.vitrine && lista.length < 4) lista.push(null);
    lista.forEach((a, i) => { const T = this.T[i] ||= this.tela(); T.a = a; this.cartaz(T, a); if (a?.img) { const m = new Image(); m.crossOrigin = 'anonymous'; m.onload = () => { if (T.a !== a) return; const { g } = T, k = Math.min(1024 / m.width, 576 / m.height), w = m.width * k, h2 = m.height * k; g.fillStyle = a.cor; g.fillRect(0, 0, 1024, 576); g.drawImage(m, (1024 - w) / 2, (576 - h2) / 2, w, h2); T.t.needsUpdate = true; }; m.src = a.img; } });
    this.n = lista.length; this.k = -1; this.gira();
  }
  // o mesmo cartaz na mesma hora para todo mundo
  gira() { const k = Math.floor(Date.now() / TROCA); if (k === this.k || !this.n) return; this.k = k; this.P.forEach((p, i) => { p.T = this.T[(k + i) % this.n]; if (p.m.map !== p.T.t) p.m.map = p.T.t; }); }
  // ---------- placas ----------
  face(w, h2) { const m = new THREE.MeshBasicMaterial({ map: this.T[0].t, color: 0xd6d6d6 }); return { m, o: new THREE.Mesh(new THREE.PlaneGeometry(w, h2), m) }; }
  bar() {
    const g = new THREE.Group(), f = this.face(1.16, .652), mold = new THREE.Mesh(new THREE.BoxGeometry(1.24, .73, .035), new THREE.MeshStandardMaterial({ color: 0x3a1f10, roughness: .6 })); f.o.position.z = .019; g.add(mold, f.o); g.position.set(-11.975, 1.95, 3.8); g.rotation.y = Math.PI / 2; this.G.scene.add(g); this.P.push({ m: f.m, x: -12, z: 3.8 }); this.k = -1; this.gira();
  }
  cidade() {
    const c = this.G.cid, ferro = c.some(new THREE.MeshStandardMaterial({ color: 0x2b2f33, roughness: .55, metalness: .4 }));
    for (const [x, z, w] of PLACAS) {
      const g = new THREE.Group(), y = c.chao(x, z); g.position.set(x, y, z); g.rotation.y = w;
      for (const s of [-1.25, 1.25]) c.roda(x + Math.cos(w) * s, z - Math.sin(w) * s, .1, 3);
      g.add(new THREE.Mesh(mergeGeometries([...[-1.25, 1.25].map((s) => new THREE.CylinderGeometry(.07, .08, 2.7, 8).translate(s, 1.35, 0)), new THREE.BoxGeometry(3.36, 1.96, .12).translate(0, 3.5, 0)]), ferro)); /* postes e caixa num desenho so */
      const a = this.face(3.2, 1.8), b = this.face(3.2, 1.8); c.some(a.m); c.some(b.m); a.o.position.set(0, 3.5, .065); b.o.position.set(0, 3.5, -.065); b.o.rotation.y = Math.PI; g.add(a.o, b.o); c.g.add(g);
      this.P.push({ m: a.m, x, z, rua: 1 }, { m: b.m, x, z, rua: 1 });
    }
    this.k = -1; this.gira();
  }
  // ---------- tocar no anuncio ----------
  rotulo(p) { const a = p.T?.a; return a ? `Ver anúncio: ${a.nome}` : 'Anuncie aqui'; }
  ops(x, z, r, y) { const p = this.P[0]; if (!p || z > 18) return; const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d < 3 && (dx * Math.sin(y) + dz * Math.cos(y)) / (d || 1) > .6) r.push({ d: d + .8, txt: this.rotulo(p), f: () => this.abre(p) }); }
  abre(p) {
    const a = p.T?.a, d = this.d, copia = (t) => navigator.clipboard?.writeText(t).then(() => aviso('Copiado.'), () => aviso('Não deu para copiar. Segure no texto.')) ?? aviso('Segure no texto para copiar.');
    const sel = (t) => h('p', { txt: t, estilo: 'user-select:text;-webkit-user-select:text;word-break:break-all' });
    painel(a ? a.nome : 'Anuncie aqui', ...(a ? [a.img ? h('img', { src: a.img, alt: a.nome, estilo: 'display:block;max-width:100%;max-height:34vh;margin:0 auto 8px;border-radius:8px' }) : null, a.frase ? h('p', { txt: a.frase }) : null, a.link ? sel(a.link) : null, a.link ? bt('Abrir o site', () => window.open(a.link, '_blank', 'noopener'), 'am') : null]
      : [h('p', { txt: 'Este espaço está livre. Quer colocar o seu negócio no bar e nos outdoors da cidade?' }), sel(d.contato || 'Fale com quem te chamou pra jogar.')]).filter(Boolean), ...(d.pix ? [h('p', { txt: 'Curtiu o jogo? Ajude o bar com um Pix:' }), sel(d.pix), bt('Copiar chave Pix', () => copia(d.pix))] : []));
  }
}
