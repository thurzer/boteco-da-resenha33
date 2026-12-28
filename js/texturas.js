// Texturas: baixa o webp pequeno e, numa thread separada, comprime no formato da placa de video (BC7 cor, BC5 relevo, BC4 aspereza).
// Ocupa ~1/5 da memoria sem mudar o que se ve. Aparelho sem esses formatos (celular) recebe a imagem em tamanho menor.
import * as THREE from 'three';

THREE.ShaderChunk.roughnessmap_fragment = THREE.ShaderChunk.roughnessmap_fragment.replace('texelRoughness.g', 'texelRoughness.r'); // mapa cinza: BC4 so tem o canal r
// luz que nao chega (longe ou pelas costas) nao precisa da conta do brilho: da zero de qualquer jeito
{ const k = 'vec3 irradiance = dotNL * directLight.color;', c = THREE.ShaderChunk.lights_physical_pars_fragment; if (c.includes(k)) THREE.ShaderChunk.lights_physical_pars_fragment = c.replace(k, k + '\n#if !defined( USE_CLEARCOAT ) && !defined( USE_SHEEN )\nif ( irradiance == vec3( 0.0 ) ) return;\n#endif'); }

// ---------- roda dentro da thread ----------
function oficina() {
  const W4 = [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64], LIN = new Float32Array(256), GAM = new Uint8Array(4097);
  for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }
  for (let i = 0; i < 4097; i++) { const c = i / 4096; GAM[i] = Math.round(255 * (c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055)); }
  // reduz pela metade: cor em luz linear, relevo renormalizado, transparente com peso
  function metade(s, w, h, tipo, alfa) {
    const a = Math.max(1, w >> 1), b = Math.max(1, h >> 1), o = new Uint8ClampedArray(a * b * 4), dx = w > 1 ? 4 : 0, dy = h > 1 ? w * 4 : 0;
    for (let y = 0, k = 0; y < b; y++) for (let x = 0; x < a; x++, k += 4) {
      const p = (y * 2 * w + x * 2) * 4 * (h > 1 ? 1 : 0) + (h > 1 ? 0 : x * 8), q = p + dx, r = p + dy, t = r + dx;
      if (tipo === 'n') { let X = s[p] + s[q] + s[r] + s[t] - 510, Y = s[p + 1] + s[q + 1] + s[r + 1] + s[t + 1] - 510, Z = s[p + 2] + s[q + 2] + s[r + 2] + s[t + 2] - 510; const l = 127.5 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1); o[k] = X * l + 127.5; o[k + 1] = Y * l + 127.5; o[k + 2] = Z * l + 127.5; o[k + 3] = 255; }
      else if (tipo === 'c') {
        if (alfa) { const A = s[p + 3], B = s[q + 3], C = s[r + 3], D = s[t + 3], S = A + B + C + D, m = 4096 / (S || 1); for (let i = 0; i < 3; i++) o[k + i] = S ? GAM[(LIN[s[p + i]] * A + LIN[s[q + i]] * B + LIN[s[r + i]] * C + LIN[s[t + i]] * D) * m + .5 | 0] : 0; o[k + 3] = S / 4; }
        else { for (let i = 0; i < 3; i++) o[k + i] = GAM[(LIN[s[p + i]] + LIN[s[q + i]] + LIN[s[r + i]] + LIN[s[t + i]]) * 1024 + .5 | 0]; o[k + 3] = 255; }
      } else { for (let i = 0; i < 3; i++) o[k + i] = (s[p + i] + s[q + i] + s[r + i] + s[t + i] + 2) >> 2; o[k + 3] = 255; }
    }
    return [o, a, b];
  }
  // pinta a cor dos pixels transparentes com a dos vizinhos, pra nao nascer borda preta no cabelo
  function preenche(N) { for (let l = N.length - 2; l >= 0; l--) { const [s, w, h] = N[l], [c, a, b] = N[l + 1]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = (y * w + x) * 4; if (s[p + 3] > 8) continue; const q = (Math.min(b - 1, y >> 1) * a + Math.min(a - 1, x >> 1)) * 4; s[p] = c[q]; s[p + 1] = c[q + 1]; s[p + 2] = c[q + 2]; } } }
  const R = new Float32Array(16), G = new Float32Array(16), B = new Float32Array(16), A = new Float32Array(16), I = new Uint8Array(16), E0 = new Int32Array(4), E1 = new Int32Array(4), e = new Float64Array(4), f = new Float64Array(4), T16 = new Float32Array(16).map((_, i) => W4[i] / 64);
  // BC7 modo 6: uma reta de cor por bloco, 16 tons nela
  function bc7(s, w, h, alfa, fino) {
    const bw = Math.max(1, w + 3 >> 2), bh = Math.max(1, h + 3 >> 2), o = new Uint8Array(bw * bh * 16), O = new Uint32Array(o.buffer); let k = 0;
    for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++, k += 16) {
      let mr = 0, mg = 0, mb = 0, ma = 0, n = 0;
      for (let y = 0; y < 4; y++) { const yy = Math.min(h - 1, by * 4 + y) * w; for (let x = 0; x < 4; x++, n++) { const p = (yy + Math.min(w - 1, bx * 4 + x)) * 4; mr += R[n] = s[p]; mg += G[n] = s[p + 1]; mb += B[n] = s[p + 2]; ma += A[n] = alfa ? s[p + 3] : 255; } }
      mr /= 16; mg /= 16; mb /= 16; ma /= 16; let rr = 0, rg = 0, rb = 0, gg = 0, gb = 0, bb = 0, ra = 0, ga = 0, ba = 0, aa = 0;
      for (let i = 0; i < 16; i++) { const r = R[i] - mr, g = G[i] - mg, b = B[i] - mb; rr += r * r; rg += r * g; rb += r * b; gg += g * g; gb += g * b; bb += b * b; if (alfa) { const a = A[i] - ma; ra += r * a; ga += g * a; ba += b * a; aa += a * a; } }
      let vr, vg, vb, va; const M = Math.max(rr, gg, bb, aa); if (M === aa && alfa) { vr = ra; vg = ga; vb = ba; va = aa; } else if (M === rr) { vr = rr; vg = rg; vb = rb; va = ra; } else if (M === gg) { vr = rg; vg = gg; vb = gb; va = ga; } else { vr = rb; vg = gb; vb = bb; va = ba; }
      for (let i = 0; i < 4; i++) { const a = rr * vr + rg * vg + rb * vb + ra * va, b = rg * vr + gg * vg + gb * vb + ga * va, c = rb * vr + gb * vg + bb * vb + ba * va, d = ra * vr + ga * vg + ba * vb + aa * va, m = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)) || 1; vr = a / m; vg = b / m; vb = c / m; va = d / m; }
      const L = Math.sqrt(vr * vr + vg * vg + vb * vb + va * va); if (L > 1e-6) { vr /= L; vg /= L; vb /= L; va /= L; } else vr = vg = vb = va = 0;
      let lo = 1e9, hi = -1e9; for (let i = 0; i < 16; i++) { const t = (R[i] - mr) * vr + (G[i] - mg) * vg + (B[i] - mb) * vb + (A[i] - ma) * va; if (t < lo) lo = t; if (t > hi) hi = t; }
      e[0] = mr + vr * lo; e[1] = mg + vg * lo; e[2] = mb + vb * lo; e[3] = ma + va * lo; f[0] = mr + vr * hi; f[1] = mg + vg * hi; f[2] = mb + vb * hi; f[3] = ma + va * hi; let p0 = 1, p1 = 1;
      for (let passe = 0; ; passe++) {
        if (alfa) { p0 = e[3] >= 128 ? 1 : 0; p1 = f[3] >= 128 ? 1 : 0; } else if (fino) { p0 = par(e); p1 = par(f); }
        for (let c = 0; c < 4; c++) { E0[c] = qt(e[c], p0); E1[c] = qt(f[c], p1); }
        const dr = E1[0] - E0[0], dg = E1[1] - E0[1], db = E1[2] - E0[2], da = E1[3] - E0[3], D = dr * dr + dg * dg + db * db + da * da, iv = D ? 15 / D : 0;
        for (let i = 0; i < 16; i++) { const t = ((R[i] - E0[0]) * dr + (G[i] - E0[1]) * dg + (B[i] - E0[2]) * db + (A[i] - E0[3]) * da) * iv + .5; I[i] = t <= 0 ? 0 : t >= 15 ? 15 : t; }
        if (passe || !D) break;
        // minimos quadrados: ajusta as pontas aos tons escolhidos
        let a = 0, b = 0, d = 0, xr = 0, xg = 0, xb = 0, xa = 0, yr = 0, yg = 0, yb = 0, ya = 0; for (let i = 0; i < 16; i++) { const t = T16[I[i]], u = 1 - t; a += u * u; b += u * t; d += t * t; xr += u * R[i]; xg += u * G[i]; xb += u * B[i]; xa += u * A[i]; yr += t * R[i]; yg += t * G[i]; yb += t * B[i]; ya += t * A[i]; }
        const Q = a * d - b * b; if (Q < 1e-6) break; const q = 1 / Q; e[0] = (d * xr - b * yr) * q; e[1] = (d * xg - b * yg) * q; e[2] = (d * xb - b * yb) * q; e[3] = (d * xa - b * ya) * q; f[0] = (a * yr - b * xr) * q; f[1] = (a * yg - b * xg) * q; f[2] = (a * yb - b * xb) * q; f[3] = (a * ya - b * xa) * q;
      }
      let P = E0, S = E1; if (I[0] > 7) { P = E1; S = E0; const t = p0; p0 = p1; p1 = t; for (let i = 0; i < 16; i++) I[i] = 15 - I[i]; }
      const a0 = P[0] >> 1, a1 = S[0] >> 1, b0 = P[1] >> 1, b1 = S[1] >> 1, c0 = P[2] >> 1, c1 = S[2] >> 1, d0 = P[3] >> 1, d1 = S[3] >> 1, j = k >> 2;
      O[j] = 64 | a0 << 7 | a1 << 14 | b0 << 21 | b1 << 28; O[j + 1] = b1 >> 4 | c0 << 3 | c1 << 10 | d0 << 17 | d1 << 24 | p0 << 31; O[j + 2] = p1 | I[0] << 1 | I[1] << 4 | I[2] << 8 | I[3] << 12 | I[4] << 16 | I[5] << 20 | I[6] << 24 | I[7] << 28; O[j + 3] = I[8] | I[9] << 4 | I[10] << 8 | I[11] << 12 | I[12] << 16 | I[13] << 20 | I[14] << 24 | I[15] << 28;
    }
    return o;
  }
  const qt = (v, p) => { const q = Math.round((v - p) / 2); return (q < 0 ? 0 : q > 127 ? 127 : q) * 2 + p; };
  const par = (e) => { let a = 0, b = 0; for (let c = 0; c < 3; c++) { const v = e[c] < 0 ? 0 : e[c] > 255 ? 255 : e[c]; a += (v - qt(v, 0)) ** 2; b += (v - qt(v, 1)) ** 2; } return b < a ? 1 : 0; };
  // BC4: um canal, 8 tons por bloco (BC5 = dois desses)
  function bc4(s, w, h, c, o, off, passo) {
    const bw = Math.max(1, w + 3 >> 2), bh = Math.max(1, h + 3 >> 2); let k = off;
    for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++, k += passo) {
      let lo = 255, hi = 0, n = 0; for (let y = 0; y < 4; y++) { const yy = Math.min(h - 1, by * 4 + y) * w; for (let x = 0; x < 4; x++) { const v = R[n++] = s[(yy + Math.min(w - 1, bx * 4 + x)) * 4 + c]; if (v < lo) lo = v; if (v > hi) hi = v; } }
      o[k] = hi; o[k + 1] = lo; if (hi === lo) continue; const iv = 7 / (hi - lo); let acc = 0, nb = 0, z = k + 2;
      for (let i = 0; i < 16; i++) { const t = (hi - R[i]) * iv + .5 | 0; acc |= (t === 0 ? 0 : t === 7 ? 1 : t + 1) << nb; nb += 3; if (nb >= 8) { o[z++] = acc & 255; acc >>= 8; nb -= 8; } }
    }
  }
  const comprime = (s, w, h, tipo, alfa, fino) => { if (tipo === 'c') return bc7(s, w, h, alfa, fino); const n = Math.max(1, w + 3 >> 2) * Math.max(1, h + 3 >> 2); if (tipo === 'r') { const o = new Uint8Array(n * 8); bc4(s, w, h, 0, o, 0, 8); return o; } const o = new Uint8Array(n * 16); bc4(s, w, h, 0, o, 0, 16); bc4(s, w, h, 1, o, 8, 16); return o; };
  const guarda = new Map(); // resolucao cheia esperando a vez
  self.onmessage = async ({ data: { id, blob, tipo, vira, mips, menor, cedo, resto } }) => {
    if (resto) { const m = guarda.get(id)(); guarda.delete(id); self.postMessage({ id, topo: m }, [m.data.buffer]); return; }
    try {
      const b = await createImageBitmap(blob, { imageOrientation: vira ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); let w = b.width, h = b.height;
      if (menor) { const f = Math.min(1, menor / Math.max(w, h)); const m = f < 1 ? await createImageBitmap(b, { resizeWidth: Math.round(w * f), resizeHeight: Math.round(h * f), resizeQuality: 'high', premultiplyAlpha: 'none' }) : b; if (m !== b) b.close(); self.postMessage({ id, bm: m }, [m]); return; }
      const g = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); b.close(); const s = g.getImageData(0, 0, w, h).data; let alfa = false;
      if (tipo === 'c' && mips) for (let i = 3; i < s.length; i += 64) if (s[i] < 250) { alfa = true; break; }
      const N = [[s, w, h]]; if (mips) while (w > 1 || h > 1) { const m = metade(N.at(-1)[0], w, h, tipo, alfa); N.push(m); w = m[1]; h = m[2]; }
      if (alfa) preenche(N); const q = ([d, a, c]) => ({ data: comprime(d, a, c, tipo, alfa, !mips), width: a, height: c }), M = N.slice(cedo).map(q);
      if (cedo) guarda.set(id, () => q(N[0])); self.postMessage({ id, M, cedo }, cedo ? [] : M.map((m) => m.data.buffer));
    } catch (e) { self.postMessage({ id, erro: String(e) }); }
  };
}

