// cast.js: the cast of Kamra Number 13, all drawn on one parametric rig.
// Local coordinates: origin at the feet, y down. face = 1 looks to the right (3/4 view), -1 mirrors.
import { clamp, lerp, hash, TAU } from '/core/lib.js';
import { INK, g, push, pop, translate, rotate, scale, shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text } from './toon.js';

export const WHITE = '#ffffff', MOUTH_IN = '#4a1a2a', TONGUE = '#e8637a';

// —— the cast ——
// h: body height factor · w: shoulder width · belly · head: rx, ry · skin, skinS (shadow) · top, topS, pants, shoe
export const CAST = {
  arnab: {
    name: 'ARNAB', pill: '#d8a531', h: 1.12, w: .92, belly: .1, rx: 84, ry: 100, jaw: .2,
    skin: '#c68a5e', skinS: '#a36d45', top: '#6b5a7e', topS: '#51436a', pants: '#3e3a4a', shoe: '#4a3020',
    hair: 'arnab', hairC: '#231b26', grey: '#a9a3ad', lid: .42, bags: true, stubble: true, nose: 'long', scarf: '#d8a531', scarfS: '#b0841f', sleeve: 'long', kurta: true,
  },
  rahul: {
    name: 'RAHUL', pill: '#e0533a', h: .9, w: 1.22, belly: 1, rx: 92, ry: 90, jaw: .5,
    skin: '#d9a074', skinS: '#b97f55', top: '#e0533a', topS: '#b63c27', pants: '#3b5b8a', shoe: '#f2efe6',
    hair: 'rahul', hairC: '#2a1d1a', lid: 0, nose: 'round', sleeve: 'short', tee: true,
  },
  saurabh: {
    name: 'SAURABH', pill: '#3f6fb0', h: 1.06, w: .8, belly: 0, rx: 78, ry: 98, jaw: .1,
    skin: '#b97a4f', skinS: '#98603a', top: '#3f6fb0', topS: '#2d5288', pants: '#5b5246', shoe: '#2b2b2b',
    hair: 'saurabh', hairC: '#1e1820', lid: .12, nose: 'pointy', glasses: true, pens: true, sleeve: 'long', shirt: true,
  },
  vikram: {
    name: 'VIKRAM', pill: '#e04d8f', h: .92, w: 1, belly: .45, rx: 86, ry: 92, jaw: .35,
    skin: '#a86a42', skinS: '#87522f', top: '#e04d8f', topS: '#b8336f', pants: '#d9c9a3', shoe: '#7a3b2a',
    hair: 'vikram', hairC: '#1c1418', lid: .08, nose: 'round', mous: 'thin', shades: true, flowers: '#f6d04d', sleeve: 'short', shirt: true,
  },
  ayon: {
    name: 'AYON', pill: '#b9d3d6', h: 1, w: .84, belly: 0, rx: 80, ry: 94, jaw: .15,
    skin: '#d6ad86', skinS: '#b48a66', top: '#4b77c9', topS: '#365ca6', pants: '#3a3a48', shoe: '#e8e4da',
    hair: 'ayon', hairC: '#1b1620', lid: .1, nose: 'small', jacket: true, sleeve: 'long', wet: true,
  },
  harinath: {
    name: 'HARINATH', pill: '#8d8a86', h: 1.26, w: .78, belly: 0, rx: 72, ry: 112, jaw: -.1,
    skin: '#b08766', skinS: '#8e6a4c', top: '#7d7a76', topS: '#5f5c58', pants: '#4a4744', shoe: '#2a2624',
    hair: 'harinath', hairC: '#c9c4bd', lid: .05, bags: true, nose: 'long', mous: 'thin', coat: true, sleeve: 'long', noBlink: true,
  },
  devendra: {
    name: 'DEVENDRA', pill: '#b9a36a', h: 1.02, w: 1.26, belly: 1.1, rx: 94, ry: 96, jaw: .55,
    skin: '#b47a4c', skinS: '#935f37', top: '#b9a36a', topS: '#93804c', pants: '#8f7d4c', shoe: '#2a2018',
    hair: 'devendra', hairC: '#1c1618', lid: .3, nose: 'round', mous: 'bushy', cap: true, badge: true, sleeve: 'short', uniform: true,
  },
};
// 1998: the same four, 28 years younger
const young = (k, o) => ({ ...CAST[k], ...o, young: true });
CAST.arnab98 = young('arnab', { grey: null, stubble: false, bags: false, belly: 0, lid: .2, w: .86, top: '#d8a531', topS: '#b0841f', scarf: null, kurta: false, tee: true, sleeve: 'short' });
CAST.rahul98 = young('rahul', { hair: 'rahul98', belly: .1, w: .95, rx: 84, top: '#f3e3c3', topS: '#d6c19a' });
CAST.saurabh98 = young('saurabh', { hair: 'saurabh98', top: '#ffffff', topS: '#d8d4cc' });
CAST.vikram98 = young('vikram', { belly: 0, mous: null, shades: false, top: '#3fb0a0', topS: '#2c8c7e', flowers: '#ffffff' });

