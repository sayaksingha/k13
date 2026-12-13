"""voice.py: lines.json → voices/<id>.wav (48 kHz, processed per character) + voices/dur.json + voices/lips.json
Raw takes come from edge-tts (online): Microsoft hi-IN-MadhurNeural and en-US-AndrewMultilingualNeural (speaking Hindi), cached in voices/raw/.
Each character = one of the two voices + its own engine rate/pitch, plus light EQ and space.
Usage: LIB=<library> <venv python> voice.py"""
import json, os, sys, hashlib, subprocess, asyncio, numpy as np, soundfile as sf, soxr
from scipy.signal import butter, sosfilt, lfilter, fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ['LIB']; SR = 48000
RAW = os.path.join(HERE, 'voices', 'raw'); OUT = os.path.join(HERE, 'voices'); os.makedirs(RAW, exist_ok=True)
# ENGINE=parler (default): native Hindi takes from Indic Parler-TTS, recorded in Colab by parler.py → voices/raw_parler/. ENGINE=edge: the old Microsoft voices.
ENGINE = os.environ.get('ENGINE', 'parler')
PRAW = os.path.join(HERE, 'voices', 'raw_parler')
L = json.load(open(os.path.join(HERE, 'lines.json'), encoding='utf-8'))

# —— casting ——  two natural Microsoft neural voices (the user's choice): Madhur (hi-IN) and Andrew (Multilingual).
# Characters differ by the engine's own rate/pitch (natural, formant-preserving) and light EQ/space only: no resampling, no distortion.
MAD, AND = 'hi-IN-MadhurNeural', 'en-US-AndrewMultilingualNeural'
V = {
  'NARRATOR':   dict(e=(MAD, '-8%', '-6Hz')),
  'HARINATH':   dict(e=(MAD, '-16%', '-14Hz'), fx=['dry']),
  'VIKRAM':     dict(e=(MAD, '+8%', '+12Hz')),
  'VIKRAM98':   dict(e=(MAD, '+12%', '+22Hz')),
  'AYON':       dict(e=(MAD, '-4%', '+24Hz'), fx=['ghost']),
  'AYON98':     dict(e=(MAD, '+4%', '+26Hz')),
  'AYON_DOOR':  dict(e=(MAD, '-8%', '+24Hz'), fx=['door']),
  'AYON_WRONG': dict(e=(MAD, '-14%', '+12Hz'), fx=['door']),
  'DEVENDRA':   dict(e=(AND, '-2%', '-6Hz')),
  'ARNAB':      dict(e=(AND, '-10%', '-14Hz')),
  'RAHUL':      dict(e=(AND, '+8%', '+12Hz')),
  'RAHUL_PHONE':dict(e=(AND, '+8%', '+12Hz'), fx=['phone']),
  'SAURABH':    dict(e=(AND, '+0%', '+2Hz')),
  'SAURABH98':  dict(e=(AND, '+4%', '+12Hz')),
  'GPS':        dict(e=(AND, '-4%', '+0Hz'), fx=['gps']),
}
def key(l):
    v = V[l['who']]; return hashlib.md5(json.dumps([l['say'], v.get('e')], ensure_ascii=False).encode()).hexdigest()[:12]
def stale(l):
    p = os.path.join(RAW, l['id'] + '.wav'); k = os.path.join(RAW, l['id'] + '.key')
    return not (os.path.exists(p) and os.path.exists(k) and open(k).read() == key(l))

# —— 1. raw takes ——
if ENGINE == 'parler':
    miss = [l['id'] for l in L if not os.path.exists(os.path.join(PRAW, l['id'] + '.wav'))]
    if miss: sys.exit(f"{len(miss)} Parler takes missing in voices/raw_parler (e.g. {miss[:5]}): run parler.py lines in Colab and unzip kamra13_voices.zip here")
