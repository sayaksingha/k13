"""Mix: dialogue (voices/) + procedural foley (events.json) + ambience per world + score (ducked under dialogue) → mix.wav
Usage: python mix.py   (after events.mjs, voice.py, music/score.py). LIB is read from the environment."""
import sys, os, json, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar'))
sys.path.insert(0, os.path.join(LIB, 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, norm, click, clack, crash, whoosh, creak, thump, step, ding, pop, rumble, compress, limit, add
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import fftconvolve
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']; EV = E['ev']; N = int(DUR * SR)
LINES = {l['id']: l for l in json.load(open(os.path.join(HERE, 'lines.json'), encoding='utf8'))}
MK = {e['name']: e['t'] for e in EV if e['type'] == 'mark'}
rng = np.random.default_rng(7)
def nz(d): return rng.standard_normal(int(round(d * SR)))
def brown_(d): w = np.cumsum(nz(d)); w -= np.linspace(w[0], w[-1], len(w)); return norm(hp(w, 20))
def fade(x, a=.005, r=.02):
    n = len(x); x = x.copy(); A, R = min(n, int(a * SR)), min(n, int(r * SR))
    if A: x[:A] *= np.linspace(0, 1, A)
    if R: x[n - R:] *= np.linspace(1, 0, R)
    return x
def sweep(f0, f1, d, c=1.): tt = t_(d); f = f0 * (f1 / f0) ** ((tt / d) ** c); return np.sin(2 * np.pi * np.cumsum(f) / SR)
sfxb, vob, amb = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))

# —————————— foley, all synthesized ——————————
def knock():   # a knuckle on an old wooden door: low body + a dry click
    d = .35; tt = t_(d); body = np.sin(2 * np.pi * np.cumsum(110 + 90 * np.exp(-tt / .01)) / SR) * env_exp(d, .05)
    return norm(lp(body + bp(nz(d), 300, 2500) * env_exp(d, .012) * .9, 3000))
def hangup(): x = np.concatenate([clack(.7), np.zeros(int(.05 * SR)), click(.5) * .5]); return norm(lp(x, 4000))
def thunder(): d = 3.5; x = lp(brown_(d), 400) * (env_exp(d, 1.1) * (1 - np.exp(-t_(d) / .05))); x[:int(.3 * SR)] += bp(nz(.3), 400, 3000) * env_exp(.3, .06) * .6; return norm(x)
def snore():
    d = 1.4; tt = t_(d); env = np.sin(np.pi * tt / d) ** 2; buzz = np.sin(2 * np.pi * np.cumsum(70 + 15 * np.sin(np.pi * tt / d)) / SR)
    return norm(lp(np.sign(buzz) * (1 + .5 * (rng.random(len(tt)) - .5)) * env, 900) + lp(nz(d), 1500) * env * .3)
def ring(d):   # old bell phone: two bursts per second, off the music grid
    tt = t_(d); bell = np.sin(2 * np.pi * 1180 * tt) + .6 * np.sin(2 * np.pi * 1530 * tt) + .3 * np.sin(2 * np.pi * 2410 * tt)
    gate = ((tt % 1.0) < .45) * ((np.sin(2 * np.pi * 22 * tt) > 0) * .6 + .4)
    return norm(bell * gate * (1 - np.exp(-tt / .005)))
def pickup(): x = np.concatenate([clack(.6), np.zeros(int(.08 * SR)), lp(nz(.12), 2500) * env_exp(.12, .04) * .4]); return norm(x)
def chew_stop(): return norm(clack(1.6) * .7)
def breath(): d = .9; tt = t_(d); return norm(bp(nz(d), 500, 2200) * np.sin(np.pi * tt / d) ** 3)
def dialtone(d): tt = t_(d); return fade(norm((np.sin(2 * np.pi * 425 * tt)) * ((tt % .6) < .3)), .005, .02)
def glass_smash():
    d = 1.2; x = np.zeros(int(d * SR)); x[:int(.4 * SR)] += hp(nz(.4), 3000) * env_exp(.4, .07)
    for k in range(14):
        s = int(rng.uniform(0, .6) * SR); f = rng.uniform(2500, 7000); dd = rng.uniform(.05, .2); tt = t_(dd)
        tk = np.sin(2 * np.pi * f * tt) * np.exp(-tt / (dd / 4)) * rng.uniform(.2, .6); x[s:s + len(tk)] += tk[:len(x) - s]
    x[:int(.2 * SR)] += thump(.7, 120)[:int(.2 * SR)]
    return norm(x)
