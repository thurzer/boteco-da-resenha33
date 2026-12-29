// Boteco da Resenha para Windows: abre o jogo guardado no computador e troca so os arquivos que mudaram quando sai versao nova.
const { app, BrowserWindow, ipcMain, shell, net, dialog, session, Menu } = require('electron');
const fs = require('fs'), path = require('path'), http = require('http');
const { Acervo, fonteWeb, fonteZip, limpaUrl } = require('./acervo.js');
const PADRAO = require('./config.json'), PORTAS = [38417, 38419, 38423, 38431];
if (!app.requestSingleInstanceLock()) app.quit();
app.commandLine.appendSwitch('force_high_performance_gpu'); app.commandLine.appendSwitch('disable-component-update'); app.commandLine.appendSwitch('ignore-gpu-blocklist'); app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required'); app.commandLine.appendSwitch('disable-features', 'WinRetrieveSuggestionsOnlyOnDemand');
Menu.setApplicationMenu(null);
let A, W = null, porta = 0, origem = '', ocupado = false, conf = {};
const arqConf = () => path.join(app.getPath('userData'), 'config.json');
const leConf = () => { try { conf = JSON.parse(fs.readFileSync(arqConf(), 'utf8')) || {}; } catch { conf = {}; } };
const poeConf = (o) => { conf = { ...conf, ...o }; fs.writeFileSync(arqConf(), JSON.stringify(conf)); };
const url = () => conf.url ?? PADRAO.url ?? '';
const TIPO = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', wasm: 'application/wasm', txt: 'text/plain; charset=utf-8' };
// o jogo roda de um endereco so deste computador (o YouTube e as salas precisam de um endereco http de verdade)
function serve() {
  return new Promise((ok, nao) => {
    const s = http.createServer((q, r) => {
      if (q.headers.host !== `127.0.0.1:${porta}` || (q.method !== 'GET' && q.method !== 'HEAD')) { r.writeHead(403); return r.end(); }
      let p; try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1) || 'index.html'; } catch { r.writeHead(400); return r.end(); }
      const f = A.acha(p); if (!f) { r.writeHead(404); return r.end(); }
      fs.stat(f.onde, (e, st) => {
        if (e) { r.writeHead(404); return r.end(); } const H = { 'Content-Type': TIPO[p.split('.').pop().toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache', ETag: `"${f.sha}"`, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' };
        if (q.headers['if-none-match'] === H.ETag) { r.writeHead(304, H); return r.end(); } H['Content-Length'] = st.size; r.writeHead(200, H); if (q.method === 'HEAD') return r.end();
        const c = fs.createReadStream(f.onde); c.on('error', () => r.destroy()); c.pipe(r);
      });
    });
    let i = 0; const tenta = () => { porta = PORTAS[i++] ?? 0; s.listen(porta, '127.0.0.1'); };
    s.on('error', (e) => { if (e.code === 'EADDRINUSE' && i <= PORTAS.length) tenta(); else nao(e); }); s.on('listening', () => { porta = s.address().port; origem = `http://127.0.0.1:${porta}`; ok(); }); tenta();
  });
}
const manda = (e) => { if (W && !W.isDestroyed()) W.webContents.send('estado', e); };
const estado = () => ({ versao: A.versao, data: A.data, nota: A.nota, url: url(), app: app.getVersion(), leve: A.de.v === '0', cheia: conf.cheia !== false });
const FALA = { ENDERECO: 'Esse endereço não parece certo. Ele precisa começar com https://', LISTA: 'Não achei a lista de versões nesse endereço.', SHA: 'Um arquivo chegou estragado. Nada foi trocado, tente de novo.', ZIP: 'Esse arquivo não é uma atualização do Boteco.', VAZIO: 'Esse arquivo não tem o jogo dentro.' };
async function atualiza(fonte, quieto) {
  if (ocupado) return { ok: false, msg: 'Já estou atualizando.' }; ocupado = true;
  try {
    manda({ fase: 'olhando' }); const n = await A.olha(fonte); if (!n.falta.length && n.igual) { manda({ fase: 'pronto', ...estado() }); return { ok: true, nova: false }; }
    let feito = 0; const tot = n.falta.reduce((a, f) => a + f.tam, 0); await A.baixa(fonte, n, (b) => { feito += b; manda({ fase: 'baixando', feito, tot, versao: n.lista.v, nota: n.lista.nota || '' }); });
    A.troca(n); manda({ fase: 'pronto', nova: true, ...estado() }); return { ok: true, nova: true, tot };
  } catch (e) { const msg = FALA[e.message] || 'Não deu para falar com o servidor de atualizações. Dá para jogar assim mesmo.'; manda({ fase: 'pronto', falha: quieto && !FALA[e.message] ? 'Sem internet ou servidor fora do ar. Jogando com a versão que está aqui.' : msg, ...estado() }); return { ok: false, msg }; } finally { ocupado = false; }
}
const pega = (u, op) => net.fetch(u, { cache: 'no-store', credentials: 'omit', ...op });
const daWeb = () => fonteWeb(url(), pega);
const deLa = (e) => W && e.sender === W.webContents && e.senderFrame?.url.startsWith('file:');
function janela() {
  W = new BrowserWindow({ width: 1180, height: 700, minWidth: 800, minHeight: 480, backgroundColor: '#120b08', show: false, autoHideMenuBar: true, title: 'Boteco da Resenha', icon: path.join(__dirname, 'icone.png'), webPreferences: { preload: path.join(__dirname, 'ponte.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false } });
  const abre = () => W.loadFile(path.join(__dirname, 'entrada.html')); abre(); W.once('ready-to-show', () => W.show()); W.on('page-title-updated', (e) => e.preventDefault());
  W.webContents.setWindowOpenHandler(({ url: u }) => { if (/^https?:/.test(u)) shell.openExternal(u); return { action: 'deny' }; });
  W.webContents.on('will-navigate', (e, u) => { if (!u.startsWith(origem + '/')) { e.preventDefault(); if (/^https?:/.test(u)) shell.openExternal(u); } });
  W.webContents.on('before-input-event', (e, k) => { if (k.type !== 'keyDown') return; if (k.key === 'F11' || (k.key === 'Enter' && k.alt)) { W.setFullScreen(!W.isFullScreen()); poeConf({ cheia: W.isFullScreen() }); e.preventDefault(); } else if (k.key === 'F10' && !W.webContents.getURL().startsWith('file:')) { W.setFullScreen(false); abre(); e.preventDefault(); } else if (k.key === 'F12' && k.control) W.webContents.toggleDevTools(); });
  W.webContents.on('render-process-gone', () => { W.setFullScreen(false); abre(); }); W.on('closed', () => { W = null; });
}
ipcMain.handle('estado', (e) => deLa(e) ? estado() : null);
ipcMain.handle('procura', (e, quieto) => { if (!deLa(e)) return null; if (!url()) { manda({ fase: 'pronto', semUrl: true, ...estado() }); return { ok: false, semUrl: true }; } return atualiza(daWeb(), !!quieto); });
ipcMain.handle('endereco', (e, u) => { if (!deLa(e)) return null; if (!String(u).trim()) { poeConf({ url: '' }); return { ok: true, url: '' }; } const l = limpaUrl(u); if (!l) return { ok: false, msg: FALA.ENDERECO }; poeConf({ url: l }); return { ok: true, url: l }; });
ipcMain.handle('arquivo', async (e) => { if (!deLa(e)) return null; const r = await dialog.showOpenDialog(W, { title: 'Escolha o arquivo da atualização', filters: [{ name: 'Atualização do Boteco (.zip)', extensions: ['zip'] }], properties: ['openFile'] }); if (r.canceled) return { ok: false }; try { return await atualiza(fonteZip(r.filePaths[0])); } catch { const msg = FALA.ZIP; manda({ fase: 'pronto', falha: msg, ...estado() }); return { ok: false, msg }; } });
ipcMain.handle('original', (e) => { if (!deLa(e) || ocupado) return null; A.original(); manda({ fase: 'pronto', volta: true, ...estado() }); return { ok: true }; });
ipcMain.handle('cheia', (e, v) => { if (deLa(e)) poeConf({ cheia: !!v }); });
ipcMain.handle('joga', (e) => { if (!deLa(e) || ocupado) return; W.setFullScreen(conf.cheia !== false); W.loadURL(origem + '/index.html'); });
app.on('second-instance', () => { if (W) { if (W.isMinimized()) W.restore(); W.focus(); } });
app.on('window-all-closed', () => app.quit());
app.whenReady().then(async () => {
  leConf(); A = new Acervo(process.env.BOTECO_JOGO || path.join(process.resourcesPath, 'jogo'), path.join(app.getPath('userData'), 'jogo')); await serve();
  const pode = new Set(['media', 'pointerLock', 'fullscreen', 'clipboard-sanitized-write', 'clipboard-read', 'keyboardLock']), S = session.defaultSession, nosso = (u) => String(u || '').startsWith(origem);
  S.setPermissionRequestHandler((w, p, ok, d) => ok(pode.has(p) && (nosso(d.requestingUrl) || p === 'fullscreen'))); S.setPermissionCheckHandler((w, p, o) => pode.has(p) && (nosso(o) || p === 'fullscreen'));
  S.setSpellCheckerEnabled(false); try { S.setSpellCheckerLanguages([]); } catch { /* no mac nao tem */ } janela(); app.emit('boteco-pronto', { A, W, origem });
}).catch((e) => { dialog.showErrorBox('Boteco da Resenha', 'Não consegui abrir o jogo.\n' + e.message); app.quit(); });
