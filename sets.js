// sets.js: the worlds of Kamra Number 13, one palette per world, plus the mirror portal (the only glowing thing).
// Stage coordinates 1920×1080, floor at about y = 900; backgrounds are drawn wider than the stage for camera moves.
import { clamp, lerp, hash, vnoise, TAU } from '/core/lib.js';
import { INK, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text, bands, screenRect } from './toon.js';

const X0 = -1600, X1 = 3600;

// —— palettes (TREATMENT.md §4) ——
export const PAL = {
  thana: { wall: '#3b4a6b', wallS: '#2f3c58', teal: '#5f8f8b', tea: '#8a5a3c', pale: '#e8e4c9', floor: '#2a3550' },
  safar: { beige: '#d9c7a3', brown: '#8b6b4a', mustard: '#c9a24a', fog: '#ece0c6', dash: '#6e553b' },
  hotel: { violet: '#2b1f3d', plum: '#5a3a63', teal: '#2f5d57', amber: '#f2b33d', wood: '#4a3346', woodS: '#3a2738', floor: '#221830' },
  y98: { tomato: '#e0533a', cream: '#f3e3c3', denim: '#3f6fb0', marigold: '#f0a830', wood: '#b8623e' },
  raakh: { ash: '#8d8a86', soot: '#3a3836', pink: '#f2b8b0' },
  ghar: { navy: '#1d2a4a', orange: '#e08a2e', red: '#a3242b', navyS: '#16203a' },
};
export const GHOST = '#9ff4ff', GHOST_CORE = '#eafeff';

// —— the lizard: watches every scene from the wall ——
export function lizard(x, y, a = 0, s = 1, { t = 0, look = [0, 0], blink = false, col = '#7fae6a', colS = '#5d8a4c' } = {}) {
  push(); translate(x, y); rotate(a); scale(s);
  shape(noodle([-60, 0], [-150, 18], 10, 22, 4), { fill: col, lw: 5 });   // tail
  for (const [lx, ly, d] of [[-40, 0, -1], [20, 0, -1], [-40, 0, 1], [20, 0, 1]]) shape(noodle([lx, ly], [lx + 18, ly + d * 34], d * 6, 12, 10), { fill: col, lw: 5 });
  shape(spline([[-70, 0], [-30, -20], [30, -22], [70, -14], [92, 0], [70, 14], [30, 22], [-30, 20]]), { fill: col, lw: 6, shade: () => { for (let i = 0; i < 5; i++) dot(-40 + i * 22, -4 + (i % 2) * 8, 4, colS); } });
  for (const ey of [-12, 12]) { if (blink) stroke([[60, ey], [80, ey]], 5); else shape(ell(70, ey, 11, 11, 14), { fill: '#fff', lw: 4, shade: () => dot(70 + look[0] * 5, ey + look[1] * 5, 3.5) }); }
  pop();
}

// ———————————————— W1 Thana ————————————————
export function thana(t, { ring = 0 } = {}) {
  const P = PAL.thana;
  fillOnly(rect(X0, -1200, X1 - X0, 2200), P.wall, { boil: 0 });
  for (let x = -1400; x < 3400; x += 300) stroke([[x, -1200], [x, 880]], 4, { line: P.wallS });
  fillOnly(rect(X0, 560, X1 - X0, 330), P.wallS, { boil: 0 });    // lower wall
  stroke([[X0, 560], [X1, 560]], 5);
  // window with rain
  shape(rr(1240, 140, 420, 340, 6), { fill: P.teal, lw: 8, shade: () => { for (let i = 0; i < 26; i++) { const x = 1240 + hash(i * 3.3) * 420, y0 = 140 + ((t * 900 + hash(i) * 340) % 380); stroke([[x, y0 - 40], [x - 8, y0]], 3, { line: '#9cc6c1' }); } fillOnly(rect(1450, 130, 220, 360), '#4f7d79', { boil: .2 }); } });
  stroke([[1450, 140], [1450, 480]], 6); stroke([[1240, 310], [1660, 310]], 6);
  // fluorescent tube, flickering on twos
  const fl = hash(Math.floor(t * 12) * 1.3) > .92 ? .4 : 1;
  shape(rr(560, -10, 520, 40, 10), { fill: fl > .5 ? P.pale : '#8f8c7c', lw: 6 }); stroke([[620, -40], [620, -10]], 5); stroke([[1020, -40], [1020, -10]], 5);
  // notice board
  shape(rr(180, 170, 360, 260, 6), { fill: '#8f6a48', lw: 7, shade: () => { for (const [x, y, r] of [[230, 210, .05], [340, 200, -.06], [430, 230, .04], [250, 320, -.03], [400, 330, .06]]) { push(); translate(x, y); rotate(r); shape(rect(0, 0, 90, 80), { fill: '#efe8d2', lw: 4 }); stroke([[12, 22], [72, 22]], 3); stroke([[12, 40], [60, 40]], 3); pop(); } } });
  text('WANTED', 285, 232, { font: '800 16px "Baloo 2"', fill: INK, rot: .05 });
  fillOnly(rect(X0, 880, X1 - X0, 400), P.floor, { boil: 0 }); stroke([[X0, 880], [X1, 880]], 6);
  thanaDress(t); thanaMore(t);
}
// the desk, in front of Devendra
export function thanaDesk(t, { ring = 0, receiverOff = false, plate = true, plateX = 1000 } = {}) {
  const P = PAL.thana;
  shape(rect(200, 720, 1500, 60), { fill: P.tea, lw: 7, shade: () => fillOnly(rect(200, 760, 1500, 30), '#6e4630', { boil: .3 }) });
  shape(rect(230, 780, 1440, 320), { fill: '#7a4f35', lw: 7, shade: () => fillOnly(rect(1300, 780, 380, 330), '#64402b', { boil: .3 }) });
  for (const x of [520, 1100]) { shape(rr(x, 830, 220, 90, 6), { fill: '#86593c', lw: 5 }); dot(x + 110, 875, 7); }
  // files
  for (let i = 0; i < 4; i++) shape(rect(260 + i * 6, 690 - i * 18, 240, 20), { fill: ['#c7b98f', '#b5a273', '#d6c9a0', '#a8946a'][i], lw: 5 });
  // landline: jumps when it rings
  const jump = ring ? Math.abs(Math.sin(t * TAU * 6)) * 14 * ring : 0;
  push(); translate(1390, 712 - jump);
  shape(spline([[-90, 0], [-80, -50], [80, -50], [90, 0]]), { fill: '#2b2a33', lw: 7, shade: () => fillOnly(ell(0, -30, 36, 14, 20), '#45434f', { boil: .3 }) });
  shape(ell(0, -30, 26, 10, 16), { fill: '#d9d4c4', lw: 4 });
  if (!receiverOff) shape(spline([[-100, -58], [-84, -70], [84, -70], [100, -58], [94, -40], [70, -44], [64, -56], [-64, -56], [-70, -44], [-94, -40]]), { fill: '#2b2a33', lw: 6 });
  pop();
  thanaDeskDress(t); thanaDeskMore(t);
  if (plate) { push(); translate(plateX, 712); shape(ell(0, 0, 90, 18, 26), { fill: '#e9e4d2', lw: 6 }); for (const [x, y] of [[-40, -14], [0, -20], [36, -12], [-10, -6]]) shape(spline([[x - 24, y + 4], [x - 10, y - 14], [x + 16, y - 12], [x + 26, y + 4], [x, y + 10]]), { fill: '#c9862e', lw: 5 }); pop(); }
}

