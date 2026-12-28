// Cartas: 0..51. valor = c%13 (0=A,1=2..12=K); naipe = c/13|0 na ordem do truco: ouros, espadas, copas, paus
export const val = (c) => c % 13, naipe = (c) => (c / 13) | 0;
export const VN = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], NN = ['♦', '♠', '♥', '♣'];
export const nome = (c) => VN[val(c)] + NN[naipe(c)];
export function embaralha(a, rnd = Math.random) { for (let i = a.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const baralho = (n = 1) => Array.from({ length: 52 * n }, (_, i) => i % 52);
export const isBot = (s) => typeof s === 'string' && s[0] === '#';
// quem joga sozinho nesta vez: robo sentado, ou gente que demorou demais (S.aus)
export const robo = (S, i) => isBot(S.seats[i]) || !!S.aus?.includes(i); export const nivel = (S) => (S.niv === 0 || S.niv === 2 ? S.niv : 1);
// contexto do anfitriao da mesa: {S, now, rnd, ev(tipo, ...dados)}. "ev" vira fila curta p/ todos tocarem som/animacao
export function evento(S, ...e) { S.en = (S.en || 0) + 1; (S.ev ||= []).push([S.en, ...e]); if (S.ev.length > 7) S.ev.shift(); }
export const limpa = (S) => { S.g = null; };
