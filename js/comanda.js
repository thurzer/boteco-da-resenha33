// A comanda: chama a Lurdinha com o cardapio, acha lugar na mesa para cada prato, guarda o que foi pedido, divide porcao, paga rodada e da caixinha.
import { CARDAPIO, ITEM, menuFechado, preco, DIA } from './itens.js'; import { forma } from './copos.js'; import { abreCardapio } from './cardapio.js'; import { soma } from './atende.js'; import { aviso, salva, fecha, h, $ } from './ui.js';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), q100 = (x) => Math.round(x * 100), r2 = (x) => +x.toFixed(2), esc = (a) => a[(Math.random() * a.length) | 0], IDX = new Map(CARDAPIO.map((c, i) => [c.id, i])), MAX = 5;
export class Comanda {
  // H: o que o jogo empresta: lugar() = mesa na frente de quem esta sentado; beb() = o que esta na mao; pousa(); prende()
  constructor(G, H) {
    this.G = G; this.H = H; this.noite = []; this.m = new Map(); this.fora = new Map(); this.mn = null; this.mao = null; this.vindo = null; this.of = null; this.tS = 0; this.tC = 0; this.tM = 0; this.lendo = false; const net = G.net, num = (d, n) => Array.isArray(d) && d.length >= n && d.slice(0, n).every(Number.isFinite), nome = (id) => G.pess.get(id)?.nome || 'Chefia';
    net.on('mnu', (d, id) => { if (!num(d, 7) || G.atende.menus.some((o) => o.id === id) || !G.pess.has(id)) return; G.atende.menu({ id, nome: nome(id), mesa: [lim(d[0], -26, 12), lim(d[1], -10, 8), lim(d[2], .2, 1.3)], y: d[3], auto: d[4], lugar: [lim(d[5], -26, 12), lim(d[6], -10, 8)] }); });
    net.on('cmd', (d, id) => { if (!Array.isArray(d) || !G.pess.has(id)) return; const L = d.slice(0, 8).filter((a) => num(a, 2) && CARDAPIO[a[0]]).map(([i, n]) => [CARDAPIO[i].id, lim(n | 0, 1, 5)]); G.atende.anota(id, L); });
    net.on('cxa', (d, id) => { if (G.pess.has(id)) this.gorjeta(id, nome(id)); });
    net.on('rod', (d, id) => { if (!Array.isArray(d) || !CARDAPIO[d[0]] || !d.slice(1).includes(net.id)) return; const c = CARDAPIO[d[0]]; if (!H.lugar() || this.pend() >= MAX) return; aviso(`${nome(id)} pagou ${c.um} pra você!`, 4200); this.pede([[c.id, 1]], { gratis: 1 }); });
  }
  pend() { return this.noite.filter((r) => !r.o.ok).length; }
  // ---------- chamar a Lurdinha
  chama(auto) {
    const G = this.G, a = this.H.lugar(); if (!a || this.vindo) return; const y = r2((G.jog.as?.yaw ?? G.jog.yaw) + Math.PI), L = this.vaga({ menu: 1 }, a), m = [r2(a.p[0]), r2(a.p[1]), r2(a.p[2])], l = [r2(L[0]), r2(L[1])], o = { id: G.net.id, eu: 1, nome: G.nome, mesa: m, y, auto, lugar: l, ofer: () => { this.of = o; if (!this.d1) { this.d1 = 1; aviso(G.jog.toque ? 'Toque em "Pegar o cardápio".' : 'E pega o cardápio da mão dela.', 3600); } }, deixou: () => { this.of = null; this.vindo = null; this.poeMenu([l[0], m[2], l[1], y]); }, acaba: () => { this.of = null; this.vindo = null; } }; this.vindo = o; this.tC = performance.now() + 9e4;
    G.net.manda('mnu', [...m, y, auto ? 1 : 0, ...l]); G.atende.menu(o); if (!auto) { G.falaEu(esc(['Ô Lurdinha!', 'Lurdinha, traz o cardápio!', 'Moça, faz favor!'])); G.gesto('wave'); }
  }
  saudacao(o) { const c = ITEM[DIA()]; return o.auto ? esc([`Oi, ${o.nome}! Olha o cardápio. Hoje tem ${c.n.toLowerCase()} no precinho.`, `Boa, ${o.nome}! O prato do dia é ${c.n.toLowerCase()}.`]) : `Prontinho, ${o.nome}. Hoje o prato do dia é ${c.n.toLowerCase()}!`; }
  recebe() { const o = this.of; if (!o) return; o.pego = 1; this.of = null; this.vindo = null; this.abre([o.lugar[0], o.mesa[2], o.lugar[1], o.y]); }
  poeMenu(p) { this.mn = p; this.G.net.poe({ mn: p ? p.map(q100) : null }); this.sinc(); }
  // cardapio ao alcance: o meu ou o de um amigo da mesa
  menuPerto() { const j = this.G.jog; for (const c of this.m.values()) if (Math.hypot(c.x - j.x, c.z - j.z) < 1.05) return c; return null; }
  // ---------- o livro aberto. fis = lugar do cardapio na mesa quando ele esta na mao de verdade
  abre(fis) {
    const G = this.G, H = this.H, j = G.jog, a = H.lugar(), balcao = !a && this.noBalcao(); if (!a && !balcao) { aviso('Senta numa mesa que a Lurdinha leva o cardápio até você.'); return; } document.exitPointerLock?.(); const borda = a?.s?.[0] === 'b', jogo = !!G.jogo && !borda;
    if (!fis && this.mn && this.menuPerto()?.id === 'eu') fis = this.mn; if (fis) { if (H.beb() && !H.beb().mesa) H.pousa(); if (!H.beb()) { this.mao = fis; this.poeMenu(null); G.eu.pega('menu'); G.net.poe({ h: 'menu' }); G.som.toca('carta', null, .5, .8); } else this.poeMenu(fis); }
    this.lendo = true; const L = this.L = abreCardapio({ serve: (c) => !(borda || jogo) || !c.prato, porque: borda ? 'Na sinuca só vai o que dá pra segurar. Prato, só na mesa ou no balcão.' : 'Na mesa de jogo só cabe o que dá pra segurar.', fichas: () => G.fichas, livres: () => MAX - this.pend(), conta: (sai) => this.conta(sai), pede: (l) => this.pede(l) }); L.fecha = fecha; L.som = () => G.som.toca('carta', null, .55, .9 + Math.random() * .2); L.saiu = () => this.fechou();
  }
  fechou() { this.lendo = false; this.L = null; const p = this.mao; this.mao = null; if (!p) return; const G = this.G; if (G.eu.item?.tipo === 'menu') { G.eu.pega(null); G.net.poe({ h: null }); } if (!G.eu.rag.on && G.jog.modo === 'senta') { G.som.toca('carta', null, .4, .7); this.poeMenu(p); } }
  // ultima pagina: o que ja veio, quanto deu e os agrados
  conta(sai) {
    const G = this.G, R = this.noite.slice(-6).reverse(), tot = this.noite.reduce((s, r) => s + r.p, 0), S = salva.le('sempre', null), am = this.amigos(), op = (t, s, f, off) => h('button', { cls: 'agr', type: 'button', disabled: !!off, on: { click: f } }, h('b', { txt: t }), h('small', { txt: s })), va = Array.isArray(S) && S.every((a) => ITEM[a?.[0]]) ? S : null, custo = va?.reduce((s, [i, n]) => s + preco(ITEM[i]) * n, 0), ult = [...this.noite].reverse().find((r) => !ITEM[r.i].com)?.i || 'chope';
    return h('div', { cls: 'cta' }, h('ul', {}, ...(R.length ? R.map((r) => h('li', {}, h('span', { txt: ITEM[r.i].n }), h('i', { txt: this.estado(r) }), h('b', { txt: r.p ? String(r.p) : 'cortesia' }))) : [h('li', { cls: 'vaz', txt: 'Nada ainda. O que você pedir hoje aparece aqui.' })])), h('p', { cls: 'tot' }, 'Total da noite', h('b', { txt: tot + ' fichas' })), h('div', { cls: 'agrs' }, va ? op('O de sempre', `${soma(va)} · ${custo}`, () => { if (this.pede(va)) sai(); }) : null, am.length ? op('Rodada pra mesa', `${ITEM[ult].n} pra ${am.length + 1} · ${preco(ITEM[ult]) * (am.length + 1)}`, () => { if (this.rodada(ult, am)) sai(); }) : null, op('Dar uma caixinha', this.tG > performance.now() ? 'o Nonato já tá animado' : 'sai mais rápido · 5', () => { if (this.caixinha()) this.L?.atualiza(); }, this.tG > performance.now())));
  }
  estado(r) { const o = r.o, N = this.G.garcom; return o.ok ? 'entregue' : o.e ? 'a caminho' : N.esp.some((e) => e.o === o) ? 'no balcão' : N.fila[0] === o ? 'preparando' : 'na fila'; }
  noBalcao() { const j = this.G.jog; return j.z > 3.8 && j.z < 4.85 && j.x > -9.6 && j.x < -1.3; }
  // ---------- lugar na mesa: perto de quem pediu, sem encostar em nada que ja esta la ou esta vindo
  vaga(c, a, sem) {
    const G = this.G, C = G.copos, j = G.jog, y = j.as?.yaw ?? j.yaw, s = Math.sin(y), k = Math.cos(y), P = c.menu ? [.42, -.3] : c.prato ? [.44, 0] : [.42, .24], yw = y + Math.PI, F = c.menu ? [[0, -.07, .1], [0, .07, .1]] : forma(c), U = C.ocupa(a.p[2], sem), m = F[0][2] - .012; let b = null, D = 1e9;
    for (let f = .24; f < .92; f += .04) for (let n = 0; n < 23; n++) { const r = (n & 1 ? 1 : -1) * Math.ceil(n / 2) * .045, q = C.perto(a.s, j.x + s * f - k * r, j.z + k * f + s * r, m), dx = q[0] - j.x, dz = q[1] - j.z, ff = dx * s + dz * k, rr = dz * s - dx * k, e = C.aperto(F, a.s, U, q[0], q[1], yw); let p = Math.hypot(ff - P[0], (rr - P[1]) * .8) + (e > .002 ? 5 + e * 40 : 0); if (Math.hypot(dx, dz) > .95) p += 1.5; if (p < D) { D = p; b = [q[0], q[1], q[2], e > .002 ? e : 0]; } } return b;
  }
  // ---------- pedir. L = [[id, quantos]]
  pede(L, { gratis } = {}) {
    const G = this.G, H = this.H, a = H.lugar(), U = L.flatMap(([i, n]) => Array(n).fill(ITEM[i])); if (!a && !this.noBalcao()) { aviso('Senta numa mesa ou chega no balcão para pedir.'); return false; } if (this.pend() + U.length > MAX) { aviso('Calma! O Nonato segura cinco pedidos seus por vez.'); return false; }
    const semP = a && (a.s?.[0] === 'b' || G.jogo); if (semP && U.some((c) => c.prato)) { aviso('Aqui só cabe o que dá pra segurar.'); return false; } const V = []; if (a) { /* separa o lugar de cada coisa antes de cobrar: prato primeiro, que e maior */ const res = [], yy = (G.jog.as?.yaw ?? G.jog.yaw) + Math.PI, fl = G.atende.fila; for (const n of U.map((c, k) => k).sort((p, q) => !!U[q].prato - !!U[p].prato)) { const c = U[n], q = this.vaga(c, a); if (q[3]) { for (const o of res) fl.splice(fl.indexOf(o), 1); aviso(U.length > 1 ? 'Não cabe tudo isso na mesa. Pede menos ou libera um espaço.' : 'A mesa tá cheia! Come, bebe ou recolhe alguma coisa antes.', 4200); return false; } const o = { i: c.id, mesa: [r2(q[0]), r2(q[1]), r2(q[2])], y: yy }; V[n] = o.mesa; res.push(o); fl.push(o); } for (const o of res) fl.splice(fl.indexOf(o), 1); }
    if (!gratis && !G.gastaFichas(U.reduce((s, c) => s + preco(c), 0))) return false; U.sort((x, z) => !!x.com - !!z.com); const x = r2(lim(G.jog.x, -8.7, -2.2)), y = (G.jog.as?.yaw ?? G.jog.yaw) + Math.PI;
    for (const [n, c] of U.entries()) { let o; if (a) { const m = V[n], k = r2(y); G.net.manda('ped', [c.id, -1.95, ...m, k]); o = G.garcom.pede(c.id, -1.95, G.net.id, m, () => { G.som.toca('vez', null, .4); G.copos.poe(c, 1, { p: o.mesa, s: a.s, y: k, fixo: o.certo }); }); if (o) o.y = k; } else { G.net.manda('ped', [c.id, x]); o = G.garcom.pede(c.id, x, G.net.id); } if (o) this.noite.push({ i: c.id, p: gratis ? 0 : preco(c), o }); }
    const l = U.length > 0 ? [...new Map(U.map((c) => [c.id, U.filter((q) => q === c).length]))] : []; if (a && !gratis) { G.net.manda('cmd', l.map(([i, n]) => [IDX.get(i), n])); G.atende.anota(G.net.id, l); } if (!gratis) salva.poe('sempre', l); if (!G.jogo && !gratis) H.prende(); return true;
  }
  // ---------- agrados
  amigos() { const G = this.G, j = G.jog; return [...G.pess.values()].filter((p) => p.sent && Math.hypot(p.pos.x - j.x, p.pos.z - j.z) < 1.9 && Math.abs(p.pos.y - (j.as?.y || 0)) < 1).map((p) => p.id); }
  rodada(id, A) { const G = this.G, c = ITEM[id]; if (this.pend() >= MAX) { aviso('Espera sair o que você já pediu.'); return false; } if (!G.gastaFichas(preco(c) * (A.length + 1))) return false; G.net.manda('rod', [IDX.get(id), ...A]); this.pede([[id, 1]], { gratis: 1 }); G.falaEu(`Rodada de ${c.n.toLowerCase()} pra mesa, na minha conta!`, 1); G.gesto('cheer'); return true; }
  caixinha() { const G = this.G; if (this.tG > performance.now() || !G.gastaFichas(5)) return false; G.net.manda('cxa', 1); this.gorjeta(G.net.id, G.nome); return true; }
  gorjeta(id, nome) { const G = this.G, N = G.garcom, t = performance.now() + 24e4; (N.mimo ||= new Map()).set(id, t); if (id === G.net.id) this.tG = t; G.som.toca('ficha', N.p.pos, .8); N.p.fala(`Caixinha! Valeu, ${nome}!`, 1); if (!N.ocup) N.p.gesto('cheer', 1.6); }
  // ---------- o que aparece para quem esta sentado
  ops(r) { const X = r.some((o) => o.tc === 'Q') ? 'X' : 'Q', p = (txt, f) => { if (!r.some((o) => o.tc === X)) r.push({ d: 5, tc: X, txt, f }); }; if (this.of) { r.push({ d: -3, cl: 1, txt: 'Pegar o cardápio', f: () => this.recebe() }); return; } if (this.menuPerto()) p('Abrir o cardápio', () => this.abre()); else if (this.vindo) p('Pedir no grito', () => this.abre()); else p('Chamar a Lurdinha', () => this.chama()); }
  // cardapio que ficou numa mesa sem o dono
  sobrando() { for (const c of this.m.values()) if (c.so > 5) return c; return null; } tem(c) { return this.m.get(c.id) === c; }
  recolheu(c) { if (c.id === 'eu') this.poeMenu(null); else { this.fora.set(c.id, c.k); c.g.removeFromParent(); this.m.delete(c.id); } }
  sinc() {
    const G = this.G, vis = new Map(); if (this.mn) vis.set('eu', this.mn.map(q100)); for (const [id, o] of G.net.peers) { const a = o.p.mn; if (Array.isArray(a) && a.length === 4 && a.every(Number.isFinite)) vis.set(id, a); } for (const [id, a] of vis) { const k = a.join(), c = this.m.get(id); if (this.fora.get(id) === k) { vis.delete(id); continue; } if (c?.k === k) continue; if (c) c.g.removeFromParent(); const g = menuFechado(), x = lim(a[0] / 100, -26, 12), y = lim(a[1] / 100, .2, 1.4), z = lim(a[2] / 100, -10, 8); g.position.set(x, y + .003, z); g.rotation.y = a[3] / 100; G.scene.add(g); this.m.set(id, { id, k, x, y, z, yaw: a[3] / 100, g, so: 0 }); }
    for (const [id, c] of this.m) if (!vis.has(id)) { c.g.removeFromParent(); this.m.delete(id); } for (const id of this.fora.keys()) if (!G.net.peers.get(id)?.p.mn) this.fora.delete(id);
  }
  passo(dt) {
    const G = this.G, j = G.jog, T = performance.now(), sen = j.modo === 'senta'; if (this.mao && (G.eu.rag.on || !sen || $('painel').hidden)) { if (!$('painel').hidden) fecha(); else this.fechou(); } if (this.lendo && $('painel').hidden) this.lendo = false;
    if (sen && !G.jogo && !G.briga.quente) { this.tS += dt; if (this.tS > 1.3 && !this.ja) { this.ja = 1; if (j.as?.o && T > this.tC && !this.vindo && !this.pend() && !this.menuPerto() && this.H.lugar() && !G.samba?.meu) this.chama(1); } } else { this.tS = 0; this.ja = 0; if (this.vindo && (!sen || G.jogo)) { this.vindo.larga = 1; this.vindo = null; this.of = null; } }
    if ((this.tM -= dt) > 0) return; this.tM = .3; this.sinc(); for (const c of this.m.values()) { const p = c.id === 'eu' ? j : G.pess.get(c.id)?.pos, s = c.id === 'eu' ? sen : G.pess.get(c.id)?.sent; c.so = p && s && Math.hypot(p.x - c.x, p.z - c.z) < 1.4 ? 0 : c.so + .3; } if (this.noite.length > 60) this.noite.splice(0, 20);
  }
}