// ———————————————— W2 Safar (the car) ————————————————
// The view through the windscreen: road and fog behind the passengers
export function road(t, { fog = 0, sign = 0, dusk = 0 } = {}) {
  const P = PAL.safar;
  bands(['#e9dcbf', '#e2d2b0', '#d9c7a3'], -600, 520);
  // hills, bland
  fillOnly(spline([[X0, 520], [-200, 360], [400, 430], [900, 330], [1500, 420], [2100, 340], [X1, 460], [X1, 600], [X0, 600]]), '#b9a27c', { boil: .5 });
  fillOnly(rect(X0, 520, X1 - X0, 600), P.brown, { boil: 0 });
  // road vanishing
  fillOnly([[860, 520], [1060, 520], [1900, 1100], [20, 1100]], '#9c8a6e', { boil: .3 });
  for (let i = 0; i < 4; i++) { const u = ((t * .35 + i / 4) % 1), sx = lerp(0, 1, u * u); for (const side of [-1, 1]) { const x = 960 + side * lerp(120, 1400, sx), hgt = lerp(40, 900, sx); stroke([[x, 540 - hgt * .6], [x, 540 + hgt * .2]], lerp(3, 22, sx), { line: '#6b5a44' }); } }
  for (let i = 0; i < 6; i++) { const u = ((t * .9 + i / 6) % 1), y = lerp(530, 1080, u * u), w = lerp(4, 40, u * u), h = lerp(6, 80, u * u); fillOnly(rect(960 - w / 2, y, w, h), P.fog, { boil: .2 }); }
  if (fog > 0) fillOnly(rect(X0, -800, X1 - X0, 2000), `rgba(236,224,198,${fog})`, { boil: 0 });
}
export function carInterior(t) {
  // the inside of the car: we see the road behind through the rear window
  fillOnly([[X0, -600], [X1, -600], [X1, 1200], [X0, 1200]], '#a8916c', { boil: 0 });
  shape(rr(520, 230, 880, 330, 60), { fill: '#d9c7a3', lw: 8, shade: () => road(t, { fog: .3 }) });
  shape(spline([[300, 760], [380, 600], [1540, 600], [1620, 760], [1620, 1100], [300, 1100]]), { fill: '#7a5f45', lw: 8, shade: () => { for (let x = 420; x < 1560; x += 90) stroke([[x, 610], [x - 10, 1100]], 4, { line: '#654d37' }); } });
}
export function carFrame(t, { sway = 0 } = {}) {
  const P = PAL.safar;
  // windscreen frame: roof, A-pillars, dashboard
  shape([[X0, -400], [X1, -400], [X1, 60], [1700, 60], [1560, 0], [360, 0], [220, 60], [X0, 60]], { fill: '#5a4636', lw: 8 });
  shape([[X0, 60], [220, 60], [60, 1100], [X0, 1100]], { fill: '#5a4636', lw: 8 });
  shape([[X1, 60], [1700, 60], [1860, 1100], [X1, 1100]], { fill: '#5a4636', lw: 8 });
  // dashboard
  shape(spline([[X0, 930], [400, 880], [960, 860], [1520, 880], [X1, 930], [X1, 1200], [X0, 1200]]), { fill: P.dash, lw: 8, shade: () => fillOnly(rect(X0, 1000, X1 - X0, 300), '#5a4532', { boil: .3 }) });
  // rear-view mirror with a hanging lemon-chilli charm
  shape(rr(860, 40, 200, 56, 12), { fill: '#3e3029', lw: 6, shade: () => fillOnly(rr(872, 50, 176, 36, 8), '#cdbb95', { boil: .2 }) });
  const sw = Math.sin(t * 2.4) * .12 + sway;
  push(); translate(960, 96); rotate(sw); stroke([[0, 0], [0, 90]], 3); shape(ell(0, 100, 16, 13, 14), { fill: '#f2d43a', lw: 4 }); for (let k = 0; k < 3; k++) shape(noodle([0, 112 + k * 2], [(k - 1) * 10, 160], (k - 1) * 4, 10, 4), { fill: '#3e8a3a', lw: 3 }); pop();
}
export function roadSign(x, y, s = 1) {
  push(); translate(x, y); scale(s);
  stroke([[-90, 0], [-90, 260]], 10); stroke([[90, 0], [90, 260]], 10);
  shape(rr(-190, -120, 380, 150, 10), { fill: '#2f6b4a', lw: 7 });
  text('MEGHMALLAR', 0, -76, { font: '800 40px "Baloo 2"', fill: '#f3ecd8' });
  text('GAON  12 KM', 0, -26, { font: '800 34px "Baloo 2"', fill: '#f3ecd8' });
  shape(rr(-200, 36, 400, 104, 8), { fill: '#e9dcbf', lw: 5 });
  text('SURAJ DHALNE KE BAAD', 0, 66, { font: '700 40px Caveat', fill: '#a3242b', rot: -.04 });
  text('AAGE MAT JAANA', 0, 110, { font: '700 46px Caveat', fill: '#a3242b', rot: -.04 });
  pop();
}

