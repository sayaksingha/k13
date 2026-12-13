"""castreel.py: one line per character, in order, with a short gap → voice-test2/listen/CAST_REEL.mp3 + the order printed."""
import json, os, subprocess, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
L = json.load(open(os.path.join(HERE, 'lines.json'), encoding='utf-8'))
PICK = {'NARRATOR': 's0_02', 'DEVENDRA': 's1_07', 'RAHUL_PHONE': 's1_10', 'VIKRAM': 's2_01', 'RAHUL': 's3_08', 'SAURABH': 's3_04', 'ARNAB': 's2_06', 'HARINATH': 's3_09'}
for l in L:   # every other character: its first line
    PICK.setdefault(l['who'], l['id'])
out, order, t = [], [], 0.0
for who, i in PICK.items():
    y, sr = sf.read(os.path.join(HERE, 'voices', i + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    order.append(f"{t:5.1f}s  {who:12s} {next(l['text'] for l in L if l['id'] == i)}")
    out += [y / (np.abs(y).max() + 1e-9) * .8, np.zeros(int(1.0 * SR))]; t += len(y) / SR + 1.0
x = np.concatenate(out); os.makedirs(os.path.join(HERE, 'voice-test2', 'listen'), exist_ok=True)
w = os.path.join(HERE, 'voice-test2', 'listen', 'CAST_REEL.wav'); sf.write(w, x.astype(np.float32), SR)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-b:a', '160k', w[:-4] + '.mp3'], check=True); os.remove(w)
print('\n'.join(order))
