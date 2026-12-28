// Bebedeira: alegre, tonto, bebado e trebado. Entorta a tela, o andar e a fala, da soluco, tropeco e apagao. Agua, comida e banheiro ajudam.
import * as THREE from 'three'; import { aviso, salva } from './ui.js';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, rnd = (n) => (Math.random() - .5) * 2 * n, esc = (a) => a[(Math.random() * a.length) | 0];
export const NIVEIS = [[.12, 'Alegrinho'], [.3, 'Tonto'], [.55, 'Bêbado'], [.8, 'Trêbado']], FALA = ['Bateu! Você tá alegrinho.', 'O chão começou a mexer. Você tá tonto.', 'Tá bêbado. Uma água cairia bem.', 'Trêbado! Mais uma dose e você apaga.'];
const ONDE = [['no palco', 2.9, 6.9, 3.1], ['na calçada', -13.6, 4.4, -1.6], ['no chão do banheiro', 15.2, -1.4, 0], ['do lado da vitrola', -.5, 6.6, 2.4], ['no meio da rua', -18, 6.4, 1.2], ['no pé da mesa de sinuca', -4.6, 1.75, .4], ['na pista de dança', .6, 2.7, 2]];
const FS = `uniform sampler2D a,p;uniform float k,t,o,r,m;varying vec2 u;
void main(){vec2 c=u-.5;vec2 q=u+k*.011*vec2(sin(u.y*6.5+t*1.25)+.45*sin(u.y*15.-t*.8),cos(u.x*r*4.6+t*1.05)+.4*sin(u.x*11.+t*.6));q=(q-.5)*(1.-k*.035-k*.012*sin(t*.9))+.5;
float s=sm;vec2 d=vec2(cos(t*.37),.45*sin(t*.53))*k*(.010+.020*s);vec4 A=texture2D(a,q+d),B=texture2D(a,q-d);vec4 C=mix(A,B,.5*smoothstep(.05,.45,k));
float e=dot(c,c)*k*k*.09;C=mix(C,.25*(texture2D(a,q+vec2(e,e))+texture2D(a,q+vec2(-e,e))+texture2D(a,q+vec2(e,-e))+texture2D(a,q-vec2(e,e))),step(.0008,e)*.8);
C=mix(C,texture2D(p,u),m*k*.62);float v=1.-k*.75*smoothstep(.16,.62,dot(c,c)*1.5);float l=smoothstep(0.,.10,(1.02-o)*.56-abs(c.y)-c.x*c.x*.22*o);C.rgb*=v*l;C.a=max(C.a,1.-l);gl_FragColor=C;}`.replace('float s=sm;', 'float s=.5+.5*sin(t*.71);');
export class Bebado {
  constructor(G) {
    this.G = G; this.nv = 0; this.tS = 8; this.tT = 3; this.ap = 0; this.olho = 0; this.t = 0; this.tela = salva.le('tonto', true); this.lava = 0;
    G.net.on('soluco', (d, id) => { const p = G.pess.get(id); if (p) this.hic(p); }); G.net.on('mal', (d, id) => { const p = G.pess.get(id); if (p) this.jorra(p); });
  }
  hic(p) { this.G.som.toca('soluco', p.pos, p.eu ? .7 : 1, p.av.info.s === 'f' ? 1.25 : .92 + Math.random() * .12); p.corpo?.tranco(-.16, rnd(.1)); }
  // fala arrastada: sempre da pra entender
  fala(t) { const b = this.G.jog.b; if (b < .3 || t.length < 3) return t; let r = ''; for (const c of t) { r += c; if (/[aeiouáéíóú]/i.test(c) && Math.random() < b * .28) r += c.toLowerCase().repeat(1 + (Math.random() * b * 2.4 | 0)); else if (/s/i.test(c) && Math.random() < b * .5) r += 'h'; } if (Math.random() < b * .6) { const w = r.split(' '); w.splice(1 + (Math.random() * w.length | 0), 0, '*hic*'); r = w.join(' '); } return r.slice(0, 160); }
  bebeu() { /* chamado a cada gole: o nivel e avisado em passo() */ }
  melhora(n) { const j = this.G.jog; j.tb = Math.max(0, j.tb - n); j.b = Math.max(j.tb, j.b - n * .6); }
  opcoes(r, x, z) { const G = this.G, j = G.jog; if (j.b < .14 || G.mijo.on || this.mal) return; for (const a of G.L.vasos) if (a.tipo === 'vaso' && j.b > .42) { const d = Math.hypot(a.de[0] - x, a.de[1] - z); if (d < .8) r.push({ d: d + .02, txt: 'Passar mal', f: () => this.passaMal(a) }); } for (const a of G.L.pias) { const d = Math.hypot(a[0] + .55 - x, a[2] - z); if (d < .6 && !(this.lava > 0)) r.push({ d: d - .3, txt: 'Jogar água no rosto', f: () => { this.lava = 25; this.melhora(.14); this.olho = 1; G.som.toca('torneira', { x: a[0], y: 1, z: a[2] }, .9); aviso('Água gelada na cara. Melhorou um pouco.'); } }); } }
  passaMal(a) { const G = this.G, j = G.jog; G.guardaBebida(true); [j.x, j.z] = a.de; j.yaw = a.de[2]; j.pitch = -1.05; j.trava = true; this.mal = 2.6; this.malV = a; }
  jorra(p) { const G = this.G, y = p.alvo.yaw, s = Math.sin(y), c = Math.cos(y); G.som.toca('vomito', p.pos, 1); for (let i = 0; i < 34; i++) setTimeout(() => G.fx.jato(2, p.pos.x + s * .2, p.pos.y + 1.28, p.pos.z + c * .2, { cor: i % 3 ? [.62, .66, .2] : [.78, .62, .24], tam: .034, f: .22, vida: .55, vx: s * .75, vz: c * .75, vy: -.5, e: .012 }), 250 + i * 32); }
  apaga() { // fecha o olho, muda de lugar no escuro e acorda no chao
    this.ap = .001; this.foi = 0; const G = this.G; G.jog.trava = true; G.guardaBebida(true); G.som.toca('zonzo', null, .8); G.fechaTudo(); }
  passo(dt) {
    const G = this.G, j = G.jog, eu = G.eu, b = j.b; this.t += dt; this.lava -= dt; j.tb = Math.max(0, j.tb - dt * .0022); this.olho = Math.max(0, this.olho - dt * 1.6);
    const n = NIVEIS.filter(([v]) => j.tb >= v - (this.nv && NIVEIS[this.nv - 1][0] === v ? .04 : 0)).length; if (n !== this.nv) { if (n > this.nv) aviso(FALA[n - 1], 3600); else if (!n) aviso('Passou. Você tá sóbrio de novo.'); this.nv = n; }
    if (this.mal) { this.mal -= dt; if (this.mal < 2.1 && !this.jv) { this.jv = 1; this.jorra(eu); G.net.manda('mal', 1); } eu.corpo.extra = { R: [.2, .3, -.55], L: [-.2, .3, -.55], ln: .55 * sm(2.6, 2.2, this.mal) * sm(0, .5, this.mal) }; if (this.mal <= 0 || eu.rag.on) { this.mal = 0; this.jv = 0; j.trava = false; eu.corpo.extra = null; this.melhora(.38); aviso('Botou pra fora. Dá descarga, por favor!'); G.mijo.tDesc = 14; G.mijo.v = this.malV; G.mijo.suja = 1; } }
    if (this.ap) { this.ap += dt; const T = this.ap; if (T > 1.5 && !this.foi) { this.foi = 1; const L = esc(ONDE); if (j.modo === 'senta') G.levanta(true); [j.x, j.z] = j.colide(L[1], L[2]); j.yaw = L[3]; j.trava = false; eu.ja?.(); eu.poe(j.x, j.z, j.yaw, G.chao(j.x, j.z)); eu.root.position.set(j.x, G.chao(j.x, j.z), j.z); G.briga.meCai([Math.sin(j.yaw) * .6, .3, Math.cos(j.yaw) * .6], 2.6, 7); j.tb = .36; j.b = .5; G.sis(`${G.nome} apagou e acordou ${L[0]}`); aviso(`Você apagou. Acordou ${L[0]}...`, 4600); } if (T > 5) this.ap = 0; return; }
    if (b < .28 || eu.rag.on) return; const livre = j.modo === 'anda' && !G.jogo && !G.mijo.on && !G.extras.canta && !this.mal;
    if (j.tb >= 1.04 && livre && !G.briga.quente) return this.apaga();
    if ((this.tS -= dt * (.6 + b)) < 0) { this.tS = 7 + Math.random() * 12; this.hic(eu); j.soco(-.02 - b * .02, rnd(.02), rnd(.03)); G.net.manda('soluco', 1); }
    if (livre && (this.tT -= dt * (.4 + b)) < 0) { this.tT = 1.6 + Math.random() * 3.4; if (b > .4) { const a = Math.random() * 6.3; j.impulso(Math.sin(a) * b * 1.3, Math.cos(a) * b * 1.3); } if (b > .55 && j.vel > 3 && Math.random() < (b - .4) * .9) { const f = j.frente(); G.som.toca('escorrega', eu.pos, .6); G.briga.meCai([f.x * j.vel * 1.2, 1.5, f.z * j.vel * 1.2], 1.3, 5); G.sis(`${G.nome} tropeçou nas próprias pernas`); } }
  }
  // por cima da imagem pronta: visao dupla, ondas, rastro e palpebras
  pinta(R) {
    const G = this.G, j = G.jog; if (!G.jogando) return; const cal = G.jogo ? .55 : 1, T = this.ap, fe = T ? (T < 1.5 ? sm(.2, 1.3, T) + sm(0, .5, T) * .15 : 1 - sm(2.6, 5, T) * (1 - .35 * Math.max(0, Math.sin(T * 5)) * (T < 4.2 ? 1 : 0))) : 0, pisca = j.b > .62 && !G.jogo ? sm(.965, .995, Math.sin(this.t * .9) * .5 + Math.sin(this.t * .37 + 2) * .5) * j.b : 0, o = lim(Math.max(fe, this.olho * .9, this.tela ? pisca : 0), 0, 1), k = this.tela ? sm(.16, 1, Math.min(1, j.b)) * cal * .92 + (j.b > .16 ? .06 : 0) : 0;
    if (k < .02 && o < .01) { this.tem = 0; return; } const s = R.getDrawingBufferSize(this.v ||= new THREE.Vector2());
    if (!this.A || this.A.image.width !== s.x || this.A.image.height !== s.y) { this.A?.dispose(); this.P?.dispose(); const f = () => { const t = new THREE.FramebufferTexture(s.x, s.y); t.minFilter = t.magFilter = THREE.LinearFilter; return t; }; this.A = f(); this.P = f(); this.tem = 0; }
    if (!this.q) { this.mt = new THREE.ShaderMaterial({ uniforms: { a: { value: null }, p: { value: null }, k: { value: 0 }, t: { value: 0 }, o: { value: 0 }, r: { value: 1 }, m: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FS, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false }); this.q = new THREE.Scene(); const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mt); m.frustumCulled = false; this.q.add(m); this.c = new THREE.Camera(); }
    const U = this.mt.uniforms, ac = R.autoClear; R.copyFramebufferToTexture(this.A); U.a.value = this.A; U.p.value = this.tem ? this.P : this.A; U.k.value = k; U.t.value = this.t; U.o.value = o; U.r.value = s.x / s.y; U.m.value = this.tem ? 1 : 0; R.autoClear = false; R.render(this.q, this.c); R.autoClear = ac; if (k > .1) { R.copyFramebufferToTexture(this.P); this.tem = 1; }
  }
}