// ———————————————— W3 Hotel 2026 ————————————————
export function reception(t, { bulbSwing = 1 } = {}) {
  const P = PAL.hotel;
  fillOnly(rect(X0, -1200, X1 - X0, 2200), P.plum, { boil: 0 });
  for (let x = -1500; x < 3500; x += 140) stroke([[x, -1200], [x, 890]], 3.5, { line: '#4a2f53' });
  for (let x = -1430; x < 3500; x += 140) for (let y = 60; y < 580; y += 110) { const yy = y + (Math.round(x / 140) % 2 ? 55 : 0); fillOnly([[x, yy - 12], [x + 9, yy], [x, yy + 12], [x - 9, yy]], '#4f3359', { boil: .2 }); }   // wallpaper motif
  fillOnly(rect(X0, 600, X1 - X0, 290), P.wood, { boil: 0 }); stroke([[X0, 600], [X1, 600]], 6);
  // key board with hooks behind the desk
  shape(rr(1180, 180, 460, 300, 8), { fill: P.woodS, lw: 7, shade: () => { for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { const x = 1230 + c * 88, y = 220 + r * 90; dot(x, y, 6, '#c9a24a'); if (!(r === 1 && c === 2)) { stroke([[x, y], [x, y + 30]], 3, { line: '#c9a24a' }); shape(rr(x - 9, y + 28, 18, 26, 4), { fill: '#c9a24a', lw: 3 }); } text(String(r * 5 + c + 1), x, y - 18, { font: '400 20px VT323', fill: '#d9c9a3' }); } } });
  // staff photo, 1998 (Harinath in the middle, the same face)
  push(); translate(420, 300); rotate(-.03);
  shape(rect(-150, -110, 300, 210), { fill: '#7a5a3a', lw: 7, shade: () => fillOnly(rect(-130, -90, 260, 170), '#c9b48c', { boil: .2 }) });
  for (const [x, h] of [[-80, 60], [0, 90], [80, 62]]) { shape(ell(x, -20 - (h - 60) * .4, 22, 26, 14), { fill: '#8a6a4a', lw: 4 }); shape(rr(x - 26, 6 - (h - 60) * .2, 52, 70 + (h - 60) * .2, 10), { fill: x === 0 ? '#5f5c58' : '#7a6a58', lw: 4 }); }
  text('STAFF 1998', 0, 92, { font: '400 22px VT323', fill: '#f3e3c3' });
  pop();
  fillOnly(rect(X0, 890, X1 - X0, 400), P.floor, { boil: 0 }); stroke([[X0, 890], [X1, 890]], 6);
  receptionMore(t); receptionDress(t, { bulbSwing });
  bulb(960, -40, t, bulbSwing); moth(t, bulbSwing);
}
export function bulb(x, y, t, swing = 1) {
  const a = Math.sin(t * 1.7) * .12 * swing;
  push(); translate(x, y); rotate(a);
  stroke([[0, 0], [0, 150]], 4);
  fillOnly(ell(0, 190, 150, 150, 40), 'rgba(242,179,61,.10)', { boil: .5 });
  fillOnly(ell(0, 190, 90, 90, 32), 'rgba(242,179,61,.14)', { boil: .5 });
  shape(rr(-14, 146, 28, 22, 4), { fill: '#6a6460', lw: 5 });
  shape(spline([[-20, 172], [20, 172], [30, 200], [0, 222], [-30, 200]]), { fill: PAL.hotel.amber, lw: 6 });
  pop();
}
export function receptionDesk(t, { register = true, keys = 0 } = {}) {
  const P = PAL.hotel;
  shape(rect(260, 640, 1400, 50), { fill: '#6b4a5e', lw: 7 });
  shape(rect(290, 690, 1340, 420), { fill: P.wood, lw: 7, shade: () => { fillOnly(rect(1240, 690, 400, 430), P.woodS, { boil: .3 }); for (let x = 340; x < 1600; x += 160) stroke([[x, 720], [x, 1100]], 4, { line: P.woodS }); } });
  shape(rr(860, 760, 200, 70, 8), { fill: '#8f7a4a', lw: 5 }); text('RECEPTION', 960, 796, { font: '400 30px VT323', fill: '#2b1f3d' });
  if (register) { push(); translate(700, 628); rotate(-.04); shape(rect(-120, -20, 240, 30), { fill: '#7a2a2a', lw: 6, shade: () => fillOnly(rect(-118, -24, 236, 18), '#efe4c8', { boil: .2 }) }); pop(); }
  for (let i = 0; i < keys; i++) { push(); translate(1110 + i * 48, 630); rotate(.2 + i * .08); stroke([[0, -20], [0, 6]], 3, { line: '#c9a24a' }); shape(rr(-10, 4, 20, 28, 5), { fill: '#c9a24a', lw: 4 }); pop(); }
  // the bell
  push(); translate(1460, 636); shape(arc(0, 0, 34, 30, Math.PI, TAU, 16).concat([[34, 0], [-34, 0]]), { fill: '#d9b648', lw: 5 }); shape(rect(-44, 0, 88, 10), { fill: '#6a6460', lw: 4 }); pop();
}
// Room 13: four beds, five chairs, almirah, mirror, clock
export function room13(t, { clock = [2, 13], almirah = 0, mirrorGlow = 0, fire = 0, wash = 0 } = {}) {
  const P = PAL.hotel;
  fillOnly(rect(X0, -1200, X1 - X0, 2200), P.violet, { boil: 0 });
  // wallpaper stripes
  for (let x = -1500; x < 3500; x += 110) fillOnly(rect(x, -1200, 40, 2090), '#33254a', { boil: 0 });
  fillOnly(rect(X0, 640, X1 - X0, 250), P.woodS, { boil: 0 }); stroke([[X0, 640], [X1, 640]], 6);
  fillOnly(rect(X0, 890, X1 - X0, 400), P.floor, { boil: 0 }); stroke([[X0, 890], [X1, 890]], 6);
  // window with rain at the left
  shape(rr(-120, 120, 300, 380, 6), { fill: P.teal, lw: 8, shade: () => { for (let i = 0; i < 18; i++) { const x = -120 + hash(i * 2.1) * 300, y0 = 120 + ((t * 800 + hash(i) * 380) % 420); stroke([[x, y0 - 36], [x - 7, y0]], 3, { line: '#5f8f8b' }); } } });
  stroke([[30, 120], [30, 500]], 6); stroke([[-120, 310], [180, 310]], 6);
  // the clock
  push(); translate(1700, 170);
  shape(ell(0, 0, 70, 70, 36), { fill: '#e8dcc0', lw: 7 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; stroke([[Math.cos(a) * 54, Math.sin(a) * 54], [Math.cos(a) * 62, Math.sin(a) * 62]], 3); }
  const ha = ((clock[0] % 12) + clock[1] / 60) / 12 * TAU - Math.PI / 2, ma = clock[1] / 60 * TAU - Math.PI / 2;
  stroke([[0, 0], [Math.cos(ha) * 32, Math.sin(ha) * 32]], 7); stroke([[0, 0], [Math.cos(ma) * 50, Math.sin(ma) * 50]], 5); dot(0, 0, 6);
  pop();
  // almirah (right)
  push(); translate(2050, 890);
  shape(rect(-170, -620, 340, 620), { fill: P.wood, lw: 8, shade: () => fillOnly(rect(60, -640, 140, 660), P.woodS, { boil: .3 }) });
  stroke([[0, -600], [0, -20]], 6);
  if (almirah > 0) {   // the right door swings open: the burnt blue jacket inside
    fillOnly(rect(4, -600, 156, 580), '#150f1f', { boil: .2 });
    stroke([[20, -560], [140, -560]], 5);
    push(); translate(80, -560); shape(spline([[-10, 0], [10, 0], [56, 30], [60, 220], [-60, 220], [-56, 30]]), { fill: '#4b77c9', lw: 6, shade: () => { fillOnly(ell(-10, 120, 34, 26, 14), '#1c1326', { boil: .5 }); fillOnly(ell(30, 190, 20, 14, 10), '#1c1326', { boil: .5 }); } }); pop();
    push(); translate(160, -310); scale(almirah * .9, 1); shape(rect(0, -290, 150, 580), { fill: P.wood, lw: 7 }); pop();
  } else dot(20, -320, 8, '#c9a24a');
  pop();
  mirror(1160, 380, t, { glow: mirrorGlow });
  if (fire > 0) wallFire(t, fire);
  if (wash > 0) fillOnly(rect(X0, -1200, X1 - X0, 2600), `rgba(159,244,255,${.16 * wash})`, { boil: 0 });
}
// beds and the five chairs around a small table (foreground of room 13)
export function room13Furniture(t, { chairs = 5, beds = true } = {}) {
  const P = PAL.hotel;
  if (beds) for (const x of [-300, 260]) {
    shape(rect(x, 700, 420, 140), { fill: '#d6cbb8', lw: 7, shade: () => fillOnly(rect(x, 790, 420, 60), '#b3a690', { boil: .3 }) });
    shape(rr(x - 10, 600, 40, 260, 6), { fill: P.wood, lw: 6 }); shape(rr(x + 300, 680, 70, 40, 14), { fill: '#f0e8d8', lw: 5 });
  }
}
export function chair(x, y, s = 1, col = '#6b4a3a', colS = '#523628') {
  push(); translate(x, y); scale(s);
  shape(rect(-70, -330, 22, 330), { fill: col, lw: 6 }); shape(rect(48, -330, 22, 330), { fill: col, lw: 6 });
  shape(rr(-76, -350, 152, 130, 10), { fill: col, lw: 7, shade: () => fillOnly(rect(20, -360, 70, 150), colS, { boil: .3 }) });
  shape(rect(-86, -190, 172, 30), { fill: col, lw: 7 });
  stroke([[-70, -30], [70, -30]], 6);
  pop();
}
export function table(x, y, s = 1) {
  push(); translate(x, y); scale(s);
  shape(ell(0, -230, 260, 50, 40), { fill: '#7a4f35', lw: 7, shade: () => fillOnly(ell(60, -220, 220, 40, 30), '#64402b', { boil: .3 }) });
  shape(rect(-20, -210, 40, 210), { fill: '#64402b', lw: 6 });
  pop();
}
// The mirror of Room 13. glow 0..1 lights its rim in ghost cyan; portal 0..1 opens the swirl inside it.
export function mirror(cx, cy, t, { glow = 0, portal = 0, text: msg = null, reflect = null, w = 300, h = 400 } = {}) {
  push(); translate(cx, cy);
  if (glow > 0) { fillOnly(ell(0, 0, w * .9 * (1 + glow * .2), h * .74 * (1 + glow * .2), 48), `rgba(159,244,255,${.13 * glow})`, { boil: .6 }); fillOnly(ell(0, 0, w * .76, h * .64, 48), `rgba(159,244,255,${.16 * glow})`, { boil: .6 }); }
  // carved frame
  shape(ell(0, 0, w * .6, h * .58, 48), { fill: glow > .5 ? '#5aa9b2' : '#7a5a3a', lw: 8 });
  const ins = ell(0, 0, w * .5, h * .5, 44);
  shape(ins, {
    fill: '#3d5a63', lw: 6, shade: () => {
      if (reflect) reflect();
      else { fillOnly([[-w, -h], [-w * .2, -h], [-w * .6, h], [-w, h]], '#4a6b75', { boil: .2 }); fillOnly([[w * .05, -h], [w * .2, -h], [-w * .1, h], [-w * .25, h]], '#557a84', { boil: .2 }); }
      if (portal > 0) portalSwirl(0, 0, Math.min(w, h) * .5, t, portal);
      if (msg) text(msg, -w * .1, h * .3, { font: '700 30px Caveat', fill: 'rgba(240,248,250,.85)', rot: -.08 });
    }
  });
  // frame ornaments
  for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) shape(ell(Math.cos(a) * w * .56, Math.sin(a) * h * .55, 16, 16, 12), { fill: glow > .5 ? GHOST : '#c9a24a', lw: 5 });
  pop();
}
// the swirl inside the mirror (the travel device: the only glowing thing in the film)
export function portalSwirl(cx, cy, r, t, open = 1) {
  const R = r * clamp(open, 0, 1.15);
  push(); translate(cx, cy);
  fillOnly(ell(0, 0, R * 1.1, R * 1.1, 40), '#2c8c99', { boil: .3 });
  for (let k = 0; k < 5; k++) {
    const pts = [], pts2 = [];
    for (let j = 0; j <= 22; j++) { const u = j / 22, rr_ = R * (1 - u) * 1.05, a = k / 5 * TAU + u * 3.8 - t * 2.4; pts.push([Math.cos(a) * rr_, Math.sin(a) * rr_]); const a2 = a + .5 * (1 - u * .7); pts2.push([Math.cos(a2) * rr_, Math.sin(a2) * rr_]); }
    fillOnly([...pts, ...pts2.reverse()], k % 2 ? GHOST : '#5fd0dc', { boil: .4 });
  }
  fillOnly(ell(0, 0, R * .32, R * .32, 24), GHOST_CORE, { boil: .5 });
  fillOnly(ell(0, 0, R * .14, R * .14, 16), '#ffffff', { boil: .5 });
  for (let i = 0; i < 10; i++) { const a = hash(i) * TAU - t * (1.5 + hash(i + 4) * 2), d = R * (.7 + .3 * ((t * .8 + hash(i + 9)) % 1)); dot(Math.cos(a) * d, Math.sin(a) * d, 4 + hash(i + 2) * 4, i % 3 ? GHOST : '#ffffff'); }
  pop();
}
// flat fire shapes climbing the walls (no glow: flat orange, hard edges)
export function wallFire(t, amt = 1, y0 = 890, x0 = X0, x1 = X1) {
  const step = Math.floor(t * 12);
  for (let i = 0; i < 26; i++) {
    const x = lerp(x0, x1, i / 26) + (hash(i * 3.1) - .5) * 80, h = (160 + hash(i * 7 + step % 3) * 280) * amt, w = 90 + hash(i) * 70;
    const pts = spline([[x - w / 2, y0], [x - w * .4, y0 - h * .45], [x - w * .1 + (hash(step + i) - .5) * 30, y0 - h], [x + w * .2, y0 - h * .55], [x + w * .5, y0]]);
    fillOnly(pts, '#e0533a', { boil: 1 });
    fillOnly(spline([[x - w * .25, y0], [x - w * .15, y0 - h * .45], [x + (hash(step * 2 + i) - .5) * 20, y0 - h * .7], [x + w * .2, y0 - h * .35], [x + w * .25, y0]]), '#f0a830', { boil: 1 });
  }
}

