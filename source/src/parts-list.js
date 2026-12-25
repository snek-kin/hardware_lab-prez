/* Перечень всех деталей: одно имя - одна сетка и одно запечённое затенение */
import { cpu, layers } from './models/cpu.js';
import * as C from './models/cards.js';
import * as K from './models/cooler.js';
import { solid } from './models/board.js';
import * as L from './models/lab.js';
import * as Q from './models/pc.js';
export const LIST = { laptopBase: Q.laptopBase, laptopLid: Q.laptopLid, tower: Q.tower, cables: Q.cables, osFrame: Q.osFrame, driver: Q.driver, benchRail: Q.benchRail, module: Q.module, emitter: Q.emitter, guard: Q.guard, table: L.table, rails: L.rails, gantry: L.gantry, head: L.head, post120: L.post(120, { fork: true }), post200: L.post(200, { fork: true }), display: L.display, hall: L.hall, boardE: (b, S) => solid(b, S, {}), board: (b, S) => solid(b, S, { cpuIn: true }), cpu, cpuSub: layers.sub, cpuDie: layers.die, cpuTim: layers.tim, cpuLid: layers.lid, ...C.gpu, ram: C.ram, ramPcb: C.ramPcb, ramShell: C.ramShell, ssd: C.ssd, wifi: C.wifi, coolerTower: K.coolerTower, fanFrame: K.fanFrame, fanBlades: K.fanBlades };
export const PARTS16 = new Set(['board', 'boardE']);
