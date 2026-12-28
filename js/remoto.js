// Controle remoto das TVs: fica no canto da tela e na mao do boneco, sem tapar o que esta passando. Volume da TV vale para todo mundo; o do video do aparelho e so de quem esta vendo.
import { $, h, aviso } from './ui.js'; import { abreYT } from './youtube.js';
const NS = 'http://www.w3.org/2000/svg', IC = { liga: 'M12 3v9M6.6 6.6a8 8 0 1 0 10.800 0', toca: 'M8 4.500l11.500 7.500L8 19.500z', pausa: 'M8 5v14M16 5v14', mais: 'M12 5v14M5 12h14', menos: 'M5 12h14', som: 'M4 9.500v5h3.500L13 19V5L7.500 9.500zM16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11', mudo: 'M4 9.500v5h3.500L13 19V5L7.500 9.500zM17 9.500l4.500 5M21.500 9.500l-4.500 5', x: 'M6 6l12 12M18 6L6 18', olho: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9.200a2.800 2.800 0 1 0 0 5.600 2.800 2.800 0 0 0 0-5.600z', rep: 'M17 3l3 3-3 3M20 6H8a4 4 0 0 0-4 4v1M7 21l-3-3 3-3M4 18h12a4 4 0 0 0 4-4v-1', prox: 'M6 5l9 7-9 7zM18 5v14', dedo: 'M9 11V5.500a1.700 1.700 0 0 1 3.400 0V11l5.200 1.200a2 2 0 0 1 1.500 2.300L18 20H10l-4.500-5.500a1.500 1.500 0 0 1 2.200-2z' };
const ic = (k) => { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', IC[k]); s.append(p); return s; };
const hora = (s) => { s = Math.max(0, Math.floor(s || 0)); const H = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, q = String(s % 60).padStart(2, '0'); return H ? `${H}:${String(m).padStart(2, '0')}:${q}` : `${m}:${q}`; };
export class Remoto {
  constructor(G) { this.G = G; this.C = null; this.t = 0; addEventListener('resize', () => this.C?.ve && this.C.enquadra()); }
  get aberto() { return !!this.C; }
  b(k, tit, fn, cls = '', txt) { return h('button', { type: 'button', cls: 'rb ' + cls, 'aria-label': tit, title: tit, on: { click: (e) => { e.currentTarget.blur(); this.G.som.toca('ui', null, .5); this.G.eu.jeito.ap = .32; fn(e); this.t = 0; } } }, k ? ic(k) : null, txt ? h('span', { txt }) : null); }
  // volume: um toque muda um ponto; segurando, vai correndo
  rep(k, tit, fn) { const b = h('button', { type: 'button', cls: 'rb', 'aria-label': tit, title: tit }, ic(k)); let a = 0, i = 0; const f0 = fn; fn = () => { this.G.eu.jeito.ap = .32; f0(); }; const para = () => { clearTimeout(a); clearInterval(i); a = i = 0; }; b.addEventListener('pointerdown', (e) => { e.preventDefault(); para(); fn(); a = setTimeout(() => { i = setInterval(() => (b.isConnected ? fn() : para()), 90); }, 380); }); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(e, para); b.addEventListener('click', (e) => { if (!e.detail) fn(); }); return b; }
  abre(C) {
    if (this.C === C) { this.monta(); return; } this.fecha(); const G = this.G, j = G.jog; this.C = C; document.exitPointerLock?.(); this.perto = Math.hypot(j.x - C.P[0], j.z - C.P[2]) < 9 && G.noPorao(j.x, j.z) === !!C.por; this.monta(); document.body.classList.add('comremoto');
    if (!G.eu.item && !G.eu.carga && !G.eu.segurando && !G.jogo && !G.eu.rag.on) { G.eu.pega('remoto'); G.net.poe({ h: 'remoto', hn: 100 }); } G.som.toca('ui'); if (C.ve) C.enquadra();
  }
  fecha() {
    const C = this.C, G = this.G; if (!C) return false; this.C = null; this.el?.remove(); this.el = null; C.nt = null; document.body.classList.remove('comremoto'); if (G.eu.item?.tipo === 'remoto') G.eu.pega(null); if (G.net.meu?.h === 'remoto') G.net.poe({ h: null }); if (C.ve) C.enquadra(); return true;
  }
  monta() {
    const C = this.C, B = this.b.bind(this); this.el?.remove(); this.sig = ''; const R = this.R = {};
    R.tit = h('b'); R.t0 = h('span'); R.t1 = h('span'); R.bar = h('input', { type: 'range', min: 0, max: 1000, step: 1, value: 0, 'aria-label': 'Ponto do vídeo' }); R.bar.addEventListener('input', () => { this.arr = 1; const d = C.tempo().d; R.t0.textContent = hora(R.bar.value / 1000 * d); }); R.bar.addEventListener('change', () => { this.arr = 0; C.vai(R.bar.value / 1000 * C.tempo().d); });
    C.nt = R.nt = h('small', { 'aria-live': 'polite' }); R.tmp = h('div', { cls: 'rtempo' }, R.t0, R.bar, R.t1); R.toca = B('pausa', 'Pausar', () => C.pausa(), 'rgr'); R.volta = B(null, 'Voltar 10 segundos', () => C.pula(-10), '', '−10'); R.pula = B(null, 'Avançar 10 segundos', () => C.pula(10), '', '+10');
    R.vb = h('i', { role: 'img' }, ...Array.from({ length: 10 }, () => h('u'))); R.vn = h('em'); R.mudo = B('som', 'Tirar o som', () => C.mudo()); R.ve = B('olho', 'Assistir de perto', () => C.assiste(!C.ve), 'rtx', 'Ver de perto'); R.rep = B('rep', 'Repetir', () => C.repete(), 'rtx so', 'Repetir'); R.mexe = B('dedo', 'Mexer no YouTube', () => C.mexe(1), 'rtx', 'Mexer'); R.prox = B('prox', 'Próximo da fila', () => C.proximo(), 'rtx so', 'Próximo');
    R.liga = B('liga', 'Desligar a TV', () => (C.ligada ? C.desliga() : C.futebol()), 'rliga');
    const inp = C.campo(); this.el = h('div', { id: 'remoto', role: 'group', 'aria-label': 'Controle remoto: ' + C.nome }, h('div', { cls: 'rtopo' }, R.liga, h('strong', { txt: C.nome[0].toUpperCase() + C.nome.slice(1) }), B('x', 'Guardar o controle', () => this.fecha(), 'rx')), h('div', { cls: 'rtela' }, R.tit, R.tmp, R.nt), R.tr = h('div', { cls: 'rlin' }, R.volta, R.toca, R.pula), h('div', { cls: 'rvol' }, this.rep('menos', 'Diminuir o volume', () => C.volume(-1)), h('div', { cls: 'rvis' }, R.vb, R.vn), this.rep('mais', 'Aumentar o volume', () => C.volume(1)), R.mudo), R.ex = h('div', { cls: 'rlin rex' }, R.ve, R.rep, R.mexe, R.prox), h('div', { cls: 'rlin rfon' }, h('label', { cls: 'rb rtx arqtv' }, h('span', { txt: this.G.jog.toque ? 'Do celular' : 'Do aparelho' }), inp), B(null, 'YouTube', () => (C.pode ? abreYT(C) : aviso('Dentro do Claude o YouTube é bloqueado. Ele liga quando o jogo estiver no seu site.', 5200)), 'rtx' + (C.pode ? '' : ' rap'), 'YouTube'), B(null, 'Passar futebol', () => C.futebol(), 'rtx', 'Futebol')));
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation()); $('hud').append(this.el); this.t = 0; this.pinta();
  }
  pinta() {
    const C = this.C, R = this.R, on = C.ligada, T = C.tempo(), n = C.nivel, m = C.semSom, pa = C.pausada, fut = C.tv.fut && !C.arq, fila = C.fila().length, s = [on, C.titulo(), n, m, pa, C.ve, C.rp, fut, fila, T.d > 0, !!C.fr].join('|');
    if (s !== this.sig) {
      this.sig = s; R.tit.textContent = on ? C.titulo() : 'Desligada'; if (!C.nt?.dataset.fixo) R.nt.textContent = on ? (fila ? `${fila} na fila` : C.arq ? 'Só você vê e ouve este' : '') : 'Escolha embaixo o que vai passar'; R.liga.classList.toggle('on', on); R.liga.setAttribute('aria-label', on ? 'Desligar a TV' : 'Ligar a TV'); R.toca.replaceChildren(ic(pa ? 'toca' : 'pausa')); R.toca.setAttribute('aria-label', pa ? 'Continuar' : 'Pausar'); const tem = on && !fut; R.tr.hidden = !tem; R.tmp.hidden = !(tem && T.d > 0); R.ex.hidden = !on; R.rep.hidden = fut; R.mexe.hidden = !C.fr; R.prox.hidden = !fila; R.rep.classList.toggle('on', !!C.rp); R.rep.setAttribute('aria-pressed', !!C.rp); R.ve.classList.toggle('on', !!C.ve); R.ex.classList.toggle('curto', !!C.fr); R.ve.lastChild.textContent = C.ve ? 'Voltar' : C.fr ? 'Ver' : 'Ver de perto';
      R.mudo.replaceChildren(ic(m || !n ? 'mudo' : 'som')); R.mudo.classList.toggle('on', m); R.mudo.setAttribute('aria-label', m ? 'Ligar o som' : 'Tirar o som'); [...R.vb.children].forEach((u, i) => { const q = Math.max(0, Math.min(1, n / 2 - i)); u.style.setProperty('--q', m ? 0 : q); }); R.vb.setAttribute('aria-label', 'Volume ' + n); R.vn.textContent = m ? 'mudo' : n;
    }
    if (!this.arr && T.d > 0) { R.bar.value = Math.round(T.t / T.d * 1000); R.bar.style.setProperty('--p', T.t / T.d * 100 + '%'); R.t0.textContent = hora(T.t); R.t1.textContent = hora(T.d); }
  }
  passo(dt) {
    const C = this.C; if (!C) return; const G = this.G, j = G.jog; if (G.eu.rag.on || G.briga.quente || (G.jogo && G.jogo !== C) || (this.perto && (Math.hypot(j.x - C.P[0], j.z - C.P[2]) > 12 || G.noPorao(j.x, j.z) !== !!C.por))) { this.fecha(); return; }
    if ((this.t -= dt) > 0) return; this.t = .2; this.pinta();
  }
  // teclado: - e + mexem na TV mais perto; assistindo de perto, as setas e o espaco tambem
  tecla(c, e) {
    const G = this.G, C = this.C || [G.cine, G.cine2].find((q) => q.ve) || [G.cine, G.cine2].find((q) => q.ligada && Math.hypot(G.jog.x - q.P[0], G.jog.z - q.P[2]) < 9 && G.noPorao(G.jog.x, G.jog.z) === !!q.por); if (!C) return false;
    if (c === 'Minus' || c === 'NumpadSubtract') { C.volume(-1); return true; } if (c === 'Equal' || c === 'NumpadAdd') { C.volume(1); return true; } if (c === 'Escape' && this.C) return this.fecha(); if (!C.ve) return false; const f = { ArrowUp: () => C.volume(1), ArrowDown: () => C.volume(-1), ArrowLeft: () => C.pula(-10), ArrowRight: () => C.pula(10), Space: () => { if (!e?.repeat) C.pausa(); } }[c]; if (!f) return false; f(); return true;
  }
}