// —— face parts ——
export function eye(cx, cy, rx, ry, { lid = 0, look = [0, 0], pupil = 4.5, skin = '#ccc', closed = false, lw = 6, jitter = 0, lower = 0 } = {}) {
  if (closed) { stroke(arc(cx, cy + ry * .15, rx * .8, ry * .45, Math.PI * .1, Math.PI * .9, 14), lw); return; }
  shape(ell(cx, cy, rx, ry, 36), {
    fill: WHITE, lw, shade: () => {
      dot(cx + look[0] * rx * .55 + jitter, cy + look[1] * ry * .5, pupil);
      if (lid > 0) {
        const yl = cy - ry + lid * 2 * ry;
        fillOnly([[cx - rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, cy - ry * 1.4], [cx + rx * 1.3, yl], [cx - rx * 1.3, yl + ry * .08]], skin, { boil: .5 });
        stroke([[cx - rx * 1.2, yl + ry * .08], [cx + rx * 1.2, yl]], lw);
      }
      if (lower > 0) { const yb = cy + ry - lower * 2 * ry; fillOnly([[cx - rx * 1.3, yb], [cx + rx * 1.3, yb], [cx + rx * 1.3, cy + ry * 1.4], [cx - rx * 1.3, cy + ry * 1.4]], skin, { boil: .5 }); stroke([[cx - rx * 1.2, yb], [cx + rx * 1.2, yb]], lw * .8); }
    }
  });
}
export function mouth(cx, cy, mw, { o = 0, w = 1, sm = 0, skew = 0, lw = 6, teeth = true, tongue = true } = {}) {
  const hw = mw * w / 2, k = mw * .22, lc = [cx - hw, cy - sm * k + skew * k], rc = [cx + hw, cy - sm * k - skew * k];
  if (o < .07) {
    stroke(quad(lc, [cx, cy + sm * k * 1.2], rc, 12), lw);
    stroke([[lc[0] - 4, lc[1] - 5 * Math.sign(sm || 1)], [lc[0] + 3, lc[1] + 3]], lw * .7);
    return;
  }
  const h = o * mw * .62;
  const up = quad(lc, [cx, cy - h * .25 + sm * k * .4], rc, 12), dn = quad(rc, [cx, cy + h + sm * k * .6], lc, 14);
  shape([...up, ...dn], {
    fill: MOUTH_IN, lw, shade: () => {
      if (teeth && o > .22) fillOnly(rect(cx - hw * 1.2, cy - h, hw * 2.4, h * .32 + (cy - Math.min(lc[1], rc[1])) * .2 + 6), WHITE, { boil: .3 });
      if (tongue) fillOnly(ell(cx + hw * .15, cy + h * .95, hw * .6, h * .45, 20), TONGUE, { boil: .3 });
    }
  });
}
export function hand(x, y, ang, r = 20, col = '#c90', { fist = false, lw = 6 } = {}) {
  push(); translate(x, y); rotate(ang);
  const pts = fist ? spline([[-r * .6, -r * .8], [r * .7, -r * .9], [r * 1.1, -r * .1], [r * .8, r * .8], [-r * .5, r * .9], [-r * .9, 0]])
    : spline([[-r * .5, -r * .85], [r * .5, -r * 1.05], [r * 1.35, -r * .75], [r * 1.05, -r * .3], [r * 1.5, -r * .1], [r * 1.1, r * .3], [r * 1.35, r * .7], [r * .6, r * .95], [-r * .6, r * .8], [-r * .95, 0]]);
  shape(pts, { fill: col, lw });
  stroke([[r * .2, -r * .15], [r * .75, -r * .45]], lw * .6);
  pop();
}
export const sweat = (x, y, s = 1) => shape(spline([[x, y - 16 * s], [x + 9 * s, y + 4 * s], [x, y + 12 * s], [x - 9 * s, y + 4 * s]]), { fill: '#bfe9ff', lw: 5 });

