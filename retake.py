"""retake.py: re-record chosen lines with new seeds (Colab, next to parler.py). Keeps the first take long enough for its text.
  python retake.py s9_03 s1_09 ...   → voices/raw_parler/<id>.wav replaced"""
import sys, os, soundfile as sf
ids = sys.argv[1:]; sys.argv = sys.argv[:1]
import parler as P
for i in ids:
    l = P.BY[i]; need = len(l['say'].replace(' ', '')) / 9.4 * .8; best = None
    for t in range(1, 6):
        y, sr = P.say(l['say'], P.desc(l), int(P.key(l)[:6], 16) + t * 7919); d = len(y) / sr
        if best is None or d > best[0]: best = (d, y, sr, t)
        if d >= need: break
    d, y, sr, t = best; sf.write(os.path.join(P.RAW, i + '.wav'), y, sr)
    print(f'{i} take {t}: {d:.1f}s (needs about {need:.1f}s)', flush=True)
