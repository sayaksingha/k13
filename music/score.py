"""Original score for Kamra Number 13, synthesized in numpy → music/score.wav (48 kHz stereo, film length).
Cue times come from events.json (exported from story.js), so every cue starts on its cut.
Style palette: theremin lead, analogue bass, square arps, drum machine; plus the genre cues of TREATMENT.md §8:
Rhodes + clock (thana), surf guitar (road), toy-piano lullaby (Harinath's theme).
Usage: python music/score.py"""
import json, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
E = json.load(open(os.path.join(ROOT, 'events.json'))); DUR = E['dur']; EV = E['ev']
SR = 48000; N = int(DUR * SR); rng = np.random.default_rng(13)
exec(open(os.path.join(HERE, 'inst.py'), encoding='utf8').read())
BUS = {k: Bus(k) for k in ['drums', 'bass', 'lead', 'harm', 'fx']}
D, B, L, H, F = BUS['drums'], BUS['bass'], BUS['lead'], BUS['harm'], BUS['fx']
CUE = {e['name']: {**e, 't0': e['t']} for e in EV if e['type'] == 'cue'}
MK = {e['name']: e['t'] for e in EV if e['type'] == 'mark'}
SHOT = {}
for e in EV:
    if e['type'] == 'shot': SHOT.setdefault(e['name'], e['t'])
FIRST = lambda ty: next((e['t'] for e in EV if e['type'] == ty), None)
SILENT = []   # ranges that must be truly silent (tails cut)
def theme(t0, beat, v=1., oct_=0):   # the "Kamra 13" motif, D minor
    n = [(0, 1, 'D5'), (1, .5, 'F5'), (1.5, .5, 'E5'), (2, .5, 'D5'), (2.5, .5, 'C#5'), (3, 2, 'D5')]
    s, x = theremin([(t0 + b * beat, d * beat * .95, M(m) + 12 * oct_) for b, d, m in n], glide=.07, vib=.35); L.add(x, s, .42 * v)

# ———————— cold open: a low drone under the narrator, one theremin swell into the title ————————
t_open, t_title = FIRST('swellIn'), CUE['title']['t0']
if t_open is not None:
    d = t_title - t_open
    H.add(pad(d, [M('D3'), M('A3'), M('F4')], 1, 700, 3.0)[:int(d * SR)], t_open, .22)
    B.add(lp(np.sin(2 * np.pi * mf(M('D2')) * np.arange(int(d * SR)) / SR), 200) * np.linspace(0, 1, int(d * SR)) ** 2, t_open, .25)
    s, x = theremin([(t_title - 2.2, 2.1, M('A4')), (t_title - .1, .2, M('D5'))], glide=.4, vib=.45); L.add(x * np.linspace(0, 1, len(x)) ** 1.5, s, .5)
# title hit: kick, crash, bass, the motif over a square arp
c = CUE['title']; t0, beat = c['t0'], 60 / 96
D.add(kick(1.2), t0, .9); D.add(crash(.9, 3), t0, .45); B.add(bass(0, 3.5, M('D2'), 1, 700), t0, .8)
theme(t0 + .05, beat * .8, 1.1)
for k in range(int((c['t1'] - t0 - .3) / (beat / 2))): H.add(pluck(0, .08, [M('D5'), M('F5'), M('A5'), M('D6')][k % 4], 1, .3, 2400), t0 + k * beat / 2, .07, pan=.35 * (1 if k % 2 else -1))
SILENT.append((c['t1'] - .02, c['t1'] + .01))