// —— props ——
export function teaGlass(x, y, a = 0, s = 1) {   // a cutting-chai glass
  push(); translate(x, y); rotate(a); scale(s);
  shape([[-22, -54], [22, -54], [16, 0], [-16, 0]], { fill: '#e9efe9', lw: 5, shade: () => { fillOnly([[-24, -34], [24, -34], [16, 2], [-16, 2]], '#c27a3e', { boil: .3 }); fillOnly(rect(6, -60, 20, 70), 'rgba(0,0,0,.12)', { boil: 0 }); } });
  for (let k = 0; k < 3; k++) stroke([[-14 + k * 14, -50], [-11 + k * 11, -4]], 2.5, { line: '#a9b5ad' });
  pop();
}
export function chips(x, y, a = 0, s = 1) {      // a snack packet
  push(); translate(x, y); rotate(a); scale(s);
  shape([[-34, -48], [-28, -56], [30, -56], [36, -48], [32, 40], [36, 48], [-36, 48], [-32, 40]], { fill: '#f2c230', lw: 5, shade: () => { fillOnly(ell(0, -2, 22, 18, 18), '#e0533a', { boil: .3 }); fillOnly(rect(14, -60, 30, 120), '#d9a61c', { boil: .3 }); } });
  text('CHAKNA', 0, 30, { font: '800 13px "Baloo 2"', fill: INK });
  pop();
}
export function phone(x, y, a = 0, s = 1, { screen = '#2b2f3a', lit = false } = {}) {
  push(); translate(x, y); rotate(a); scale(s);
  shape(rr(-26, -50, 52, 100, 9), { fill: '#24212c', lw: 5, shade: () => fillOnly(rr(-20, -42, 40, 82, 4), lit ? '#cfe8ff' : screen, { boil: .2 }) });
  pop();
}
export function receiver(x, y, a = 0, s = 1) {   // old landline receiver
  push(); translate(x, y); rotate(a); scale(s);
  shape(spline([[-60, -16], [-44, -26], [44, -26], [60, -16], [56, 8], [36, 4], [30, -8], [-30, -8], [-36, 4], [-56, 8]]), { fill: '#2b2a33', lw: 6 });
  pop();
}