todo = [] if ENGINE == 'parler' else [l for l in L if stale(l)]
ee = [l for l in todo if 'e' in V[l['who']]]
if ee:
    import edge_tts
    async def go():
        for l in ee:
            voice, rate, pitch = V[l['who']]['e']; mp3 = os.path.join(RAW, l['id'] + '.mp3')
            for attempt in range(4):
                try: await edge_tts.Communicate(l['say'], voice, rate=rate, pitch=pitch).save(mp3); break
                except Exception as ex: print('retry', l['id'], ex); await asyncio.sleep(2)
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', mp3, '-ar', '48000', '-ac', '1', os.path.join(RAW, l['id'] + '.wav')], check=True)
            os.remove(mp3); open(os.path.join(RAW, l['id'] + '.key'), 'w').write(key(l)); print('edge', l['id'])
    asyncio.run(go())

# —— 2. processing ——
def sos(kind, f, o=2): return butter(o, f, kind, fs=SR, output='sos')
def peq(x, f, g, q=1.0):
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return lfilter(np.array(b) / a[0], np.array(a) / a[0], x)
def trim(y, thr=.02):
    nz = np.where(np.abs(y) > np.abs(y).max() * thr)[0]
    return y[max(0, nz[0] - int(.03 * SR)): nz[-1] + int(.08 * SR)] if len(nz) else y
rng = np.random.default_rng(13)
def reverb(y, t60=1.2, wet=.25, pre=.02):
    n = int(t60 * SR); ir = rng.standard_normal(n) * np.exp(-6.9 * np.arange(n) / n); ir = sosfilt(sos('lowpass', 4500), ir); ir /= np.abs(ir).max()
    ir = np.concatenate([np.zeros(int(pre * SR)), ir]); w = fftconvolve(y, ir)[:len(y) + len(ir) - 1]; w /= np.abs(w).max() + 1e-9
    out = np.zeros(len(w)); out[:len(y)] += y * (1 - wet); out += w * wet; return out
def whisper(y, amt=1.0):
    """A real whisper: keep the spectral envelope (the words), replace the voiced tone with breath (random phase)."""
    from scipy.signal import stft, istft
    f, t, Z = stft(y, SR, nperseg=1024, noverlap=768)
    mag = np.abs(Z); mag = np.stack([np.convolve(m, np.ones(3) / 3, 'same') for m in mag])   # smear the harmonics a little
    W = mag * np.exp(1j * rng.uniform(0, 2 * np.pi, mag.shape))
    _, w = istft(W, SR, nperseg=1024, noverlap=768); w = w[:len(y)]; w = np.pad(w, (0, len(y) - len(w)))
    w = sosfilt(sos('highpass', 350), w); w = peq(w, 5000, 3, .8)                            # breathy, close to the ear
    w *= np.sqrt((y ** 2).mean() / ((w ** 2).mean() + 1e-12))
    return amt * w + (1 - amt) * y
# per-line delivery on top of the character's voice: whispered lines
LINE_FX = {
  's0_01': ['half', 'phone'],        # cold open: "Sahab... hum chaar log aaye the. Ab kamre mein paanch hain."
  's1_08': ['half', 'phone'],           # "Humein bhi yahi laga tha, sahab..."
  's1_10': ['half', 'phone'],        # "Hamara dost Ayon..." (dheere se)
  's3_03': ['half'],                 # Rahul, in Vikram's ear
}
import re
def breaks(text):
    """Sentence breaks inside a line, in order: target pause in s ('...' = a held beat, '।?!.' = a full stop)."""
    out = []
    for m in re.finditer(r'(\.\.\.|…|।|\?|!|\.)+(?=\s*\S)', text):   # a cluster like '...?' is one break
        out.append(.5 if ('...' in m.group(0) or '…' in m.group(0)) else .32)
    return out
