"""parler.py: native Hindi voices with Indic Parler-TTS (ai4bharat/indic-parler-tts), free, runs locally on the CPU.
Each character = one of the model's trained speakers + a written description (pitch, pace, mood). A line can override the mood.
  .venv-tts/Scripts/python.exe parler.py lines [id ...]   record lines (all stale lines if no ids) → voices/raw_parler/<id>.wav (+ .key)
  .venv-tts/Scripts/python.exe parler.py reel             one line per character → voice-test2/listen/PARLER_CAST.wav
voice.py (ENGINE=parler) then processes voices/raw_parler/ into the final takes."""
import json, os, sys, hashlib, time
import numpy as np, soundfile as sf, torch
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, 'voices', 'raw_parler'); os.makedirs(RAW, exist_ok=True)
L = json.load(open(os.path.join(HERE, 'lines.json'), encoding='utf-8')); BY = {l['id']: l for l in L}
REC = 'The recording is very clear and close-sounding, with no background noise.'

# speaker, description of the voice (pitch, pace, mood). Only the model's native Hindi speakers (user: 'sound should be hindi'): Rohit, Aman (male), Divya (female).
CAST = {
  'NARRATOR':    ('Rohit',  'speaks slowly in a deep, calm, low-pitched narration voice, mysterious and steady'),
  'DEVENDRA':    ('Aman',   'speaks at a moderate pace with a slightly low-pitched, tired and gruff voice'),
  'RAHUL':       ('Rohit', 'speaks fast with a slightly high-pitched, very expressive and playful voice'),
  'RAHUL_PHONE': ('Rohit', 'speaks slowly and quietly with a trembling, fearful, breathy voice'),
  'VIKRAM':      ('Aman', 'speaks fast with a lively, expressive, cheerful and sarcastic voice'),
  'VIKRAM98':    ('Aman', 'speaks fast with a high-pitched, excited and cheerful young voice'),
  'SAURABH':     ('Rohit',  'speaks at a moderate pace with a serious, slightly low-pitched, worried voice'),
  'SAURABH98':   ('Rohit',  'speaks fast with a high-pitched, panicked young voice'),
  'ARNAB':       ('Aman',  'speaks slowly with a deep, low-pitched, flat and monotone voice'),
  'HARINATH':    ('Rohit',  'speaks very slowly with a very low-pitched, deep, cold and monotone voice'),
  'AYON':        ('Aman',   'speaks slowly with a soft, slightly high-pitched, sad and hollow voice'),
  'AYON98':      ('Aman',   'speaks fast with a high-pitched, happy and playful young voice'),
  'AYON_DOOR':   ('Aman',   'speaks very slowly with a soft, sad, pleading and shivering voice'),
  'AYON_WRONG':  ('Aman',   'speaks very slowly with a low, cold, sad and eerie voice'),
  'GPS':         ('Divya',  'speaks at a moderate pace with a flat, monotone, neutral voice'),
}
MOOD = {   # per-line delivery, replaces the character's mood words
  's0_01': 'speaks very slowly in a quiet, terrified, whispering and breathy voice',
  's1_01': 'speaks very slowly in a sleepy, mumbling, low voice',
  's1_10': 'speaks slowly in a quiet, terrified, whispering voice',
  's3_03': 'speaks fast in a quiet, whispering, sarcastic voice',
}
def desc(l):
    spk, d = CAST[l['who']]; d = MOOD.get(l['id'], d)
    return f"{spk} {d}. {REC}"
def key(l): return hashlib.md5(json.dumps(['parler', l['say'], desc(l)], ensure_ascii=False).encode()).hexdigest()[:12]
def stale(l):
    p, k = os.path.join(RAW, l['id'] + '.wav'), os.path.join(RAW, l['id'] + '.key')
    return not (os.path.exists(p) and os.path.exists(k) and open(k).read() == key(l))

_m = {}
def model():
    if not _m:
        from parler_tts import ParlerTTSForConditionalGeneration
        from transformers import AutoTokenizer
        torch.set_num_threads(os.cpu_count() or 4)
        dev = 'cuda' if torch.cuda.is_available() else 'cpu'; print('device', dev, flush=True)
        m = ParlerTTSForConditionalGeneration.from_pretrained('ai4bharat/indic-parler-tts').to(dev).eval()
        _m.update(m=m, dev=dev, tok=AutoTokenizer.from_pretrained('ai4bharat/indic-parler-tts'),
                  dtok=AutoTokenizer.from_pretrained(m.config.text_encoder._name_or_path), sr=m.config.sampling_rate)
    return _m
def say(text, description, seed):
    M = model(); torch.manual_seed(seed)
    d = M['dtok'](description, return_tensors='pt').to(M['dev']); p = M['tok'](text, return_tensors='pt').to(M['dev'])
    with torch.inference_mode():
        y = M['m'].generate(input_ids=d.input_ids, attention_mask=d.attention_mask, prompt_input_ids=p.input_ids, prompt_attention_mask=p.attention_mask)
    return y.cpu().numpy().squeeze().astype(np.float32), M['sr']
def record(l):
    t = time.time(); seed = int(key(l)[:6], 16)
    y, sr = say(l['say'], desc(l), seed)
    sf.write(os.path.join(RAW, l['id'] + '.wav'), y, sr); open(os.path.join(RAW, l['id'] + '.key'), 'w').write(key(l))
    print(f"{l['id']:7s} {l['who']:11s} {len(y)/sr:5.1f}s audio in {time.time()-t:5.1f}s", flush=True)

if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'lines'
    if cmd == 'lines':
        ids = sys.argv[2:] or [l['id'] for l in L if stale(l)]
        for i in ids: record(BY[i])
    elif cmd == 'reel':
        PICK = {'NARRATOR': 's0_02', 'DEVENDRA': 's1_07', 'RAHUL_PHONE': 's1_10', 'VIKRAM': 's2_01', 'RAHUL': 's3_08', 'SAURABH': 's3_04', 'ARNAB': 's2_06', 'HARINATH': 's3_09'}
        for l in L: PICK.setdefault(l['who'], l['id'])
        for who, i in PICK.items():
            if stale(BY[i]): record(BY[i])
        out = []
        for who, i in PICK.items():
            y, sr = sf.read(os.path.join(RAW, i + '.wav')); out += [y / (np.abs(y).max() + 1e-9) * .8, np.zeros(int(sr))]
            print(f"{who:12s} {BY[i]['text']}")
        os.makedirs(os.path.join(HERE, 'voice-test2', 'listen'), exist_ok=True)
        sf.write(os.path.join(HERE, 'voice-test2', 'listen', 'PARLER_CAST.wav'), np.concatenate(out).astype(np.float32), sr)
