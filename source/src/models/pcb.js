/* Рисунок печатных плат: медь, шелкография, площадки. Одна текстура на все небольшие платы. */
import * as THREE from 'three';
import { rng, TAU } from '../build.js';
import { patch } from '../material.js';
let WHITE; export const white = () => WHITE || (WHITE = (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; })());
export const maskTexture = (c, r) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy()); t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
/* рельеф дорожек читается по бликам; ao - запечённая карта теней платы, если есть */
export const pcbMat = (map, ao, parts) => patch(new THREE.MeshStandardMaterial(), { key: ao ? 'pcbA' : 'pcb', parts, vert: 'varying vec2 vUvx; attribute vec2 uv;'.replace(' attribute vec2 uv;', ''), vmain: 'vUvx = uv;', uniforms: { uMask: { value: map }, ...(ao ? { uAO: { value: ao } } : {}), uPx: { value: new THREE.Vector2(1 / map.image.width, 1 / map.image.height) } }, frag: 'uniform sampler2D uMask; ' + (ao ? 'uniform sampler2D uAO; ' : '') + 'uniform vec2 uPx; varying vec2 vUvx; vec4 mk;',
  color: /* glsl */`mk = texture2D( uMask, vUvx ); float cuT = mk.r; diffuseColor.rgb = mix( vec3( .0052, .0066, .0080 ), vec3( .0330, .0415, .0480 ), cuT * cuT * 1.6 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .46, .50, .53 ), mk.g ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .80, .52, .22 ), mk.b );`,
  rough: 'float roughnessFactor = mix( .44 - .20 * cuT, .62, mk.g ); roughnessFactor = mix( roughnessFactor, .32, mk.b ); roughnessFactor += ( texture2D( uNoise, vO.xz * .0035 ).b - .5 ) * .10;', metal: 'float metalnessFactor = mk.b;',
  detail: '{ float hx = texture2D( uMask, vUvx + vec2( uPx.x, 0. ) ).r - texture2D( uMask, vUvx - vec2( uPx.x, 0. ) ).r, hz = texture2D( uMask, vUvx + vec2( 0., uPx.y ) ).r - texture2D( uMask, vUvx - vec2( 0., uPx.y ) ).r; vec2 gn = texture2D( uNoise, vO.xz * .03 ).rg - .5; normal = normalize( normal + nrmO( vec3( -hx * .55 + gn.x * .05, 0., hz * .55 + gn.y * .05 ) ) ); }',
  ao: ao ? 'texture2D( uAO, vUvx ).r' : 'vCol.a' });

