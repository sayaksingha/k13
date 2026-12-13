// story.js: the film as one ordered list. Timing comes from the recorded voices (voices/dur.json):
// every line starts after the one before it, so picture, subtitles, foley and music all follow the voice.
// Entries:  L(id, {gap})  a voice line · P(s) a pause · S(name, {back}) a new shot from here (back: s earlier)
//           M(name) a named moment · X(type, {at, ...}) a sound event (at: offset from here) · C(name) a music cue starts
export const ANIM_FPS = 12;
export const GAP_MIN = .55;   // least air between two lines in a row (the Hindi Parler voices answer fast)
export const q = t => Math.floor(t * ANIM_FPS + 1e-6) / ANIM_FPS;

const L = (id, o = {}) => ({ k: 'L', id, ...o }), P = s => ({ k: 'P', s }), S = (name, o = {}) => ({ k: 'S', name, ...o });
const M = name => ({ k: 'M', name }), X = (type, o = {}) => ({ k: 'X', type, ...o }), C = (name, o = {}) => ({ k: 'C', name, ...o });
const SC = (n, world, tag, back = 0) => ({ k: 'SC', n, world, tag, back });

// —————————— Part 1 · cold open + scenes 1–3 ——————————
const PART1 = [
  SC(0, 'black'),
  S('black', { clip: true }), P(.35), X('knock'), P(.55), X('knock'), P(.55), X('knock', { v: 1.15 }), P(1.1),
  L('s0_01', { gap: 0 }), X('hangup', { at: .25 }), P(1.4),
  SC(0, 'reg'), S('regPush'), X('swellIn'), L('s0_02', { gap: .3 }), L('s0_03', { gap: .6 }),
  S('regLine'), L('s0_04', { gap: .5 }), L('s0_05', { gap: .7 }), P(.5),
  S('title', { clip: true }), M('title'), C('title'), X('titleHit'), P(4.8),

  SC(1, 'thana', 'THANA · 02:13'),
  S('thanaExt'), C('thana'), X('thunder', { at: 1.2 }), P(4.6),
  S('devSleep'), X('snore', { at: .3 }), X('snore', { at: 2.1 }), P(2.6), L('s1_01', { gap: 0 }), P(.5),
  S('phoneRing'), M('ring'), X('ring', { d: 2.2 }), P(2.4),
  S('devCall'), M('pickup'), X('pickup'), L('s1_02', { gap: .35 }), L('s1_03'), L('s1_04'),
  S('devFreeze'), M('freeze'), L('s1_05', { gap: .3 }), X('chewStop', { at: .6 }), P(.6), L('s1_06', { gap: .2 }), L('s1_07', { gap: .45 }),
  S('devCall2'), L('s1_08', { gap: .5 }), S('devWait'), L('s1_09', { gap: .4 }), M('silence'), X('breath', { at: .4 }), X('breath', { at: 1.4 }), P(2.2),
  S('devPush'), L('s1_10', { gap: .1 }), X('hangup', { at: .25 }), X('dialtone', { at: .5, d: 2.6 }), P(.6),
  S('callerID'), L('s1_11', { gap: .2 }), P(.6),
  S('teaFall'), M('tea'), X('glassSmash', { at: .9 }), L('s1_12', { gap: .1 }),
  S('devStare'), L('s1_13', { gap: .5 }), L('s1_14', { gap: .5 }),

  SC(2, 'safar', 'NH-5 · 3 DIN PEHLE', 3.3), S('roadWide', { back: 3.3, clip: true }), C('surf', { back: 3.3 }), P(2.2),
  S('car'), X('crinkle', { at: .5 }), L('s2_01', { gap: .5 }), L('s2_02'), L('s2_03'), L('s2_04', { gap: .5 }),
  M('lookV'), P(1.3), L('s2_05', { gap: 0 }), L('s2_06'), P(.3),
  S('bookingIns'), X('buzz', { at: .2 }), P(8.4),
  S('car2'), L('s2_07', { gap: .2 }), S('knuckles'), X('squeeze', { at: .3 }), P(1.8),
  S('rahulCar'), L('s2_08', { gap: .1 }), X('crinkle', { at: .4 }), P(.8),
  S('signFog'), C('fog'), P(2.4), L('s2_09', { gap: 0 }), P(.6),
  S('car3'), L('s2_10', { gap: .2 }), S('rahulCar2'), L('s2_11', { gap: .2 }), P(.3),
  S('carStop', { clip: true }), M('engine'), X('engineDie'), P(1.8),
  S('gps'), X('blip', { at: .1 }), L('s2_12', { gap: .35 }), P(1.5),
  S('hotelLights'), M('lights'), P(6.4),
  S('vikramC'), L('s2_13', { gap: .5 }), P(1.5),

  SC(3, 'hotel', 'MEGHMALLAR HOTEL'), S('recWide', { clip: true }), C('lullaby'), X('creak', { at: 1.2 }), P(4.4),
  S('harStill'), P(2.6),
  S('recFriends'), L('s3_01', { gap: .1 }), S('harM'), L('s3_02', { gap: .4 }),
  S('rahulWhisper'), L('s3_03', { gap: .3 }), P(.4),
  S('photoA'), P(2.5), S('harB'), P(1.6),
  S('saurabhC'), L('s3_04', { gap: .1 }), S('harM2'), L('s3_05', { gap: .6 }), P(.5),
  S('regIns'), M('reg'), X('page', { at: .1 }), X('scratch', { at: .9, d: 1.2 }), P(4.4), M('penStop'),
  S('keys'), M('keys'), P(4.0),
  S('recFriends2'), L('s3_06', { gap: .1 }), S('harC'), L('s3_07', { gap: .4 }),
  S('rahulC3'), L('s3_08', { gap: .4 }), P(.3),
  S('lizard'), M('lizard'), X('blip', { at: .4, v: .5 }), X('scurry', { at: .6 }), P(1.6),
  S('harPush'), L('s3_09', { gap: .2 }), L('s3_10', { gap: .6 }), P(2.6),
  S('end1', { clip: true }), M('end1'), P(6.0),
];

