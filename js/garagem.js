// Minha garagem: ate sete carros montados ficam guardados neste aparelho. Toda mudanca e salva na hora; ao abrir o jogo os carros voltam prontos para a rua do bar, e na sala de outra pessoa da para tirar o seu da vaga. Um codigo leva tudo para outro aparelho.
import * as THREE from 'three'; import { h, aviso, painel, fecha, op, bt, salva } from './ui.js'; import { CARROS } from './fusca.js'; import { le, texto, placaBoa, ficha, material, pinta, junta, val, PADRAO, TUDO } from './tuning.js';
const N = 7, PI = Math.PI, livre = (s) => s.findIndex((x) => !x), CASA = CARROS.map((c, i) => texto(PADRAO[i]));
const bom = (x) => { if (!Array.isArray(x) || !Number.isInteger(x[0]) || !CARROS[x[0]] || typeof x[1] !== 'string') return null; return [x[0], texto(le(x[1], x[0])), placaBoa(x[2]) || CARROS[x[0]].pl]; };
export class Garagem {
  constructor(G) {
    this.G = G; this.s = Array(N).fill(null); this.r = {}; this.alheio = {}; this.M = []; const d = salva.le('gar', null); if (d && Array.isArray(d.s)) { for (let i = 0; i < N; i++) this.s[i] = bom(d.s[i]); for (const i in d.r || {}) if (this.s[d.r[i]]?.[0] === +i) this.r[i] = d.r[i]; }
    else { /* quem ja tinha carro mexido na versao anterior */ const v = salva.le('fuscaT', []); if (Array.isArray(v)) v.forEach((x, i) => { const b = Array.isArray(x) && bom([i, ...x]); if (!b || b[1] === CASA[i] && b[2] === CARROS[i].pl) return; const n = livre(this.s); this.s[n] = b; this.r[i] = n; }); this.grava(); }
    G.cid.prontos = [...(G.cid.prontos || []), () => this.expoe()]; G.cid.passos.push((dt, cam) => this.passo(cam));
  }
  grava() { salva.poe('gar', { v: 1, s: this.s, r: this.r }); }
  get n() { return this.s.filter(Boolean).length; }
  // carro que sai com voce: a ultima montagem usada daquele modelo
  meu(i) { const n = this.r[i] ?? this.s.findIndex((x) => x?.[0] === i); return n >= 0 && this.s[n] ? [n, this.s[n]] : null; }
  // vitrine do menu: so neste aparelho
  noMenu() { for (let i = 0; i < CARROS.length; i++) { const m = this.meu(i); if (m) this.G.fuscas.veste(i, le(m[1][1], i), m[1][2]); } }
  comeca() {
    const G = this.G; this.alheio = {}; if (G.net.peers.size) { this.visita = 1; this.r = {}; this.expoe(); if (this.n) setTimeout(() => aviso('Seus carros estão guardados. Abra o menu e toque em Minha garagem para tirar um.', 5200), 6000); return; }
    this.visita = 0; const r = {}; for (let i = 0; i < CARROS.length; i++) { const m = this.meu(i); if (!m || G.gl['t' + i]) continue; r[i] = m[0]; G.gl['t' + i] = [m[1][1], m[1][2], 1 + Math.floor(Math.random() * 1e6)]; G.fuscas.veste(i); } this.r = r; this.grava(); this.expoe(); G.net.poe({ gl: { ...G.gl } });
  }
  // a oficina mexeu num carro: salva na hora (vaga nova se ainda nao tinha)
  mudou(i, t, pl) { if (!CARROS[i]) return; let n = this.r[i]; if (n === undefined && !this.G.jogando) n = this.meu(i)?.[0]; const novo = n === undefined; if (novo) n = livre(this.s); if (n < 0) { aviso('Garagem cheia: esvazie uma vaga para salvar este carro.', 4200); return; } this.r[i] = n; this.alheio[i] = 0; this.s[n] = [i, texto(t), pl]; this.grava(); if (novo && this.G.jogando) aviso(`Salvo na sua garagem, vaga ${n + 1}`, 2600); this.expoe(); }
  // outra pessoa pos a montagem dela nesse modelo: a minha volta para a vaga
  chegou(k) { if (k[0] !== 't') return; const i = +k[1]; this.alheio[i] = 1; if (this.r[i] !== undefined) { delete this.r[i]; this.expoe(); } }
  pode(c) { const G = this.G; if (G.racha.on || G.oficina.ui) return false; for (let l = 0; l < 4; l++) { const d = G.fuscas.dono(c, l); if (d && d !== G.eu) { aviso(`${CARROS[c.i].n} está com outra pessoa agora.`); return false; } } if (G.oficina.dono === c.i) { aviso('Esse carro está na oficina do Tião. Devolve ele para a rua primeiro.'); return false; } return true; }
  poeNa(c, x, z, w) { const G = this.G; G.fuscas.muda(c, 0, 255); G.fuscas.poe(c, x, z, w); G.poeGl('p' + c.i, [Math.round(x * 100), Math.round(z * 100), Math.round(Math.atan2(Math.sin(w), Math.cos(w)) * 1000)]); }
  rua(c) { return [c.casa, [-24.4, -12.9, 0], [-19.6, -13.4, 0], [-19.6, 12, PI], [-19.8, -6, 0], [-19.8, 5, PI]].find((p) => this.G.fuscas.livre(c, p[0], p[1])) || c.casa; }
  lugar(n) { const p = this.G.cid.P?.find((q) => q.q === 'G'), v = this.G.cid.lay?.pon.G.vaga[n]; return p && [...this.G.cid.mundo(p, ...v), -PI / 2 + p.k * PI / 2]; }
  tira(n, aqui) {
    const G = this.G, b = this.s[n], c = b && G.fuscas.C[b[0]], j = G.jog; if (!b || !c || this.indo) return; if (j.modo === 'senta') { if (j.as?.carro) return aviso('Saia do carro primeiro.'); G.levanta(); } if (!this.pode(c)) return; const L = aqui ? this.lugar(n) : this.rua(c); if (!L || !G.fuscas.livre(c, L[0], L[1])) return aviso('Tem um carro na frente da vaga.'); fecha(); this.indo = 1;
    G.oficina.escurece(() => { this.indo = 0; this.r[c.i] = n; this.alheio[c.i] = 0; G.poeGl('t' + c.i, [b[1], b[2]]); this.poeNa(c, ...L); this.grava(); this.expoe(); if (aqui) { const [x, z] = G.fuscas.mundo(c, c.hx + .7, -.1); j.x = j.okx = x; j.z = j.okz = z; j.yaw = Math.atan2(c.x - x, c.z - z); } G.som.toca('trinco', { x: c.x, y: 1, z: c.z }, .8); G.sis(`${G.nome} tirou ${c.M.um} da garagem`); aviso(aqui ? `${c.M.um[0].toUpperCase() + c.M.um.slice(1)} é todo seu.` : `${CARROS[c.i].n} na rua do bar, esperando você.`, 3000); });
  }
  // dirigindo dentro da garagem: a montagem fica na vaga e o modelo de fabrica volta para a rua
  guarda(c) {
    const G = this.G, j = G.jog, F = G.fuscas; if (this.indo || j.as?.carro !== c) return; for (let l = 1; l < 4; l++) if (F.dono(c, l)) return aviso('Quem está de carona precisa descer primeiro.'); if (this.alheio[c.i]) return aviso('Esse carro foi montado por outra pessoa: só ela guarda.'); let n = this.r[c.i]; if (n === undefined) n = livre(this.s); if (n < 0) return aviso('Garagem cheia. Esvazie uma vaga no balcão.');
    F.dir.zera(c); j.as.sai = F.saidas(c, 0); F.muda(c, 0, 16); const pos = [c.x, c.z]; G.levanta(1); F.larguei = null; this.indo = 1; G.oficina.escurece(() => { this.indo = 0; this.s[n] = [c.i, texto(c.t), c.pl]; delete this.r[c.i]; G.poeGl('t' + c.i, [CASA[c.i], CARROS[c.i].pl]); this.poeNa(c, ...this.rua(c)); c.suj = 0; j.x = j.okx = pos[0]; j.z = j.okz = pos[1]; const L = this.lugar(n); if (L) j.yaw = Math.atan2(L[0] - j.x, L[1] - j.z); this.grava(); this.expoe(); G.som.toca('trinco', null, .8); aviso(`${CARROS[c.i].n} guardado na vaga ${n + 1}. Outro igual está na rua do bar.`, 4200); });
  }
  // ---------- painel
  abre() {
    const G = this.G, aqui = G.cid.at?.q === 'G' && G.jog.z > 24.6; document.exitPointerLock?.(); const L = this.s.map((b, n) => { if (!b) return h('div', { cls: 'gr-v vazia' }, h('b', { txt: n + 1 }), h('span', { txt: 'vaga livre' })); const fora = this.r[b[0]] === n, t = le(b[1], b[0]), c = CARROS[b[0]], F = ficha(t, c.mod), cor = '#' + (val(t, 'cor') !== undefined ? TUDO[0].c[t[0]][1] : 0).toString(16).padStart(6, '0'); return h('div', { cls: 'gr-v' + (fora ? ' fora' : '') }, h('b', { txt: n + 1 }), h('i', { cls: 'gr-c', estilo: `background:${cor}` }), h('span', {}, c.n.replace(/ (azul|amarelo)$/, ''), h('small', { txt: `placa ${b[2]}, ${F.pico} cv` })), h('div', { cls: 'gr-b' }, fora ? h('em', { txt: 'está na rua' }) : bt(aqui ? 'Tirar' : 'Trazer', () => this.tira(n, aqui), 'am'), fora ? bt('Achar', () => { fecha(); G.pon.acha(b[0]); }, 'li') : bt('Apagar', () => this.apaga(n), 'li'))); });
    painel('Minha garagem', h('p', { cls: 'gr-p', txt: 'Tudo o que você muda num carro é salvo sozinho e volta com ele da próxima vez.' + (this.visita ? ' Nesta sala, tire o seu da vaga para usar.' : '') }), h('div', { cls: 'gr-l' }, ...L), h('div', { cls: 'lin' }, bt('Levar para outro aparelho', () => this.codigo(), 'li')));
  }
  apaga(n) { const b = this.s[n]; painel('Apagar este carro?', h('p', { txt: `${CARROS[b[0]].n}, placa ${b[2]}, sai da vaga ${n + 1} e a montagem se perde. As peças compradas continuam suas.` }), h('div', { cls: 'lin' }, bt('Apagar', () => { this.s[n] = null; for (const i in this.r) if (this.r[i] === n) delete this.r[i]; this.grava(); this.expoe(); this.abre(); }, 'vm'), bt('Deixar', () => this.abre(), 'li'))); }
  codigo() {
    const cod = 'BOTECO1.' + btoa(JSON.stringify({ s: this.s, p: salva.le('fuscaP', []) })).replace(/=+$/, ''), a = h('textarea', { cls: 'gr-t', readonly: true, rows: 3, 'aria-label': 'Código da garagem' }), i = h('textarea', { cls: 'gr-t', rows: 3, placeholder: 'Cole aqui o código do outro aparelho', 'aria-label': 'Colar código' }); a.value = cod; for (const e of [a, i]) e.addEventListener('keydown', (x) => x.stopPropagation());
    painel('Levar para outro aparelho', h('p', { txt: 'O código guarda seus carros e peças. Quem tiver ele fica com uma cópia.' }), a, h('div', { cls: 'lin' }, bt('Copiar', () => { a.select(); const ok = () => aviso('Código copiado!'); navigator.clipboard ? navigator.clipboard.writeText(cod).then(ok, () => aviso('Selecione o texto e copie.')) : (document.execCommand?.('copy'), ok()); }, 'am')), i, h('div', { cls: 'lin' }, bt('Trazer carros do código', () => this.recebe(i.value), ''), bt('Voltar', () => this.abre(), 'li')));
  }
  recebe(v) {
    let d; try { d = JSON.parse(atob(String(v).trim().replace(/^BOTECO1\./, ''))); } catch { d = null; } if (!d || !Array.isArray(d.s)) return aviso('Esse código não está inteiro. Copie de novo no outro aparelho.', 4000); let n = 0, fora = 0; for (const x of d.s.slice(0, N)) { const b = bom(x); if (!b || this.s.some((q) => q && q.join() === b.join())) continue; const k = livre(this.s); if (k < 0) { fora++; continue; } this.s[k] = b; n++; } if (Array.isArray(d.p)) { const P = new Set(salva.le('fuscaP', [])); for (const k of d.p.slice(0, 400)) { const [a, i] = String(k).split(':'), T = TUDO.find((t) => t.k === a); if (T && +i >= 0 && +i < T.o.length) P.add(a + ':' + +i); } salva.poe('fuscaP', [...P]); this.G.oficina.meus = P; } this.grava(); this.expoe(); aviso(fora ? `${n} carros guardados, ${fora} não couberam.` : n ? `${n} carros guardados!` : 'Esses carros já estavam aqui.', 3600); this.abre();
  }
  // ---------- os carros nas vagas, para ver de verdade
  expoe() {
    const G = this.G, cid = G.cid, F = G.fuscas; if (!cid.ok || !F.ok) return; const p = cid.P.find((q) => q.q === 'G'); if (!this.g) { this.g = new THREE.Group(); this.g.userData.pessoa = 1; cid.g.add(this.g); this.vd = F.C[0].vd.clone(); this.vd.opacity = .8; } this.cx = [];
    for (let n = 0; n < N; n++) {
      const b = this.s[n], fora = b && this.r[b[0]] === n, ch = b && !fora ? b.join('|') : ''; let m = this.M[n]; if (m && m.ch !== ch) { this.g.remove(m.T); m.geo.dispose(); m.mat.dispose(); m.tD?.dispose(); m = this.M[n] = null; } if (!ch) continue; const L = this.lugar(n), c0 = F.C[b[0]], t = le(b[1], b[0]);
      if (!m) { const P = c0.P, I = c0.I, v_ = (k) => val(t, k), rd = 'roda' + (v_('roda') || ''), K = ['esc' + v_('esc'), v_('choq') < 2 && 'choq' + v_('choq'), v_('milha') && 'milha', v_('aero') === 2 && 'aero2', v_('teto') && 'teto' + v_('teto')].filter(Boolean); m = this.M[n] = { ch, mat: material(G.W), T: new THREE.Group() }; m.geo = junta([{ o: P['longe|op'] }, ...K.map((k) => ({ o: P['longe|' + k] })), ...(v_('aero') === 1 ? [{ o: P['longe|aero1'], d: I.tampa }] : []), ...I.rodas.map((d, i) => ({ o: P['longe|' + rd], d, ry: i % 2 ? PI : 0 }))].filter((q) => q.o)); const q = { m: m.mat, M: c0.M, hz: c0.hz, oz: c0.oz, vd: {} }; pinta(q, t, b[2]); m.tD = q.tD; m.mat.u.uLuz.value.set(0, 0, 0, 0); const o = new THREE.Mesh(m.geo, m.mat), v = new THREE.Mesh(P['longe|vidro'].geometry, this.vd), s = new THREE.Mesh(c0.smb.geometry, c0.smb.material); v.matrixAutoUpdate = false; v.matrix.copy(P['longe|vidro'].matrixWorld); m.T.userData.pessoa = 1; m.T.add(o, v, s); m.T.position.set(L[0], 0, L[1]); m.T.rotation.y = L[2]; this.g.add(m.T); m.T.updateMatrixWorld(true); }
      const s = Math.sin(L[2]), k = Math.cos(L[2]); this.cx.push({ x: L[0] + s * c0.oz, z: L[1] + k * c0.oz, s, c: k, hx: c0.hx, hz: c0.hz });
    } cid.paradas = this.cx; this.p = p;
  }
  passo(cam) { if (!this.g) return; const p = cam.position, q = this.p; this.g.visible = q.T.visible && Math.hypot(p.x - q.x, p.z - (q.b[1] + q.b[3]) / 2) < 70; }
}