# ———————— W1 thana · 72 bpm: Rhodes stabs, clock tick, the motif once ————————
c = CUE['thana']; t0, t1, beat = c['t0'], c['t1'], 60 / 72
chords = [[M('D4'), M('F4'), M('A4')], [M('Bb3'), M('D4'), M('F4')], [M('G3'), M('Bb3'), M('D4')], [M('A3'), M('C#4'), M('E4')]]
roots = [M('D2'), M('Bb1'), M('G1'), M('A1')]
nb = int((t1 - t0) / beat)
for k in range(nb):
    tb = t0 + k * beat; bar = (k // 4) % 4
    D.add(rim(.5 if k % 2 else .7), tb, .08, pan=.25)                       # the station clock
    if k % 4 == 0: B.add(bass(0, beat * 3.8, roots[bar], 1, 400), tb, .45)
    if k % 2 == 0:
        for i, m in enumerate(chords[bar]): H.add(rhodes(beat * 1.6, m, 1), tb + i * .012, .1, pan=-.2 + i * .2)
theme(t0 + 8 * beat, beat, .7)
if 'silence' in MK: SILENT.append((MK['silence'], MK['silence'] + 2.2))      # "Paanchwa kaun hai?" then nothing
if 'tea' in MK:   # the gag-scare stinger: a theremin dive as the glass leaves the frame
    s, x = theremin([(MK['tea'] + .15, .2, M('A5')), (MK['tea'] + .4, .5, M('D4'))], glide=.12, vib=.2); L.add(x, s, .45)
for b in BUS.values(): b.cut(t1 - .005, t1 + .02, .02)

# ———————— W2 safar · 132 bpm: surf guitar + drum machine ————————
c = CUE['surf']; t0, t1, beat = c['t0'], c['t1'], 60 / 132
riff = ['E4', 'G4', 'A4', 'B4', 'D5', 'B4', 'A4', 'G4', 'E4', 'G4', 'A4', 'B4', 'A4', 'G4', 'E4', 'D4']
bassl = ['E2', 'E2', 'G2', 'A2']
def surf(t, d, m, v=1.):   # tremolo-picked: repeated 32nds
    out = []; k = 0
    while k * beat / 4 < d: L.add(pluck(0, beat / 4 * .8, M(m), 1, .45, 3600), t + k * beat / 4, .1 * v * (1 if k % 2 == 0 else .8), pan=-.15); k += 1
nb = int((t1 - t0) / beat)
for k in range(nb):
    tb = t0 + k * beat
    D.add(hat(.5), tb, .12, pan=.3); D.add(hat(.35), tb + beat / 2, .1, pan=.3)
    if k % 2 == 0: D.add(kick(1), tb, .5)
    else: D.add(snare(.9), tb, .32)
    B.add(bass(0, beat * .9, M(bassl[(k // 2) % 4]), 1, 800), tb, .42)
    if k >= 8: surf(tb, beat * .95, riff[(k - 8) % len(riff)])
for b in BUS.values(): b.cut(t1 - .01, t1 + .02, .05)

# ———————— the sign in the fog: drone, slow theremin; cut dead when the engine dies ————————
c = CUE['fog']; t0 = c['t0']; t1 = MK.get('engine', c['t1'])
H.add(pad(t1 - t0, [M('E3'), M('B3'), M('G4')], 1, 900, 1.2)[:int((t1 - t0) * SR)], t0, .18)
s, x = theremin([(t0 + .3, 1.6, M('B4')), (t0 + 2.0, 1.4, M('C5')), (t0 + 3.5, 2.5, M('B4')), (t0 + 6.3, 3, M('G4'))], glide=.2, vib=.4); L.add(x[:int((t1 - s) * SR)], s, .35)
t_gps = SHOT.get('hotelLights', t1 + 3)
SILENT.append((t1, t_gps))                                                     # engine dies → silence, then the GPS voice

# ———————— the hotel appears: a rising swell; one toy-piano note per light ————————
t0 = SHOT.get('hotelLights'); t1 = CUE['lullaby']['t0']
if t0 is not None:
    d = t1 - t0
    H.add(rev_swell(d, [M('A3'), M('E4'), M('B4'), M('C5')], 1), t0, .3)
    for i, e in enumerate(e for e in EV if e['type'] == 'lightOn'): H.add(xylo([M('A5'), M('C6'), M('E6'), M('G5'), M('A6'), M('B5')][i % 6], 1), e['t'], .22, pan=-.4 + i * .16)

# ———————— W3 reception · 84 bpm, 3/4: the toy-piano lullaby (Harinath's theme) ————————
c = CUE['lullaby']; t0, beat = c['t0'], 60 / 84
t_rule = SHOT.get('harPush', c['t1']); t_keys = SHOT.get('keys'); t_keys1 = SHOT.get('recFriends2')
mel = [('A5', 2), ('C6', 1), ('B5', 2), ('G5', 1), ('A5', 2), ('E5', 1), ('E5', 3), ('F5', 2), ('A5', 1), ('G5', 2), ('E5', 1), ('D5', 2), ('E5', 1), ('A4', 3)]
tb, i, bar = t0 + beat, 0, 0
while tb < t_rule - .3:
    m, d = mel[i % len(mel)]
    if not (t_keys and t_keys - .2 <= tb < t_keys1):
        H.add(xylo(M(m), 1) * .9, tb, .2, pan=.2)
        H.add(xylo(M(m) - 12, 1) * .5, tb + .006, .1, pan=-.2)
    tb += d * beat; i += 1
for k in range(int((t_rule - t0) / (3 * beat))):
    tbb = t0 + beat + k * 3 * beat
    if t_keys and t_keys - .2 <= tbb < t_keys1: continue
    B.add(bass(0, beat * 2.5, M(['A2', 'E2', 'F2', 'E2'][k % 4]), 1, 350), tbb, .3)
    if k % 4 == 3: s, x = theremin([(tbb + beat, beat * 1.5, M('E5')), (tbb + beat * 2.5, beat * 1.4, M('A4'))], glide=.09, vib=.35); L.add(x, s, .25)
# the five keys: one note each, the fifth one wrong
for i, e in enumerate(e for e in EV if e['type'] == 'key'): H.add(xylo([M('A5'), M('C6'), M('E6'), M('A6'), M('Bb6')][i % 5], 1), e['t'], .3 if i < 4 else .38, pan=-.3 + i * .15)
for b in BUS.values():
    a = int(t_rule * SR); f = int(1.2 * SR); b.b[a:a + f] *= np.linspace(1, 0, f)[:, None]; b.b[a + f:int(CUE['lullaby']['t1'] * SR)] = 0
# the rule is spoken dry, then the cold pause; the end card gets the motif
if 'end1' in MK: theme(MK['end1'] + .3, 60 / 84, .9); B.add(bass(0, 4, M('D2'), 1, 500), MK['end1'] + .3, .5)

# ———————— reverb + bus (the demo's spring and room) ————————
def ir(d=2.0, decay=.45, lpf=5000, pre=.015):
    n = int(d * SR); tn = np.arange(n) / SR
    x = np.stack([lp(rng.standard_normal(n), lpf) * np.exp(-tn / decay), lp(rng.standard_normal(n), lpf) * np.exp(-tn / decay)], 1)
    x[:int(pre * SR)] = 0; return x / np.sqrt((x ** 2).sum(0))
def spring_ir(d=1.2):
    n = int(d * SR); tn = np.arange(n) / SR; ch = np.sin(2 * np.pi * (1800 * tn - 700 * tn ** 2)) * np.exp(-tn / .05) * .3
    x = np.stack([rng.standard_normal(n), rng.standard_normal(n)], 1) * np.exp(-tn / .35)[:, None]; x[:, 0] += ch; x[:, 1] += np.roll(ch, 300)
    x = np.stack([bp(x[:, 0], 300, 4500), bp(x[:, 1], 300, 4500)], 1); x[:int(.02 * SR)] = 0; return x / np.sqrt((x ** 2).sum(0))
def conv(x, h): return np.stack([fftconvolve(x[:, c], h[:, c])[:N] for c in range(2)], 1)
room, spr = ir(2.4, .6), spring_ir()
send = {'drums': .08, 'bass': 0, 'lead': .3, 'harm': .25, 'fx': .2}
dry = sum(b.b for b in BUS.values())
wet = conv(sum(BUS[k].b * send[k] for k in ['drums', 'harm', 'fx']), room) * .9 + conv(BUS['lead'].b * send['lead'], spr) * 1.1
out = dry + wet
for c0, c1 in SILENT:
    a, b = int(c0 * SR), int(c1 * SR); out[a:b] = 0; f = int(.01 * SR)
    if a - f > 0: out[a - f:a] *= np.linspace(1, 0, f)[:, None]
out = np.stack([hp(out[:, c], 30) for c in range(2)], 1)
pk = np.abs(out).max(); out = out / pk * .89
sf.write(os.path.join(HERE, 'score.wav'), out.astype(np.float32), SR)
json.dump(SILENT, open(os.path.join(HERE, 'silent.json'), 'w'))
X = np.abs(np.fft.rfft(out.mean(1))) ** 2; fr = np.fft.rfftfreq(N, 1 / SR); tot = X.sum()
print(' '.join(f'{a}-{b}Hz {10 * np.log10(X[(fr >= a) & (fr < b)].sum() / tot):.1f}dB' for a, b in [(20, 120), (120, 500), (500, 2000), (2000, 8000), (8000, 20000)]))
print('score.wav', round(DUR, 2), 's')