// —— hair (drawn over the head, in head coordinates; fx = face offset) ——
function hair(C, fx, rx, ry, back) {
  const H = C.hairC;
  switch (C.hair) {
    case 'arnab': {
      shape(spline([[-rx * 1.02, 10], [-rx * 1.06, -ry * .5], [-rx * .5, -ry * 1.1], [rx * .3, -ry * 1.12], [rx * .95, -ry * .62], [rx * .9, -ry * .3], [rx * .4, -ry * .62], [-rx * .3, -ry * .55], [-rx * .7, -ry * .2], [-rx * .75, 10]]), { fill: H, lw: 6, shade: () => { if (C.grey) fillOnly(ell(-rx * .9, -ry * .1, rx * .25, ry * .35, 16), C.grey, { boil: .3 }); } });
      break;
    }
    case 'rahul': {   // bald top, a ring of hair on the sides
      for (const sx of [-1, 1]) shape(spline([[sx * rx * 1.03, ry * .25], [sx * rx * 1.08, -ry * .25], [sx * rx * .8, -ry * .55], [sx * rx * .7, -ry * .2], [sx * rx * .8, ry * .2]]), { fill: H, lw: 6 });
      stroke(arc(-rx * .2, -ry * .55, rx * .3, ry * .14, Math.PI * 1.1, Math.PI * 1.6, 8), 4, { line: '#ffffff' });   // shine on the bald head
      break;
    }
    case 'rahul98': {
      shape(spline([[-rx * 1.06, 6], [-rx * 1.2, -ry * .6], [-rx * .7, -ry * 1.25], [0, -ry * 1.35], [rx * .8, -ry * 1.2], [rx * 1.15, -ry * .6], [rx * .95, -ry * .2], [rx * .2, -ry * .5], [-rx * .6, -ry * .4], [-rx * .8, 6]]), { fill: H, lw: 6 });
      break;
    }
    case 'saurabh':
    case 'saurabh98': {
      shape(spline([[-rx * 1.02, 0], [-rx * 1.02, -ry * .7], [-rx * .3, -ry * 1.1], [rx * .6, -ry * 1.04], [rx * 1.0, -ry * .6], [rx * .98, -ry * .4], [-rx * .1, -ry * .72], [-rx * .5, -ry * .55], [-rx * .78, -ry * .1]]), { fill: H, lw: 6 });
      stroke([[-rx * .45, -ry * 1.02], [-rx * .55, -ry * .6]], 4, { line: '#4a3f4c' });   // the side parting
      if (C.hair === 'saurabh') fillOnly(ell(-rx * .92, -ry * .2, rx * .12, ry * .25, 12), '#a9a3ad', { boil: .3 });
      break;
    }
    case 'vikram': {   // curls
      const pts = []; const n = 9;
      for (let i = 0; i <= n; i++) { const a = Math.PI * (1.02 + i / n * .98), r = (i % 2 ? 1.18 : 1.06); pts.push([Math.cos(a) * rx * r * 1.02, Math.sin(a) * ry * r * 1.04 - 6]); }
      shape(spline([[-rx * .9, 4], ...pts, [rx * .92, -ry * .2], [rx * .3, -ry * .6], [-rx * .5, -ry * .52], [-rx * .82, 0]]), { fill: H, lw: 6 });
      if (C.shades) {   // sunglasses pushed up on the head, at night
        for (const ex of [fx - 30, fx + 26]) shape(rr(ex - 26, -ry * .92, 52, 30, 12), { fill: '#2a2234', lw: 5, shade: () => fillOnly(rect(ex - 20, -ry * .92, 14, 30), '#5e4f78', { boil: .2 }) });
        stroke([[fx - 4, -ry * .82], [fx, -ry * .8]], 5);
      }
      break;
    }
    case 'ayon': {     // a messy wet fringe
      shape(spline([[-rx * 1.04, 10], [-rx * 1.1, -ry * .6], [-rx * .5, -ry * 1.16], [rx * .4, -ry * 1.12], [rx * 1.02, -ry * .62], [rx * .98, -ry * .1], [rx * .7, -ry * .45], [rx * .45, -ry * .2], [rx * .2, -ry * .5], [-rx * .05, -ry * .15], [-rx * .3, -ry * .5], [-rx * .65, -ry * .1], [-rx * .82, 10]]), { fill: H, lw: 6 });
      break;
    }
    case 'harinath': { // grey hair combed flat with oil
      shape(spline([[-rx * 1.02, -ry * .05], [-rx * 1.02, -ry * .72], [-rx * .3, -ry * 1.06], [rx * .6, -ry * 1.02], [rx * 1.0, -ry * .66], [rx * .96, -ry * .5], [-rx * .2, -ry * .78], [-rx * .8, -ry * .42]]), { fill: H, lw: 6 });
      for (let k = 0; k < 4; k++) stroke(quad([-rx * .8 + k * 10, -ry * .7 + k * 6], [0, -ry * (1 - k * .05)], [rx * .8, -ry * .72 + k * 4], 10), 2.5, { line: '#9e9890' });
      break;
    }
    case 'devendra': { // short hair under a khaki police beret
      shape(spline([[-rx * 1.02, 6], [-rx * 1.02, -ry * .5], [-rx * .7, -ry * .7], [-rx * .75, -ry * .1]]), { fill: H, lw: 6 });
      shape(spline([[-rx * 1.12, -ry * .5], [-rx * .9, -ry * 1.08], [rx * .1, -ry * 1.28], [rx * 1.1, -ry * 1.02], [rx * 1.15, -ry * .62], [rx * .3, -ry * .58], [-rx * .5, -ry * .52]]), { fill: '#3f4d3a', lw: 6, shade: () => fillOnly(ell(rx * .5, -ry * 1.0, rx * .5, ry * .2, 16), '#2f3a2c', { boil: .3 }) });
      shape(ell(-rx * .35, -ry * .78, 15, 17, 14), { fill: '#d9b648', lw: 4 });   // cap badge
      break;
    }
  }
}

