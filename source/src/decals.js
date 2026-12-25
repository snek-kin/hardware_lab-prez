/* Общий лист надписей: гравировка, маркировка микросхем, шильдики. Рисуется один раз при запуске. */
import { CanvasTexture, LinearMipmapLinearFilter, SRGBColorSpace } from 'three';
export class Sheet {
  constructor(w = 4096, h = 2048) { this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.g = this.c.getContext('2d'); this.x = 2; this.y = 2; this.rows = []; this.map = new Map(); }
  /* место под рисунок w x h мм с плотностью k пикселей на мм */
  add(key, w, h, k, draw) { if (this.map.has(key)) return this.map.get(key); const W = Math.ceil(w * k), H = Math.ceil(h * k), C = this.c; let s = this.rows.find(q => q.h >= H && q.h < H * 1.5 + 8 && q.x + W + 4 <= C.width); if (!s) { if (this.y + H > C.height) s = this.rows.find(q => q.h >= H && q.x + W + 4 <= C.width); else { this.rows.push(s = { x: 2, y: this.y, h: H }); this.y += H + 6; } } if (!s) throw new Error('Лист надписей переполнен: ' + key); this.x = s.x; const Y = s.y; s.x += W + 6; const g = this.g; g.save(); g.translate(this.x, Y); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.scale(k, k); g.textBaseline = 'middle'; g.textAlign = 'center'; draw(g, w, h); g.restore();
    const R = { u0: this.x / C.width, u1: (this.x + W) / C.width, v0: 1 - (Y + H) / C.height, v1: 1 - Y / C.height, w, h }; this.map.set(key, R); return R; }
  /* строка текста высотой size мм */
  text(str, size, o = {}) { const { font = 'Lab Plate Head', color = '#fff', k = 14, sp = 0, weight = '' } = o, key = [str, size, font, color, k].join('|'); if (this.map.has(key)) return this.map.get(key); const g = this.g; g.save(); g.font = `${weight} ${size}px "${font}"`; g.letterSpacing = sp + 'px'; const w = g.measureText(str).width + size * .3; g.restore(); return this.add(key, w, size * 1.3, k, (q, W, H) => { q.font = `${weight} ${size}px "${font}"`; q.letterSpacing = sp + 'px'; q.fillStyle = color; q.fillText(str, W / 2, H / 2 + size * .04); }); }
  texture(r) { const t = new CanvasTexture(this.c); t.colorSpace = SRGBColorSpace; t.anisotropy = r ? Math.min(8, r.capabilities.getMaxAnisotropy()) : 4; t.minFilter = LinearMipmapLinearFilter; return this.t = t; }
}
export const fontsReady = () => Promise.all(['Lab Plate Title', 'Lab Plate Head', 'Lab Text Regular', 'Lab Text SemiBold'].map(f => document.fonts.load(`20px "${f}"`, 'АБВabc123')));
/* мелочь для маркировки */
export const matrixCode = (g, x, y, s, n, seed) => { let q = seed; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { q = (q * 1103515245 + 12345) & 0x7fffffff; if (i === n - 1 || j === 0 || ((i === 0 || j === n - 1) ? (i + j) % 2 === 0 : (q >> 16) & 1)) g.fillRect(x + j * s, y + i * s, s * 1.02, s * 1.02); } };
