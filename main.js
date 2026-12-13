// Kamra Number 13: the film page. render(t) is deterministic; all timing comes from story.js + the recorded voices.
import { clamp, lerp, seg, ss, eo, ei, eio, back, spring, hash, TAU } from '/core/lib.js';
import { init, frame, g, tx, reset, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, rr, rect, spline, noodle, dot, text, screenRect, layer, castShadow, vignette, INK, W, H } from './toon.js';
import { CAST, person, teaGlass, chips, phone } from './cast.js';
import * as S from './sets.js';
import { build, q, CREDITS } from './story.js';

init(document.getElementById('c'));
const QS = new URLSearchParams(location.search);
const J = async f => { try { const r = await fetch(f); if (r.ok) return await r.json(); } catch (e) { } return null; };
const LINES = await J('lines.json'), DURS = (await J('voices/dur.json')) || {}, LIPS = (await J('voices/lips.json')) || {};
const LINE = Object.fromEntries(LINES.map(l => [l.id, l]));
const TL = build(DURS, +(QS.get('part') || 1));
const { VO, SHOTS, T, SFX, CUES, SCN, DUR } = TL;
const VOI = Object.fromEntries(VO.map(v => [v.id, v]));
for (const f of ['800 50px "Baloo 2"', '400 40px VT323', '400 40px "Titan One"', '700 40px Caveat']) await document.fonts.load(f);

// —————————— performance helpers ——————————
const KEY = { ARNAB: 'arnab', RAHUL: 'rahul', SAURABH: 'saurabh', VIKRAM: 'vikram', DEVENDRA: 'devendra', HARINATH: 'harinath', AYON: 'ayon' };
// the speaker's mouth from the voice envelope (stepped at 12 fps, sampled at 24)
function talk(key, t) {
  const tq = q(t);
  for (const v of VO) {
    if (KEY[LINE[v.id].who] !== key) continue;
    if (tq >= v.t0 && tq < v.t0 + v.d) {
      const lp = LIPS[v.id], k = Math.floor((tq - v.t0) * 24), o = lp ? (lp[k] ?? 0) : .5;
      return { o, w: .85 + .25 * Math.sin(k * 1.7) * o, talking: true, id: v.id };
    }
  }
  return { o: 0, w: 1, talking: false };
}
const speaking = (t, key) => talk(key, t).talking;
function blinkOf(key, t) {   // a two-frame blink every few seconds, per character
  const k = Math.floor(t * 12), seed = key.length * 13.7 + key.charCodeAt(0);
  const per = 34 + Math.floor(hash(seed) * 20), ph = Math.floor(hash(seed + 1) * per);
  const m = (k + ph) % per; return m === 0 || m === 1;
}
// a character, alive: blink, breathe on twos, mouth from the voice, head nods while talking
function A(key, t, o = {}) {
  const m = talk(key, t), tq = q(t), C = CAST[key];
  const mouth = { o: m.o * (o.mouthGain ?? 1), w: m.w, sm: 0, ...(o.mouth || {}) };
  if (m.talking) mouth.o = Math.max(mouth.o * .3, m.o * (o.mouthGain ?? 1));
  return {
    t, blink: o.noBlink ? false : blinkOf(key, t), bob: Math.sin(tq * 2.2 + key.length) * 3,
    headTilt: (o.headTilt || 0) + (m.talking ? (m.o - .3) * .08 : 0), ...o, mouth,
  };
}
const P_ = (key, t, o) => person(CAST[key], A(key, t, o));
// a hard cast shadow on the wall behind a character, set by the world's light
let WORLD = 'black';
function shadowOf(x, y, t) {
  if (WORLD === 'thana') return { dx: 80, dy: -24, s: 1.04, a: .45 };
  if (WORLD === 'hotel') { const bx = 960 + Math.sin(Math.sin(t * 1.7) * .12) * 190; return { dx: (x - bx) * .22, dy: -46, s: 1.16, a: .52 }; }   // the swinging bulb makes the shadows loom and sway
  return null;
}
function PS(key, t, o) {
  const sh = shadowOf(o.x, o.y, t);
  if (sh && !o.back) castShadow('sh', sh.a, '#0b0716', () => { push(); translate(o.x + sh.dx, o.y + sh.dy); scale(sh.s); translate(-o.x, -o.y); P_(key, t, { ...o, nerv: 0 }); pop(); });
  P_(key, t, o);
}

// —————————— camera ——————————
let CAM = { cx: 960, cy: 540, z: 1, rot: 0 };
function cam(cx, cy, z = 1, rot = 0, shake = 0, t = 0) {
  CAM = { cx, cy, z, rot };
  reset(); translate(W / 2, H / 2);
  if (shake) { const f = Math.floor(t * 24); translate((hash(f) - .5) * shake * 2, (hash(f + 77) - .5) * shake * 2); }
  if (rot) rotate(rot); scale(z); translate(-cx, -cy);
}
const reapply = () => cam(CAM.cx, CAM.cy, CAM.z, CAM.rot);

// —————————— texts on screen (for readcheck) ——————————
let NOTES = [];
function note(id, str, x0, y0, x1, y1) {   // a stage box → screen box through the current transform
  const P = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => tx(x, y));
  NOTES.push({ id, text: str, x0: Math.min(...P.map(p => p[0])), y0: Math.min(...P.map(p => p[1])), x1: Math.max(...P.map(p => p[0])), y1: Math.max(...P.map(p => p[1])) });
}