// —— a whole character ——
// P: {x,y,s,face,lean,bob,sq,headTilt,look,lid,brow,mouth:{o,w,sm,skew},blink,closed,armR:{h,bend,fist},armL,hold,sit,legs,nerv,t,sweat,back,eyeS,stretch}
export function person(C, P) {
  if (P.charred) C = { ...C, top: '#2e2a28', topS: '#1d1a19', pants: '#1d1a19', shoe: '#141110', hairC: '#6a6460', scarf: null };
  const f = P.face ?? 1, t = P.t || 0, ner = P.nerv || 0;
  const jit = ner ? [(hash(Math.floor(t * 12) * 3.3) - .5) * 8 * ner, (hash(Math.floor(t * 12) * 5.1 + 2) - .5) * 5 * ner] : [0, 0];
  push(); translate(P.x + jit[0], P.y + (P.bob || 0) + jit[1]);
  scale((P.s ?? 1) * f * (P.stretchX ?? 1), (P.s ?? 1) * (P.sq ?? 1) * (P.stretchY ?? 1));
  const Hb = 400 * C.h, shY = -Hb, hipY = -Hb * .45;
  const sw = 66 * C.w, ww = 54 * C.w + C.belly * 26;
  // —— legs ——
  if (P.legs !== false && !P.sit && !P.back) fillOnly(ell(0, -8, ww * 1.5 + 40, 20, 24), 'rgba(10,6,20,.30)', { boil: .3 });   // contact shadow
  if (P.legs !== false) {
    for (const sx of [-1, 1]) {
      const hip = [sx * ww * .5, hipY];
      if (P.sit) {
        const knee = [sx * ww * .35 + 120, hipY + 6], ank = [sx * ww * .35 + 128, hipY + 190];
        shape(noodle(hip, knee, 0, 52, 46), { fill: C.pants, lw: 7 });
        shape(noodle(knee, ank, 0, 44, 36), { fill: C.pants, lw: 7 });
        shape(spline([[ank[0] - 24, ank[1] + 16], [ank[0] - 20, ank[1] - 4], [ank[0] + 14, ank[1] - 4], [ank[0] + 44, ank[1] + 8], [ank[0] + 40, ank[1] + 20]]), { fill: C.shoe, lw: 6 });
      } else {
        const lg = (sx < 0 ? P.legL : P.legR) || [0, 0];
        const ank = [sx * ww * .55 + lg[0], -22 + lg[1]];
        shape(noodle(hip, ank, sx * -4, 50, 38), { fill: C.pants, lw: 7 });
        shape(spline([[ank[0] - 26, ank[1] + 22], [ank[0] - 22, ank[1] - 4], [ank[0] + 12, ank[1] - 6], [ank[0] + 46, ank[1] + 10], [ank[0] + 42, ank[1] + 22]]), { fill: C.shoe, lw: 6 });
      }
    }
  }
  push(); rotate(P.lean ?? 0);
  const shB = [-(sw - 8), shY + 18], shF = [sw - 8, shY + 18];
  const armB = P.armL || { h: [-16, Hb * .5], bend: -14 }, armF = P.armR || { h: [16, Hb * .5], bend: 14 };
  const drawArm = (sh, arm, holding, front) => {
    const hp = [sh[0] + arm.h[0], sh[1] + arm.h[1]];
    if (C.sleeve === 'short') {
      shape(noodle(sh, hp, arm.bend ?? 0, 30, 26), { fill: C.skin, lw: 6 });
      const el = [lerp(sh[0], hp[0], .38), lerp(sh[1], hp[1], .38)];
      shape(noodle(sh, el, 0, 46, 42), { fill: C.top, lw: 6 });
    } else {
      shape(noodle(sh, hp, arm.bend ?? 0, 42, 34), { fill: C.top, lw: 7 });
    }
    const ang = Math.atan2(hp[1] - sh[1], hp[0] - sh[0]);
    if (holding === 'tea') { hand(hp[0], hp[1], ang, 19, C.skin, { fist: true }); teaGlass(hp[0] + 6, hp[1] + 10, -(P.lean ?? 0)); return; }
    if (holding === 'chips') { chips(hp[0] + 4, hp[1] - 10, -(P.lean ?? 0) + .15, .9); hand(hp[0], hp[1], ang, 19, C.skin, { fist: true }); return; }
    if (holding === 'phone') { hand(hp[0], hp[1], ang, 19, C.skin, { fist: true }); phone(hp[0] + 6, hp[1] - 30, -(P.lean ?? 0), .9, { lit: true }); return; }
    if (holding === 'receiver') { receiver(hp[0] - 6, hp[1] - 40, -1.3, .9); hand(hp[0], hp[1], ang, 19, C.skin, { fist: true }); return; }
    hand(hp[0], hp[1], ang, 19, C.skin, { fist: !!arm.fist });
  };
  if (!P.back) drawArm(shB, armB, P.holdL, false);
  // —— torso ——
  const coatBot = C.coat ? hipY + 150 : hipY + 10;
  const torso = spline([[-sw * .5, shY - 6], [-sw, shY + 22], [-ww, (shY + hipY) / 2], [-ww * .96, coatBot], [0, coatBot + 8], [ww * .96, coatBot], [ww + C.belly * 16, (shY + hipY) / 2 + 14], [sw, shY + 22], [sw * .5, shY - 6]]);
  shape(torso, {
    fill: C.top, lw: 7, shade: () => {
      fillOnly(spline([[-sw * 1.4, shY - 20], [-sw * .5, shY], [-ww * .6, (shY + hipY) / 2], [-ww * .5, coatBot + 20], [-ww * 1.5, coatBot + 20]]), C.topS, { boil: .4 });
      if (P.back) return;
      if (C.flowers) for (let i = 0; i < 9; i++) { const fx_ = -ww + hash(i * 3.7) * ww * 2, fy = shY + 30 + hash(i * 9.1) * (coatBot - shY - 50); for (let p = 0; p < 5; p++) { const a = p / 5 * TAU; fillOnly(ell(fx_ + Math.cos(a) * 9, fy + Math.sin(a) * 9, 7, 7, 8), C.flowers, { boil: .2 }); } dot(fx_, fy, 4, '#e0533a'); }
      if (C.uniform) { fillOnly(rect(-ww * 2, hipY - 30, ww * 4, 26), '#6b4a2a', { boil: .3 }); }
      if (C.jacket) { fillOnly(rect(-6, shY, 12, coatBot - shY + 10), C.topS, { boil: .3 }); }
    }
  });
  if (!P.back) {
    if (C.kurta) stroke([[sw * .15, shY - 2], [sw * .12, shY + 110]], 5);
    if (C.shirt || C.uniform || C.coat) { stroke([[0, shY], [2, coatBot]], 5); for (let k = 0; k < (C.coat ? 5 : 3); k++) dot(10, shY + 40 + k * (C.coat ? 52 : 50), 5); }
    if (C.jacket) { stroke([[0, shY + 4], [2, coatBot]], 5); for (const sx of [-1, 1]) shape([[sx * 6, shY - 4], [sx * sw * .62, shY + 14], [sx * sw * .4, shY + 64]], { fill: C.topS, lw: 5 }); }
    if (C.uniform) { stroke([[-ww, hipY - 30], [ww, hipY - 30]], 5); stroke([[-ww, hipY - 4], [ww, hipY - 4]], 5); shape(rr(-8, hipY - 34, 30, 34, 4), { fill: '#d9b648', lw: 4 }); }
    if (C.badge) shape(spline([[sw * .5, shY + 60], [sw * .62, shY + 50], [sw * .74, shY + 60], [sw * .7, shY + 80], [sw * .54, shY + 80]]), { fill: '#d9b648', lw: 4 });
    if (C.pens) { ['#e0533a', '#f2efe6', '#2b2b2b'].forEach((c, i) => shape(rr(-sw * .6 + i * 11, shY + 50, 8, 28, 3), { fill: c, lw: 4 })); shape(rr(-sw * .66, shY + 66, 42, 32, 4), { fill: C.top, lw: 5 }); }
    if (C.tee) stroke(arc(sw * .1, shY - 4, sw * .4, 22, Math.PI * .1, Math.PI * .9, 12), 5);
  }
  // —— neck + head ——
  const HS = 1.18, hx = 8, hy = shY - C.ry * .92 * HS;
  shape(noodle([2, shY + 6], [hx, hy + C.ry * .5], 0, 40 * (C.w > 1.1 ? 1.25 : 1), 40), { fill: C.skin, lw: 6 });
  if (C.scarf) {   // Arnab's scarf: always too long
    shape(spline([[-sw * .62, shY - 10], [0, shY + 14], [sw * .62, shY - 10], [sw * .66, shY + 16], [0, shY + 44], [-sw * .66, shY + 16]]), { fill: C.scarf, lw: 6, shade: () => fillOnly(rect(-sw, shY + 24, sw * 2, 30), C.scarfS, { boil: .3 }) });
  }
  push(); translate(hx, hy); rotate(P.headTilt ?? 0); scale(HS);
  head(C, P, f);
  pop();
  if (C.scarf && !P.back) {
    const sway = Math.sin(t * 2.1) * 8;
    shape(noodle([sw * .3, shY + 20], [sw * .45 + sway, -30], 14, 34, 40), { fill: C.scarf, lw: 6, shade: () => fillOnly(rect(sw * .45, shY, 40, Hb), C.scarfS, { boil: .3 }) });
    for (let k = 0; k < 4; k++) stroke([[sw * .3 + sway + k * 9, -38], [sw * .3 + sway + k * 9, -12]], 3.5);
  }
  if (!P.back) drawArm(shF, armF, P.holdR, true);
  else { shape(noodle(shB, [shB[0] - 6, shB[1] + Hb * .4], -8, 42, 34), { fill: C.top, lw: 7 }); shape(noodle(shF, [shF[0] + 6, shF[1] + Hb * .4], 8, 42, 34), { fill: C.top, lw: 7 }); }
  pop();
  if (P.charred) for (let k = 0; k < 3; k++) { const u = ((P.t || 0) * .4 + k / 3) % 1; stroke(spline([[-30 + k * 30, shY - 250 - u * 120], [-14 + k * 30, shY - 290 - u * 120], [-36 + k * 30, shY - 330 - u * 120], [-20 + k * 30, shY - 370 - u * 120]], false), 7, { line: `rgba(160,150,150,${.8 * (1 - u)})` }); }
  if (P.sweat != null) { const u = P.sweat % 1; sweat(-100, shY - 260 + u * 40, 1); sweat(100, shY - 210 + ((u + .5) % 1) * 40, .8); }
  if (C.wet && P.drips !== false) for (let i = 0; i < 3; i++) { const u = (t * .7 + i / 3) % 1; shape(spline([[-40 + i * 40, shY - 100 + u * 160], [-34 + i * 40, shY - 84 + u * 160], [-40 + i * 40, shY - 74 + u * 160], [-46 + i * 40, shY - 84 + u * 160]]), { fill: '#bfe3ea', lw: 4 }); }
  pop();
}