// ———————————————— W4 1998 (the same hotel, alive) ————————————————
export function corridor98(t) {
  const P = PAL.y98;
  fillOnly(rect(X0, -1200, X1 - X0, 2200), P.cream, { boil: 0 });
  for (let x = -1500; x < 3500; x += 220) { fillOnly(rect(x, -1200, 110, 2090), '#f8ecd2', { boil: 0 }); }
  fillOnly(rect(X0, 620, X1 - X0, 270), P.tomato, { boil: 0 }); stroke([[X0, 620], [X1, 620]], 6);
  for (let x = -1500; x < 3500; x += 180) stroke([[x, 620], [x, 890]], 4, { line: '#b8402c' });
  fillOnly(rect(X0, 890, X1 - X0, 400), P.denim, { boil: 0 }); stroke([[X0, 890], [X1, 890]], 6);
  for (let x = -1500; x < 3500; x += 260) fillOnly(rect(x, 940, 120, 40), P.marigold, { boil: .2 });
  // a door with brass 13 and a 1998 calendar
  shape(rect(1500, 220, 300, 670), { fill: P.wood, lw: 8, shade: () => fillOnly(rect(1700, 210, 120, 700), '#9a4f30', { boil: .3 }) });
  shape(rr(1600, 320, 100, 60, 8), { fill: '#f0a830', lw: 5 }); text('13', 1650, 352, { font: '400 46px "Titan One"', fill: INK });
  dot(1770, 560, 10, '#f0a830');
  push(); translate(400, 300); rotate(.03); shape(rect(-110, -130, 220, 260), { fill: '#ffffff', lw: 6, shade: () => fillOnly(rect(-110, -130, 220, 110), P.tomato, { boil: .2 }) }); text('OCT', 0, -86, { font: '400 50px "Titan One"', fill: '#ffffff' }); text('1998', 0, -40, { font: '400 30px VT323', fill: '#ffffff' }); for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { const n = r * 5 + c + 1; if (n === 17) shape(ell(-80 + c * 40, 8 + r * 30, 18, 14, 14), { line: '#a3242b', lw: 5 }); text(String(n), -80 + c * 40, 8 + r * 30, { font: '400 24px VT323', fill: INK }); } pop();
  // a little radio on a shelf
  shape(rect(800, 380, 300, 20), { fill: P.wood, lw: 6 });
  push(); translate(950, 380); shape(rr(-80, -90, 160, 90, 12), { fill: '#3fb0a0', lw: 6, shade: () => fillOnly(ell(-30, -45, 28, 28, 18), '#2c8c7e', { boil: .3 }) }); stroke([[40, -90], [90, -160]], 4); for (let k = 0; k < 3; k++) stroke(arc(-30, -45, 12 + k * 7, 12 + k * 7, -1, 1, 6), 3, { line: '#f3e3c3' }); pop();
}

// ———————————————— W6 Ghar (Saurabh's flat) ————————————————
export function flatDoor(t, { feet = 1 } = {}) {
  const P = PAL.ghar;
  fillOnly(rect(X0, -1200, X1 - X0, 2400), P.navy, { boil: 0 });
  fillOnly(rect(X0, 840, X1 - X0, 500), P.navyS, { boil: 0 }); stroke([[X0, 840], [X1, 840]], 6);
  // the door, seen low (an insert close to the floor)
  shape(rect(300, -400, 1320, 1180), { fill: '#3a4a6e', lw: 9, shade: () => { fillOnly(rect(1300, -420, 340, 1220), '#2d3b5c', { boil: .3 }); for (const [x, y, w, h] of [[380, -320, 520, 520], [1020, -320, 520, 520], [380, 280, 520, 420], [1020, 280, 520, 420]]) stroke(rr(x, y, w, h, 8).concat([[x + w - 8, y]]), 5, { line: '#2a3756' }); } });
  // the gap under the door: streetlight from the corridor
  shape(rect(300, 770, 1320, 44), { fill: P.orange, lw: 6 });
  fillOnly([[300, 814], [1620, 814], [1900, 1200], [20, 1200]], 'rgba(224,138,46,.22)', { boil: 0 });   // the light spill, flat
  // door mat
  shape(rr(560, 1000, 800, 110, 10), { fill: P.red, lw: 7 }); text('SWAGAT', 960, 1054, { font: '800 52px "Baloo 2"', fill: '#e8c9a0' });
  // the shadows of two feet thrown into the room through the gap: heels toward us, toes toward the door. Backwards.
  if (feet > 0) for (const [fx, a] of [[860, -.08], [1060, .08]]) {
    push(); translate(fx, 900); rotate(a); scale(1.25);
    fillOnly(spline([[-34, 70], [-44, 10], [-40, -60], [-20, -110], [22, -112], [40, -60], [38, 10], [30, 70], [0, 86]]), `rgba(20,14,30,${.85 * feet})`, { boil: .4 });
    for (let k = 0; k < 5; k++) fillOnly(ell(-30 + k * 15, -128 + Math.abs(k - 1.5) * 4, 8 - Math.abs(k - 1) * .8, 10, 10), `rgba(20,14,30,${.85 * feet})`, { boil: .4 });
    pop();
  }

}

// ———————————————— the register (cold open, inserts, ending) ————————————————
// rows: [{name, room, date, status, ink}], blank: index of the empty line, pen: show a pen over it
export function register(t, { rows = [], blank = -1, title = 'MEGHMALLAR HOTEL · REGISTER', writing = null, pen = -1 } = {}) {
  registerDesk(t, 'under');
  push(); translate(960, 560); rotate(-.025);
  shape(rect(-820, -500, 1640, 1000), { fill: '#efe4c8', lw: 9, shade: () => {
    fillOnly(rect(-820, -500, 1640, 120), '#e2d3ae', { boil: .2 });
    for (let i = 0; i < 9; i++) stroke([[-820, -320 + i * 100], [820, -320 + i * 100]], 3, { line: '#b9a98a' });
    for (const x of [-420, 60, 340]) stroke([[x, -380], [x, 500]], 3, { line: '#c9786a' });
    for (let i = 0; i < 40; i++) fillOnly(ell(-800 + hash(i * 5.3) * 1600, -480 + hash(i * 2.9) * 960, 20 + hash(i) * 40, 10 + hash(i + 1) * 20, 12), 'rgba(140,110,70,.13)', { boil: .2 });
  } });
  text(title, 0, -438, { font: '400 52px VT323', fill: '#5a3a2a' });
  text('NAAM', -620, -350, { font: '400 34px VT323', fill: '#7a5a4a' }); text('KAMRA', -180, -350, { font: '400 34px VT323', fill: '#7a5a4a' }); text('TAAREEKH', 200, -350, { font: '400 34px VT323', fill: '#7a5a4a' }); text('STATUS', 580, -350, { font: '400 34px VT323', fill: '#7a5a4a' });
  rows.forEach((r, i) => {
    const y = -268 + i * 100, ink = r.ink || '#2a2a5a';
    if (r.name) text(r.name, -620, y, { font: '700 54px Caveat', fill: ink });
    if (r.room) text(r.room, -180, y, { font: '700 54px Caveat', fill: ink });
    if (r.date) text(r.date, 200, y, { font: '700 46px Caveat', fill: ink });
    if (r.status) text(r.status, 580, y, { font: '400 44px VT323', fill: r.statusInk || '#a3242b' });
  });
  if (pen >= 0) { const y = -268 + pen * 100; push(); translate(-480, y + 10); rotate(2.45 + Math.sin(t * 1.3) * .03); shape(spline([[0, 0], [14, -40], [26, -420], [-14, -420], [-12, -40]]), { fill: '#2a2234', lw: 6, shade: () => fillOnly(rect(-30, -60, 70, 30), '#c9a24a', { boil: .3 }) }); pop(); }
  if (writing) { const y = -268 + writing.row * 100; text(writing.text, -620, y, { font: '700 54px Caveat', fill: '#a3242b', align: 'left' }); }
  pop();
  registerDesk(t, 'over');
}

