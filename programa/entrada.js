const $ = (i) => document.getElementById(i), mb = (b) => (b / 1048576).toFixed(b < 1e7 ? 1 : 0).replace('.', ',') + ' MB'; let ocup = false, vazio = false;
const fala = (t, b) => { $('st').replaceChildren(...(b ? [Object.assign(document.createElement('b'), { textContent: b }), ' '] : []), t); };
function mostra(e) {
  if (e.versao && e.fase === 'pronto') vazio = e.versao === '0'; // instalador leve: o jogo vem do site na primeira vez
  if (e.fase === 'olhando') { ocup = true; fala('Procurando atualização…'); }
  else if (e.fase === 'baixando') { ocup = true; $('barra').style.visibility = 'visible'; $('barra').firstElementChild.style.width = (e.tot ? e.feito / e.tot * 100 : 0) + '%'; fala(`${mb(e.feito)} de ${mb(e.tot)}`, vazio ? 'Baixando o jogo, só nesta primeira vez.' : `Baixando a versão ${e.versao}.`); }
  else if (e.fase === 'pronto') { ocup = false; $('barra').style.visibility = 'hidden'; $('barra').firstElementChild.style.width = 0; $('v').textContent = vazio ? 'Falta baixar o jogo' : 'Versão ' + e.versao; $('proc').textContent = vazio ? 'Tentar de novo' : 'Procurar atualização'; $('orig').hidden = vazio || e.leve; $('ch').checked = e.cheia; if (document.activeElement !== $('u')) $('u').value = e.url || ''; if (vazio) fala(e.falha ? 'Ligue a internet e toque em Tentar de novo. São uns 85 MB, só nesta vez.' : 'São uns 85 MB, só nesta primeira vez.', 'Falta baixar o jogo.'); else if (e.falha) fala(e.falha); else if (e.nova) fala(e.nota || 'O jogo está na versão nova.', 'Atualizado!'); else if (e.volta) fala('De volta à versão que veio instalada.'); else if (e.semUrl) fala('Pronto para jogar. Para receber as novidades sozinho, coloque o endereço em Ajustes.'); else fala('Você está com a versão mais nova.'); }
  $('joga').disabled = ocup || vazio; $('proc').disabled = $('zip').disabled = $('orig').disabled = $('salva').disabled = ocup;
}
casa.aoMudar(mostra); $('joga').onclick = () => casa.joga(); $('proc').onclick = () => casa.procura();
$('aj').onclick = () => { $('av').textContent = ''; $('d').showModal(); }; $('fecha').onclick = () => $('d').close();
$('salva').onclick = async () => { const r = await casa.endereco($('u').value); if (!r.ok) { $('av').textContent = r.msg; return; } $('u').value = r.url; if (!r.url) { $('d').close(); casa.procura(); return; } const q = await casa.procura(); if (q.ok) $('d').close(); else $('av').textContent = q.msg; };
$('u').onkeydown = (e) => { if (e.key === 'Enter') $('salva').click(); };
$('zip').onclick = async () => { const r = await casa.arquivo(); if (r?.ok) $('d').close(); else if (r?.msg) $('av').textContent = r.msg; }; $('orig').onclick = async () => { await casa.original(); $('d').close(); }; $('ch').onchange = () => casa.cheia($('ch').checked);
casa.estado().then((e) => { mostra({ fase: 'pronto', ...e }); casa.procura(true); });
