// Guarda dos arquivos do jogo. O que veio no executavel nunca e alterado; o que e novo fica em blocos com o nome da propria impressao digital (sha256).
// Uma versao so passa a valer quando todos os arquivos dela chegaram e conferem: cair a luz no meio nao quebra nada.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex'), LISTA = 'versao.json';
const bom = (p) => typeof p === 'string' && p.length < 200 && /^[\w][\w .\-/()+@]*$/.test(p) && !p.split('/').some((x) => !x || x === '.' || x === '..');
function confere(l) {
  if (!l || typeof l !== 'object' || typeof l.arquivos !== 'object' || !l.arquivos) throw new Error('LISTA'); const k = Object.keys(l.arquivos); if (!k.length || k.length > 5000 || !l.arquivos['index.html']) throw new Error('LISTA');
  let tot = 0; for (const p of k) { const a = l.arquivos[p]; if (!bom(p) || !Array.isArray(a) || !/^[0-9a-f]{64}$/.test(a[0]) || !(a[1] >= 0 && a[1] < 2e8)) throw new Error('LISTA'); tot += a[1]; } if (tot > 2e9) throw new Error('LISTA');
  return { v: String(l.v || '?').slice(0, 24), data: String(l.data || '').slice(0, 24), nota: String(l.nota || '').slice(0, 600), arquivos: l.arquivos };
}
class Acervo {
  constructor(base, casa) {
    this.base = base; this.casa = casa; this.blocos = path.join(casa, 'blocos'); fs.mkdirSync(this.blocos, { recursive: true });
    this.de = confere(JSON.parse(fs.readFileSync(path.join(base, LISTA), 'utf8'))); this.donos = new Map(); for (const [p, [s]] of Object.entries(this.de.arquivos)) if (!this.donos.has(s)) this.donos.set(s, p); this.l = this.de;
    // executavel mais novo que a atualizacao guardada: vale o do executavel
    try { const g = confere(JSON.parse(fs.readFileSync(path.join(casa, LISTA), 'utf8'))); if (g.data >= this.de.data && Object.values(g.arquivos).every(([s, t]) => this.tem(s, t))) this.l = g; } catch { /* sem atualizacao guardada */ }
  }
  get versao() { return this.l.v; } get data() { return this.l.data; } get nota() { return this.l.nota; }
  bloco(s) { return path.join(this.blocos, s); }
  tem(s, t) { if (this.donos.has(s)) return true; try { return fs.statSync(this.bloco(s)).size === t; } catch { return false; } }
  acha(p) { const a = Object.hasOwn(this.l.arquivos, p) && this.l.arquivos[p]; if (!a) return null; const d = this.donos.get(a[0]); return { sha: a[0], onde: d ? path.join(this.base, d) : this.bloco(a[0]) }; }
  async olha(fonte) {
    const lista = confere(await fonte.lista()), v = new Set(), falta = []; for (const [p, [s, t]] of Object.entries(lista.arquivos)) if (!v.has(s) && !this.tem(s, t)) { v.add(s); falta.push({ p, sha: s, tam: t }); }
    return { lista, falta, igual: JSON.stringify(Object.entries(lista.arquivos).map(([p, a]) => p + a[0]).sort()) === JSON.stringify(Object.entries(this.l.arquivos).map(([p, a]) => p + a[0]).sort()) };
  }
  async baixa(fonte, n, anda = () => {}) {
    const fila = n.falta.slice(), um = async () => { for (let f; (f = fila.shift());) { let b, er; for (let i = 0; i < 3; i++) { try { b = await fonte.arquivo(f.p, f.sha); if (b.length !== f.tam || sha(b) !== f.sha) throw new Error('SHA'); er = null; break; } catch (e) { er = e; await new Promise((r) => setTimeout(r, 400 * (i + 1))); } } if (er) { fila.length = 0; throw er; } const t = this.bloco(f.sha) + '.parte'; await fs.promises.writeFile(t, b); await fs.promises.rename(t, this.bloco(f.sha)); anda(f.tam); } };
    const R = await Promise.allSettled(Array.from({ length: Math.min(6, fila.length) }, um)), e = R.find((r) => r.status === 'rejected'); if (e) throw e.reason;
  }
  troca(n) { const a = path.join(this.casa, LISTA); fs.writeFileSync(a + '.parte', JSON.stringify(n.lista)); fs.renameSync(a + '.parte', a); this.l = n.lista; this.varre(); }
  varre() { const usa = new Set(Object.values(this.l.arquivos).map((a) => a[0])); for (const f of fs.readdirSync(this.blocos)) if (!usa.has(f)) try { fs.unlinkSync(path.join(this.blocos, f)); } catch { /* em uso: sai na proxima */ } }
  original() { try { fs.unlinkSync(path.join(this.casa, LISTA)); } catch { /* ja era */ } this.l = this.de; this.varre(); }
}
function limpaUrl(u) { try { u = String(u).trim(); if (!/^[a-z]+:\/\//i.test(u)) u = 'https://' + u; const q = new URL(u); if (q.protocol !== 'https:' && !(q.protocol === 'http:' && q.hostname === '127.0.0.1')) return ''; q.hash = q.search = ''; q.username = q.password = ''; q.pathname = q.pathname.replace(/(index\.html|versao\.json)$/, '').replace(/\/*$/, '/'); return q.href; } catch { return ''; } }
function fonteWeb(base, pega) {
  const u = limpaUrl(base); const vai = async (p, seg) => { if (!u) throw new Error('ENDERECO'); const c = new AbortController(), t = setTimeout(() => c.abort(), seg * 1000); try { const r = await pega(u + p, { signal: c.signal }); if (!r.ok) throw new Error(p.startsWith(LISTA) && r.status === 404 ? 'LISTA' : 'HTTP' + r.status); return Buffer.from(await r.arrayBuffer()); } finally { clearTimeout(t); } };
  return { lista: async () => { const b = await vai(LISTA + '?t=' + Date.now(), 12); try { return JSON.parse(b.toString('utf8')); } catch { throw new Error('LISTA'); } }, arquivo: (p, s) => vai(p.split('/').map(encodeURIComponent).join('/') + '?v=' + s.slice(0, 12), 180) };
}
function fonteZip(arq) {
  const { unzipSync } = require('./fflate.js'); let Z; try { if (fs.statSync(arq).size > 6e8) throw 0; let tot = 0; Z = unzipSync(fs.readFileSync(arq), { filter: (f) => (tot += f.originalSize) < 2e9 && !f.name.endsWith('/') }); } catch { throw new Error('ZIP'); }
  const raiz = Object.keys(Z).filter((k) => /(^|\/)index\.html$/.test(k)).sort((a, b) => a.length - b.length)[0]; if (!raiz) throw new Error('VAZIO'); const pre = raiz.slice(0, -10), F = {}; for (const k in Z) if (k.startsWith(pre) && bom(k.slice(pre.length))) F[k.slice(pre.length)] = Buffer.from(Z[k]);
  return { lista: async () => { if (F[LISTA]) try { return JSON.parse(F[LISTA].toString('utf8')); } catch { throw new Error('ZIP'); } const a = {}; for (const p in F) a[p] = [sha(F[p]), F[p].length]; return { v: 'arquivo', data: new Date().toISOString(), arquivos: a }; }, arquivo: async (p) => { if (!F[p]) throw new Error('SHA'); return F[p]; } };
}
module.exports = { Acervo, fonteWeb, fonteZip, limpaUrl, confere, sha };
