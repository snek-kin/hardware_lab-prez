/* Стенд для просмотра отдельных моделей */
import * as THREE from 'three';
import { Builder, P } from './build.js';
import { bodyMat } from './material.js';
import { Engine } from './engine.js';
import { fontsReady, Sheet } from './decals.js';
import { ctx, Part } from './kit.js';
import { MaskSheet, maskTexture } from './models/pcb.js';
import { cpu } from './models/cpu.js';
import { board } from './models/board.js';
import * as C from './models/cards.js';
import * as K from './models/cooler.js';
import * as BK from './bake.js';
import { labRoom, system } from './dev-lab.js';
import { U } from './material.js';
import { LIST } from './parts-list.js';
window.LISTN = LIST;
window.bakeAll = async (names) => { ctx.ao = {}; ctx.geo = {}; const out = {}; for (const k of names || Object.keys(LIST)) { const p = new Part(k, LIST[k], { parts: 16 }), big = p.geo.boundingSphere.radius; out[k] = BK.bakePart(E.r, p.geo, { dirs: 320, res: big > 60 ? 4096 : 2048, eps: big > 60 ? .3 : .12, bias: big > 60 ? .15 : .05, lift: { gpuSink: .42, coolerTower: .3, fanFrame: .12, gpuShroud: .1 }[k] || 0 }); } return out; };
window.bakeBoard = () => { ctx.ao = {}; ctx.geo = {}; const o = {}; for (const k of ['board', 'boardE']) { const p = new Part(k, LIST[k], { parts: 16 }); o[k] = BK.bakePlane(E.r, [p.geo], { w: 244, d: 305, k: 4, y: .02, dirs: 420, res: 4096, eps: .05, bias: .12 }); } return o; };
window.dev = async (name, o = {}) => { await fontsReady(); const c = document.querySelector('canvas'), E = window.E = new Engine(c, { w: innerWidth, h: innerHeight, dpr: 1, keep: true, samples: 0 }); ctx.r = E.r; ctx.S = new Sheet(); const M = new MaskSheet(); C.paintCards(M); C.useMask(M); ctx.mask = maskTexture(M.c, E.r); if (window.AO && !o.noao) { ctx.ao = { ...AO.v }; for (const k of ['board', 'boardE']) { const im = new Image(); im.src = AO.p[k]; await im.decode(); const t = new THREE.Texture(im); t.anisotropy = 8; t.needsUpdate = true; (ctx.planes ||= {})[k] = t; } }
  const g = window.root = new THREE.Group(); g.scale.setScalar(.01); E.scene.add(g); const t0 = performance.now(), gap = o.gap || 0;
  const make = { cpu: () => new Part('cpu', cpu), board: () => board(o), ram: () => new Part('ram', C.ram), ramPcb: () => new Part('ramPcb', C.ramPcb), ssd: () => new Part('ssd', C.ssd), wifi: () => new Part('wifi', C.wifi),
    gpu: () => { const q = new THREE.Group(); for (const [k, y] of [['gpuPlate', -2], ['gpuPcb', -1], ['gpuSink', 0], ['gpuFan', 1], ['gpuShroud', 2]]) { if (k === 'gpuFan') for (const x of C.FANS) { const f = new Part(k, C.gpu[k]); f.position.set(x, 36 + y * gap, 0); q.add(f); } else { const p = new Part(k, C.gpu[k]); p.position.y = y * gap; q.add(p); } } return q; },
    cooler: () => { const q = new THREE.Group(); q.add(new Part('coolerTower', K.coolerTower)); const f = new THREE.Group(); f.add(new Part('fanFrame', K.fanFrame), new Part('fanBlades', K.fanBlades)); f.rotation.z = -Math.PI / 2; f.position.set(24 + 14, 95, 0); q.add(f); return q; } };
  if (o.lab) { window.room = labRoom(E); room.gantry.position.x = o.gx ?? -260; g.position.y = (o.up ?? 12) * .01; } make.system = () => window.sys = system(o); for (const k of name.split(',')) g.add(make[k]()); if (ctx.S.t) ctx.S.t.needsUpdate = true;
  if (!o.lab) { const b = new Builder(); b.box(900, 10, 700, P.ink, { y: -10 - (o.lift ?? 8), r: 1 }); const f = new THREE.Mesh(b.build(), bodyMat()); f.receiveShadow = true; g.add(f); }
  let v = 0, tr = 0; const L = {}; E.scene.traverse(m => { if (m.isMesh) { v += m.geometry.attributes.position.count; tr += (m.geometry.index?.count || 0) / 3; L[m.parent.name] = (L[m.parent.name] || 0) + m.geometry.attributes.position.count; } }); return { v, tr, L, y: ctx.S.y, my: M.y, ms: Math.round(performance.now() - t0) }; };
window.shot = (o = {}) => { const p = E.pose, R = Math.PI / 180, az = (o.az ?? 30) * R, el = (o.el ?? 35) * R, d = o.d ?? 3; p.tx = o.x || 0; p.ty = o.y || 0; p.tz = o.z || 0; p.px = p.tx + Math.sin(az) * Math.cos(el) * d; p.py = p.ty + Math.sin(el) * d; p.pz = p.tz + Math.cos(az) * Math.cos(el) * d; p.fov = o.fov || 28; p.sx = o.sx || 0; p.sy = o.sy || 0; if (o.pool) U.uPool.value.set(...o.pool); p.a = o.a ?? .012; p.f = o.f || 0; Object.assign(E.keyState, { az: 38, el: 55, k: 2.6, r: o.r || 2.2 }, o.key); E.dof = 1; E.develop(o.n || 48); return 1; };