// —————————— props drawn only here ——————————
function carSmall(x, y, s, { tail = 1, dark = 0 } = {}) {   // the friends' car from behind
  push(); translate(x, y); scale(s);
  shape(rr(-150, -150, 300, 120, 40), { fill: dark ? '#2a2230' : '#7a8a9a', lw: 8, shade: () => fillOnly(rr(-110, -136, 220, 60, 16), dark ? '#151019' : '#3e4652', { boil: .3 }) });
  shape(rr(-170, -60, 340, 110, 22), { fill: dark ? '#2a2230' : '#5f6f80', lw: 8 });
  for (const sx of [-1, 1]) shape(rr(sx * 120 - 26, -40, 52, 26, 8), { fill: tail ? '#e0533a' : '#5a2a2a', lw: 5 });
  shape(rr(-50, -10, 100, 30, 4), { fill: '#e9e4d2', lw: 4 }); text('WB 13', 0, 6, { font: '400 26px VT323', fill: INK });
  for (const sx of [-1, 1]) shape(rr(sx * 120 - 30, 40, 60, 40, 10), { fill: '#1c1326', lw: 6 });
  pop();
}
function wheel(t) { push(); translate(560, 870); shape(ell(0, 0, 170, 52, 40), { line: '#2a2234', lw: 20 }); pop(); }
function shards(x, y, u) {   // the tea glass breaking: flat shards and a tea splash, on twos
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * (.1 + .8 * hash(i * 3.1)), sp = 300 + 400 * hash(i * 7.7), uu = q(u);
    const px = x + Math.cos(a) * sp * uu, py = y + Math.sin(a) * sp * uu + 900 * uu * uu;
    push(); translate(px, py); rotate(uu * 8 * (hash(i) - .5)); shape([[-14, -8], [16, -12], [6, 14]], { fill: '#dfe9ec', lw: 4 }); pop();
  }
  const sp = eo(clamp(u * 3)); fillOnly(ell(x, y + 20, 40 + 150 * sp, 10 + 22 * sp, 22), '#b5762e', { boil: .5 });
  for (let i = 0; i < 6; i++) { const a = -Math.PI * (.15 + .7 * hash(i * 9.1)), r = 220 * eo(clamp(u * 2.5)); fillOnly(ell(x + Math.cos(a) * r, y + Math.sin(a) * r * .6 + 500 * u * u, 14, 12, 10), '#b5762e', { boil: .5 }); }
}
function zzz(x, y, t) { for (let k = 0; k < 3; k++) { const u = ((q(t) * .5 + k / 3) % 1); text('z', x + u * 80 + k * 8, y - u * 160, { font: `800 ${30 + u * 40}px "Baloo 2"`, fill: '#e8e4c9', outlineW: 6, outlineCol: INK }); } }
function title(t, t0) {
  const u = t - t0, pop_ = Math.min(1, Math.floor(clamp(u) * 12) / 4);   // popped in on 12 fps steps
  reset(); push(); translate(960, 470); scale(.7 + pop_ * .3);
  if (u > .05) {
    text('KAMRA NUMBER 13', 12, 14, { font: '400 150px "Titan One"', fill: '#5a1f2a', outlineW: 16, outlineCol: '#5a1f2a' });
    text('KAMRA NUMBER 13', 0, 0, { font: '400 150px "Titan One"', fill: '#f2b33d', outlineW: 16, outlineCol: '#1c1326' });
    note('title', 'KAMRA NUMBER 13', -620, -80, 620, 60);
  }
  if (u > .8) { text('ek hotel jo 28 saal pehle jal chuka tha', 0, 120, { font: '800 44px "Baloo 2"', fill: '#efe4c8', outlineW: 9, outlineCol: '#1c1326' }); note('title2', 'ek hotel jo 28 saal pehle jal chuka tha', -420, 90, 420, 150); }
  pop();
}