const cu = v => `rgb(${v},0,0)`;
/* перо для разводки: координаты в миллиметрах */
export class Pen { constructor(g, seed) { this.g = g; this.r = rng(seed); g.lineCap = g.lineJoin = 'round'; g.textBaseline = 'middle'; }
  path(p) { const g = this.g; g.beginPath(); p.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); }
  poly(p, v) { this.g.fillStyle = cu(v); this.path(p); this.g.closePath(); this.g.fill(); }
  off(p, d) { return p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], u = i ? [q[0] - a[0], q[1] - a[1]] : [b[0] - q[0], b[1] - q[1]], w = i < p.length - 1 ? [b[0] - q[0], b[1] - q[1]] : u, lu = Math.hypot(...u) || 1, lw = Math.hypot(...w) || 1, m = [-u[1] / lu - w[1] / lw, u[0] / lu + w[0] / lw], l = m[0] * m[0] + m[1] * m[1] || 1; return [q[0] + m[0] * 2 * d / l, q[1] + m[1] * 2 * d / l]; }); }
  via(x, z, s = .32) { const g = this.g; g.fillStyle = cu(150); g.beginPath(); g.arc(x, z, s, 0, TAU); g.fill(); g.fillStyle = cu(12); g.beginPath(); g.arc(x, z, s * .45, 0, TAU); g.fill(); }
  /* пучок параллельных дорожек */
  bus(p, n, pitch = .46, w = .2, o = {}) { const g = this.g; g.strokeStyle = cu(26); g.lineWidth = n * pitch + .35; this.path(p); g.stroke(); g.strokeStyle = cu(o.v || 168); g.lineWidth = w; for (let i = 0; i < n; i++) { const q = this.off(p, (i - (n - 1) / 2) * pitch); this.path(q); g.stroke(); if (o.via !== false) { this.via(...q[0], o.vs); this.via(...q.at(-1), o.vs); } } }
  /* выравнивание длины: змейка */
  snake(x0, x1, z, amp, pitch, w = .17) { const g = this.g; g.strokeStyle = cu(172); g.lineWidth = w; g.beginPath(); g.moveTo(x0, z); let x = x0 + .6; while (x < x1 - .6) { g.lineTo(x, z); g.lineTo(x, z + amp); g.lineTo(x + pitch, z + amp); g.lineTo(x + pitch, z); x += pitch * 2; } g.lineTo(x1, z); g.stroke(); }
  hops(n, X, Z, W, D, len = 9) { const g = this.g, r = this.r; for (let i = 0; i < n; i++) { const x = X + r() * W, z = Z + r() * D, l = 1 + r() * len, a = Math.floor(r() * 8) * Math.PI / 4, b = a + (r() < .5 ? 1 : -1) * Math.PI / 4, x1 = x + Math.cos(a) * l, z1 = z + Math.sin(a) * l, x2 = x1 + Math.cos(b) * l * .6, z2 = z1 + Math.sin(b) * l * .6; if (x2 < X || x2 > X + W || z2 < Z || z2 > Z + D) continue; g.strokeStyle = cu(30); g.lineWidth = .62; this.path([[x, z], [x1, z1], [x2, z2]]); g.stroke(); g.strokeStyle = cu(158); g.lineWidth = .2; g.stroke(); this.via(x, z); this.via(x2, z2); } }
  vias(n, X, Z, W, D) { for (let i = 0; i < n; i++) this.via(X + this.r() * W, Z + this.r() * D, .22 + this.r() * .1); }
  pad(x, z, w, d, v = 235) { const g = this.g; g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgb(0,0,${v})`; g.fillRect(x - w / 2, z - d / 2, w, d); g.globalCompositeOperation = 'source-over'; }
  ink(v = 225) { this.g.fillStyle = this.g.strokeStyle = `rgb(0,${v},0)`; this.g.lineWidth = .2; }
  text(t, x, z, s, o = {}) { const g = this.g; g.save(); g.translate(x, z); g.rotate(o.a || 0); g.textAlign = o.al || 'left'; g.font = `${s}px "${o.f || 'Lab Plate Head'}"`; g.fillText(t, 0, 0); g.restore(); }
  rect(x, z, w, d) { this.g.strokeRect(x - w / 2, z - d / 2, w, d); }
}
/* лист небольших плат: память, накопитель, Wi-Fi, видеокарта */
export class MaskSheet { constructor(w = 2048, h = 2560) { this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.y = 0; this.map = {}; }
  add(key, w, d, k, seed, draw) { const W = Math.round(w * k), H = Math.round(d * k), g = this.c.getContext('2d'); if (W > this.c.width || this.y + H > this.c.height) throw new Error('Лист плат переполнен: ' + key); g.save(); g.beginPath(); g.rect(0, this.y, W, H); g.clip(); g.fillStyle = cu(60); g.fillRect(0, this.y, W, H); g.translate(W / 2, this.y + H / 2); g.scale(k, k); draw(new Pen(g, seed)); g.restore(); this.map[key] = { u0: 0, u1: W / this.c.width, v0: 1 - (this.y + H) / this.c.height, v1: 1 - this.y / this.c.height }; this.y += H + 6; return this.map[key]; } }
