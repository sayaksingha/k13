// board.js: the storyboard (9 key shots) drawn with the film's real drawing code.
// render(t): shot = floor(t); ?mode=cast renders the model sheet instead.
import { clamp, lerp, hash, TAU } from '/core/lib.js';
import { init, frame, g, reset, push, pop, translate, scale, rotate, shape, fillOnly, stroke, ell, rr, rect, spline, text, screenRect, layer, INK, W, H } from './toon.js';
import { CAST, person, phone } from './cast.js';
import * as S from './sets.js';

const cv = document.getElementById('c'); init(cv);
for (const f of ['800 50px "Baloo 2"', '400 40px VT323', '400 40px "Titan One"', '700 40px Caveat']) await document.fonts.load(f);
const MODE = new URLSearchParams(location.search).get('mode') || 'board';

// —— camera: centre (cx, cy) in stage coordinates, zoom z ——
function cam(cx, cy, z = 1, rot = 0) { reset(); translate(W / 2, H / 2); rotate(rot); scale(z); translate(-cx, -cy); }

// —— captions: the cartoon's own subtitles with a speaker pill (STYLE.md §4) ——
function sub(str, who) {
  reset();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.font = '800 50px "Baloo 2"';
  const tw = g.measureText(str).width, pillW = who ? 30 + who.length * 17 : 0;
  const x0 = W / 2 - (tw + pillW + 24) / 2, y = 1000;
  if (who) {
    const C = Object.values(CAST).find(c => c.name === who);
    shape(rr(x0, y - 26, pillW, 46, 23), { fill: C ? C.pill : '#ddd', lw: 5 });
    text(who, x0 + pillW / 2, y - 2, { font: '800 24px "Baloo 2"', fill: INK });
  }
  text(str, x0 + pillW + 24, y, { font: '800 50px "Baloo 2"', fill: '#ffffff', align: 'left', outlineW: 11, outlineCol: '#0d0812' });
}
// —— world tag: a retro-terminal readout, coloured per world ——
function tag(str, col) {
  reset(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.font = '400 44px VT323'; const w = g.measureText(str).width;
  fillOnly(rr(44, 40, w + 56, 62, 8), 'rgba(13,8,18,.78)', { boil: .3 });
  text('▌' + str, 70, 72, { font: '400 44px VT323', fill: col, align: 'left' });
}
function title(t) {
  reset(); g.setTransform(1, 0, 0, 1, 0, 0);
  const pop_ = Math.min(1, Math.floor(clamp(t) * 12) / 4);   // popped in on 12 fps steps
  push(); translate(960, 470); scale(.7 + pop_ * .3);
  text('KAMRA NUMBER 13', 12, 14, { font: '400 150px "Titan One"', fill: '#5a1f2a', outlineW: 16, outlineCol: '#5a1f2a' });
  text('KAMRA NUMBER 13', 0, 0, { font: '400 150px "Titan One"', fill: '#f2b33d', outlineW: 16, outlineCol: '#1c1326' });
  text('ek hotel jo 28 saal pehle jal chuka tha', 0, 120, { font: '800 44px "Baloo 2"', fill: '#efe4c8', outlineW: 9, outlineCol: '#1c1326' });
  pop();
}

// —— the shots ——
const SHOTS = [
  // 1 · Cold open: the register's empty line, title
  { id: '0.2+0.4', lbl: 'INS register → title · push-in · 10 s', draw(t) {
    cam(960, 560, 1.08 + t * .02);
    S.register(t, { rows: [
      { name: 'Ayon Sen', room: '13', date: '17-10-1998', status: '', ink: '#6a6a8a' },
      { name: '', room: '', date: '', status: '' },
    ], pen: 1 });
    title(1);
    sub('Aur ek purana register... jisme aaj bhi ek line khaali hai.', 'NARRATOR');
  } },
  // 2 · Thana: Devendra freezes mid-chew
  { id: '1.4', lbl: 'C Devendra · snap zoom · 2 s', draw(t) {
    cam(980, 520, 1.42);
    S.thana(t);
    person(CAST.devendra, { x: 960, y: 930, s: 1, t, legs: false, eyeS: 1.18, pupil: 3, lid: 0, browUp: 1, brow: .4, mouth: { o: .3, w: .7, sm: -.4 }, pakoda: true,
      holdR: 'receiver', armR: { h: [-10, -100], bend: 50 }, armL: { h: [40, 200], bend: -20 } });
    S.thanaDesk(t, { receiverOff: true, plateX: 560 });
    tag('THANA · 02:13', '#9cc6c1');
    sub('Meghmallar Hotel 28 saal pehle jal chuka hai!', 'DEVENDRA');
  } },
  // 3 · Safar: the group shot through the windscreen
  { id: '2.1', lbl: 'F car interior · slight sway · 8 s', draw(t) {
    cam(960, 540, 1);
    S.carInterior(t);
    person(CAST.saurabh, { x: 1110, y: 880, s: .74, t, legs: false, face: -1, lid: .25, look: [-.3, 0], mouth: { o: 0, sm: -.4 } });
    person(CAST.rahul, { x: 820, y: 840, s: .78, t, legs: false, holdR: 'chips', armR: { h: [60, 60], bend: 30 }, brow: 1, mouth: { o: .55, w: 1.1, sm: -.6 }, look: [.6, -.2] });
    person(CAST.arnab, { x: 560, y: 1130, s: 1, t, legs: false, look: [.2, 0], lid: .5, mouth: { o: 0, sm: -.3 } });
    person(CAST.vikram, { x: 1390, y: 1060, s: 1, t, legs: false, face: -1, look: [-.8, -.2], mouth: { o: .35, sm: .9 }, brow: -.2 });
    S.carFrame(t);
    push(); translate(560, 870); shape(ell(0, 0, 170, 52, 40), { line: '#2a2234', lw: 20 }); pop();   // the steering wheel
    tag('NH-5 · 3 DIN PEHLE', '#8b6b4a');
    sub('Pehle batao, dinner kahan hai?', 'RAHUL');
  } },
  // 4 · Reception: Harinath doesn't blink
  { id: '3.2', lbl: 'M Harinath, OTS Arnab · static · 4 s', draw(t) {
    cam(980, 470, 1.15);
    S.reception(t);
    S.lizard(1520, 110, .2, .7, { t, look: [-1, .5] });
    person(CAST.harinath, { x: 1040, y: 1000, s: 1, t, legs: false, lid: 0, look: [-.7, .1], pupil: 3.2, mouth: { o: 0, sm: .15, w: .8 }, armL: { h: [-20, 220], bend: -10 }, armR: { h: [20, 220], bend: 10 } });
    S.receptionDesk(t, { keys: 5 });
    person(CAST.arnab, { x: 260, y: 1530, s: 1.15, t, legs: false, back: true });
    tag('MEGHMALLAR HOTEL', '#f2b33d');
    sub('Pahadon mein waqt dheere chalta hai, sahab.', 'HARINATH');
  } },
  // 5 · Room 13: the fifth chair is occupied
  { id: '4.10', lbl: 'W reverse · hard cut · 3 s', draw(t) {
    cam(1120, 520, .86);
    S.room13(t, { almirah: 1, clock: [2, 13] });
    S.room13Furniture(t, { beds: false });
    S.table(1250, 900, 1);
    S.chair(1250, 830, .8); S.chair(1020, 900, .9);
    S.chair(1520, 900, .9);
    layer('ayon', .74, () => { cam(1120, 520, .86); person(CAST.ayon, { x: 1560, y: 900, s: .95, t, face: -1, sit: true, look: [1, 0], lid: .15, mouth: { o: 0, sm: .5, skew: .3 }, armR: { h: [70, 150], bend: 30 }, armL: { h: [40, 160], bend: -10 } }); });
    cam(1120, 520, .86);
    const scared = { brow: 1, browUp: 1, eyeS: 1.2, pupil: 3, mouth: { o: .6, w: .8, sm: -.6 }, look: [1, 0] };
    person(CAST.saurabh, { x: 520, y: 930, s: .92, t, nerv: .7, ...scared });
    person(CAST.arnab, { x: 300, y: 940, s: .95, t, nerv: .3, lid: .1, look: [1, 0], mouth: { o: .2, w: .6, sm: -.3 }, brow: .5 });
    person(CAST.rahul, { x: 700, y: 960, s: .92, t, nerv: 1, ...scared, holdR: 'chips', armR: { h: [30, 100], bend: 40 }, sweat: t });
    person(CAST.vikram, { x: 120, y: 950, s: .9, t, nerv: .8, ...scared, mouth: { o: .3, w: .6, sm: .5, skew: .4 } });
    tag('KAMRA 13', '#f2b33d');
    sub('Kitne buddhe ho gaye tum log.', 'AYON');
  } },
  // 6 · The mirror opens: the portal into 1998
  { id: '5.7', lbl: 'W→rush zoom into the mirror · 4 s · NATIVE MOVE', draw(t) {
    cam(1160, 470, 1.25);
    S.room13(t, { clock: [2, 13], mirrorGlow: 1, wash: 1 });
    S.mirror(1160, 380, t, { glow: 1, portal: 1 });
    person(CAST.rahul, { x: 700, y: 1100, s: 1, t, face: 1, lean: .25, stretchX: .88, stretchY: 1.18, eyeS: 1.25, pupil: 3, brow: 1, browUp: 1, mouth: { o: .9, w: .7 }, look: [1, -.5], armL: { h: [140, -120], bend: -20 }, armR: { h: [160, -60], bend: 20 }, holdR: 'chips' });
    person(CAST.vikram, { x: 1640, y: 1100, s: 1, t, face: -1, lean: .25, stretchX: .88, stretchY: 1.18, eyeS: 1.2, pupil: 3, brow: 1, mouth: { o: .7, w: .6 }, look: [1, -.5], armL: { h: [150, -100], bend: -20 }, armR: { h: [170, -40], bend: 20 } });
    tag('KAMRA 13 · 02:13 ↺', '#9ff4ff');
    sub('Tumhe yaad nahi? Chalo... main yaad dilaata hoon.', 'AYON');
  } },
  // 7 · 1998: the adult four watch their younger selves (signature shot)
  { id: '6.2', lbl: 'M signature: same framing, palette swap 1998↔2026 · 10 s', draw(t) {
    cam(1000, 520, .92);
    S.corridor98(t);
    const laugh = { closed: true, mouth: { o: .7, w: 1.1, sm: 1 }, browUp: .5 };
    person(CAST.vikram98, { x: 1000, y: 960, s: .9, t, ...laugh, armR: { h: [70, -210], bend: -30 }, headTilt: -.12 });
    person(CAST.rahul98, { x: 1220, y: 960, s: .9, t, face: -1, ...laugh, headTilt: .15, armR: { h: [70, 150], bend: 40 }, armL: { h: [-40, 150], bend: -40 } });
    person(CAST.ayon, { x: 1430, y: 960, s: .9, t, face: -1, drips: false, mouth: { o: .45, w: 1, sm: 1 }, look: [-1, 0] });
    person(CAST.arnab98, { x: 1640, y: 960, s: .9, t, face: -1, ...laugh, armR: { h: [150, -60], bend: -20 } });
    person(CAST.saurabh98, { x: 1850, y: 960, s: .9, t, face: -1, mouth: { o: .3, sm: .8 }, look: [-1, 0] });
    const sad = { look: [1, .1], lid: .45, brow: .8, mouth: { o: 0, sm: -.5 } };
    person(CAST.rahul, { x: 380, y: 1010, s: .82, t, ...sad, holdR: 'chips', armR: { h: [20, 150], bend: 20 } });
    person(CAST.saurabh, { x: 560, y: 1000, s: .82, t, ...sad });
    person(CAST.vikram, { x: 200, y: 1000, s: .82, t, ...sad });
    person(CAST.arnab, { x: 720, y: 1010, s: .86, t, ...sad, lid: .55 });
    tag('17-10-1998', '#e0533a');
    sub('Main kitna patla tha yaar.', 'RAHUL');
  } },
  // 8 · The mirror shows who Harinath really is
  { id: '7.5', lbl: 'OTS into the mirror · slow push · 6 s', draw(t) {
    cam(960, 480, 1.05);
    S.reception(t, { bulbSwing: .4 });
    S.mirror(820, 420, t, { w: 460, h: 640, reflect: () => {
      fillOnly(rect(-400, -400, 800, 800), '#4a2f53', { boil: 0 });
      person(CAST.harinath, { x: 40, y: 420, s: .78, t, legs: false, charred: true, lid: 0, pupil: 2.5, mouthW: 1.7, mouth: { o: .3, w: 1.2, sm: 1.5 }, look: [-.6, 0] });
    } });
    person(CAST.harinath, { x: 1500, y: 1150, s: 1, t, legs: false, face: -1, lid: 0, pupil: 2.8, look: [1, 0], mouthW: 1.7, mouth: { o: .3, w: 1.2, sm: 1.5 } });
    person(CAST.saurabh, { x: 430, y: 1420, s: 1.15, t, legs: false, back: true });
    person(CAST.vikram, { x: 1130, y: 1440, s: 1.1, t, legs: false, back: true });
    tag('MEGHMALLAR HOTEL', '#f2b33d');
    sub('Yahan... koi check out nahi karta.', 'HARINATH');
  } },
  // 9 · Saurabh's door: backward feet, and the message
  { id: '10.4–10.5', lbl: 'INS under the door + OTS phone · 4 s', draw(t) {
    cam(960, 540, 1);
    S.flatDoor(t, { feet: 1 });
    // the phone in Saurabh's hand, foreground
    push(); translate(1520, 640); rotate(.12);
    shape(rr(-190, -330, 380, 680, 40), { fill: '#24212c', lw: 9, shade: () => {
      fillOnly(rr(-166, -296, 332, 610, 18), '#0f1a2e', { boil: .2 });
      shape(rr(-150, -170, 290, 150, 20), { fill: '#e9eef5', lw: 5 });
      text('Is baar tumne mujhe', -5, -132, { font: '800 26px "Baloo 2"', fill: INK }); text('akela nahi chhoda.', -5, -100, { font: '800 26px "Baloo 2"', fill: INK }); text('Shukriya. — Ayon', -5, -62, { font: '800 22px "Baloo 2"', fill: '#5a5a6a' });
      shape(rr(-150, 10, 290, 190, 20), { fill: '#ffd6d6', lw: 5 });
      text('DARWAZA', -5, 54, { font: '800 38px "Baloo 2"', fill: '#a3242b' }); text('MAT KHOLNA.', -5, 96, { font: '800 38px "Baloo 2"', fill: '#a3242b' }); text('Is baar main', -5, 140, { font: '800 26px "Baloo 2"', fill: INK }); text('nahi hoon.', -5, 172, { font: '800 26px "Baloo 2"', fill: INK });
    } });
    pop();
    push(); translate(1600, 1010); rotate(-.6); shape(spline([[-70, -40], [80, -70], [120, 30], [40, 110], [-90, 90]]), { fill: CAST.saurabh.skin, lw: 7 }); pop();
    tag('KOLKATA · 1 HAFTA BAAD', '#e08a2e');
  } },
];

function modelSheet(t) {
  screenRect('#e8e0cc'); reset();
  const ks = ['arnab', 'rahul', 'saurabh', 'vikram', 'ayon', 'harinath', 'devendra'];
  ks.forEach((k, i) => {
    const C = CAST[k];
    if (k === 'ayon') layer('ms', .74, () => person(C, { x: 150 + i * 270, y: 980, s: .6, t }));
    else person(C, { x: 150 + i * 270, y: 980, s: .6, t, holdR: k === 'devendra' ? 'tea' : k === 'rahul' ? 'chips' : null, armR: k === 'devendra' || k === 'rahul' ? { h: [40, 130], bend: 30 } : undefined, lid: k === 'harinath' ? 0 : undefined });
    reset(); shape(rr(150 + i * 270 - 90, 1010, 180, 44, 22), { fill: C.pill, lw: 5 });
    text(C.name, 150 + i * 270, 1033, { font: '800 26px "Baloo 2"', fill: INK });
  });
  // expressions row: Rahul and Arnab heads
  const ex = [['rahul', { brow: 1, browUp: 1, eyeS: 1.25, pupil: 3, mouth: { o: .9, w: .7 } }, 'darr'], ['rahul', { closed: true, mouth: { o: .6, sm: 1 } }, 'hansi'], ['arnab', { lid: .6, mouth: { o: 0, sm: -.5 } }, 'deadpan'], ['arnab', { lid: .1, brow: 1, mouth: { o: .2, sm: -.8 } }, 'guilt'], ['harinath', { lid: 0, pupil: 2.6, mouth: { o: .2, w: 1.7, sm: 1.2 } }, 'smile'], ['harinath', { charred: true, lid: 0, pupil: 2.5, mouth: { o: .25, w: 1.7, sm: 1.1 } }, 'mirror']];
  ex.forEach(([k, o, l], i) => { person(CAST[k], { x: 200 + i * 300, y: 480, s: .5, t, legs: false, ...o }); reset(); text(l, 200 + i * 300, 520, { font: '400 36px VT323', fill: INK }); });
  reset(); text('KAMRA NUMBER 13 · MODEL SHEET', 960, 52, { font: '400 50px VT323', fill: INK });
}

window.DUR = MODE === 'cast' ? 2 : SHOTS.length;
window.SHOTS = SHOTS.map(s => ({ id: s.id, lbl: s.lbl }));
window.render = t => {
  frame(t);
  if (MODE === 'cast') { modelSheet(t); return; }
  const i = clamp(Math.floor(t), 0, SHOTS.length - 1);
  screenRect('#000'); SHOTS[i].draw(2 + (t - i));
};
window.READY = true;
