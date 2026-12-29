"""Generate isolated Kokoro voice auditions. Never write to the guide cache."""
import json
from pathlib import Path
import sys

import numpy as np
import onnxruntime as ort
import soundfile as sf
from kokoro_onnx import Tokenizer

model = Path(sys.argv[1])
out = Path('artifacts/voice-auditions')
out.mkdir(parents=True, exist_ok=True)
guide = json.loads(Path('scripts/guide.json').read_text('utf8'))
script = guide['bio'][0] + ' ' + guide['handoff']
voices = np.load(model / 'voices-v1.0.bin')
options = ort.SessionOptions()
options.intra_op_num_threads = 4
session = ort.InferenceSession(str(model / 'kokoro-v1.0.int8.onnx'), options,
                               providers=['CPUExecutionProvider'])
tokenizer = Tokenizer()
names = {'Ashar': 'əʃˈɑɹ', 'Ashar’s': 'əʃˈɑɹz', 'Rashid': 'ɹəʃˈɪd',
         'résumé': 'ɹˈɛzʊmˌeɪ'}

def audition(voice, lang):
    words = script.split()
    sounds = tokenizer.phonemize(script.replace('’', "'"), lang).split()
    if len(sounds) != len(words):
        sounds = [tokenizer.phonemize(w.replace('’', "'"), lang) for w in words]
    for i, word in enumerate(words):
        stem = word.rstrip('.,!?')
        if stem in names:
            sounds[i] = names[stem] + word[len(stem):]
    ids = tokenizer.tokenize(' '.join(sounds))
    assert 0 < len(ids) <= 510
    wave, _ = session.run(None, {
        'input_ids': np.array([[0, *ids, 0]], dtype=np.int64),
        'style': voices[voice][len(ids)].astype(np.float32),
        'speed': np.array([0.96], dtype=np.float32),
    })
    wave = wave.flatten()
    assert np.isfinite(wave).all() and np.max(abs(wave)) > 0.01
    # Match listening level using gain alone. Keep the native pitch and dynamics.
    wave *= min(0.89 / np.max(abs(wave)), 0.073 / np.sqrt(np.mean(wave**2)))
    sf.write(out / (voice + '.wav'), wave, 24000, subtype='PCM_16')
    print(voice, round(len(wave)/24000, 2), flush=True)

for name in sys.argv[2:] or ['af_kore', 'af_sarah', 'bf_emma']:
    audition(name, 'en-gb' if name.startswith('bf_') else 'en-us')