def crinkle(): d = .7; tt = t_(d); return norm(hp(nz(d), 2500) * (rng.random(len(tt)) > .85) * np.sin(np.pi * tt / d))
def buzz(): d = .5; tt = t_(d); return norm(lp(np.sign(np.sin(2 * np.pi * 160 * tt)), 600) * (((tt % .25) < .16)))
def squeeze(): d = .4; c = creak(.5)[:int(d * SR)]; return norm(bp(nz(d), 300, 1500) * np.sin(np.pi * t_(d) / d) ** 2 + np.pad(c, (0, int(round(d * SR)) - len(c))) * .3)
def blip(): d = .07; return norm(np.sin(2 * np.pi * 1500 * t_(d)) * np.sin(np.pi * t_(d) / d))
def engine_die():
    d = 2.2; tt = t_(d); f = 38 * (1 - .75 * (tt / d) ** .7); ph = np.cumsum(f) / SR
    x = np.sign(np.sin(2 * np.pi * ph)) * (1 - tt / d) ** 1.5 + .3 * np.sin(2 * np.pi * 2 * ph)
    x = lp(x, 500); x[int(1.0 * SR):int(1.05 * SR)] *= 2.2; x[int(1.45 * SR):int(1.5 * SR)] *= 2
    return norm(x)
def light_on(): d = .4; tt = t_(d); return norm(np.concatenate([clack(.5) * .8, lp(np.sin(2 * np.pi * 100 * tt) * env_exp(d, .25), 900) * .25]))
def page(): d = .3; tt = t_(d); return norm(hp(nz(d), 2000) * (rng.random(len(tt)) > .55) * np.sin(np.pi * tt / d))
def scratch(d):   # pen on old paper
    tt = t_(d); am = uniform_filter1d((rng.random(len(tt)) > .9993).astype(float), int(.06 * SR)) * 40
    return fade(norm(bp(nz(d), 2500, 7500) * np.clip(am, 0, 1) * .8 + bp(nz(d), 2500, 7500) * .12), .02, .05)
def key(): x = np.zeros(int(.3 * SR)); a = clack(2.4); b = clack(2.8) * .5; x[:len(a)] += a; x[int(.05 * SR):int(.05 * SR) + len(b)] += b; return norm(x)
def scurry(): d = .5; tt = t_(d); return norm(hp(nz(d), 3000) * ((tt * 28) % 1 < .3) * np.sin(np.pi * tt / d))
FX = {'knock': (knock, .9), 'hangup': (hangup, .45), 'thunder': (thunder, .5), 'snore': (snore, .25), 'pickup': (pickup, .45), 'chewStop': (chew_stop, .3),
      'breath': (breath, .22), 'glassSmash': (glass_smash, .55), 'crinkle': (crinkle, .22), 'buzz': (buzz, .3), 'squeeze': (squeeze, .3), 'blip': (blip, .3),
      'engineDie': (engine_die, .7), 'lightOn': (light_on, .4), 'creak': (lambda: creak(1), .35), 'step': (lambda: step(1), .3), 'page': (page, .3),
      'key': (key, .45), 'scurry': (scurry, .25)}
for e in EV:
    ty, t, v = e['type'], e['t'], e.get('v', 1.0)
    if ty in FX: f, gdb = FX[ty]; add(sfxb, f() * v, t, gdb, float(rng.uniform(-.15, .15)))
    elif ty == 'ring': add(sfxb, ring(e['d']) * v, t, .3, .2)
    elif ty == 'dialtone': add(sfxb, dialtone(e['d']) * v, t, .07, .2)
    elif ty == 'scratch': add(sfxb, scratch(e['d']) * v, t, .25)

