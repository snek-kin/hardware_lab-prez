/* Стенд: предмет на столе лаборатории */
import * as THREE from 'three';
import { Builder } from './build.js';
import { glowMat, hallMat, tableMat, U } from './material.js';
import { ctx, Part } from './kit.js';
import { LIST } from './parts-list.js';
import { board, LAY } from './models/board.js';
import * as C from './models/cards.js';
import * as L from './models/lab.js';
const basis = (o, X, Y, Z) => { const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...X), new THREE.Vector3(...Y), new THREE.Vector3(...Z)); o.quaternion.setFromRotationMatrix(m); return o; };
export function system(o = {}) { const g = new THREE.Group(), P = g.p = {}, put = (k, part, x, y, z) => { part.position.set(x, y, z); P[k] = part; g.add(part); return part; }; const [sx, sz] = LAY.socket; put('board', board({ cpuIn: true }), 0, 0, 0); put('cpu', new Part('cpu', LIST.cpu), sx, 1.4, sz);
  LAY.dimm.forEach((x, i) => { if (i % 2) basis(put('ram' + i, new Part('ram', LIST.ram), x, 18.4, LAY.dimmZ), [0, 0, -1], [1, 0, 0], [0, -1, 0]); }); put('ssd', new Part('ssd', LIST.ssd), -21, 3.4, LAY.m2[0]); put('wifi', new Part('wifi', LIST.wifi), LAY.wifi[0], 3.4, LAY.wifi[1]);
  if (o.gpu !== false) { const q = new THREE.Group(); for (const k of ['gpuPlate', 'gpuPcb', 'gpuSink', 'gpuShroud']) q.add(P[k] = new Part(k, LIST[k])); P.fans = C.FANS.map(x => { const f = new Part('gpuFan', LIST.gpuFan); f.position.set(x, 36, 0); q.add(f); return f; }); P.gpuSink.lamp.x = .75; basis(q, [1, 0, 0], [0, 0, 1], [0, -1, 0]); q.position.set(9.5, 62, 19.6); P.gpu = q; g.add(q); }
  if (o.cooler !== false) { const q = new THREE.Group(); q.add(P.tower = new Part('coolerTower', LIST.coolerTower)); const f = new THREE.Group(); f.add(new Part('fanFrame', LIST.fanFrame), P.blades = new Part('fanBlades', LIST.fanBlades)); f.rotation.z = -Math.PI / 2; f.position.set(37.5, 96, 0); q.add(f); q.position.set(sx, 5.6, sz); P.cooler = q; g.add(q); } return g; }
export function labRoom(E) { const root = new THREE.Group(); root.scale.setScalar(.01); E.scene.add(root); const add = (n, o, p) => { const q = new Part(n, LIST[n], o); if (p) q.position.set(...p); root.add(q); return q; };
  const tm = tableMat(); for (let i = 0; i < 9; i++) { add('table', { mat: tm }, [i * 1830, 0, 0]); add('rails', {}, [i * 1830, 0, 0]); } const h = add('hall', { mat: hallMat(), shadow: false }); h.body.receiveShadow = false;
  const gl = (f, k) => { const b = new Builder(); f(b, ctx.S); const m = new THREE.Mesh(b.build(), glowMat(k)); return m; }; root.add(gl(L.hallGlow, 1.6)); const gy = add('gantry', {}, [0, 0, 0]); gy.add(gl(L.gantryLamp, 5)); root.gantry = gy; return root; }
