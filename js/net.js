// Rede: cada jogador publica um objeto de presenca; mensagens confiaveis vao numa fila curta dentro dele.
// Transportes: sala do Claude (link do artifact), PeerJS (codigo de sala) e BroadcastChannel (abas do mesmo navegador).
const novoId = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => (b % 36).toString(36)).join('') + (Date.now() % 1296).toString(36);
const LIM = 3900;

class SalaClaude {
  static async tenta(espera = 5000) { if (!window.claude?.use) return null; const r = await Promise.race([window.claude.use('room').catch(() => null), new Promise((s) => setTimeout(() => s(null), espera))]); return r ? new SalaClaude(r) : null; }
  constructor(r) { this.r = r; this.tipo = 'claude'; }
  async abre(cb) { this.cb = cb; const r = this.r; await new Promise((ok) => { let deu = false; const fim = () => { if (!deu) { deu = true; ok(); } };
      r.onPeers(({ peers, left }) => { for (const p of peers) { if (p.kind === 'agent') continue; if (p.sameTab) { if (!this.id) { this.id = p.peer; } continue; } if (p.presence && p.presence.n) cb.presenca(p.peer, p.presence, true); } for (const p of left) cb.saiu(p.peer); if (this.id) fim(); }, () => { cb.estado('fora'); fim(); });
      r.onConnection?.((c) => cb.estado(c ? 'on' : 'off'), () => {}); setTimeout(fim, 6000); }); this.id ||= novoId(); return this.id; }
  manda(patch) { this.r.presence(patch).catch(() => {}); }
  fecha() {}
}

class Canal { // abas do mesmo navegador (testes e tela dividida)
  constructor(sala) { this.sala = sala; this.tipo = 'local'; }
  async abre(cb) { this.cb = cb; this.id = novoId(); this.meu = {}; this.vis = {}; const c = this.c = new BroadcastChannel('boteco-' + this.sala); c.onmessage = ({ data: m }) => { if (m.para && m.para !== this.id) return; if (m.t === 'oi') { c.postMessage({ t: 'p', id: this.id, p: this.meu, cheio: 1, para: m.id }); if (m.p) this.recebe(m.id, m.p, true); } else if (m.t === 'p') this.recebe(m.id, m.p, m.cheio); else if (m.t === 'tchau') { delete this.vis[m.id]; cb.saiu(m.id); } }; c.postMessage({ t: 'oi', id: this.id }); addEventListener('pagehide', () => this.fecha()); cb.estado('on'); return this.id; }
  recebe(id, p, cheio) { this.vis[id] = 1; this.cb.presenca(id, p, cheio); }
  manda(patch) { Object.assign(this.meu, patch); this.c.postMessage({ t: 'p', id: this.id, p: patch }); }
  fecha() { this.c.postMessage({ t: 'tchau', id: this.id }); this.c.close(); }
}