function head(C, P, f) {
  const rx = C.rx, ry = C.ry, fx = 16, t = P.t || 0;
  const skin = P.charred ? '#2a2422' : C.skin, skinS = P.charred ? '#171312' : C.skinS;
  // ears
  for (const ex of P.back ? [-rx * .98, rx * .98] : [-rx * .92]) shape(ell(ex, 8, 15, 24, 16), { fill: skin, lw: 6, shade: () => fillOnly(ell(ex + 3, 10, 6, 12, 10), skinS, { boil: .3 }) });
  const j = C.jaw;
  const HD = spline([[0, -ry], [rx * .75, -ry * .9], [rx, -ry * .3], [rx * (1.0 + j * .06), ry * .35], [rx * (.7 + j * .2), ry * .86], [0, ry], [-rx * (.7 + j * .2), ry * .86], [-rx * (1.0 + j * .06), ry * .35], [-rx, -ry * .3], [-rx * .75, -ry * .9]]);
  shape(HD, {
    fill: skin, lw: 7, shade: () => {
      fillOnly(spline([[-rx * 1.3, -ry], [-rx * .55, -ry * .6], [-rx * .65, ry * .4], [-rx * .3, ry * 1.2], [-rx * 1.3, ry * 1.2]]), skinS, { boil: .4 });
      if (C.stubble && !P.back) for (let i = 0; i < 28; i++) dot(-rx * .4 + hash(i * 3.1) * rx * 1.3, ry * .45 + hash(i * 7.7) * ry * .4, 1.8, '#7d5a40');
      if (P.charred) for (let i = 0; i < 6; i++) fillOnly(ell(-rx * .6 + hash(i * 2.3) * rx * 1.2, -ry * .6 + hash(i * 4.1) * ry * 1.2, 12 + hash(i) * 10, 8, 10), '#e0533a', { boil: .4 });
    }
  });
  if (P.back) { hairBack(C, rx, ry); return; }
  // eyes
  const lidBase = C.lid ?? 0, look = P.look || [0, 0];
  const blink = P.blink && !C.noBlink;
  const lid = blink ? 1 : clamp(P.lid ?? lidBase, 0, 1), es = P.eyeS ?? 1;
  const ej = P.nerv ? (hash(Math.floor(t * 24) * 1.7) - .5) * 3 * P.nerv : 0;
  const pup = P.pupil ?? (P.charred ? 3 : 4.5);
  eye(fx - 26, -8, 28 * es, 31 * es, { lid, look, pupil: pup, skin, closed: P.closed, jitter: ej });
  eye(fx + 30, -10, 23 * es, 27 * es, { lid, look, pupil: pup * .9, skin, closed: P.closed, jitter: ej });
  if (C.bags) for (const [ex, erx] of [[fx - 26, 22], [fx + 30, 18]]) stroke(arc(ex, 30, erx, 8, Math.PI * .15, Math.PI * .85, 10), 3.5);
  if (C.glasses) {
    for (const [ex, gr] of [[fx - 26, 38], [fx + 32, 33]]) { shape(ell(ex, -8, gr, gr, 36), { line: '#2b1d14', lw: 8 }); stroke(arc(ex - 10, -18, gr * .5, gr * .5, Math.PI * 1.1, Math.PI * 1.45, 6), 4, { line: '#ffffff' }); }
    stroke([[fx + 12, -10], [fx - 2, -10]], 7, { line: '#2b1d14' }); stroke([[fx - 64, -12], [-rx * .95, -2]], 6, { line: '#2b1d14' });
  }
  // brows: +1 worried (inner ends up), −1 angry (inner ends down)
  const b = P.brow ?? 0, bu = P.browUp ?? 0, by = -50 - bu * 12;
  const bw = C.mous === 'bushy' ? 10 : 8, bc = C.hair === 'harinath' ? '#9e9890' : C.hairC;
  stroke([[fx - 56, by + 4], [fx - 8, by - b * 12]], bw, { line: bc });
  stroke([[fx + 12, by - 2 - b * 12], [fx + 52, by + 2]], bw, { line: bc });
  // nose
  const nx = fx + 20;
  if (C.nose === 'long') shape(spline([[nx - 6, -14], [nx + 10, 22], [nx + 26, 40], [nx + 16, 54], [nx - 6, 50], [nx - 12, 38]]), { fill: skin, lw: 6, shade: () => fillOnly(ell(nx + 14, 48, 12, 7, 10), skinS, { boil: .3 }) });
  else if (C.nose === 'pointy') shape(spline([[nx - 4, -8], [nx + 30, 34], [nx + 4, 44], [nx - 8, 36]]), { fill: skin, lw: 6 });
  else if (C.nose === 'small') shape(spline([[nx - 2, 8], [nx + 16, 30], [nx + 2, 38], [nx - 8, 30]]), { fill: skin, lw: 6 });
  else shape(ell(nx + 8, 30, 20, 17, 18), { fill: skin, lw: 6, shade: () => fillOnly(ell(nx + 16, 36, 10, 8, 10), skinS, { boil: .3 }) });
  // mouth
  const m = P.mouth || {};
  const my = C.mous === 'bushy' ? 74 : 66, mw = (P.mouthW ?? 1) * (C.belly > .9 ? 58 : 50);
  mouth(fx + 10 + (m.skew || 0) * 6, my, mw, { o: m.o || 0, w: m.w ?? 1, sm: m.sm ?? -.2, skew: m.skew || 0, lw: 6 });
  // moustache
  if (C.mous === 'bushy') shape(spline([[fx - 40, 62], [fx - 10, 46], [fx + 10, 52], [fx + 34, 46], [fx + 62, 62], [fx + 50, 70], [fx + 10, 62], [fx - 28, 72]]), { fill: C.hairC, lw: 6 });
  if (C.mous === 'thin') { const mc = C.hair === 'harinath' ? '#9e9890' : C.hairC; stroke(quad([fx - 16, 56], [fx + 10, 48], [fx + 40, 56], 10), 6, { line: mc }); }
  if (P.pakoda) shape(spline([[fx - 10, 58], [fx + 8, 50], [fx + 22, 56], [fx + 16, 70], [fx - 4, 70]]), { fill: '#c9862e', lw: 5 });
  // hair last
  hair(C, fx, rx, ry, false);
  if (C.cap) { /* the beret is drawn inside hair() */ }
}
function hairBack(C, rx, ry) {
  const H = C.hairC;
  if (C.hair === 'rahul') { shape(spline([[-rx * 1.02, ry * .3], [-rx * 1.04, -ry * .3], [0, -ry * .4], [rx * 1.04, -ry * .3], [rx * 1.02, ry * .3], [0, ry * .45]]), { fill: H, lw: 6 }); return; }
  if (C.hair === 'devendra') { shape(spline([[-rx * 1.12, -ry * .5], [-rx * .9, -ry * 1.08], [rx * .1, -ry * 1.28], [rx * 1.1, -ry * 1.02], [rx * 1.15, -ry * .5], [0, -ry * .4]]), { fill: '#3f4d3a', lw: 6 }); return; }
  const top = C.hair === 'vikram' ? 1.14 : C.hair === 'rahul98' ? 1.3 : 1.08;
  shape(spline([[-rx * 1.04, ry * .5], [-rx * 1.08, -ry * .5], [-rx * .5, -ry * top], [rx * .5, -ry * top], [rx * 1.08, -ry * .5], [rx * 1.04, ry * .5], [0, ry * .62]]), { fill: H, lw: 6 });
}