// —————————— staging per set ——————————
// the car: through the windscreen (storyboard shot 3). Heads for close-ups.
const CAR = {
  saurabh: { x: 1110, y: 880, s: .74, face: -1, head: [1110, 500] },
  rahul: { x: 820, y: 840, s: .78, face: 1, head: [820, 490] },
  arnab: { x: 560, y: 1130, s: 1, face: 1, head: [560, 590] },
  vikram: { x: 1390, y: 1060, s: 1, face: -1, head: [1390, 600] },
};
function lookAt(from, to) { if (!to || from === to) return [0, 0]; const a = CAR[from], b = CAR[to]; return [clamp((b.head[0] - a.head[0]) / 300 * (a.face), -1, 1) * .9, clamp((b.head[1] - a.head[1]) / 300, -.6, .6)]; }
function currentSpeaker(t, keys) {   // who spoke last (within the scene) among keys
  let best = null;
  for (const v of VO) { const k = KEY[LINE[v.id].who]; if (keys.includes(k) && v.t0 <= t + .05 && v.t0 > t - 12) best = { k, t0: v.t0 }; }
  return best;
}
function carShot(t, u, o = {}) {
  const sp = currentSpeaker(t, ['arnab', 'rahul', 'saurabh', 'vikram']);
  let focus = o.focus || (sp && t < sp.t0 + 8 ? sp.k : null);
  if (o.group) focus = null;
  // whip between speakers: a fast move over 0.2 s
  const prevSp = (() => { let p = null; for (const v of VO) { const k = KEY[LINE[v.id].who]; if (CAR[k] && sp && v.t0 < sp.t0 - .01) p = k; } return p; })();
  const tgt = k => k ? [CAR[k].head[0], CAR[k].head[1] + 70, (o.z || 2.4) / Math.max(.8, CAR[k].s)] : [960, 560, 1];
  const a = tgt(o.focus ? focus : prevSp), b = tgt(focus), w = o.focus ? 1 : ss(seg(t, sp ? sp.t0 - .12 : 0, sp ? sp.t0 + .12 : 1));
  const push_ = o.push ? u * o.push : 0;
  cam(lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w) + push_, 0, 0, t);
  const sway = Math.sin(t * 1.3) * 6 * (o.still ? 0 : 1);
  translate(0, sway);
  S.carInterior(o.still ? 0 : t);
  const lookV = T.lookV != null && t >= T.lookV && t < T.lookV + 2.6;
  const look = k => lookV && k !== 'vikram' ? lookAt(k, 'vikram') : (sp && sp.k !== k && t < sp.t0 + 8 ? lookAt(k, sp.k) : [0, -.05]);
  const silent = o.silent || {};
  const base = k => ({ x: CAR[k].x, y: CAR[k].y, s: CAR[k].s, face: CAR[k].face, legs: false, look: look(k) });
  P_('saurabh', t, { ...base('saurabh'), lid: .2, mouth: { sm: -.3 }, ...(silent.saurabh || {}) });
  P_('rahul', t, { ...base('rahul'), holdR: 'chips', armR: { h: [60, 60], bend: 30 }, brow: .6, mouth: { sm: -.2 }, ...(silent.rahul || {}) });
  P_('arnab', t, { ...base('arnab'), lid: .48, mouth: { sm: -.3 }, ...(silent.arnab || {}) });
  P_('vikram', t, { ...base('vikram'), mouth: { sm: .6 }, brow: -.2, ...(silent.vikram || {}) });
  if (!o.still) for (const ph of [0, .5]) { const u = ((t * .7 + ph) % 1); const x = lerp(-600, 2600, u); fillOnly([[x, -200], [x + 90, -200], [x - 160, 1300], [x - 250, 1300]], 'rgba(20,12,24,.16)', { boil: .2 }); }   // poles' shadows sweep across
  S.carFrame(t);
  wheel(t);
  // dashboard: a tissue box and a nodding dog
  shape(rr(1380, 852, 150, 50, 8), { fill: '#e9e4d2', lw: 5, shade: () => fillOnly(rect(1380, 852, 150, 12), '#3f6fb0', { boil: .2 }) });
  const nod = Math.sin(q(t) * 6) * .25; push(); translate(1180, 870); shape(rr(-34, -24, 68, 40, 14), { fill: '#c9862e', lw: 5 }); translate(26, -30); rotate(nod); shape(ell(0, -12, 26, 22, 16), { fill: '#c9862e', lw: 5 }); dot(8, -16, 4); shape(ell(-16, -6, 8, 16, 10), { fill: '#8a5a20', lw: 3 }); pop();
}

// the reception: Harinath behind the desk; the friends' reverse shot in front of the staff photo
function harinath(t, o = {}) {
  PS('harinath', t, { x: 1040, y: 1000, s: 1, legs: false, lid: 0, look: [-.7, .1], pupil: 3.2, noBlink: true, mouth: { sm: .2, w: .8 }, armL: { h: [-20, 220], bend: -10 }, armR: { h: [20, 220], bend: 10 }, mouthGain: .8, ...o });
}
const FR = { vikram: [360, 1080, .92], rahul: [610, 1090, .92], arnab: [900, 1080, .95], saurabh: [1160, 1080, .92] };
function friendsRev(t, o = {}) {
  S.reception(t, { bulbSwing: .6 });
  const sp = currentSpeaker(t, ['arnab', 'rahul', 'saurabh', 'vikram', 'harinath']);
  for (const k of ['vikram', 'rahul', 'arnab', 'saurabh']) {
    const [x, y, s] = FR[k], ex = (o[k] || {});
    let look = [.5, -.1];   // towards the desk, off right
    if (sp && sp.k !== 'harinath' && sp.k !== k && t < sp.t0 + 6) look = [clamp((FR[sp.k][0] - x) / 400, -1, 1), 0];
    PS(k, t, { x, y, s, legs: false, look, face: 1, holdR: k === 'rahul' ? 'chips' : null, armR: k === 'rahul' ? { h: [40, 110], bend: 30 } : undefined, ...ex });
  }
  // the desk's near edge, foreground
  shape(rect(-400, 1010, 2700, 160), { fill: S.PAL.hotel.wood, lw: 8 });
}

