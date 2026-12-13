"""eleven.py: ElevenLabs voices for Kamra Number 13 (model eleven_v4, native Hindi voices).
The API key is read from the ELEVENLABS_API_KEY environment variable, or from the file ~/.elevenlabs_key. It is never printed.
  python eleven.py voices              list native Hindi male voices (shared library + your own) → eleven/voices_hi.json
  python eleven.py audition [N]        each of the first N candidates says one test line → eleven/audition/NN_name.mp3 (≈80 characters each)
  python eleven.py add <voice_id>...   add chosen library voices to your account (needed before using them)
voice.py uses the casting in eleven/cast.json to record every line."""
import json, os, sys, urllib.request, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(HERE, 'eleven'); os.makedirs(D, exist_ok=True)
API = 'https://api.elevenlabs.io'; MODEL = 'eleven_v4'
def key():
    k = os.environ.get('ELEVENLABS_API_KEY')
    if not k:
        p = os.path.join(os.path.expanduser('~'), '.elevenlabs_key')
        if os.path.exists(p): k = open(p, encoding='utf-8').read().strip()
    if not k: sys.exit('No ElevenLabs key: set ELEVENLABS_API_KEY or put it in ~/.elevenlabs_key')
    return k
def call(method, path, body=None, raw=False):
    req = urllib.request.Request(API + path, method=method, headers={'xi-api-key': key(), 'Content-Type': 'application/json', 'Accept': '*/*'},
                                 data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=120) as r: data = r.read()
    except urllib.error.HTTPError as e: sys.exit(f'ElevenLabs {e.code} on {path.split("?")[0]}: {e.read().decode()[:400]}')
    return data if raw else json.loads(data)
def tts(voice_id, text, out, settings=None, prev=None, nxt=None, fmt='mp3_44100_192'):
    body = {'text': text, 'model_id': MODEL, 'language_code': 'hi', 'voice_settings': settings or {'stability': .4, 'similarity_boost': .8, 'style': .35, 'use_speaker_boost': True}}
    if prev: body['previous_text'] = prev
    if nxt: body['next_text'] = nxt
    data = call('POST', f'/v1/text-to-speech/{voice_id}?output_format={fmt}', body, raw=True)
    open(out, 'wb').write(data)

if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'voices'
    if cmd == 'voices':
        out = []
        for q in [{'language': 'hi', 'gender': 'male', 'page_size': 50}, {'language': 'hi', 'gender': 'male', 'page_size': 50, 'use_cases': 'narrative_story'}]:
            r = call('GET', '/v1/shared-voices?' + urllib.parse.urlencode(q))
            for v in r.get('voices', []):
                if v['voice_id'] not in [o['voice_id'] for o in out]:
                    out.append({k: v.get(k) for k in ['voice_id', 'public_owner_id', 'name', 'accent', 'age', 'descriptive', 'use_case', 'language', 'description', 'cloned_by_count']} | {'src': 'library'})
        mine = call('GET', '/v1/voices').get('voices', [])
        for v in mine:
            lab = v.get('labels') or {}
            if 'hi' in json.dumps(v.get('verified_languages') or []) or lab.get('language') == 'hi' or 'hindi' in json.dumps(lab).lower():
                out.append({'voice_id': v['voice_id'], 'name': v['name'], 'accent': lab.get('accent'), 'age': lab.get('age'), 'description': v.get('description'), 'src': 'mine'})
        out.sort(key=lambda v: -(v.get('cloned_by_count') or 0))
        json.dump(out, open(os.path.join(D, 'voices_hi.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        for i, v in enumerate(out): print(f"{i:2d} {v['src']:7s} {v['name'][:28]:28s} {str(v.get('age')):12s} {str(v.get('descriptive') or '')[:14]:14s} {str(v.get('accent'))[:12]:12s} {str(v.get('description') or '')[:60]}")
    elif cmd == 'audition':
        n = int(sys.argv[2]) if len(sys.argv) > 2 else 12
        V = json.load(open(os.path.join(D, 'voices_hi.json'), encoding='utf-8'))[:n]
        os.makedirs(os.path.join(D, 'audition'), exist_ok=True)
        line = 'एक नियम याद रखियेगा। रात को कोई दरवाज़ा खटखटाए... तो खोलियेगा मत। चाहे वो आपका नाम ले।'
        for i, v in enumerate(V):
            out = os.path.join(D, 'audition', f"{i:02d}_{''.join(c for c in v['name'] if c.isalnum())[:20]}.mp3")
            if not os.path.exists(out): tts(v['voice_id'], line, out); print('ok', out)
    elif cmd == 'add':
        V = {v['voice_id']: v for v in json.load(open(os.path.join(D, 'voices_hi.json'), encoding='utf-8'))}
        for vid in sys.argv[2:]:
            v = V[vid]; call('POST', f"/v1/voices/add/{v['public_owner_id']}/{vid}", {'new_name': 'K13 ' + v['name'][:30]}); print('added', v['name'])
