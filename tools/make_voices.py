"""Pre-renders the race voice lines (run again after editing src/ui/lines.ts).
pip install kokoro-onnx soundfile; needs ffmpeg and the two Kokoro v1.0 model files."""
import os, re, subprocess, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

tts = Kokoro(sys.argv[1], sys.argv[2])
VOICES = ['am_puck', 'af_bella', 'am_michael', 'af_nova', 'bm_george', 'am_fenrir', 'bf_emma', 'am_santa']
src = open('src/ui/lines.ts', encoding='utf8').read()
jobs = [(f'{cat}-{i}', line) for cat, body in re.findall(r"(\w+): split\('(.*?)'\)", src)
        for i, line in enumerate(body.split('|'))]
jobs += [('count-3', 'Three!'), ('count-2', 'Two!'), ('count-1', 'One!'), ('count-0', 'Go!')]
for n, (name, line) in enumerate(jobs):
    out = f'public/voice/{name}.mp3'
    if os.path.exists(out):
        continue
    text = line.replace('’', "'").replace('ATP', 'A T P')
    audio, rate = tts.create(text, voice=VOICES[n % len(VOICES)], speed=1.08, lang='en-us')
    audio = np.tanh(audio / (np.abs(audio).max() + 1e-6) * 1.8)  # louder, without clipping
    sf.write('/tmp/line.wav', audio * 0.95, rate)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '/tmp/line.wav', '-ac', '1', '-b:a', '64k', out], check=True)
print('done', len(jobs))

# Comic lines, one voice per character.
import json
CAST = {'Rosie': 'bf_emma', 'Zuri': 'af_bella', 'Lani': 'af_heart', 'Mina': 'af_sky', 'Nadia': 'bf_isabella', 'dad': 'am_michael'}
for item in json.load(open('tools/manifest.json', encoding='utf8')):
    out = f"public/voice/{item['file']}.mp3"
    if os.path.exists(out) or item['speaker'] not in CAST:
        continue
    text = re.sub(r'\b[A-Z]{2,}\b', lambda m: m[0].lower(), item['text'].replace('’', "'").replace('ATP', 'A T P'))
    audio, rate = tts.create(text, voice=CAST[item['speaker']], speed=1.05, lang='en-us')
    sf.write('/tmp/line.wav', np.tanh(audio / (np.abs(audio).max() + 1e-6) * 1.8) * 0.95, rate)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '/tmp/line.wav', '-ac', '1', '-b:a', '48k', out], check=True)
print('comic done')
