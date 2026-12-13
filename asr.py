"""asr.py: speech-to-text check of every processed line (faster-whisper, Hindi).
Whisper spells Hindi loosely, so lines are compared by character similarity after normalising
(nukta, chandrabindu/anusvara, punctuation). Writes voices/asr.json; exits 1 if a line is below the threshold.
Usage: <venv python> asr.py [ids…]"""
import json, os, sys, re, difflib, unicodedata
from faster_whisper import WhisperModel
HERE = os.path.dirname(os.path.abspath(__file__)); TH = .62
L = json.load(open(os.path.join(HERE, 'lines.json'), encoding='utf-8'))
want = set(sys.argv[1:])
def norm(s):
    s = unicodedata.normalize('NFD', s)
    s = s.replace('़', '').replace('ँ', 'ं')                  # nukta; chandrabindu → anusvara
    s = re.sub(r'[।॥.,!?…:;"\'\-–—()]', ' ', s); s = s.replace('ॉ', 'ा')
    return re.sub(r'\s+', '', s).lower()
m = WhisperModel('small', device='cpu', compute_type='int8')
res, bad = {}, []
for l in L:
    if want and l['id'] not in want: continue
    p = os.path.join(HERE, 'voices', l['id'] + '.wav')
    segs, _ = m.transcribe(p, language='en' if l.get('lang') == 'en' else 'hi', beam_size=3)
    heard = ''.join(s.text for s in segs).strip()
    r = difflib.SequenceMatcher(None, norm(l['say']), norm(heard)).ratio()
    res[l['id']] = {'heard': heard, 'ratio': round(r, 2)}
    flag = 'OK ' if r >= TH else 'LOW'
    if r < TH: bad.append(l['id'])
    print(flag, l['id'], round(r, 2), '|', heard)
old = {}
pj = os.path.join(HERE, 'voices', 'asr.json')
if os.path.exists(pj): old = json.load(open(pj, encoding='utf-8'))
old.update(res); json.dump(old, open(pj, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(res) - len(bad), '/', len(res), 'pass;', 'low:', ' '.join(bad) if bad else 'none')
sys.exit(1 if bad else 0)