// —————————— the shots ——————————
const SH = {
  black(t) { screenRect('#000'); },
  regPush(t, u) {
    cam(960, 540, .88 + u * .016);
    S.register(t, { rows: REG_ROWS_OPEN });
    regNotes();
  },
  regLine(t, u) {
    cam(700, 590, 1.85 + u * .02);
    S.register(t, { rows: REG_ROWS_OPEN, pen: 3 });
    regNotes();
  },
  title(t, u, sh) {
    cam(700, 590, 1.93);
    S.register(t, { rows: REG_ROWS_OPEN, pen: 3 });
    screenRect('#0d0812', .72);
    const sk = Math.max(0, 1 - u * 3) * 10, f = Math.floor(t * 24);
    reset(); translate((hash(f) - .5) * sk, (hash(f + 9) - .5) * sk);
    title(t, sh.t0);
  },
  thanaExt(t, u) { cam(960, 470, 1.28 - u * .055); S.thanaExt(t); },
  devSleep(t, u) {
    cam(980, 560, 1.18); S.thana(t);
    const tq = q(t), sn = .5 + .5 * Math.sin(tq * 2.4);
    PS('devendra', t, { x: 960, y: 930, s: 1, legs: false, closed: true, headTilt: .28, lean: .06, pakoda: true, noBlink: true, mouth: { o: .15 + .35 * sn, w: .7, sm: -.2 }, armL: { h: [60, 150], bend: -30 }, armR: { h: [-60, 150], bend: 30 } });
    S.thanaDesk(t, { plateX: 600 });
    zzz(1100, 360, t);
  },
  phoneRing(t, u) {
    const ring = Math.sin(u * TAU * 1.0) > 0 ? 1 : 0;   // ring bursts once a second
    cam(1390, 640, 2.4, 0, ring * 9, t); S.thana(t); S.thanaDesk(t, { ring, plateX: 600 });
    if (ring) for (let k = 0; k < 3; k++) stroke(arc(1390, 600, 120 + k * 40, 70 + k * 30, -2.4, -.7, 10), 6, { line: '#e8e4c9' });
  },
  devCall(t, u, sh, o = {}) {
    cam(980, 540, 1.22); S.thana(t);
    const m = talk('devendra', t), chew = m.talking ? 0 : (o.noChew ? 0 : .25 * Math.abs(Math.sin(q(t) * 9)));
    PS('devendra', t, { x: 960, y: 930, s: 1, legs: false, lid: .3, pakoda: true, holdL: 'receiver', armL: { h: [-30, -150], bend: -60 }, armR: { h: [40, 200], bend: 20 }, look: [.3, 0], mouth: { o: chew, sm: -.1 }, brow: o.brow ?? 0, ...(o.p || {}) });
    S.thanaDesk(t, { receiverOff: true, plateX: 600 });
  },
  devFreeze(t, u) {
    const z = lerp(1.22, 1.58, eo(seg(u, 0, .14)));
    cam(980, 500, z); S.thana(t);
    PS('devendra', t, { x: 960, y: 930, s: 1, legs: false, eyeS: 1.18, pupil: 3, lid: 0, browUp: 1, brow: .4, pakoda: true, mouth: { o: .3, w: .7, sm: -.4 }, holdL: 'receiver', armL: { h: [-30, -150], bend: -60 }, armR: { h: [40, 200], bend: 20 }, noBlink: u < 1.2 });
    S.thanaDesk(t, { receiverOff: true, plateX: 600 });
  },
  devCall2(t, u, sh) { SH.devCall(t, u, sh, { brow: .7, noChew: true, p: { eyeS: 1.1, lid: .1, sweat: t } }); },
  devWait(t, u) {
    cam(980, 470, 1.55); S.thana(t);
    PS('devendra', t, { x: 960, y: 930, s: 1, legs: false, eyeS: 1.12, lid: .05, brow: .8, browUp: .5, holdL: 'receiver', armL: { h: [-30, -150], bend: -60 }, armR: { h: [40, 200], bend: 20 }, mouth: { o: 0, sm: -.6 }, sweat: t, nerv: T.silence && t > T.silence ? .25 : 0 });
    S.thanaDesk(t, { receiverOff: true, plateX: 600 });
  },
  devPush(t, u) {
    cam(980, 450, 1.6 + u * .06); S.thana(t);
    PS('devendra', t, { x: 960, y: 930, s: 1, legs: false, eyeS: 1.25, pupil: 2.6, lid: 0, brow: 1, browUp: 1, holdL: 'receiver', armL: { h: [-30, -150], bend: -60 }, armR: { h: [40, 200], bend: 20 }, mouth: { o: .35, w: .6, sm: -.7 }, sweat: t, nerv: .4, noBlink: true });
    S.thanaDesk(t, { receiverOff: true, plateX: 600 });
  },
  callerID(t, u) {
    cam(960, 540, 1 + u * .03);
    screenRect(S.PAL.thana.wall);
    // the old desk phone's caller-ID window, over Devendra's shoulder
    shape(rr(360, 300, 1200, 640, 40), { fill: '#2b2a33', lw: 10, shade: () => fillOnly(rr(360, 760, 1200, 200, 40), '#1f1e26', { boil: .3 }) });
    shape(rr(470, 380, 980, 330, 16), { fill: '#a9c4a0', lw: 8 });
    const tq = q(t);
    text('INCOMING · 02:13', 960, 440, { font: '400 52px VT323', fill: '#2a3a2a' });
    text('MEGHMALLAR HOTEL', 960, 540, { font: '400 92px VT323', fill: '#1c2a1c' });
    text('— RECEPTION —', 960, 630, { font: '400 60px VT323', fill: '#1c2a1c' });
    note('cid', 'INCOMING 02:13 MEGHMALLAR HOTEL RECEPTION', 470, 400, 1450, 670);
    for (let k = 0; k < 6; k++) shape(rr(500 + k * 160, 790, 120, 70, 14), { fill: '#45434f', lw: 6 });
    // shoulder and ear, foreground left
    shape(ell(150, 1010, 360, 260, 40), { fill: CAST.devendra.top, lw: 9 });
    shape(ell(250, 640, 120, 170, 30), { fill: CAST.devendra.skin, lw: 9, shade: () => fillOnly(ell(300, 640, 50, 90, 16), CAST.devendra.skinS, { boil: .3 }) });
  },
  teaFall(t, u) {
    // the stare, then the glass slips out of frame on twos; the crash lands a beat later, off screen
    cam(980, 500, 1.32); S.thana(t);
    const uu = q(u), hold = uu < .2;
    PS('devendra', t, { x: 960, y: 930, s: 1, legs: false, eyeS: 1.28, pupil: 2.4, lid: 0, brow: 1, browUp: 1, mouth: { o: .55, w: .6, sm: -.5 }, armR: { h: [60, 90], bend: 60 }, armL: { h: [40, 200], bend: -20 }, holdR: hold ? 'tea' : null, sweat: t, noBlink: true, nerv: .15 });
    if (!hold && uu < .7) teaGlass(1100, 640 + 1400 * (uu - .2) ** 2, (uu - .2) * 7, 1.1);   // falls behind the desk
    S.thanaDesk(t, { receiverOff: true, plateX: 600 });
  },
  devStare(t, u) {
    cam(980, 500, 1.32 + u * .01); S.thana(t);
    PS('devendra', t, { x: 960, y: 930, s: 1, legs: false, eyeS: 1.28, pupil: 2.4, lid: 0, brow: 1, browUp: 1, mouth: { o: .55, w: .6, sm: -.5 }, armR: { h: [40, 80], bend: 60 }, armL: { h: [40, 200], bend: -20 }, sweat: t, noBlink: true, nerv: .15 });
    S.thanaDesk(t, { receiverOff: true, plateX: 600 });
  },
  roadWide(t, u) {
    cam(960, 540, 1.02 + u * .01); S.roadWide(t, { fog: .12, sign: false });
    carSmall(960, lerp(980, 720, ss(seg(u, 0, 9))), lerp(1.2, .55, ss(seg(u, 0, 9))));
  },
  car(t, u) { carShot(t, u); },
  car2(t, u) { carShot(t, u, { silent: { arnab: { lid: .3, brow: .8 }, saurabh: { look: [1, 0] }, vikram: { mouth: { sm: -.3 }, look: [-1, 0] } } }); },
  car3(t, u) { carShot(t, u); },
  bookingIns(t, u) {
    cam(960, 540, 1); S.carInterior(t); screenRect('#2a2230', .55);
    cam(960, 540, 1 + clamp(u / 8) * .14);
    S.phoneScreen([
      { t: 'Booking Confirmed', y: -250, f: '800 50px "Baloo 2"', c: '#1c1326' },
      { t: 'Meghmallar Hotel', y: -175, f: '800 46px "Baloo 2"', c: '#1c1326' },
      { t: 'Room 13 · Guests: 4', y: -105, f: '800 42px "Baloo 2"', c: '#1c1326' },
      { t: 'Check-in: Tonight', y: -35, f: '800 42px "Baloo 2"', c: '#a3242b' },
      { t: '2:13 AM', y: 70, f: '400 48px VT323', c: '#cfe8ff' },
    ], { x: 960, y: 560, s: .88, rot: -.03, head: 'Unknown number', bubble: [-240, -320, 480, 340] });
    note('book', 'Booking Confirmed Meghmallar Hotel Room 13 Guests: 4 Check-in: Tonight 2:13 AM Unknown number', 700, 100, 1220, 650);
  },
  knuckles(t, u) { carShot(t, u, { focus: 'arnab', z: 2.7, push: .1, silent: { arnab: { lid: .05, brow: 1, browUp: .2, eyeS: 1.1, pupil: 3.2, look: [0, -.05], mouth: { o: 0, sm: -.7, w: .8 }, sweat: t, nerv: .2 } } }); },
  rahulCar(t, u) { carShot(t, u, { focus: 'rahul', z: 2.3 }); },
  rahulCar2(t, u) { carShot(t, u, { focus: 'rahul', z: 2.45, silent: { rahul: { armL: { h: [60, 60], bend: -30 }, brow: 1, browUp: .6 } } }); },
  signFog(t, u) { const k = clamp(u / 7) * .6; cam(1380 - k * 260, 640, 1.75); S.roadWide(t, { fog: .1, sign: true, truck: k }); note('sign', 'MEGHMALLAR GAON 12 KM · SURAJ DHALNE KE BAAD AAGE MAT JAANA', 1220 - k * 260, 490, 1620 - k * 260, 740); },
  carStop(t, u) {
    cam(960, 560, 1.05); S.roadWide(t, { fog: .55, sign: false });
    screenRect('#3a2c48', .35);
    carSmall(960, 820, .9, { tail: u < .5 ? 1 : 0 });
  },
  gps(t, u) {
    cam(960, 540, 1); screenRect('#2a2230');
    shape(rr(300, 220, 1320, 680, 50), { fill: '#24212c', lw: 10, shade: () => {
      fillOnly(rr(340, 260, 1240, 600, 22), '#d6d2c2', { boil: .2 });
      for (let k = 0; k < 7; k++) stroke([[340 + k * 200, 260], [300 + k * 220, 860]], 10, { line: '#efece2' });
      stroke(spline([[420, 840], [700, 700], [900, 620], [1040, 520], [1200, 470]]), 22, { line: '#6b8fc9' });
      shape(spline([[1200, 470], [1170, 400], [1200, 360], [1230, 400]]), { fill: '#e0533a', lw: 6 });
    } });
    shape(rr(560, 300, 800, 110, 20), { fill: '#3fb0a0', lw: 7 });
    text('YOU HAVE ARRIVED', 960, 356, { font: '800 64px "Baloo 2"', fill: '#ffffff', outlineW: 8, outlineCol: INK });
    note('gps', 'YOU HAVE ARRIVED', 560, 300, 1360, 410);
  },
  hotelLights(t, u) {
    cam(960, 520, 1.05); S.hotelExt(t, { lights: seg(u, 1.0, 5.2), fog: .3 });
    g.globalAlpha = 1 - ss(seg(u, 0, 2.4)); fillOnly(rect(-600, -400, 3100, 1900), S.PAL.safar.fog, { boil: 0 }); g.globalAlpha = 1;
    carSmall(980, 1120, 1.1, { tail: 0, dark: 1 });
    if (u > 2.4) note('hsign', 'MEGHMALLAR HOTEL', 760, 150, 1160, 212);
  },
  vikramC(t, u) { carShot(t, u, { focus: 'vikram', z: 2.3, push: .08, still: true, silent: { vikram: { mouth: { sm: -.5 }, brow: .7, lid: .2 }, arnab: { lid: .1, brow: 1 } } }); },

  recWide(t, u) {
    cam(980, 470, 1.0); S.reception(t, { bulbSwing: 1 });
    S.lizard(1520, 110, .2, .7, { t, look: [-1, .5] });
    harinath(t);
    S.receptionDesk(t, { keys: 0 }); S.receptionFront(t);
    const walkIn = ss(seg(u, 0, 2.6));
    for (const [k, x, y, s] of [['rahul', 200, 1330, 1.0], ['saurabh', 470, 1360, 1.05], ['arnab', 740, 1400, 1.1], ['vikram', 1560, 1370, 1.05]]) P_(k, t, { x: x - (1 - walkIn) * 300, y, s, legs: false, back: true, bob: Math.abs(Math.sin(q(t) * 6)) * 10 * (1 - walkIn) });
  },
  harStill(t, u) {
    cam(1040, 470, 1.3); S.reception(t); S.lizard(1520, 110, .2, .7, { t, look: [-1, .5] });
    harinath(t); S.receptionDesk(t, { keys: 0 }); S.receptionFront(t);
    P_('arnab', t, { x: 330, y: 1530, s: 1.15, legs: false, back: true });
  },
  recFriends(t, u) { cam(760, 560, 1.0); friendsRev(t); },
  harM(t, u) { cam(1040, 500, 1.3); S.reception(t); harinath(t); S.receptionDesk(t, { keys: 0 }); S.receptionFront(t); },
  harM2(t, u) { cam(1040, 480, 1.38); S.reception(t); harinath(t, { mouth: { sm: .5, w: .9 } }); S.receptionDesk(t, { keys: 0 }); S.receptionFront(t); },
  rahulWhisper(t, u) {
    cam(480, 560, 1.75); friendsRev(t, { rahul: { face: -1, lean: -.12, look: [1, 0], armL: { h: [-60, -60], bend: -40 }, brow: .8, mouthGain: .7 }, vikram: { look: [1, 0], mouth: { sm: -.4 }, brow: .4 } });
  },
  photoA(t, u) { cam(960, 540, 1); photo(t, true); },
  harB(t, u) { cam(960, 540, 1); photo(t, false); },
  saurabhC(t, u) { cam(1160, 520, 1.8); friendsRev(t, { saurabh: { look: [1, -.05], brow: .5, armL: { h: [-30, -150], bend: -40 } } }); },
  regIns(t, u) {
    cam(780, 500, 1.35 + u * .06);
    const n = Math.floor(clamp((q(u) - 1) / 1.6) * 5);
    S.register(t, { rows: [...REG_ROWS_HOTEL, { name: 'Arnab'.slice(0, n), room: '', date: '', status: '' }], pen: 2 });
    note('reg2', 'Ayon Sen 13 17-10-1998', 220, 420, 1300, 520);
  },
  keys(t, u) {
    cam(1230, 560, 2.0); S.reception(t, { bulbSwing: .4 }); S.receptionDesk(t, { keys: 0 }); S.receptionFront(t);
    const B = 60 / 84;
    for (let i = 0; i < 5; i++) {
      const tk = .4 + i * B; if (u < tk) continue;
      const d = back(seg(q(u), tk, tk + .16), 2.2), x = 1070 + i * 80;
      push(); translate(x, 628 - (1 - d) * 140); rotate(.25 + i * .05); scale(1.7);
      shape(ell(0, -14, 12, 12, 12), { line: '#c9a24a', lw: 5, fill: null }); shape(rr(-11, -4, 22, 34, 5), { fill: i === 4 ? '#e0533a' : '#c9a24a', lw: 4 });
      pop();
      text(String(i + 1), x, 520, { font: '400 64px VT323', fill: i === 4 ? '#e0533a' : '#f3e3c3', outlineW: 7, outlineCol: INK });
    }
    note('keys', '1 2 3 4 5', 1040, 490, 1420, 550);
  },
  recFriends2(t, u) { cam(420, 560, 1.5); friendsRev(t, { vikram: { mouth: { sm: .5 }, armR: { h: [80, 60], bend: 40 } } }); },
  harC(t, u) { cam(1040, 450, 1.65 + u * .02); S.reception(t); harinath(t, { look: [-.4, .05] }); S.receptionDesk(t, { keys: 5 }); S.receptionFront(t); },
  rahulC3(t, u) { cam(610, 560, 1.8); friendsRev(t, { rahul: { armR: { h: [40, 110], bend: 30 }, armL: { h: [-30, 120], bend: -30 }, brow: 1, browUp: .5 } }); },
  lizard(t, u) {
    cam(1480, 150, 3.0); S.reception(t);
    const go = ss(seg(u, .5, 1.3));
    S.lizard(1520 + go * 260, 110 - go * 120, .2 - go * .6, .7, { t, look: go > 0 ? [1, -.5] : [-1, .5] });
  },
  harPush(t, u) { cam(1040, 470, 1.25 + u * .045); S.reception(t, { bulbSwing: .6 }); harinath(t, { look: [-.3, .05], mouth: { sm: .1, w: .8 } }); S.receptionDesk(t, { keys: 5 }); S.receptionFront(t); },
  end1(t, u) {
    screenRect('#0d0812');
    reset(); push(); translate(960, 430); scale(.62);
    text('KAMRA NUMBER 13', 12, 14, { font: '400 150px "Titan One"', fill: '#5a1f2a', outlineW: 16, outlineCol: '#5a1f2a' });
    text('KAMRA NUMBER 13', 0, 0, { font: '400 150px "Titan One"', fill: '#f2b33d', outlineW: 16, outlineCol: '#1c1326' });
    pop();
    if (u > .4) { text('HISSA 1 · KHATAM', 960, 600, { font: '400 64px VT323', fill: '#efe4c8' }); note('end1', 'HISSA 1 · KHATAM', 760, 570, 1160, 630); }
    if (u > 1.0) { text('Kamra terah ka darwaza... agle hisse mein khulega.', 960, 700, { font: '800 44px "Baloo 2"', fill: '#efe4c8', outlineW: 8, outlineCol: INK }); note('end2', 'Kamra terah ka darwaza... agle hisse mein khulega.', 470, 670, 1450, 730); }
  },
};
const REG_ROWS_OPEN = [
  { name: 'K. Bose', room: '9', date: '15-10-1998', status: 'CHECKED OUT', statusInk: '#6a6a8a', ink: '#6a6a8a' },
  { name: 'P. Sharma', room: '4', date: '16-10-1998', status: 'CHECKED OUT', statusInk: '#6a6a8a', ink: '#6a6a8a' },
  { name: 'Ayon Sen', room: '13', date: '17-10-1998', status: '', ink: '#6a6a8a' },
  { name: '', room: '', date: '', status: '' },
];
const REG_ROWS_HOTEL = REG_ROWS_OPEN.slice(1, 3);
function regNotes() { note('regA', 'K. Bose 9 15-10-1998 CHECKED OUT', 160, 270, 1800, 320); note('regB', 'P. Sharma 4 16-10-1998 CHECKED OUT', 160, 370, 1800, 420); note('regC', 'Ayon Sen 13 17-10-1998', 160, 470, 1500, 520); }
// the staff photo, 1998 (A) and Harinath today (B), in the same framing
function photo(t, old) {
  const sep = { skin: '#b08a5e', skinS: '#8f6d48', top: '#6e5a40', topS: '#58472f', pants: '#4f4030', shoe: '#3a2e22', hairC: '#3a2e22' };
  if (old) {
    screenRect(S.PAL.hotel.plum);
    shape(rect(330, 60, 1260, 960), { fill: '#7a5a3a', lw: 10, shade: () => fillOnly(rect(380, 110, 1160, 860), '#c9b48c', { boil: .2 }) });
    for (const x of [600, 1320]) { shape(ell(x, 470, 80, 96, 20), { fill: '#8a6a4a', lw: 7 }); shape(rr(x - 110, 560, 220, 460, 40), { fill: '#7a6a58', lw: 7 }); }
    push(); g.save(); g.beginPath(); g.rect(380, 110, 1160, 860); g.clip();
    person({ ...CAST.harinath, ...sep }, { x: 960, y: 1300, s: 1.6, legs: false, lid: 0, t, look: [0, 0], mouth: { o: 0, sm: .2, w: .8 }, armL: { h: [-20, 220], bend: -10 }, armR: { h: [20, 220], bend: 10 } });
    g.restore(); pop();
    shape(rr(820, 910, 280, 60, 8), { fill: '#7a5a3a', lw: 6 }); text('STAFF · 1998', 960, 942, { font: '400 40px VT323', fill: '#f3e3c3' });
    note('photo', 'STAFF · 1998', 820, 910, 1100, 970);
  } else {
    fillOnly(rect(-200, -200, 2400, 1500), S.PAL.hotel.plum, { boil: 0 });
    for (let x = 0; x < 2000; x += 140) stroke([[x, -200], [x, 1300]], 3.5, { line: '#4a2f53' });
    person(CAST.harinath, { x: 960, y: 1300, s: 1.6, legs: false, lid: 0, t, look: [0, 0], noBlink: true, mouth: { o: 0, sm: .2, w: .8 }, armL: { h: [-20, 220], bend: -10 }, armR: { h: [20, 220], bend: 10 } });
  }
}

