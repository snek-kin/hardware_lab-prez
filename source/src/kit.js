/* Сборка готовой детали: тело, надписи и рисунок платы одним узлом с общей подсветкой */
import * as THREE from 'three';
import { Builder } from './build.js';
import { bodyMat, decalMat } from './material.js';
import { pcbMat, white } from './models/pcb.js';
export const ctx = { S: null, r: null, mask: null, ao: {}, geo: {} };
export const unpack = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return u; };
/* сюда попадает запечённое затенение: по байту на вершину */
export const applyAO = (geo, name) => { const a = ctx.ao[name]; if (!a) return; const u = typeof a === 'string' ? (ctx.ao[name] = unpack(a)) : a; let i = 0; for (const g of [geo, geo.userData.decal, geo.userData.trace]) { if (!g) continue; const c = g.attributes.aColor, n = c.count; if (i + n > u.length) return console.warn('Затенение не совпало с сеткой: ' + name); for (let k = 0; k < n; k++) c.array[k * 4 + 3] = u[i + k]; i += n; } if (i !== u.length) console.warn('Затенение не совпало с сеткой: ' + name + ' ' + i + '/' + u.length); };
export class Part extends THREE.Group {
  constructor(name, fn, o = {}) { super(); this.name = name; let g = ctx.geo[name]; if (!g) { const b = new Builder(); fn(b, ctx.S); g = ctx.geo[name] = b.build(); applyAO(g, name); } const n = o.parts || 1; this.geo = g; this.mats = []; const add = (geo, m, l) => { const q = new THREE.Mesh(geo, m); q.castShadow = !l; q.receiveShadow = true; if (l) q.layers.set(1); this.mats.push(m); this.add(q); return q; };
    this.body = add(g, o.mat || bodyMat(n, o), 0); if (o.shadow === false) this.body.castShadow = false; if (g.userData.trace) { this.tr = add(g.userData.trace, pcbMat(ctx.mask, null, n), 0); this.tr.castShadow = false; } if (g.userData.decal) this.dec = add(g.userData.decal, decalMat(ctx.S.t || ctx.S.texture(ctx.r), n), 1); }
  /* свет узла: x яркость, y бирюза, z синий, w янтарь */
  light(v, id = 0) { for (const m of this.mats) Object.assign(m.userData.parts[id], v); return this; }
  get lamp() { return this._lamp ||= new Proxy({}, { get: (_, k) => this.mats[0].userData.parts[0][k], set: (_, k, v) => { for (const m of this.mats) for (const p of m.userData.parts) p[k] = v; return true; } }); }
}