class Estrela { // PeerJS: quem abre a sala vira o ponto central; se cair, outro assume
  constructor(sala, opc) { this.sala = sala.toLowerCase(); this.tipo = 'peer'; this.opc = opc || {}; this.meu = {}; this.con = null; this.cl = new Map(); this.vistos = new Map(); }
  async lib() { if (!window.Peer) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/peerjs.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); return window.Peer; }
  async abre(cb) { this.cb = cb; this.id = novoId(); await this.lib(); await new Promise((ok, no) => { this.ok = ok; this.no = no; this.tent = 0; this.entra(); }); addEventListener('pagehide', () => this.fecha()); return this.id; }
  pid() { return 'boteco-resenha-' + this.sala; }
  entra() { // tenta conectar no central; se nao existe, vira o central
    if (this.fim) return; this.cb.estado('ligando'); const P = window.Peer, p = this.peer = new P(undefined, this.opc); let feito = false; const falha = (err) => { if (feito) return; feito = true; p.destroy(); if (err === 'peer-unavailable') this.assume(); else this.denovo(err); };
    p.on('error', (e) => falha(e.type)); p.on('open', () => { const c = p.connect(this.pid(), { reliable: true, serialization: 'json' }); const to = setTimeout(() => falha('demora'), 9000); c.on('open', () => { if (feito) return; clearTimeout(to); feito = true; this.con = c; this.host = false; c.send({ t: 'oi', id: this.id, p: this.meu }); this.pronto(); }); c.on('data', (m) => this.doCentral(m)); c.on('close', () => { if (this.con === c) { this.con = null; p.destroy(); if (!this.fim) { this.cb.estado('off'); const ids = [...this.vistos.keys(), this.id].sort(); const k = ids.indexOf(this.id); for (const id of this.vistos.keys()) this.cb.saiu(id); this.vistos.clear(); setTimeout(() => (k <= 1 ? this.assume() : this.entra()), 400 + k * 900); } } }); });
  }
  assume() { if (this.fim) return; const p = this.peer = new window.Peer(this.pid(), this.opc); let feito = false; p.on('error', (e) => { if (!feito) { feito = true; p.destroy(); if (e.type === 'unavailable-id') setTimeout(() => this.entra(), 700 + Math.random() * 800); else this.denovo(e.type); } }); p.on('open', () => { feito = true; this.host = true; this.pronto(); }); p.on('disconnected', () => { if (!this.fim) setTimeout(() => { try { p.reconnect(); } catch {} }, 1500); }); p.on('connection', (c) => { c.on('data', (m) => this.doCliente(c, m)); c.on('close', () => this.perdeu(c)); c.on('error', () => this.perdeu(c)); }); }
  denovo(err) { if (++this.tent > 3 && !this.jaFoi) { this.no?.(new Error(err)); this.fim = true; return; } setTimeout(() => this.entra(), 1200 * Math.min(5, this.tent)); }
  pronto() { this.tent = 0; this.jaFoi = true; this.cb.estado('on'); this.ok?.(); this.ok = null; }
  doCliente(c, m) { if (!m || typeof m.id !== 'string') return; if (m.t === 'oi') { c.pid = m.id; for (const [id, v] of this.vistos) if (id !== m.id) c.send({ t: 'p', id, p: v, cheio: 1 }); c.send({ t: 'p', id: this.id, p: this.meu, cheio: 1 }); this.cl.set(m.id, c); this.vistos.set(m.id, { ...m.p }); this.cb.presenca(m.id, m.p, true); this.espalha({ t: 'p', id: m.id, p: m.p, cheio: 1 }, c); } else if (m.t === 'p' && c.pid === m.id) { Object.assign(this.vistos.get(m.id) || {}, m.p); this.cb.presenca(m.id, m.p, false); this.espalha(m, c); } }
  perdeu(c) { const id = c.pid; if (!id || this.cl.get(id) !== c) return; this.cl.delete(id); this.vistos.delete(id); this.cb.saiu(id); this.espalha({ t: 'tchau', id }); }
  espalha(m, menos) { for (const c of this.cl.values()) if (c !== menos && c.open) c.send(m); }
  doCentral(m) { if (m.t === 'p' && m.id !== this.id) { if (m.cheio) this.vistos.set(m.id, { ...m.p }); else Object.assign(this.vistos.get(m.id) || {}, m.p); this.cb.presenca(m.id, m.p, m.cheio); } else if (m.t === 'tchau') { this.vistos.delete(m.id); this.cb.saiu(m.id); } }
  manda(patch) { Object.assign(this.meu, patch); const m = { t: 'p', id: this.id, p: patch }; if (this.host) this.espalha(m); else if (this.con?.open) this.con.send(m); }
  fecha() { this.fim = true; try { this.peer?.destroy(); } catch {} }
}

