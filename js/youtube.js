// YouTube na TV: colar link, buscar, fila para todo mundo e os ultimos vistos.
import { h, bt, painel, fecha, aviso, salva } from './ui.js'; import { lerLink } from './cine.js';
const ID = /^[\w-]{11}$/, CHAVE = () => document.querySelector('meta[name="chave-youtube"]')?.content.trim() || ''; // chave gratuita do Google: com ela a busca aparece dentro do jogo
export const vistos = () => { const v = salva.le('ytv', []); return Array.isArray(v) ? v.filter((x) => Array.isArray(x) && ID.test(x[0])).slice(0, 8) : []; };
export function viu(id, t) { if (!ID.test(id)) return; salva.poe('ytv', [[id, String(t || '').slice(0, 90)], ...vistos().filter((x) => x[0] !== id)].slice(0, 8)); }
const nomes = {}; // titulos que ja apareceram aqui
const limpa = (t) => { const d = new DOMParser().parseFromString(String(t || ''), 'text/html'); return (d.body.textContent || '').slice(0, 90); };
async function busca(q) {
  const u = new URL('https://www.googleapis.com/youtube/v3/search'); for (const [k, v] of Object.entries({ part: 'snippet', type: 'video', videoEmbeddable: 'true', maxResults: '12', regionCode: 'BR', relevanceLanguage: 'pt', q, key: CHAVE() })) u.searchParams.set(k, v);
  const r = await fetch(u); if (!r.ok) throw new Error(r.status === 403 ? 'A busca de hoje acabou ou a chave não vale para este site.' : 'A busca não respondeu. Tenta de novo.'); const d = await r.json(); return (d.items || []).filter((x) => ID.test(x.id?.videoId)).map((x) => [x.id.videoId, limpa(x.snippet?.title), limpa(x.snippet?.channelTitle)]);
}
export function abreYT(C) {
  const G = C.G, cx = h('div', { cls: 'ytl' }), i = h('input', { type: 'text', placeholder: CHAVE() ? 'Busque ou cole um link' : 'Cole um link ou escreva o que quer ver', 'aria-label': 'Link ou busca no YouTube', enterkeyhint: 'go', autocomplete: 'off' });
  const toca = (id, t) => { if (t) nomes[id] = t; C.poe(id); fecha(); }, poeFila = (id, t) => { if (t) nomes[id] = t; if (!C.ligada || C.arq || C.tv.fut) { toca(id, t); return; } if (C.enfila(id)) { aviso('Entrou na fila'); mostra(); } };
  const linha = ([id, t, sub], tira) => h('div', { cls: 'yti' }, h('button', { type: 'button', cls: 'ytb', on: { click: () => toca(id, t) } }, h('img', { src: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`, alt: '', loading: 'lazy' }), h('span', {}, t || nomes[id] || 'Vídeo do YouTube', sub ? h('small', { txt: sub }) : null)), tira ? bt('Tirar', tira, 'li') : bt('Fila', () => poeFila(id, t), 'li'));
  const grupo = (t, L) => (L.length ? [h('h3', { txt: t }), ...L] : []), mostra = (res) => cx.replaceChildren(...grupo('Resultados', (res || []).map((x) => linha(x))), ...grupo('Na fila, para todo mundo', C.fila().map((id, n) => linha([id, nomes[id]], () => { C.tiraFila(n, id); mostra(res); }))), ...(res ? [] : grupo('Últimos que você viu', vistos().map((x) => linha(x)))));
  const vai = async () => {
    const t = i.value.trim(); if (!t) return; if (lerLink(t) && (/[./]/.test(t) || /[\d_-]|[a-z][A-Z]/.test(t))) { if (C.poe(t)) fecha(); return; } if (/^https?:|\.com\b|youtu\.be/i.test(t)) { C.poe(t); return; }
    if (!CHAVE()) { cx.replaceChildren(h('p', { txt: 'Abra a busca, toque em Compartilhar no vídeo que quiser, copie o link e cole aqui em cima.' }), h('div', { cls: 'lin' }, h('a', { cls: 'bt am', href: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(t), target: '_blank', rel: 'noopener', txt: 'Buscar no YouTube' }))); return; }
    cx.replaceChildren(h('p', { txt: 'Buscando...' })); try { const R = await busca(t); if (cx.isConnected) { if (R.length) mostra(R); else cx.replaceChildren(h('p', { txt: 'Não achei nada com esse nome.' })); } } catch (e) { if (cx.isConnected) cx.replaceChildren(h('p', { txt: e.message || 'A busca não respondeu. Tenta de novo.' })); }
  };
  i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); vai(); } if (e.key === 'Escape') fecha(); }); const P = painel('YouTube ' + (C.por ? 'no telão' : 'na TV'), h('div', { cls: 'colar' }, i, bt(CHAVE() ? 'Ir' : 'Tocar', vai, 'am')), cx); mostra(); if (!G.jog.toque) setTimeout(() => i.focus(), 60); return P;
}