def pauses(y, text):
    """Indic Parler runs sentences together: find the k quietest gaps (k = sentence breaks in the text) and open each to its target length."""
    want = breaks(text)
    if not want: return y
    hop = int(.01 * SR); n = len(y) // hop
    e = np.array([np.sqrt((y[i * hop:(i + 1) * hop] ** 2).mean()) for i in range(n)])
    quiet = e < np.percentile(e, 95) * .1
    runs, i = [], int(.15 / .01)
    while i < n - int(.15 / .01):
        if quiet[i]:
            j = i
            while j < n and quiet[j]: j += 1
            if j - i >= 3: runs.append((j - i, i, j))
            i = j
        else: i += 1
    runs = sorted(sorted(runs, reverse=True)[:len(want)], key=lambda r: r[1])
    if len(runs) < len(want): want = sorted(want, reverse=True)[:len(runs)]
    parts, last = [], 0
    for (ln, i, j), tgt in zip(runs, want):
        mid = (i + j) // 2 * hop; add = int(max(0, tgt - ln * .01) * SR)
        parts += [y[last:mid], np.zeros(add)]; last = mid
    parts.append(y[last:]); return np.concatenate(parts)
def fx(y, name):
    if name == 'whisper': return whisper(y, 1.0)
    if name == 'half': return whisper(y, .55)
    if name == 'gravel': s = np.tanh(y * 2.6) / np.tanh(2.6); y = .72 * y + .28 * s; y = peq(y, 180, 3, .8); return peq(y, 2800, -1.5)
    if name == 'presence': return peq(y, 3200, 2.5, .9)
    if name == 'phone': y = sosfilt(sos('bandpass', [320, 3300], 4), y); y = np.tanh(y * 3) / np.tanh(3); return y + rng.standard_normal(len(y)) * .004
    if name == 'ghost': y = peq(y, 250, -2, .7); return reverb(y, 1.3, .18, .03)
    if name == 'door': y = sosfilt(sos('lowpass', 1400, 4), y); return reverb(y, 1.1, .35, .01)
    if name == 'dry': return peq(y, 140, 2, .8)
    if name == 'gps': return sosfilt(sos('bandpass', [300, 6000], 2), y)
    if name == 'robot': t = np.arange(len(y)) / SR; y = sosfilt(sos('bandpass', [400, 4000], 3), y); return .6 * y + .4 * y * np.sin(2 * np.pi * 55 * t)
    return y
dur, lips = {}, {}
for l in L:
    v = V[l['who']]
    y, sr = sf.read(os.path.join(PRAW if ENGINE == 'parler' else RAW, l['id'] + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    if sr != SR: y = soxr.resample(y, sr, SR)
    y = trim(y); y = y / (np.abs(y).max() + 1e-9) * .9
    if ENGINE == 'parler': y = pauses(y, l['say'])
    for f in LINE_FX.get(l['id'], v.get('fx', [])): y = fx(y, f)
    y = y / (np.abs(y).max() + 1e-9) * .9
    f = int(.01 * SR); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    sf.write(os.path.join(OUT, l['id'] + '.wav'), y.astype(np.float32), SR)
    dur[l['id']] = round(len(y) / SR, 3)
    # lip sync: RMS per 1/24 s window, normalised to the line's 95th percentile
    hop = SR // 24; n = int(np.ceil(len(y) / hop)); yy = np.pad(y, (0, n * hop - len(y) + hop))
    rms = np.array([np.sqrt((yy[i * hop:i * hop + int(hop * 1.6)] ** 2).mean()) for i in range(n)])
    p = np.percentile(rms, 95) + 1e-9
    lips[l['id']] = [round(float(np.clip((r / p - .12) / .8, 0, 1)), 2) for r in rms]
json.dump(dur, open(os.path.join(OUT, 'dur.json'), 'w'), indent=0)
json.dump(lips, open(os.path.join(OUT, 'lips.json'), 'w'))
print(len(L), 'lines,', round(sum(dur.values()), 1), 's of speech')