export function build(DURS, part = 1) {
  const seq = PART1;
  const VO = [], SHOTS = [], T = {}, SFX = [], CUES = [], SCN = [];
  let cur = 0, lastLine = null, prevK = null;   // prevK: the last timing entry, 'L' (a line) or 'P' (a pause)
  for (const e of seq) {
    // a reply needs air: straight after another line, at least GAP_MIN (a pause before it already gives the beat)
    if (e.k === 'L') { const g = e.gap ?? .35, t0 = cur + (prevK === 'L' ? Math.max(g, GAP_MIN) : g), d = DURS[e.id] ?? 2; VO.push({ id: e.id, t0, d }); lastLine = { t0, d }; cur = t0 + d; prevK = 'L'; }
    else if (e.k === 'P') { cur += e.s; prevK = 'P'; }
    else if (e.k === 'S') SHOTS.push({ name: e.name, t0: cur - (e.back || 0), clip: !!e.clip });
    else if (e.k === 'M') T[e.name] = cur;
    else if (e.k === 'X') SFX.push({ type: e.type, t: cur + (e.at || 0), ...Object.fromEntries(Object.entries(e).filter(([k]) => !['k', 'type', 'at'].includes(k))) });
    else if (e.k === 'C') CUES.push({ name: e.name, t0: cur - (e.back || 0) });
    else if (e.k === 'SC') SCN.push({ n: e.n, world: e.world, tag: e.tag, t0: cur - e.back });
  }
  const DUR = +cur.toFixed(3);
  SHOTS.forEach((s, i) => s.t1 = i + 1 < SHOTS.length ? SHOTS[i + 1].t0 : DUR);
  SCN.forEach((s, i) => s.t1 = i + 1 < SCN.length ? SCN[i + 1].t0 : DUR);
  CUES.forEach((c, i) => c.t1 = i + 1 < CUES.length ? CUES[i + 1].t0 : DUR);
  return { VO, SHOTS, T, SFX, CUES, SCN, DUR };
}

export const CREDITS = [
  'Kahani, script, animation, voice processing, score and sound: made in code',
  'Voices: Kokoro TTS (Apache-2.0), Microsoft Edge neural voices (hi-IN)',
  'Fonts: Baloo 2, Titan One, VT323, Caveat (Google Fonts, SIL OFL 1.1)',
];
