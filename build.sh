#!/bin/sh
# Rebuild Kamra Number 13 from source: PART=1 sh build.sh        (needs node 20+, ffmpeg 7+, the library's .venv)
# Voices: native Hindi Indic Parler-TTS takes in voices/raw_parler/, recorded in Google Colab (GPU) with
# kamra13_voices_colab.ipynb → parler.py; a bad line is re-recorded there with retake.py <id>.
# Every check below must pass before a frame is rendered: a failed check stops the build.
LIB="${LIB:-$HOME/lemo-opuscar}"
set -e
P="$(cd "$(dirname "$0")" && pwd)"; PY="$LIB/.venv/bin/python"; PART="${PART:-1}"
export LIB
cd "$P"
"$PY" lines_src.py                                   # 1. script lines → lines.json (Roman subtitles + Devanagari for the voices)
"$PY" voice.py                                       # 2. Parler takes → trimmed, sentence pauses opened, per-character effects → voices/ (+ dur, lips)
"$PY" voicecheck.py                                  # 3. CHECK: no take cut short, a pause at every sentence break
IDS=$("$PY" -c "import json,sys; S={'1':(0,1,2,3),'2':(4,5,6),'3':(7,8,9,10)}['$PART']; print(' '.join(l['id'] for l in json.load(open('lines.json',encoding='utf-8')) if int(l['id'][1:].split('_')[0]) in S))")
"$PY" asr.py $IDS                                    # 4. CHECK: speech-to-text on this part's lines (see voices/asr.json)
cd "$LIB"
node core/render/events.mjs "$P" --q "part=$PART"     # 5. timeline → events.json (replies get ≥ GAP_MIN of air, story.js)
cd "$P"
"$PY" voicecheck.py gaps                             # 6. CHECK: no line starts on top of the one before
"$PY" music/score.py                                 # 7. original score → music/score.wav
"$PY" mix.py                                         # 8. dialogue + foley + ambience + ducked score → mix.wav
node subs.mjs "$PART"                                # 9. subtitles (the same cues the picture burns in)
"$PY" "$LIB/core/render/srt.py" "out/subs_part$PART.json" "subtitles_hi-latn_part$PART.srt"
cd "$LIB"
if node core/render/readcheck.mjs "$P" --step 0.1 | grep "^BAD"; then echo "CHECK FAILED: text not readable"; exit 1; fi   # 10. CHECK: every on-screen text readable
node core/render/video.mjs "$P" --fps 24 --workers "${WORKERS:-5}" --q "part=$PART" --out "$P/out/part${PART}_video.mp4"   # 11. frames
sh core/render/mux.sh "$P/out/part${PART}_video.mp4" "$P/mix.wav" "$P/kamra-13_part$PART.mp4" 24 1           # 12. mux, −14 LUFS, light grain
