// TV do bar: links de varios sites (sincronizados para todo mundo, ver canais.js) ou um arquivo do proprio aparelho. O player fica atras do canvas e aparece por um buraco transparente na TV.
import * as THREE from 'three'; import { $, h, aviso, bt, fecha } from './ui.js'; import { viu } from './youtube.js'; import { lerLink, canal, vale, recado, hls } from './canais.js';
const PX = 640, PY = 360, lim = (x, a, b) => Math.max(a, Math.min(b, x)), n6 = (x) => (Math.abs(x) < 1e-10 ? 0 : x), FUT = 'FUTEBOL_BAR'; // canal da casa: usa a mesma vaga do video, entao liga para todo mundo
const buraco = () => new THREE.MeshBasicMaterial({ color: 0, opacity: 0, blending: THREE.NoBlending, toneMapped: false, fog: false });
export class Cine {
  constructor(G, podeYT, o = {}) { this.G = G; this.pode = podeYT; this.tv = o.tv || G.tv; this.P0 = o.P || G.L.tv; this.k = o.k || 'yt'; this.nome = o.nome || 'TV do bar'; this.por = o.por || 0; this.vk = this.por ? 'v2' : 'v1'; this.fk = this.por ? 'f2' : 'f1'; this.vl = 14; this.ml = 0; this.vol = -1; this.tC = 0; addEventListener('message', (e) => this.recado(e)); }
  // no drive-in, a TV do bar aparece no telao
  get dr() { return !!this.Pd && this.G.cid?.at?.q === 'D' && this.G.jog.z > 24.6; }
  get P() { return this.dr ? this.Pd : this.P0; }
  get ligada() { return !!(this.fr || this.arq || this.tv.fut); }
  pos(t0) { return t0 < 0 ? -t0 - 1 : Math.max(0, (Date.now() - t0) / 1000); }
  // arquivo do proprio aparelho (so quem escolheu ve); o link direto tambem usa this.arq, mas vale para todos
  get loc() { return this.arq && !this.arq.rede ? this.arq : null; }
  // ---------- links
  poe(txt) { const r = lerLink(txt), G = this.G; if (!r?.[0]) { aviso(r?.[1] || 'Não reconheci esse link. Copie o endereço do vídeo no site e cole aqui.', 5200); return false; } this.meu = r[0]; this.tiraArq(1); G.poeGl(this.k, [r[0], Date.now() - r[1] * 1000]); G.sis(`${G.nome} colocou ${canal(r[0]).n === 'SoundCloud' ? 'um som' : 'um vídeo'} ${this.por ? 'no telão do porão' : 'na TV'}`); return true; }
  futebol() { this.tiraArq(1); this.G.poeGl(this.k, [FUT, Date.now()]); this.G.sis(`${this.G.nome} colocou o futebol na TV`); }
  desliga() { this.tiraArq(1); if (this.fila().length) this.poeFila([]); if (this.G.gl[this.k]?.[0]) this.G.poeGl(this.k, ['', 0]); }
  // ---------- controle remoto: volume de 0 a 20 (14 e o normal), ponto do video, fila
  get nivel() { return this.loc ? this.vl : this.vt?.[0] ?? lim(Math.round(+this.G.gl[this.vk]?.[0] || 0), 0, 20) + (this.G.gl[this.vk] ? 0 : 14); }
  get semSom() { return !!(this.loc ? this.ml : this.vt ? this.vt[1] : this.G.gl[this.vk]?.[1]); }
  get fator() { return this.semSom ? 0 : (this.nivel / 14) ** 1.5; }
  poeVol(n, m) { if (this.loc) { this.vl = n; this.ml = m; } if (!this.loc || !this.G.net.peers.size) { this.vt = [n, m]; if (!this.tVt) this.tVt = setTimeout(() => { this.tVt = 0; const v = this.vt; this.vt = null; this.G.poeGl(this.vk, v); }, 130); } this.mostraVol(n, m); this.G.remoto.t = 0; }
  volume(d) { const m = this.semSom && d < 0 ? 1 : 0; this.poeVol(lim(this.nivel + d, 0, 20), m); this.G.som.toca('ui', null, .25, 1.3); }
  mudo() { this.poeVol(this.nivel || 1, this.semSom ? 0 : 1); }
  mostraVol(n = this.nivel, m = this.semSom) { if (this.ligada) this.tv.osd(m ? 'SEM SOM' : 'VOLUME', m ? -1 : n); }
  tempo() { const a = this.G.gl[this.k]; if (this.arq) { const v = this.arq.v, d = v.duration; return { t: v.currentTime || 0, d: Number.isFinite(d) ? d : 0 }; } if (!this.fr || !a) return { t: 0, d: 0 }; const d = this.dur || 0; return { t: d ? Math.min(d, this.pos(a[1])) : this.pos(a[1]), d }; }
  vai(t) { const a = this.G.gl[this.k]; if (this.loc) { try { this.arq.v.currentTime = t; } catch { /* ainda abrindo */ } } else if ((this.fr || this.arq) && a?.[0] && !this.vivo) this.G.poeGl(this.k, [a[0], a[1] < 0 ? -t - 1 : Date.now() - t * 1000]); }
  get vivo() { const A = this.arq; return this.fr ? !!canal(this.id).vivo?.(this.id) : !!A?.rede && A.v.duration === Infinity; }
  pula(d) { if (this.vivo) return; const T = this.tempo(); this.vai(lim(T.t + d, 0, T.d ? Math.max(0, T.d - .4) : 1e6)); this.tv.osd((d > 0 ? '+' : '-') + Math.abs(d) + ' s'); }
  repete() { this.rp = !this.rp; if (this.loc) this.arq.v.loop = this.rp; }
  titulo() { return this.arq ? this.arq.nome : this.tv.fut ? 'Boteco x Esquina, ao vivo' : this.tit || canal(this.id)?.tit?.(this.id) || 'Vídeo do YouTube'; }
  fila() { const a = this.G.gl[this.fk]; return a ? a.slice(0, -1).filter((x) => typeof x === 'string' && vale(x)) : []; }
  poeFila(f) { this.G.poeGl(this.fk, f.slice(0, 10)); this.G.remoto.t = 0; }
  enfila(id) { const f = this.fila(); if (f.includes(id)) { aviso('Esse já está na fila'); return false; } if (f.length > 9 || JSON.stringify(f).length + id.length > 640) { aviso('A fila está cheia'); return false; } this.poeFila([...f, id]); return true; }
  tiraFila(n, id) { const f = this.fila(); if (f[n] === id) { f.splice(n, 1); this.poeFila(f); } }
  proximo() { const f = this.fila(), id = f.shift(); if (!id) { this.desliga(); return; } this.poeFila(f); this.meu = id; this.tiraArq(1); this.G.poeGl(this.k, [id, Date.now()]); }
  pausa(para = !this.pausada) { const a = this.G.gl[this.k]; if (this.loc) { const A = this.arq, v = A.v; if (!para) { A.quer = 1; A.mudo = 0; v.muted = false; v.play()?.catch?.(() => {}); } else { A.quer = 0; v.pause(); } this.tv.osd(para ? 'PAUSADO' : 'TOCANDO'); return; } if (!a?.[0]) return; this.tv.osd(a[1] < 0 ? 'TOCANDO' : 'PAUSADO'); this.G.poeGl(this.k, [a[0], a[1] < 0 ? Date.now() - this.pos(a[1]) * 1000 : -this.pos(a[1]) - 1]); }
  get pausada() { return this.loc ? this.arq.v.paused : (this.G.gl[this.k]?.[1] || 0) < 0; }
  aplica(a) { if (this.eco) return; const [id, t0] = a; const fut = id === FUT; if (this.arq?.rede && this.arq.id !== id) this.tiraArq(1); this.tv.fut = fut && !this.arq ? 1 : 0; if (!id || fut) { this.tira(); return; } if (!this.pode || !this.G.jogando) return; if (id[2] === ':' && id.startsWith('ar:')) { if (this.arq?.rede) this.acerta(1); else this.tocaLink(id, t0); return; } if (this.id === id && this.fr) { if (canal(id).cego) { if (t0 < 0) this.dorme(1); else this.dorme(0); return; } this.cmd(t0 < 0 ? 'para' : 'toca'); if (!this.vivo) this.cmd('vai', this.pos(t0)); return; } this.cria(id, t0); }
  cria(id, t0) {
    this.tira(); this.tiraArq(1); const C = canal(id); this.id = id; this.erro = 0; this.tit = ''; this.dur = 0; this.tV = 0; this.est = undefined; this.ouviu = 0; this.cal = 0; this.src = C.src(id, this.pos(t0), t0 >= 0);
    this.fr = h('iframe', { src: C.cego && t0 < 0 ? 'about:blank' : this.src, title: `${C.n}: ` + this.nome, allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture', tabindex: '-1' }); this.sono = C.cego && t0 < 0 ? 1 : 0; this.fr.referrerPolicy = 'strict-origin-when-cross-origin'; this.fr.addEventListener('load', () => { C.abre?.((o) => this.fala(o)); this.vol = -1; }); this.moldura(this.fr); if (id[2] === ':') aviso('Na TV: ' + this.titulo(), 3500);
  }
  // player que nao aceita comando (Kick): some enquanto esta pausado, sem som ou longe demais para ouvir, e volta sozinho
  dorme(s) { s = s ? 1 : 0; if (s === this.sono || !this.fr) return; this.sono = s; this.fr.src = s ? 'about:blank' : this.src; }
  moldura(el) { this.obj = h('div', {}, el); this.camE = h('div', {}, this.obj); this.cx = h('div', { id: 'cine' + this.k, cls: 'cine' }, this.camE); $('tela').prepend(this.cx); this.vis = undefined; this.tv.poe(this.fu ||= buraco()); }
  tira() { if (!this.fr) return; this.mexe(0); this.cx.remove(); this.fr = this.cx = null; this.id = null; this.tv.poe(null); }
  fala(o) { try { this.fr?.contentWindow?.postMessage(o, canal(this.id).o); } catch { /* player ainda abrindo */ } }
  cmd(c, v) { canal(this.id)?.ord((o) => this.fala(o), c, v); }
  recado(e) {
    if (!this.fr || e.source !== this.fr.contentWindow) return; const C = canal(this.id); if (!C.de.test(e.origin)) return; const d = recado(e.data); if (!d && !(C === canal('dm:x') && typeof e.data === 'string') || d && typeof d !== 'object') return; let r; try { r = C.ouve(d, e.data); } catch { return; } if (!r) return; this.ouviu = 1; if (r.abre) C.abre?.((o) => this.fala(o));
    if (r.erro) { if (this.erro) return; this.erro = 1; aviso(r.erro, 5000); if (this.meu === this.id) this.proximo(); return; } const t = r.tit; if (typeof t === 'string' && t && t !== this.tit) { this.tit = t.slice(0, 90); viu(this.id, this.tit); aviso('Na TV: ' + this.tit, 4000); } if (r.d > 0 && r.d < 1e6) this.dur = r.d; if (r.est !== undefined) this.est = r.est; if (r.t !== undefined) this.tV = r.t; if (r.vai) { const a = this.G.gl[this.k]; if (a && this.pos(a[1]) > 3) this.cmd('vai', this.pos(a[1])); } if (r.est === 0) this.acabou(); if (this.mx) this.segue(r.id);
  }
  // fim do video: quem pediu para repetir responde na hora, depois quem colocou, depois qualquer um
  acabou() { const G = this.G, id = this.id, a = G.gl[this.k]; if (this.fim || this.mx || a?.[0] !== id) return; const ver = a.at(-1); this.fim = 1; setTimeout(() => { this.fim = 0; if (G.gl[this.k]?.at(-1) !== ver || this.mx) return; if (this.rp) { this.meu = id; G.poeGl(this.k, [id, Date.now()]); } else this.proximo(); }, this.rp ? 0 : this.meu === id ? 500 : 2500); }
  // mexer direto no player do YouTube (qualidade, legenda, sugestoes): ele vem para a frente, e o que a pessoa fizer vale para todos
  mexe(on) { on = !!on && !!this.fr; if (on === !!this.mx) return; this.mx = on; document.body.classList.toggle('mexendo', on); this.cx?.classList.toggle('mexe', on); if (on) { this.cx.style.visibility = 'visible'; this.vis = true; document.body.append(this.bmx = bt('Voltar ao bar', () => this.mexe(0), 'am mxv')); } else { this.bmx?.remove(); this.vol = -1; } }
  segue(nv) { const G = this.G, a = G.gl[this.k], T = performance.now(); if (!a?.[0] || this.vivo) return; const poe = (v) => { this.tS = T; this.eco = 1; try { G.poeGl(this.k, v); } finally { this.eco = 0; } }; if (nv && nv !== this.id && canal(this.id).n === 'YouTube' && /^[\w-]{11}$/.test(nv)) { this.id = this.meu = nv; this.dur = 0; poe([nv, Date.now() - (this.tV || 0) * 1000]); return; } if (T - (this.tS || 0) < 700) return; const p = a[1] < 0, t = this.tV || 0; if (this.est === 2 && !p) poe([a[0], -t - 1]); else if (this.est === 1 && (p || Math.abs(t - this.pos(a[1])) > 2.5)) poe([a[0], Date.now() - t * 1000]); }
  // ---------- arquivo do aparelho
  // No celular o video so pode comecar logo depois de um toque, e escolher na fototeca demora mais que isso. Entao o elemento de video e um so, nasce e e liberado no toque do botao e fica na pagina. Se o aparelho recusar mesmo assim, comeca sem som, e o proximo toque em qualquer lugar solta.
  campo() {
    if (this.inp) return this.inp; const i = this.inp = h('input', { type: 'file', accept: 'video/*,audio/*', 'aria-label': 'Escolher vídeo ou música do aparelho' }); // fica guardado aqui: solto, o Safari joga fora antes de responder
    i.addEventListener('click', () => { i.value = ''; this.libera(); this.dica('Esperando o aparelho entregar. Vídeo grande leva alguns segundos.'); }); i.addEventListener('cancel', () => this.dica()); i.addEventListener('change', () => { const f = i.files?.[0]; if (f) this.toca(f); }); return i;
  }
  dica(t) { const n = this.nt; if (n) { n.textContent = t || ''; if (t) n.dataset.fixo = 1; else delete n.dataset.fixo; } this.G.remoto.sig = ''; this.G.remoto.t = 0; }
  filme(n = '') {
    const K = 'v' + n; if (this[K]) return this[K]; const v = this[K] = document.createElement('video'); v.playsInline = true; v.setAttribute('webkit-playsinline', ''); v.disableRemotePlayback = true; v.preload = 'auto'; v.className = 'vidtv'; v.tabIndex = -1; $('tela').prepend(v);
    for (const e of ['loadeddata', 'playing', 'timeupdate', 'resize']) v.addEventListener(e, () => this.arq?.v === v && this.mostra()); v.addEventListener('ended', () => { const A = this.arq; if (A?.v === v) { if (A.rede) this.acabou(); else this.tiraArq(); } }); v.addEventListener('pause', () => { const A = this.arq; if (A?.v === v && A.quer && !v.ended && A.foi) this.trava(A); }); v.addEventListener('playing', () => { const A = this.arq; if (A?.v === v) { A.foi = 1; A.espera = 0; } }); if (!n) this.toques();
    v.addEventListener('error', () => { const A = this.arq; if (!A || !v.error || A.v !== v || A.h) return; if (A.rede) { this.falhou(A); return; } aviso(A.vid ? 'Esse vídeo não abriu neste aparelho. Tenta outro, de preferência MP4.' : 'Esse arquivo não abriu. Tenta um MP4 ou MP3.', 5000); this.tiraArq(); });
    return v;
  }
  toques() { for (const e of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(e, () => this.toque(), { capture: true, passive: true }); document.addEventListener('visibilitychange', () => { if (!document.hidden) this.toque(); }); }
  libera() { const v = this.filme(); if (this.arq) return; try { v.muted = false; v.load(); v.play()?.catch?.(() => {}); v.pause(); } catch { /* sem video neste aparelho */ } }
  // som do arquivo sai da TV, com distancia e parede
  saida() { if (this.no) return this.no; const S = this.G.som, ac = S.ac; if (!ac) return null; try { const [x, y, z] = this.P, g = ac.createGain(), lp = ac.createBiquadFilter(); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 18000; const pr = ac.createGain(), an = ac.createAnalyser(); pr.gain.value = 0; an.fftSize = 256; an.smoothingTimeConstant = .3; const f = ac.createMediaElementSource(this.v); f.connect(lp).connect(g).connect(S.pan(x, y, z, 2.6, 1.15)).connect(S.saida); if (!this.por) { f.connect(pr); S.paredao(pr); pr.connect(an); } return this.no = { g, lp, pr, an, dt: new Uint8Array(6) }; } catch { return null; } }
  toca(f) {
    this.dica(); if (!f.size) { aviso('O celular entregou esse arquivo vazio. Se ele está no iCloud, abra na Fototeca para baixar e tente de novo.', 7000); return; } const v = this.filme(); this.tira(); this.tiraArq(1); if (!this.G.net.peers.size) { this.vl = this.nivel; this.ml = this.semSom ? 1 : 0; } this.tv.fut = 0;
    const A = this.arq = { v, url: URL.createObjectURL(f), nome: f.name.replace(/\.\w+$/, '').slice(0, 60) || 'Vídeo', vid: /^video/.test(f.type) || /\.(mov|mp4|m4v|webm|mkv|avi|3gp)$/i.test(f.name), quer: 1 }; this.saida(); this.tv.audio = A.nome; v.removeAttribute('crossorigin'); v.loop = !!this.rp; v.muted = false; v.src = A.url; this.solta(A); fecha(); aviso('Na TV: ' + A.nome, 3500);
  }
  // link direto: o mesmo video para a sala inteira, no mesmo ponto. Primeiro tenta com imagem e som dentro do 3D; se o site nao deixar ler, passa por tras da tela
  tocaLink(id, t0, sem) {
    const url = id.slice(3), lista = /\.m3u8($|\?)/i.test(url); this.tira(); this.tiraArq(1); this.id = id; const v = this.filme(sem ? '2' : ''), A = this.arq = { v, id, url, rede: 1, sem, nome: canal(id).tit(id), vid: !/\.(mp3|m4a|aac|ogg|oga|wav|opus)($|\?)/i.test(url), quer: t0 < 0 ? 0 : 1 }; if (sem) A.at = 0; else { v.crossOrigin = 'anonymous'; this.saida(); } v.loop = false; v.muted = false; if (!sem) this.tv.audio = A.nome;
    v.addEventListener('loadedmetadata', () => this.arq === A && this.acerta(1), { once: true }); if (lista && !v.canPlayType('application/vnd.apple.mpegurl')) hls(v, url, () => this.arq === A && this.falhou(A)).then((H) => { if (this.arq !== A) { H?.destroy(); return; } if (!H) { this.falhou(A); return; } A.h = H; }, () => this.falhou(A)); else v.src = url; if (sem) this.atras(A); else if (A.quer) this.solta(A); if (!sem) aviso('Na TV: ' + A.nome, 3500);
  }
  falhou(A) { if (this.arq !== A) return; const a = this.G.gl[this.k]; if (!A.sem && !A.h && a?.[0] === A.id) { this.tocaLink(A.id, a[1], 1); return; } this.tiraArq(1); aviso('Esse link não abriu. O arquivo pode ter saído do ar ou o site não deixa tocar fora dele.', 5500); if (this.meu === A.id) this.proximo(); }
  // poe o link no mesmo ponto que o resto da sala
  acerta(ja) { const A = this.arq, a = this.G.gl[this.k]; if (!A?.rede || !a) return; const v = A.v, d = v.duration; A.quer = a[1] < 0 ? 0 : 1; if (Number.isFinite(d)) { const t = Math.min(this.pos(a[1]), d); if (Math.abs(v.currentTime - t) > (ja ? .4 : 1.6)) { try { v.currentTime = t; } catch { /* ainda abrindo */ } } } if (A.quer && v.paused && !v.ended && !A.espera) this.solta(A); else if (!A.quer && !v.paused) v.pause(); }
  solta(A, mudo) {
    const v = A.v; v.muted = !!mudo; let p; try { p = v.play(); } catch (e) { p = Promise.reject(e); }
    return Promise.resolve(p).then(() => { if (this.arq !== A) return; A.espera = 0; if (mudo) { A.mudo = 1; aviso('Toque na tela para ligar o som do vídeo', 6000); } }, (e) => { if (this.arq !== A || !A.quer || e?.name !== 'NotAllowedError') return; if (mudo) this.trava(A); else return this.solta(A, 1); });
  }
  trava(A) { if (A.espera) return; A.espera = 1; aviso('Toque na tela para o vídeo começar', 6000); }
  toque() { const A = this.arq; if (!A || !A.quer) return; const v = A.v; if (A.mudo) { A.mudo = 0; v.muted = false; } if (v.paused && !v.ended && (A.espera || A.foi)) { v.muted = false; v.play()?.then?.(() => { A.espera = 0; }, () => {}); } }
  mostra() {
    const A = this.arq, v = this.v; if (!A || v.readyState < 2) return; if (!v.videoWidth) { if (A.vid && A.foi && !A.so) { A.so = 1; aviso('Deste vídeo o aparelho só consegue tocar o som. Para ver a imagem, tenta em MP4.', 6000); } return; } const r = v.videoWidth / v.videoHeight / (PX / PY); if (A.r === r) return; A.r = r; if (A.at) return; this.tv.audio = null;
    if (!A.m) { try { const c = document.createElement('canvas'); c.width = c.height = 2; const g = c.getContext('2d'); g.drawImage(v, 0, 0, 2, 2); g.getImageData(0, 0, 1, 1); } catch { this.atras(A); return; } A.t = new THREE.VideoTexture(v); A.t.colorSpace = THREE.SRGBColorSpace; A.m = new THREE.MeshBasicMaterial({ map: A.t, toneMapped: false }); } this.tv.poe(A.m, r);
  }
  // o Safari pode nao avisar que chegou quadro novo de um video escondido (a TV ficaria preta): sem aviso, confere o relogio do video
  quadro(A, dt) { const t = A.v.currentTime, T = A.t; if (T.version !== A.qv && !A.qm) { A.qv = T.version; A.qe = 0; A.qt = t; return; } if (t === A.qt && A.qm) return; if (t === A.qt && T.version > 0) return; A.qe = (A.qe || 0) + dt; if (A.qe < (A.qm ? .03 : .15) || A.v.readyState < 2) return; A.qm = 1; A.qe = 0; A.qt = t; T.needsUpdate = true; }
  // o aparelho nao deixa o 3D ler a imagem: o video passa por tras, pelo buraco da TV
  atras(A) { A.at = 1; this.tv.audio = null; this.moldura(A.v); A.v.className = ''; if (A.quer) this.solta(A); }
  tiraArq(so) { const A = this.arq; if (!A) return; this.arq = null; const v = A.v; A.h?.destroy(); v.pause(); if (this.no) this.no.g.gain.value = this.no.pr.gain.value = 0; if (A.at) { v.className = 'vidtv'; $('tela').prepend(v); this.cx?.remove(); this.cx = null; } v.removeAttribute('src'); v.load(); if (A.rede) this.id = null; else { v.removeAttribute('crossorigin'); URL.revokeObjectURL(A.url); } A.t?.dispose(); A.m?.dispose(); this.tv.audio = null; this.tv.poe(null); const a = this.G.gl[this.k]; if (!so && a?.[0]) this.aplica(a); }
  // ---------- assistir de perto
  assiste(on) { const j = this.G.jog; if (on) { this.ve = 1; j.trava = true; this.enquadra(); } else if (this.ve) { this.ve = 0; j.camOver = null; j.trava = false; } document.body.classList.toggle('assistindo', !!on); this.G.remoto.t = 0; }
  // a TV ocupa o pedaco da tela que o controle deixa livre
  enquadra() {
    const [x, y, z, w, hh] = this.P, W = innerWidth, H = innerHeight, e = this.G.remoto.C === this ? this.G.remoto.el?.getBoundingClientRect() : null; let x1 = W, y1 = H; if (e?.width) { if (W > H) x1 = e.left; else y1 = e.top; } const s = Math.min(x1 / w, y1 / hh) * .95, d = lim(H / 2 / s / .42, .8, this.por ? 3 : 1.6), rx = (x1 / 2 - W / 2) / s, ry = (y1 / 2 - H / 2) / s;
    const N = this.dr ? this.nd : [0, -1]; this.G.jog.camOver = { p: new THREE.Vector3(x - N[1] * rx + N[0] * d, y + ry, z + N[0] * rx + N[1] * d), a: new THREE.Vector3(x - N[1] * rx, y + ry, z + N[0] * rx), fov: 2 * Math.atan(H / 2 / s / d) * 180 / Math.PI };
  }
  painel() { fecha(); this.G.remoto.abre(this); }
  passo(dt, cam) {
    const G = this.G, j = G.jog, [x, y, z, w, hh] = this.P, fv = this.fator; this.tv.vol = fv; if (this.mx && (G.eu.rag.on || G.briga.quente)) this.mexe(0); if (this.ve && (G.eu.rag.on || j.K.KeyW || j.K.KeyS || j.K.KeyA || j.K.KeyD || Math.hypot(...j.stick) > .3 || !this.ligada)) this.assiste(false);
    const toca = !!(this.fr || this.arq) && !this.pausada && (!this.por || G.noPorao(j.x, j.z)); if (toca !== this.abafa) { this.abafa = toca; G.som.abafa(toca, this.k); } if (!this.ligada) return; this.tC += dt;
    const d = Math.hypot(j.x - x, j.z - z), par = G.som.parede(x, z), vm = G.racha?.on ? 0 : lim(G.som.vm ?? .6, 0, 1) * 1.5, A = this.arq, pa = this.noPar ? 1 : 0; let v = this.dr ? .9 : (this.ve ? 1 : 3 / (3 + Math.max(0, d - 3) * 1.15)) * (1 - .75 * par);
    /* paredao ligado: o som da TV sai la fora tambem, forte perto das caixas */ if (pa) { const [px, , pz] = G.L.paredao, e = Math.hypot(j.x - px, j.z - pz); v = Math.max(v, 4.6 / (4.6 + 1.3 * Math.max(0, e - 4.6)) * (1 - .8 * G.som.parede(px, pz))); } v = Math.round(lim(v * vm * fv, 0, 1) * 100);
    if (A?.t) this.quadro(A, dt); if (A) { const N = A.sem ? null : this.no || this.saida(); if (N) { N.g.gain.value = (1 - .5 * par) * vm * fv; N.pr.gain.value = pa * vm * fv * 1.25; N.lp.frequency.value = par ? 2400 - 1800 * par : 18000; } else { A.v.volume = v / 100; if (!A.mudo && this.tC > .3) A.v.muted = v < 2; } if (A.rede && this.tC > 1.5) { this.tC = 0; this.acerta(); } return; } if (!this.fr || this.mx) return;
    const C = canal(this.id), t0 = G.gl[this.k]?.[1]; if (C.cego) { const q = this.sono ? v < 22 : v < 14; this.tQ = q === !!this.sono ? 0 : (this.tQ || 0) + dt; if (this.tQ > 1.2) this.dorme(q); return; } if (C.mudo) { const q = this.cal ? v < 22 : v < 14; if (q !== !!this.cal || this.tC > 2.5) this.cmd((this.cal = q ? 1 : 0) ? 'cala' : 'som'); }
    if (Math.abs(v - this.vol) > 1 && this.tC > .15 || this.tC > 2.5) { this.tC = 0; this.vol = v; this.cmd('vol', v); if (!C.mudo) this.cmd('som'); if (t0 > 0 && this.est !== undefined && this.est !== 1 && this.est !== 3 && this.est !== 0) this.cmd('toca'); if (t0 > 0 && !this.vivo && this.est === 1 && this.tV > 0 && Math.abs(this.tV - this.pos(t0)) > 4 && (!this.dur || this.pos(t0) < this.dur - 1)) this.cmd('vai', this.pos(t0)); if (!this.ouviu) C.abre?.((o) => this.fala(o)); }
  }
  // a TV esta saindo pelo paredao da rua?
  get noPar() { return !this.por && !!this.G.gl.pa?.[0] && !!(this.fr || this.arq || this.tv.fut) && !this.pausada; }
  // batida para os cones pularem: do som de verdade quando da para ouvir, senao um pulso no tempo do video (igual para todos)
  pulso() { const N = this.no, A = this.arq; if (A && !A.sem && N) { N.an.getByteFrequencyData(N.dt); const b = Math.max(N.dt[1], N.dt[2]) / 255; this.md = (this.md ?? b) + (b - (this.md ?? b)) * .06; return lim((b - this.md * .85) * 4, 0, 1); } const t = this.G.gl[this.k]?.[1] || 0; return Math.exp(-((((Date.now() - Math.abs(t)) / 500) % 1 + 1) % 1) * 5.5) * .8; }
  // depois da camera pronta: encaixa o player na TV
  encaixa(cam) {
    if (!this.cx) return; if (this.mx) { const W = innerWidth, H = innerHeight - 60, q = Math.min(W / 16, H / 9); this.camE.style.cssText = 'position:absolute;inset:0'; this.obj.style.cssText = `position:absolute;left:${(W - q * 16) / 2}px;top:${60 + (H - q * 9) / 2}px;width:${q * 16}px;height:${q * 9}px`; return; } const [x, y, z, w] = this.P, W = innerWidth, H = innerHeight, f = cam.projectionMatrix.elements[5] * H / 2, e = cam.matrixWorldInverse.elements, vis = -(e[2] * x + e[6] * y + e[10] * z + e[14]) > .2 && this.G.noPorao(cam.position.x, cam.position.z) === !!this.por; if (vis !== this.vis) { this.vis = vis; this.cx.style.visibility = vis ? 'visible' : 'hidden'; } if (!vis) return;
    const s = w / PX; this.camE.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-style:preserve-3d;transform:perspective(${f}px) translateZ(${f}px) matrix3d(${[e[0], -e[1], e[2], e[3], e[4], -e[5], e[6], e[7], e[8], -e[9], e[10], e[11], e[12], -e[13], e[14], e[15]].map(n6)}) translate(${W / 2}px,${H / 2}px)`;
    // a TV do bar olha para -z; o telao do drive-in, para onde estiver virado
    const N = this.dr ? this.nd : [0, -1];
    this.obj.style.cssText = `position:absolute;left:0;top:0;width:${PX}px;height:${PY}px;transform:translate(-50%,-50%) matrix3d(${[N[1] * s, 0, -N[0] * s, 0, 0, -s, 0, 0, N[0] * s, 0, N[1] * s, 0, x + N[0] * .004, y, z + N[1] * .004, 1].map(n6)})`;
  }
}