// ———————————————— added for Part 1 ————————————————
// W1 exterior: a tiny hill police station in the rain, one window lit
export function thanaExt(t, { lit = 1 } = {}) {
  const P = PAL.thana;
  bands(['#1f2840', '#26304b', '#2d3856'], -700, 600);
  fillOnly(spline([[X0, 600], [-300, 380], [300, 470], [800, 300], [1400, 440], [2000, 330], [X1, 480], [X1, 700], [X0, 700]]), '#1b2338', { boil: .5 });
  fillOnly(spline([[X0, 560], [-200, 300], [400, 360], [900, 220], [1500, 330], [2200, 240], [X1, 400], [X1, 640], [X0, 640]]), '#1c2438', { boil: .4 });
  pines(-600, 2600, 660, 300, '#18203a', 2);
  fillOnly(rect(X0, 640, X1 - X0, 700), '#202a3f', { boil: 0 });
  poles(0, 700, 0, '#141a2e');
  thanaExtMore(t);
  // the building
  shape(rect(560, 330, 800, 420), { fill: P.wall, lw: 8, shade: () => fillOnly(rect(1100, 320, 280, 440), P.wallS, { boil: .3 }) });
  shape([[520, 340], [960, 170], [1400, 340]], { fill: '#6b3a35', lw: 8, shade: () => fillOnly([[960, 160], [1420, 350], [1100, 350]], '#552d29', { boil: .3 }) });
  shape(rr(700, 250, 520, 70, 8), { fill: '#d9d0b0', lw: 6 }); text('POLICE THANA', 960, 288, { font: '800 50px "Baloo 2"', fill: '#3a2a20' });
  shape(rect(880, 560, 160, 190), { fill: '#3a2f2a', lw: 7 });
  for (const [x, on] of [[640, 0], [1120, lit]]) shape(rect(x, 430, 160, 120), { fill: on ? '#e8e4c9' : '#273149', lw: 7, shade: () => { stroke([[x + 80, 430], [x + 80, 550]], 5); stroke([[x, 490], [x + 160, 490]], 5); } });
  if (lit) fillOnly([[1120, 550], [1280, 550], [1340, 760], [1080, 760]], 'rgba(232,228,201,.12)', { boil: .2 });
  // rain on twos
  const k = Math.floor(t * 12);
  for (let i = 0; i < 90; i++) { const x = (hash(i * 3.3) * 2600 - 340), y = ((hash(i * 7.1) * 1200 + k * 70) % 1200) - 100; stroke([[x, y], [x - 10, y + 46]], 3, { line: 'rgba(156,198,193,.55)' }); }
}
// W2 wide: the empty highway in the fog with the sign
export function roadWide(t, { fog = .25, sign = true, truck = 0 } = {}) {
  const P = PAL.safar;
  bands(['#e7d9ba', '#ddcca8', '#d2be96'], -600, 560);
  fillOnly(spline([[X0, 520], [-100, 330], [500, 400], [1100, 290], [1700, 380], [2400, 300], [X1, 420], [X1, 600], [X0, 600]]), '#cbb894', { boil: .4 });   // far range
  fillOnly(spline([[X0, 560], [-300, 380], [300, 470], [900, 340], [1500, 450], [2100, 360], [X1, 480], [X1, 640], [X0, 640]]), '#a89270', { boil: .5 });
  fillOnly(rect(X0, 560, X1 - X0, 700), P.brown, { boil: 0 });
  fillOnly([[900, 560], [1020, 560], [1700, 1100], [200, 1100]], '#9c8a6e', { boil: .3 });
  for (let i = 0; i < 5; i++) { const u = i / 5, y = lerp(570, 1080, u * u), w = lerp(4, 36, u * u), h = lerp(6, 70, u * u); fillOnly(rect(960 - w / 2, y, w, h), P.fog, { boil: .2 }); }
  roadMore(t);
  pines(-600, 700, 570, 160, '#8f7a5a', 3); pines(1250, 2600, 570, 170, '#8f7a5a', 5);
  poles(0, 760, 0, '#6b5a44');
  if (sign) roadSign(1420 - truck * 260, 620, 1.05);
  for (let i = 0; i < 4; i++) { const y = 200 + i * 160; fillOnly(rect(X0, y + Math.sin(t * .3 + i) * 20, X1 - X0, 90), `rgba(236,224,198,${fog * .9})`, { boil: .6 }); }
}
// W2 → W3: the hotel appears in the fog, lights switching on one by one
export function hotelExt(t, { lights = 0, fog = .6 } = {}) {
  const P = PAL.hotel;
  bands(['#2b1f3d', '#33254a', '#3c2c55'], -700, 640);
  shape(ell(1640, 140, 70, 70, 30), { fill: '#e8dcf0', lw: 6 }); fillOnly(ell(1660, 130, 60, 60, 26), '#cbbfe0', { boil: .2 });
  hotelExtFar(t);
  pines(-600, 420, 660, 420, '#1a1226', 7); pines(1500, 2600, 660, 440, '#1a1226', 9);
  fillOnly(rect(X0, 640, X1 - X0, 700), '#221830', { boil: 0 });
  shape(rect(480, 230, 960, 470), { fill: P.wood, lw: 8, shade: () => fillOnly(rect(1150, 220, 300, 490), P.woodS, { boil: .3 }) });
  shape([[430, 240], [960, 60], [1490, 240]], { fill: '#3a2738', lw: 8 });
  shape(rect(480, 440, 960, 26), { fill: P.woodS, lw: 6 });   // the broken balcony
  for (let k = 0; k < 9; k++) if (k !== 5) stroke([[520 + k * 100, 466], [520 + k * 100, 520 + (k === 6 ? 30 : 0)]], 5);
  shape(rr(760, 150, 400, 60, 8), { fill: '#6b4a5e', lw: 6 }); text('MEGHMALLAR HOTEL', 960, 182, { font: '800 40px "Baloo 2"', fill: P.amber });
  const wins = [[560, 290], [760, 290], [1060, 290], [1260, 290], [560, 540], [1260, 540]];
  wins.forEach(([x, y], i) => { const on = lights > i / wins.length; shape(rect(x, y, 110, 100), { fill: on ? P.amber : '#1d1428', lw: 6, shade: () => { if (i === 3) windowWatcher(x, y, on); stroke([[x + 55, y], [x + 55, y + 100]], 4); } }); });
  shape(rect(900, 540, 120, 160), { fill: lights > .9 ? '#f2b33d' : '#1d1428', lw: 7 });
  hotelExtMore(t, lights);
  if (lights > .95) bulb(960, 470, t, 1);
  for (let i = 0; i < 4; i++) { const y = 260 + i * 140; fillOnly(rect(X0, y + Math.sin(t * .25 + i) * 18, X1 - X0, 80), `rgba(200,190,215,${fog * .45})`, { boil: .6 }); }
}
// INS: a phone screen filling the frame (booking message, caller ID…)
export function phoneScreen(lines, { x = 960, y = 560, s = 1, rot = .04, bg = '#0f1a2e', hand = '#c68a5e', head = null, bubble = null } = {}) {
  push(); translate(x, y); rotate(rot); scale(s);
  shape(rr(-300, -520, 600, 1080, 56), { fill: '#24212c', lw: 10, shade: () => {
    fillOnly(rr(-268, -480, 536, 990, 26), bg, { boil: .2 });
    if (head) { fillOnly(rect(-268, -480, 536, 110), '#1d2a40', { boil: .2 }); text(head, 0, -424, { font: '800 34px "Baloo 2"', fill: '#cfe8ff' }); }
    if (bubble) shape(rr(bubble[0], bubble[1], bubble[2], bubble[3], 24), { fill: '#e9eef5', lw: 5 });
    lines.forEach((L, i) => text(L.t, L.x ?? 0, L.y, { font: L.f || '800 40px "Baloo 2"', fill: L.c || '#e9eef5', align: L.a || 'center' }));
  } });
  pop();
  push(); translate(x + 220, y + 470); rotate(-.5); shape(spline([[-120, -60], [120, -110], [180, 60], [60, 200], [-150, 160]]), { fill: hand, lw: 8 }); pop();
}

