"""voicecheck.py: the voice checks that run on every build, before anything is rendered. Exit 1 = do not render.
  python voicecheck.py          takes: no line cut short (Indic Parler can stop early), every sentence break has a pause
  python voicecheck.py gaps     timeline (after events.mjs): no line starts on top of the one before it"""
import json, os, re, sys
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
L = json.load(open('lines.json', encoding='utf-8')); D = json.load(open('voices/dur.json'))
bad = []
if len(sys.argv) > 1 and sys.argv[1] == 'gaps':
    ev = json.load(open('events.json'))['ev']; vo = sorted([e for e in ev if e['type'] == 'vo'], key=lambda e: e['t'])
    for a, b in zip(vo, vo[1:]):
        g = b['t'] - (a['t'] + D[a['id']])
        if g < .3: bad.append(f"gap {a['id']} → {b['id']}: {g:.2f}s (lines run into each other)")
    print(f"gaps: {len(vo) - 1} checked, shortest {min(b['t'] - (a['t'] + D[a['id']]) for a, b in zip(vo, vo[1:])):.2f}s")
else:
    raw = 'voices/raw_parler'; cps = []
    for l in L:
        y, sr = sf.read(os.path.join(raw, l['id'] + '.wav')); cps.append((len(l['say'].replace(' ', '')) / (len(y) / sr), l))
    med = float(np.median([c for c, _ in cps]))
    for c, l in cps:
        if c > med * 1.45: bad.append(f"cut short {l['id']} ({l['who']}): {c:.1f} chars/s vs usual {med:.1f}: re-record with retake.py")
    for l in L:
        k = len(re.findall(r'(\.\.\.|…|।|\?|!|\.)+(?=\s*\S)', l['say']))
        if not k: continue
        y, sr = sf.read(f"voices/{l['id']}.wav"); hop = sr // 100
        e = np.array([np.sqrt((y[i * hop:(i + 1) * hop] ** 2).mean()) for i in range(len(y) // hop)]); q = e < np.percentile(e, 95) * .1
        runs, i = 0, 15
        while i < len(q) - 15:
            if q[i]:
                j = i
                while j < len(q) and q[j]: j += 1
                runs += (j - i) >= 25; i = j
            else: i += 1
        if runs < k: bad.append(f"no pause {l['id']}: {k} sentence breaks, {runs} pauses ≥0.25s")
    print(f"takes: {len(L)} checked (cut short, sentence pauses)")
for b in bad: print('BAD', b)
sys.exit(1 if bad else 0)