// ---------- lado do jogo ----------
const TL = new THREE.TextureLoader(), FMT = { c: THREE.RGBA_BPTC_Format, n: THREE.RED_GREEN_RGTC2_Format, r: THREE.RED_RGTC1_Format };
let modo = 0, menor = 1024, url = null, seq = 0; const obra = [], fila = [], espera = new Map(); // modo: 0 imagem comum, 1 comprime, 2 so diminui
export const memoria = { mb: 0, n: 0, ms: 0 };
export function iniciaTex(renderer, celular) {
  R = renderer; const x = renderer.extensions, ok = typeof Worker === 'function' && typeof OffscreenCanvas === 'function' && typeof createImageBitmap === 'function';
  modo = !ok ? 0 : x.has('EXT_texture_compression_bptc') && x.has('EXT_texture_compression_rgtc') ? 1 : 2; menor = celular ? 512 : 1024; if (!modo) return;
  try { url = URL.createObjectURL(new Blob([`(${oficina})()`], { type: 'text/javascript' })); const n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1)); for (let i = 0; i < n; i++) { const w = new Worker(url); w.onmessage = (e) => chega(w, e.data); w.onerror = () => desiste(w); obra.push({ w, t: null }); } } catch { modo = 0; }
}
export const modoTex = () => modo;
// manda pra placa uma por quadro, antes de aparecer: virar a camera nao engasga
const sobe = []; let R = null; export function passoTex() { const t = sobe.shift(); if (t) try { R.initTexture(t); } catch { /* sobe sozinha quando aparecer */ } return sobe.length; }
function anda() {
  fila.sort((a, b) => a.pri - b.pri || a.id - b.id);
  for (const o of obra) {
    if (o.t) continue; const i = fila.findIndex((t) => !t.meia || t.meia === o); if (i < 0) continue; const t = o.t = fila.splice(i, 1)[0]; espera.set(t.id, t); t.t0 = performance.now();
    o.w.postMessage(t.meia ? { id: t.id, resto: 1 } : { id: t.id, blob: t.blob, tipo: t.tipo, vira: t.vira, mips: t.mips, cedo: modo === 1 && t.mips ? 1 : 0, menor: modo === 2 ? t.mips ? menor : menor * 2 : 0 });
  }
}
function chega(w, d) { const o = obra.find((q) => q.w === w), t = espera.get(d.id); if (o) o.t = null; espera.delete(d.id); if (t) { if (d.erro) comum(t); else { if (d.cedo) { t.meia = o; t.M = d.M; t.pri += 50; fila.push(t); } poe(t, d); } } anda(); }
function desiste(w) { const i = obra.findIndex((q) => q.w === w); if (i < 0) return; const [o] = obra.splice(i, 1); w.terminate(); for (const t of [o.t, ...fila.filter((t) => t.meia === o)]) if (t) { espera.delete(t.id); const j = fila.indexOf(t); if (j >= 0) fila.splice(j, 1); if (!t.meia) comum(t); } if (!obra.length) for (const t of fila.splice(0)) comum(t); else anda(); }
function poe(k, d) {
  const { t, fim, t0 } = k; if (d.topo) { if (!t.mipmaps.length) return; t.dispose(); d.M = [d.topo, ...k.M]; k.M = k.blob = null; for (const m of d.M.slice(1)) memoria.mb -= m.data.byteLength / 1048576; } // chegou a resolucao cheia
  if (d.bm) { t.image = d.bm; t.flipY = false; memoria.mb += d.bm.width * d.bm.height * 4 * (t.generateMipmaps ? 1.33 : 1) / 1048576; } else { t.mipmaps = d.M; t.image = { width: d.M[0].width, height: d.M[0].height }; for (const m of d.M) memoria.mb += m.data.byteLength / 1048576; }
  memoria.ms += performance.now() - t0; t.pronta = true; t.needsUpdate = true; if (d.topo || (d.M && d.M.length === 1)) t.onUpdate = () => { t.mipmaps = []; t.onUpdate = null; }; if (!sobe.includes(t)) sobe.push(t); if (!d.topo) { memoria.n++; fim?.(t); }
}
// plano b: imagem comum no mesmo objeto de textura
function comum({ t, blob, vira, fim }) { const u = URL.createObjectURL(blob), m = new Image(); m.onload = () => { URL.revokeObjectURL(u); t.isCompressedTexture = false; t.format = THREE.RGBAFormat; t.mipmaps = []; t.flipY = !!vira; t.generateMipmaps = t.minFilter !== THREE.LinearFilter; t.image = m; t.pronta = true; t.needsUpdate = true; fim?.(t); }; m.onerror = () => fim?.(t); m.src = u; }
// a aspereza dos personagens vem toda num arquivo so
let pac = null; const NOP = /^assets\/av\/(.+_r)\.webp$/, pacote = (k) => (pac ||= fetch('assets/av/aspereza.json').then((r) => { if (!r.ok) throw 0; return r.json(); }).catch((e) => { pac = null; throw e; })).then((P) => { if (!P[k]) throw 0; return new Blob([Uint8Array.from(atob(P[k]), (c) => c.charCodeAt(0))], { type: 'image/webp' }); });
const baixa = (end) => { const m = NOP.exec(end); return m ? pacote(m[1]) : fetch(end).then((r) => { if (!r.ok) throw 0; return r.blob(); }); };
// tipo: c cor, n relevo, r aspereza. pri menor = primeiro. mips false = mapa de luz
export function tex(end, { srgb = false, repeat = true, flipY = false, aniso = 8, fim, pri = 5, mips = true } = {}) {
  const tipo = /_n\.webp$/.test(end) ? 'n' : /_r\.webp$/.test(end) ? 'r' : 'c', simples = !modo || (modo === 1 && !mips && !COMPRIME_LUZ); let t;
  if (simples && NOP.test(end)) { t = new THREE.Texture(); baixa(end).then((blob) => comum({ t, blob, vira: flipY, fim })).catch(() => fim?.(t)); }
  else if (simples) { t = TL.load(end, (x) => { t.pronta = true; memoria.mb += x.image.width * x.image.height * 4 * (mips ? 1.33 : 1) / 1048576; fim?.(t); }, undefined, () => fim?.(t)); t.flipY = flipY; }
  else { t = modo === 1 ? new THREE.CompressedTexture([], 4, 4, FMT[tipo]) : new THREE.Texture(); t.flipY = false; if (modo === 2) t.generateMipmaps = mips; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; const k = { id: ++seq, t, tipo, vira: flipY, mips, fim, pri }; baixa(end).then((b) => { k.blob = b; if (!obra.length) return comum(k); fila.push(k); anda(); }).catch(() => fim?.(t)); }
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (!mips) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t;
}
// tira da placa uma textura que ninguem usa mais; false = ainda esta chegando, tente depois
export function soltaTex(t) { if (!t.pronta || t.mipmaps?.length || [...espera.values(), ...fila].some((k) => k.t === t)) return false; const i = sobe.indexOf(t); if (i >= 0) return false; const w = t.image?.width || 0, h = t.image?.height || 0; memoria.mb -= t.isCompressedTexture ? w * h * (t.format === THREE.RED_RGTC1_Format ? .5 : 1) * 1.33 / 1048576 : w * h * 5.32 / 1048576; t.dispose(); t.image?.close?.(); return true; }
const COMPRIME_LUZ = true;
