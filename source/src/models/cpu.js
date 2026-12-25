/* Процессор в корпусе LGA1700: подложка 45 x 37,5 мм, кристалл, припой, крышка */
import { mat, P, rrect } from '../build.js';
import { smd } from './parts.js';
import { matrixCode } from '../decals.js';
const SUB = mat('#1f3b33', .4), DIE = mat('#5d6f86', .14, .8), TIM = mat('#b7bcc0', .42, 1), LID = mat('#dfe3e6', .3, 1, 2);
export const layers = {
  sub: (b, S) => { b.prism(rrect(37.5, 45, .7, 3), 1.15, SUB, { r: .1, base: true }); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) smd(b, -7 + i * 1.75, s * 21.2, 0, 1, .55, .35); for (const [x, z] of [[-17.4, -21], [17.4, -21], [-17.4, 21]]) b.prism([[x - .7, z - .7], [x + .7, z - .7], [x - .7, z + .7]], .04, P.gold, { y: 1.13, r: .01 });
    const g = 1.02; for (let i = 0; i < 34; i++) for (let j = 0; j < 42; j++) { const x = (i - 16.5) * g, z = (j - 20.5) * g; if (Math.abs(x) < 7.5 && Math.abs(z) < 9.5) continue; b.slab(.62, .05, .78, P.gold, { x, z, y: -.04 }); } for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) b.box(.55, .4, 1, P.cap, { x: (i - 4) * 1.4, z: (j - 3) * 2.3, y: -.4, r: .05 }); },
  die: b => { b.box(10.4, .78, 21.4, DIE, { y: 1.15, r: .05 }); b.box(11.8, .18, 22.8, P.resist, { y: 1.13, r: .08 }); },
  tim: b => b.box(10, .16, 20.8, TIM, { y: 1.93, r: .07 }),
  lid: (b, S) => { const w = 34.4, d = 38.8; b.prism([[-w / 2, -14.4], [-w / 2 + 2, -16.2], [-w / 2 + 2, -d / 2 + 1], [-w / 2 + 3, -d / 2], [w / 2 - 3, -d / 2], [w / 2 - 2, -d / 2 + 1], [w / 2 - 2, -16.2], [w / 2, -14.4], [w / 2, 14.4], [w / 2 - 2, 16.2], [w / 2 - 2, d / 2 - 1], [w / 2 - 3, d / 2], [-w / 2 + 3, d / 2], [-w / 2 + 2, d / 2 - 1], [-w / 2 + 2, 16.2], [-w / 2, 14.4]], 1.5, LID, { y: 1.2, r: .3, base: true }); b.prism(rrect(29, 36.2, 1.9, 6), 2.2, LID, { y: 1.9, r: .45 });
    const R = S.add('cpuLid', 27, 34, 22, (g, W, H) => { g.fillStyle = '#fff'; g.font = '2.35px "Lab Plate Title"'; g.fillText('HARDWARE LAB', W / 2, 8.4); g.font = '1.9px "Lab Plate Head"'; g.fillText('CENTRAL PROCESSOR', W / 2, 12.4); g.fillText('LGA1700  45 × 37.5 mm', W / 2, 15.4); g.fillText('SAMPLE HL-01', W / 2, 18.4); matrixCode(g, W / 2 - 2.6, 23.2, .43, 12, 77); g.beginPath(); g.moveTo(1.2, H - 1.2); g.lineTo(3.6, H - 1.2); g.lineTo(1.2, H - 3.6); g.fill(); }); b.decal(R, 27, 34, { y: 4.115, tint: '#23282c', rough: .7, metal: 0 }); },
};
export const cpu = (b, S) => { for (const f of Object.values(layers)) f(b, S); };