// ———————————————— depth pass: set dressing, flat light shapes, hard shade shapes ————————————————
const lightPoly = (pts, col) => fillOnly(pts, col, { boil: .3 });
function clockFace(x, y, r, h, m, { col = '#efe8d2', rim = '#6b4a3a', sec = null } = {}) {
  shape(ell(x, y, r, r, 30), { fill: col, lw: 7, line: INK, shade: () => fillOnly(ell(x + r * .35, y + r * .35, r * .8, r * .8, 24), 'rgba(0,0,0,.08)', { boil: .2 }) });
  stroke(ell(x, y, r - 8, r - 8, 30).concat([[x + r - 8, y]]), 6, { line: rim });
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; dot(x + Math.cos(a) * r * .78, y + Math.sin(a) * r * .78, 3); }
  const ha = ((h % 12) + m / 60) / 12 * TAU - Math.PI / 2, ma = m / 60 * TAU - Math.PI / 2;
  stroke([[x, y], [x + Math.cos(ha) * r * .5, y + Math.sin(ha) * r * .5]], 7);
  stroke([[x, y], [x + Math.cos(ma) * r * .75, y + Math.sin(ma) * r * .75]], 5);
  if (sec != null) { const sa = sec / 60 * TAU - Math.PI / 2; stroke([[x, y], [x + Math.cos(sa) * r * .8, y + Math.sin(sa) * r * .8]], 3, { line: '#a3242b' }); }
  dot(x, y, 6);
}
function cobweb(x, y, s = 1, fx = 1) {
  push(); translate(x, y); scale(s * fx, s);
  for (let k = 0; k < 5; k++) { const a = k / 4 * Math.PI / 2; stroke([[0, 0], [Math.cos(a) * 120, Math.sin(a) * 120]], 2, { line: 'rgba(230,225,240,.55)', boil: .5 }); }
  for (let r = 30; r <= 110; r += 26) stroke(Array.from({ length: 5 }, (_, k) => { const a = k / 4 * Math.PI / 2; return [Math.cos(a) * r * (k % 2 ? .9 : 1), Math.sin(a) * r * (k % 2 ? .9 : 1)]; }), 2, { line: 'rgba(230,225,240,.45)', boil: .5 });
  pop();
}
// W1: the thana's room
export function thanaDress(t) {
  const P = PAL.thana;
  fillOnly(rect(X0, -1200, X1 - X0, 1250), 'rgba(13,10,30,.22)', { boil: 0 });                       // ceiling shade band
  fillOnly([[X0, 50], [X1, 50], [X1, 110], [X0, 110]], 'rgba(13,10,30,.10)', { boil: 0 });
  lightPoly([[560, 30], [1080, 30], [1300, 560], [340, 560]], 'rgba(232,228,201,.07)');               // the tube's light on the wall
  lightPoly([[1240, 480], [1660, 480], [1560, 880], [1100, 880]], 'rgba(156,198,193,.12)');           // window light falling to the floor
  for (let i = 0; i < 7; i++) { const x = 1150 + i * 62, y0 = 520 + ((t * 300 + hash(i) * 300) % 300); stroke([[x, y0], [x - 14, y0 + 50]], 4, { line: 'rgba(60,80,110,.35)' }); }   // rain shadows running down
  // peeling paint and a crack
  stroke([[1780, 60], [1750, 140], [1790, 210], [1760, 300]], 4, { line: P.wallS });
  // the wall clock, stopped at 2:13
  clockFace(1110, 200, 66, 2, 13, { sec: Math.floor(t) % 60 });
  // a steel cupboard, left
  shape(rect(-60, 330, 210, 560), { fill: '#6e7b86', lw: 8, shade: () => { fillOnly(rect(90, 320, 70, 580), '#58646e', { boil: .3 }); } });
  stroke([[45, 340], [45, 880]], 5); dot(30, 600, 7); dot(60, 600, 7);
  for (let k = 0; k < 3; k++) shape(rect(-40 + k * 60, 300 - k * 10, 50, 34 + k * 10), { fill: ['#c7b98f', '#a8946a', '#d6c9a0'][k], lw: 4 });
  // the inspector's chair back, behind the desk
  shape(rr(1050, 560, 130, 180, 24), { fill: '#3d2f26', lw: 7, shade: () => fillOnly(rr(1130, 550, 60, 200, 18), '#2e231c', { boil: .3 }) });
  // a cobweb in the corner
  cobweb(1700, 40, .8, -1);
}
// W1 desk dressing (in front of Devendra)
export function thanaDeskDress(t) {
  shape(rr(700, 676, 240, 44, 6), { fill: '#2b2a33', lw: 5 }); text('INSP. DEVENDRA', 820, 698, { font: '400 26px VT323', fill: '#d9c9a3' });
  push(); translate(1560, 700); rotate(-.08); shape(rr(-50, -14, 100, 28, 6), { fill: '#3a5a9a', lw: 4 }); shape(rr(-20, -46, 40, 34, 8), { fill: '#6b4a3a', lw: 4 }); pop();   // stamp and pad
  shape(ell(1250, 716, 46, 9, 16), { fill: 'rgba(100,60,30,.35)', lw: 0, line: null });   // an old tea ring
  stroke([[1680, 300], [1640, 900]], 14, { line: '#8a5a30' }); stroke([[1680, 300], [1640, 900]], 4);   // a lathi leaning on the wall
}
// W3: the reception's extra depth
export function receptionDress(t, { bulbSwing = 1 } = {}) {
  const P = PAL.hotel;
  fillOnly(rect(X0, -1200, X1 - X0, 1240), 'rgba(15,8,25,.28)', { boil: 0 });                       // dark ceiling band
  fillOnly(rect(X0, 600, X1 - X0, 34), 'rgba(15,8,25,.25)', { boil: 0 });                           // under the dado rail
  // the staircase going up into the dark, right
  for (let k = 0; k < 7; k++) shape(rect(1700 + k * 70, 830 - k * 70, 400, 70), { fill: k % 2 ? P.wood : P.woodS, lw: 6 });
  stroke([[1700, 640], [2190, 150]], 10, { line: '#4a2a3a' }); stroke([[1700, 640], [2190, 150]], 4);
  for (let k = 0; k < 7; k++) stroke([[1720 + k * 70, 830 - k * 70], [1720 + k * 70, 640 - k * 70]], 5);
  fillOnly([[1700, -200], [2500, -200], [2500, 400], [1900, 300]], 'rgba(15,8,25,.45)', { boil: .3 });     // the top of the stairs is lost in shadow
  // a grandfather clock, stopped at 2:13
  shape(rr(40, 250, 170, 640, 12), { fill: P.woodS, lw: 8, shade: () => fillOnly(rect(150, 240, 70, 660), '#3a2530', { boil: .3 }) });
  shape(rr(70, 640, 110, 200, 40), { fill: '#3a2530', lw: 6 }); shape(ell(125, 790, 26, 26, 14), { fill: '#c9a24a', lw: 5 });   // the pendulum, still
  clockFace(125, 360, 62, 2, 13, { col: '#e8dcbc', rim: '#c9a24a' });
  // cobwebs
  cobweb(1180, 180, .7); cobweb(1640, 180, .7, -1); cobweb(-300, -40, 1.2);
  // the bulb's pool of light on the desk and floor (follows the swing)
  const a = Math.sin(t * 1.7) * .12 * bulbSwing, bx = 960 + Math.sin(a) * 190;
  fillOnly(ell(bx, 650, 520, 70, 40), 'rgba(242,179,61,.10)', { boil: .3 });
  fillOnly(ell(bx, 950, 700, 120, 40), 'rgba(242,179,61,.07)', { boil: .3 });
}
export function moth(t, bulbSwing = 1) {   // a moth circling the bulb, on twos
  const tq = Math.floor(t * 12) / 12, a = Math.sin(t * 1.7) * .12 * bulbSwing;
  const bx = 960 + Math.sin(a) * 190, by = -40 + Math.cos(a) * 190;
  const x = bx + Math.cos(tq * 5) * 70, y = by + Math.sin(tq * 7) * 40, f = Math.floor(t * 24) % 2;
  shape(ell(x, y, 10, 6, 10), { fill: '#d9cfae', lw: 4 }); shape(ell(x - 8, y - 6 + f * 8, 12, 7, 10), { fill: '#efe4c8', lw: 3 });
}
// the hills and trees outside (exteriors)
export function pines(x0, x1, y, h, col, seed = 1) {
  for (let x = x0, i = 0; x < x1; x += 70 + hash(i * seed) * 90, i++) {
    const hh = h * (.7 + hash(i * 3.7 + seed) * .6);
    fillOnly([[x, y - hh], [x + hh * .22, y - hh * .55], [x + hh * .14, y - hh * .55], [x + hh * .3, y], [x - hh * .3, y], [x - hh * .14, y - hh * .55], [x - hh * .22, y - hh * .55]], col, { boil: .4 });
  }
}
export function poles(t, y0, speed = 0, col = '#5a4a3a') {   // telegraph poles and the sagging wire
  const off = (t * speed) % 600;
  for (let x = -1400 - off; x < 3400; x += 600) { stroke([[x, y0 - 380], [x, y0]], 10, { line: col }); stroke([[x - 50, y0 - 350], [x + 50, y0 - 350]], 8, { line: col }); }
  for (let x = -1400 - off; x < 3400; x += 600) stroke(spline([[x, y0 - 350], [x + 300, y0 - 300], [x + 600, y0 - 350]]), 3, { line: col });
}