// —————————— world tags, subtitles ——————————
function tag(t) {
  const sc = SCN.find(s => s.tag && t >= s.t0 + .4 && t < s.t0 + 5); if (!sc) return;
  const col = { thana: '#9cc6c1', safar: '#8b6b4a', hotel: '#f2b33d' }[sc.world] || '#efe4c8';
  reset(); g.setTransform(1, 0, 0, 1, 0, 0);
  const full = sc.tag, n = Math.min(full.length, Math.floor((q(t) - sc.t0 - .4) * 24));
  g.font = '400 44px VT323'; const w = g.measureText(full).width;
  fillOnly(rr(44, 40, w + 56, 62, 8), 'rgba(13,8,18,.78)', { boil: .3 });
  text('▌' + full.slice(0, n), 70, 72, { font: '400 44px VT323', fill: col, align: 'left' });
  NOTES.push({ id: 'tag' + sc.n, text: full, x0: 44, y0: 40, x1: 100 + w, y1: 102 });
}
const PILL = { NARRATOR: '#efe4c8', AAWAAZ: '#9aa3b5', GPS: '#7ad1c0' };
for (const c of Object.values(CAST)) if (!PILL[c.name]) PILL[c.name] = c.pill;
const CLIPS = SHOTS.filter(s => s.clip).map(s => s.t0);
const SUBS = VO.map((v, i) => {
  const L = LINE[v.id], narr = L.who === 'NARRATOR';
  let t1 = v.t0 + (narr ? Math.max(1.8, v.d + .6) : Math.max(v.d + .35, .9 + L.text.length / 17));
  const nx = VO[i + 2]; if (nx) t1 = Math.min(t1, nx.t0);     // never more than two on screen
  const cut = CLIPS.find(c => c > v.t0 + .1); if (cut != null && t1 > cut) t1 = Math.max(cut, v.t0 + v.d);
  return { id: v.id, t0: v.t0, t1: +t1.toFixed(3), who: L.label || L.who, text: L.text };
});
function wrapSub(str) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.font = '800 50px "Baloo 2"';
  if (g.measureText(str).width < 1300) return [str];
  const mid = str.length / 2; let best = -1;
  for (let i = 0; i < str.length; i++) if (str[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return [str.slice(0, best), str.slice(best + 1)];
}
function subs(t) {
  const act = SUBS.filter(s => t >= s.t0 && t < s.t1).slice(-2);
  let y = H - 92;
  for (let i = act.length - 1; i >= 0; i--) {
    const s = act[i], a = i === act.length - 1 ? 1 : .7, lines = wrapSub(s.text);
    const pop_ = back(seg(t, s.t0, s.t0 + .12), 2);
    g.setTransform(1, 0, 0, 1, 0, 0); g.font = '800 50px "Baloo 2"';
    const tw = Math.max(...lines.map(l => g.measureText(l).width)); g.font = '800 26px "Baloo 2"'; const nw = g.measureText(s.who).width + 34;
    const total = nw + 22 + tw, x0 = (W - total) / 2, y0 = y - (lines.length - 1) * 66;
    reset(); g.globalAlpha = a;
    push(); translate(x0 + nw / 2, y0 - 4); scale(pop_); translate(-nw / 2, 0);
    shape(rr(0, -22, nw, 44, 14), { fill: PILL[s.who] || '#ddd', lw: 5 });
    text(s.who, nw / 2, 2, { font: '800 26px "Baloo 2"', fill: INK });
    pop();
    lines.forEach((l, k) => text(l, x0 + nw + 22, y0 + k * 66, { font: '800 50px "Baloo 2"', fill: '#fff', align: 'left', outlineW: 11, outlineCol: '#0d0812' }));
    g.globalAlpha = 1;
    y = y0 - 84;
  }
}

// —————————— render ——————————
const shotAt = t => SHOTS.find(s => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
function render(t) {
  NOTES = [];
  frame(t);
  screenRect('#000');
  const sh = shotAt(t);
  const sc = SCN.find(s => t >= s.t0 && t < s.t1); WORLD = sc ? sc.world : 'black';
  SH[sh.name](t, t - sh.t0, sh);
  if (WORLD === 'thana') {   // lightning: two flat flashes on twos
    for (const x of SFX) if (x.type === 'thunder') { const d = q(t) - x.t + .25; if ((d >= 0 && d < .17) || (d >= .34 && d < .42)) screenRect('#e6eeff', .32); }
  }
  if (!['title', 'end1', 'black'].includes(sh.name)) vignette({ reg: .8, thana: 1, safar: .45, hotel: 1.25 }[WORLD] ?? 0);
  tag(t);
  if (!QS.has('nosubs')) subs(t);
}

// —————————— sound events (for mix.py / score.py) ——————————
function events() {
  const ev = [], add = (type, t, o = {}) => ev.push({ type, t: +t.toFixed(3), ...o });
  for (const v of VO) add('vo', v.t0, { id: v.id, who: LINE[v.id].who });
  for (const c of CUES) add('cue', c.t0, { name: c.name, t1: +c.t1.toFixed(3) });
  for (const s of SCN) add('amb', s.t0, { w: s.world, d: +(s.t1 - s.t0).toFixed(3) });
  for (const s of SHOTS) add('shot', s.t0, { name: s.name });
  for (const x of SFX) add(x.type, x.t, Object.fromEntries(Object.entries(x).filter(([k]) => k !== 'type' && k !== 't')));
  for (const [k, v] of Object.entries(T)) add('mark', v, { name: k });
  // derived foley
  const sh = n => SHOTS.find(s => s.name === n);
  if (sh('keys')) for (let i = 0; i < 5; i++) add('key', sh('keys').t0 + .4 + i * 60 / 84, { v: i === 4 ? 1.2 : .8 });
  if (sh('hotelLights')) for (let i = 0; i < 6; i++) add('lightOn', sh('hotelLights').t0 + 1.0 + (i + 1) / 6 * 4.2 - .01);
  if (sh('recWide')) for (let i = 0; i < 6; i++) add('step', sh('recWide').t0 + .1 + i * .4, { v: .6 });
  return ev.sort((a, b) => a.t - b.t);
}

window.DUR = DUR; window.EV = events(); window.SUBS = SUBS; window.TL = TL;
window.render = render;
window.TEXTS = t => { render(t); return NOTES.filter(n => n.x1 > 0 && n.y1 > 0 && n.x0 < W && n.y0 < H); };
render(parseFloat(QS.get('t') ?? '30'));
window.READY = true;