export class Rede {
  constructor() { this.id = 'eu'; this.peers = new Map(); this.meu = {}; this.sujo = {}; this.fila = []; this.seq = 1; this.ouv = {}; this.tr = null; this.st = 'solo'; this.tEnv = 0; }
  async liga(modo, sala, opc) {
    let t = null; if (modo === 'claude') t = await SalaClaude.tenta(); else if (modo === 'peer') t = new Estrela(sala, opc); else if (modo === 'local') t = new Canal(sala); if (!t) return false;
    const id = await t.abre({ presenca: (id2, p, cheio) => this.recebe(id2, p, cheio), saiu: (id2) => this.saiu(id2), estado: (s) => { this.st = s; this.aoEstado?.(s); } }); this.id = id; this.tr = t; this.sala = sala; this.sujo = { ...this.meu }; return true;
  }
  get online() { return !!this.tr; }
  // quem saiu do app continua na sala, mas nao cuida de nada ate voltar
  aqui(id) { return id === this.id || !!this.peers.get(id) && !this.peers.get(id).p.off; }
  temGente() { for (const o of this.peers.values()) if (!o.p.off) return true; return false; }
  menor() { let m = this.id; for (const [k, o] of this.peers) if (k < m && !o.p.off) m = k; return m; }
  ausente(v) { const off = v === 2 ? 2 : v ? 1 : null; this.meu.off = off; try { this.tr?.manda({ off }); } catch { /* sem rede */ } }
  on(t, f) { (this.ouv[t] ||= []).push(f); return this; }
  dispara(t, d, id) { for (const f of this.ouv[t] || []) try { f(d, id); } catch (e) { console.error(e); } }
  recebe(id, p, cheio) {
    if (id === this.id || !p || typeof p !== 'object') return; let o = this.peers.get(id); const novo = !o; if (novo) { o = { id, p: {}, seq: -1, vs: -1 }; this.peers.set(id, o); } if (cheio) o.p = { ...o.p, ...p }; else Object.assign(o.p, p); o.vis = performance.now();
    if (Array.isArray(p.q)) { const max = p.q.reduce((a, m) => Math.max(a, +m?.[0] || 0), 0); if (o.seq < 0) { o.seq = novo && p.q.length ? Math.min(max, Math.max(0, (p.qt && Date.now() - p.qt < 1500 ? p.q[0][0] - 1 : max))) : 0; } for (const m of p.q) if (Array.isArray(m) && m[0] > o.seq) { o.seq = m[0]; this.dispara(m[1], m[2], id); } }
    if (novo) this.dispara('entrou', o, id); if (p.vz && Array.isArray(p.vz)) this.dispara('voz', p.vz, id); if (p.T !== undefined) this.dispara('mesa', p.T, id); if (p.gl) this.dispara('global', p.gl, id);
  }
  saiu(id) { const o = this.peers.get(id); if (!o) return; this.peers.delete(id); this.dispara('saiu', o, id); }
  poe(patch) { Object.assign(this.meu, patch); Object.assign(this.sujo, patch); }
  manda(t, d) { this.fila.push([this.seq++, t, d, performance.now()]); this.tFila = 1; }
  passo(agora) {
    if (!this.tr) { this.fila.length = 0; return; } if (agora - this.tEnv < 62) return; this.tEnv = agora;
    if (this.tFila) { this.tFila = 0; let tam = 0; this.fila = this.fila.filter((m) => agora - m[3] < 2600); const q = []; for (let i = this.fila.length - 1; i >= 0; i--) { const m = this.fila[i].slice(0, 3); tam += JSON.stringify(m).length; if (tam > 1500 && q.length) break; q.unshift(m); } this.poe({ q, qt: Date.now() }); }
    const k = Object.keys(this.sujo); if (!k.length) return; if (this.tr.tipo === 'claude' && new Blob([JSON.stringify(this.meu)]).size > LIM) { this.poe({ vz: [], q: (this.meu.q || []).slice(-3) }); }
    this.tr.manda(this.sujo); this.sujo = {};
  }
}
export const codigo = () => { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; return Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => A[b % A.length]).join(''); };