// ———————————————— richness pass 2: more props, layers, texture ————————————————
function stains(x0, x1, y0, y1, n, col, seed = 1) {   // water damage and grime: hard-edged blotches
  for (let i = 0; i < n; i++) { const x = lerp(x0, x1, hash(i * 7.3 + seed)), y = lerp(y0, y1, hash(i * 3.1 + seed)), r = 18 + hash(i + seed) * 46;
    fillOnly(spline([[x - r, y], [x - r * .3, y - r * .6], [x + r * .7, y - r * .4], [x + r, y + r * .2], [x + r * .2, y + r * .7], [x - r * .6, y + r * .4]]), col, { boil: .3 }); }
}
function planks(x0, x1, y0, y1, step, col) { for (let y = y0 + step; y < y1; y += step) stroke([[x0, y], [x1, y]], 3, { line: col }); }
function grain(x0, x1, y0, y1, col, seed = 1) {   // wood grain flicks
  for (let i = 0; i < 30; i++) { const x = lerp(x0, x1, hash(i * 2.7 + seed)), y = lerp(y0, y1, hash(i * 5.9 + seed)), w = 40 + hash(i + seed) * 90; stroke([[x, y], [x + w * .5, y - 3], [x + w, y + 1]], 2.5, { line: col }); }
}
function smoke(x, y, t, s = 1, col = 'rgba(220,220,230,.45)') {   // a curling wisp, on twos
  const tq = Math.floor(t * 12) / 12;
  for (let k = 0; k < 3; k++) { const u = ((tq * .35 + k / 3) % 1);
    stroke(spline([[x, y - u * 140 * s], [x + Math.sin(u * 6 + tq * 2) * 16 * s, y - (u * 140 + 30) * s], [x - Math.sin(u * 5) * 14 * s, y - (u * 140 + 60) * s]]), 4, { line: col, boil: .6 }); }
}
function ceilingFan(x, y, t, s = 1) {
  push(); translate(x, y); scale(s);
  stroke([[0, -400], [0, -40]], 8); shape(ell(0, -30, 40, 22, 16), { fill: '#6b6a60', lw: 6 });
  const a = Math.floor(t * 12) * .9;
  for (let k = 0; k < 3; k++) { const b = a + k * TAU / 3, c = Math.cos(b); shape([[0, -30], [c * 260, -38 + Math.sin(b) * 14], [c * 250, -18 + Math.sin(b) * 14]], { fill: '#8a887c', lw: 5 }); }
  pop();
}
// W1 interior, more
export function thanaMore(t) {
  const P = PAL.thana;
  stains(-200, 2000, 0, 200, 14, 'rgba(40,46,70,.35)', 3);                // damp near the ceiling
  stains(-200, 2000, 600, 860, 10, 'rgba(30,36,56,.30)', 8);              // scuffs on the lower wall
  planks(X0, X1, 880, 1300, 60, 'rgba(0,0,0,.18)');                       // floor boards
  ceilingFan(820, 40, t, .9);
  // a calendar, December 2026
  push(); translate(650, 250); rotate(-.04); shape(rect(-70, -90, 140, 180), { fill: '#efe8d2', lw: 5, shade: () => fillOnly(rect(-70, -90, 140, 50), '#a3242b', { boil: .2 }) }); text('DEC', 0, -64, { font: '400 34px "Titan One"', fill: '#fff' }); for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) dot(-48 + c * 24, -14 + r * 24, 3.5, '#6a6a6a'); pop();
  // the wireless set on the cupboard, antenna, a blinking lamp
  shape(rr(-30, 240, 150, 64, 8), { fill: '#3e4a3e', lw: 6, shade: () => fillOnly(ell(20, 272, 20, 20, 14), '#2b342b', { boil: .3 }) }); stroke([[90, 240], [150, 120]], 4);
  dot(90, 270, 8, Math.floor(t * 2) % 2 ? '#e0533a' : '#5a2a2a');
  // outside the window: hills and pines behind the rain
  push(); g.save();
  fillOnly(spline([[1240, 400], [1330, 330], [1440, 370], [1560, 300], [1660, 360], [1660, 480], [1240, 480]]), '#3f6966', { boil: .4 });
  pines(1260, 1660, 480, 120, '#2f5250', 11);
  g.restore(); pop();
  stroke([[1240, 140], [1660, 140], [1660, 480], [1240, 480], [1240, 140]], 8); stroke([[1450, 140], [1450, 480]], 6); stroke([[1240, 310], [1660, 310]], 6);
  shape(rect(1220, 480, 460, 24), { fill: '#6b5a48', lw: 6 });                                       // sill
  for (const x of [1270, 1330]) { shape(rr(x - 16, 440, 32, 40, 6), { fill: '#b5762e', lw: 4 }); }     // two empty chai glasses on the sill
}
export function thanaDeskMore(t) {
  // mosquito coil on a tin stand, smoking
  push(); translate(1000, 712); shape(ell(0, 0, 40, 10, 16), { fill: '#8a8a8a', lw: 4 }); stroke(arc(0, -4, 26, 7, 0, TAU * 1.6, 30), 5, { line: '#3e5a2e' }); pop();
  smoke(1018, 700, t, .9);
  // a steel tiffin and a flask
  push(); translate(1180, 712); for (let k = 0; k < 3; k++) shape(rr(-34, -30 - k * 32, 68, 30, 6), { fill: '#b9bec4', lw: 5 }); stroke([[-30, -116], [-30, -132], [30, -132], [30, -116]], 5); pop();
  push(); translate(330, 712); shape(rr(-22, -110, 44, 110, 10), { fill: '#a3242b', lw: 5 }); shape(rr(-18, -128, 36, 20, 6), { fill: '#e9e4d2', lw: 4 }); pop();
  grain(230, 1670, 790, 1080, 'rgba(60,35,20,.45)', 4);
}
// W1 exterior, more
export function thanaExtMore(t) {
  // puddles with the lit window in them
  for (const [x, w] of [[300, 220], [1260, 300], [1700, 160]]) { shape(ell(x, 900, w, 26, 24), { fill: '#2b3756', lw: 5 }); fillOnly(ell(x + 10, 898, w * .4, 8, 14), 'rgba(232,228,201,.35)', { boil: .5 }); }
  // an old police jeep, parked
  push(); translate(1640, 760); shape(rr(-200, -120, 300, 110, 16), { fill: '#4b5a3e', lw: 7, shade: () => fillOnly(rr(-180, -108, 120, 60, 8), '#26302a', { boil: .3 }) });
  shape(rr(-260, -30, 420, 90, 18), { fill: '#56684a', lw: 7 }); for (const x of [-160, 70]) shape(ell(x, 64, 46, 46, 20), { fill: '#1c1326', lw: 6 }); shape(rr(-260, -20, 40, 24, 6), { fill: '#e8e4c9', lw: 4 }); pop();
  // a street lamp by the gate, a flat light cone
  stroke([[420, 260], [420, 880]], 10); stroke([[420, 260], [500, 260]], 8); shape(rr(480, 252, 50, 26, 8), { fill: '#e8e4c9', lw: 5 });
  fillOnly([[480, 278], [530, 278], [640, 880], [380, 880]], 'rgba(232,228,201,.10)', { boil: .3 });
}
// W2 road, more
export function roadMore(t) {
  for (let i = 0; i < 4; i++) { const x = ((t * 40 + i * 400) % 2400) - 300, y = 180 + i * 30 + Math.sin(t * 2 + i) * 10, f = Math.floor(t * 12 + i) % 2; stroke([[x - 16, y - 6 + f * 8], [x, y], [x + 16, y - 6 + f * 8]], 4, { line: '#5a4a3a' }); }   // birds
  push(); translate(560, 820); shape(spline([[-34, 60], [-34, -30], [0, -60], [34, -30], [34, 60]]), { fill: '#efe8d2', lw: 6, shade: () => fillOnly(rect(-40, -70, 80, 40), '#e0b23a', { boil: .2 }) }); text('12', 0, 14, { font: '800 30px "Baloo 2"', fill: INK }); pop();   // the milestone
}
// W3 hotel exterior, more
export function hotelExtFar(t) {
  fillOnly(spline([[X0, 600], [-200, 330], [300, 400], [800, 260], [1300, 360], [1900, 250], [X1, 380], [X1, 700], [X0, 700]]), '#2a1f3a', { boil: .4 });
}
export function hotelExtMore(t, lights) {
  // a dead tree with two crows
  push(); translate(260, 700); stroke([[0, 0], [10, -260]], 22, { line: '#120c1a' }); stroke([[8, -180], [-90, -300]], 12, { line: '#120c1a' }); stroke([[10, -220], [110, -340]], 12, { line: '#120c1a' }); stroke([[-60, -260], [-70, -340]], 7, { line: '#120c1a' });
  for (const [x, y] of [[-80, -300], [100, -332]]) { shape(ell(x, y - 14, 18, 14, 14), { fill: '#120c1a', lw: 3 }); dot(x + 8, y - 18, 3, '#e0533a'); } pop();
  // a fence and the porch steps
  for (let x = 380; x < 1600; x += 60) if (x < 880 || x > 1040) stroke([[x, 700], [x, 640]], 6, { line: '#1a1226' });
  stroke([[380, 660], [880, 660]], 5, { line: '#1a1226' }); stroke([[1040, 660], [1600, 660]], 5, { line: '#1a1226' });
  for (let k = 0; k < 3; k++) shape(rect(880 - k * 20, 700 + k * 18, 160 + k * 40, 18), { fill: '#3a2738', lw: 5 });
}
export function windowWatcher(x, y, lit) {   // someone stands in a lit window, watching
  if (!lit) return; fillOnly(spline([[x + 30, y + 100], [x + 34, y + 50], [x + 55, y + 30], [x + 76, y + 50], [x + 80, y + 100]]), '#2a1a20', { boil: .3 });
}
// W3 reception, more
export function receptionMore(t) {
  const P = PAL.hotel;
  // ceiling beams
  for (let x = -1400; x < 3400; x += 420) shape(rect(x, -200, 60, 230), { fill: '#3a2530', lw: 6 });
  shape(rect(X0, 20, X1 - X0, 30), { fill: '#3a2530', lw: 6 });
  stains(-400, 2200, 40, 200, 16, 'rgba(30,15,40,.35)', 5);
  planks(X0, X1, 890, 1400, 50, 'rgba(0,0,0,.2)');
  // a worn rug in front of the desk
  shape(spline([[300, 1080], [500, 1000], [1420, 1000], [1620, 1080]]), { fill: '#7a2f3a', lw: 6, shade: () => { stroke([[420, 1040], [1500, 1040]], 6, { line: '#c9a24a' }); } });
  // an old tourism poster
  push(); translate(760, 300); rotate(.02); shape(rect(-90, -130, 180, 250), { fill: '#d9c08a', lw: 6, shade: () => { fillOnly(spline([[-90, 40], [-30, -30], [20, 10], [90, -50], [90, 120], [-90, 120]]), '#7a8a6a', { boil: .3 }); fillOnly(ell(40, -70, 26, 26, 16), '#e0533a', { boil: .2 }); } });
  text('MEGHMALLAR', 0, 80, { font: '400 25px "Titan One"', fill: '#3a2530' }); text('· 1972 ·', 0, 106, { font: '400 24px VT323', fill: '#3a2530' }); pop();
  // a bucket catching a leak from the ceiling
  const k = (t * 1.6) % 1;
  push(); translate(1760, 930); shape(spline([[-60, -70], [60, -70], [48, 30], [-48, 30]]), { fill: '#7a8a96', lw: 6, shade: () => fillOnly(rect(10, -80, 60, 120), '#5f6d78', { boil: .3 }) }); shape(ell(0, -70, 60, 14, 20), { fill: '#3e4a56', lw: 5 }); pop();
  if (k < .8) shape(ell(1760, lerp(-20, 860, k / .8), 7, 11, 10), { fill: '#9fc4d8', lw: 3 });
  else stroke(arc(1760, 860, 20 + (k - .8) * 200, 5 + (k - .8) * 40, 0, TAU, 20), 3, { line: '#9fc4d8' });
}
export function receptionFront(t) {   // foreground: a carved pillar, an oil lamp and a coat stand with a dripping raincoat
  shape(rect(-120, -400, 150, 1600), { fill: '#4a2f3a', lw: 8, shade: () => { fillOnly(rect(-20, -420, 60, 1640), '#36222b', { boil: .3 }); for (let y = -300; y < 1100; y += 180) stroke([[-100, y], [10, y]], 5, { line: '#36222b' }); } });
  push(); translate(1590, 628); shape(rr(-26, -10, 52, 20, 6), { fill: '#c9a24a', lw: 4 }); shape(ell(0, -40, 22, 34, 16), { fill: 'rgba(240,230,200,.5)', lw: 4 });
  const f = Math.floor(t * 12) % 3; shape(spline([[0, -70 - f * 3], [10, -48], [0, -36], [-10, -48]]), { fill: '#f2b33d', lw: 3 }); pop();
  // the bell's neighbour: a dusty vase with dead flowers
  push(); translate(400, 628); shape(spline([[-20, 0], [-28, -40], [-14, -70], [14, -70], [28, -40], [20, 0]]), { fill: '#3f6fb0', lw: 5 });
  for (const [dx, h] of [[-20, 120], [0, 150], [22, 110]]) { stroke(spline([[0, -70], [dx * .5, -70 - h * .6], [dx, -70 - h]]), 4, { line: '#5a4a3a' }); shape(ell(dx, -72 - h, 12, 9, 10), { fill: '#6a4a5a', lw: 3 }); } pop();
}
// the cold open's desk around the register: dark wood, a candle, an inkwell
export function registerDesk(t, phase = 'under') {
  if (phase === 'under') { fillOnly(rect(X0, -1200, X1 - X0, 2600), '#2b1d22', { boil: 0 }); planks(X0, X1, -400, 1400, 160, 'rgba(0,0,0,.35)'); grain(-200, 2100, -100, 1200, 'rgba(0,0,0,.25)', 9); return; }
  const fl = Math.floor(t * 12) % 3;
  fillOnly(ell(1900, 300, 460, 340, 40), 'rgba(242,179,61,.10)', { boil: .5 }); fillOnly(ell(1900, 300, 260, 200, 30), 'rgba(242,179,61,.10)', { boil: .5 });
  push(); translate(1910, 330); shape(ell(0, 30, 70, 18, 20), { fill: '#8f7a4a', lw: 5 }); shape(rr(-26, -110, 52, 140, 8), { fill: '#efe4c8', lw: 6 });
  for (const [x, h] of [[-18, 40], [10, 60]]) shape(rr(x, -110, 12, h, 6), { fill: '#efe4c8', lw: 4 });
  stroke([[0, -110], [0, -126]], 4); shape(spline([[0, -170 - fl * 4], [14, -136], [0, -122], [-14, -136]]), { fill: '#f2b33d', lw: 4 }); pop();
  push(); translate(40, 900); shape(spline([[-50, 40], [-56, -10], [-30, -40], [30, -40], [56, -10], [50, 40]]), { fill: '#1c2a4a', lw: 6 }); shape(ell(0, -40, 30, 8, 14), { fill: '#0d0d18', lw: 4 }); stroke([[0, -44], [70, -230]], 8, { line: '#efe4c8' }); pop();
}