# —————————— ambience: one bed per world ——————————
def rain(d, roof=False):
    x = bp(nz(d), 1200, 9000) * .5 + lp(brown_(d), 600) * .6
    if roof:   # drops on a tin roof
        tt = t_(d); dr = (rng.random(len(tt)) > .9985).astype(float); x += hp(np.convolve(dr, np.exp(-np.arange(200) / 30), 'same'), 1500) * .6
    return norm(x) * .05
def hum(d, f=100): tt = t_(d); return (np.sin(2 * np.pi * f * tt) + .4 * np.sin(4 * np.pi * f * tt) + .2 * np.sin(6 * np.pi * f * tt)) * .006
def road(d): return norm(lp(brown_(d), 180) + bp(nz(d), 200, 900) * .3) * .07
def wind(d): tt = t_(d); return norm(bp(nz(d), 300, 1500) * (.6 + .4 * np.sin(2 * np.pi * .13 * tt + 1))) * .035
def roomtone(d): return lp(brown_(d), 300) * .012
for e in EV:
    if e['type'] != 'amb': continue
    t, d, w = e['t'], e['d'], e['w']
    if w == 'reg': add(amb, fade(roomtone(d), .5, .05), t)
    elif w == 'thana': add(amb, fade(rain(d) + hum(d, 100), .8, .03), t - .8)    # J-cut: the rain starts under the title
    elif w == 'safar':
        te = MK.get('engine', t + d) - t
        add(amb, fade(road(te), .02, .08), t); add(amb, fade(wind(d), .05, .05), t, .8)
    elif w == 'hotel': add(amb, fade(rain(d, True) * .8 + hum(d, 50) * .7, .3, .05), t)

# —————————— dialogue ——————————
PAN = {'ARNAB': -.12, 'RAHUL': .08, 'SAURABH': .15, 'VIKRAM': -.05, 'HARINATH': .1, 'DEVENDRA': 0, 'NARRATOR': 0}
GAIN = {'NARRATOR': .95, 'RAHUL_PHONE': .9, 'GPS': .7, 'HARINATH': .95}
for e in EV:
    if e['type'] != 'vo': continue
    y, sr = sf.read(os.path.join(HERE, 'voices', e['id'] + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    y = compress(y / (np.abs(y).max() + 1e-9), .28, 3.2)
    y = y / (np.sqrt((y[np.abs(y) > .02] ** 2).mean()) + 1e-9) * .12   # balance by RMS of the voiced part
    who = LINES[e['id']]['who']
    add(vob, y, e['t'], GAIN.get(who, 1.0), PAN.get(who, 0))
er = np.zeros(int(.09 * SR)); er[0] = 1
for dly, gdb in [(.011, .22), (.019, .16), (.031, .11), (.047, .07), (.067, .04)]: er[int(dly * SR)] += gdb
vob = np.stack([fftconvolve(vob[:, c], er)[:N] for c in range(2)], 1)

# —————————— score, ducked under the voices ——————————
mus, _ = sf.read(os.path.join(HERE, 'music', 'score.wav'))
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
act = (np.abs(vob).max(1) > .01).astype(float)
duck = 1 - .55 * np.clip(uniform_filter1d(maximum_filter1d(act, int(.35 * SR)), int(.2 * SR)), 0, 1)   # about −7 dB
mix = mus * .65 * duck[:, None] + sfxb * .85 + vob * 1.0 + amb * .9
for c in range(2): mix[:, c] = limit(mix[:, c], .95)
sf.write(os.path.join(HERE, 'mix.wav'), mix.astype(np.float32), SR)
def rms_db(x): return 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
print('mix peak %.3f rms %.1f dB | voice %.1f music %.1f sfx %.1f amb %.1f' % (np.abs(mix).max(), rms_db(mix), rms_db(vob), rms_db(mus * .65 * duck[:, None]), rms_db(sfxb * .85), rms_db(amb)))
