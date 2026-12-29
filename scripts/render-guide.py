"""Render local preview speech from the approved text slots using Kokoro v1."""
import hashlib
import json
from pathlib import Path
import sys

import numpy as np
import onnxruntime as ort
import soundfile as sf
from kokoro_onnx import Tokenizer

model = Path(sys.argv[1])
out = Path('private/guide')
out.mkdir(exist_ok=True)
slots = json.loads(Path('review/dialogue.json').read_text('utf8'))
lines = list(slots.values())
guide = json.loads(Path('scripts/guide.json').read_text('utf8'))
lines.extend([*guide['jobs'].values(), guide['documentAI']])
options = ort.SessionOptions()
options.intra_op_num_threads = 4
options.inter_op_num_threads = 1
session = ort.InferenceSession(str(model/'kokoro-v1.0.int8.onnx'), options,
                               providers=['CPUExecutionProvider'])
voice = np.load(model/'voices-v1.0.bin')['af_heart']
tokenizer = Tokenizer()
names = {
    'Ashar': 'ˈɑːʃɑːɹ', 'Ashar’s': 'ˈɑːʃɑːɹz', 'Rashid': 'ɹəʃˈiːd',
    'WeUno': 'wiː ˈuːnoʊ', 'Next.js': 'nˈɛkst dʒˌeɪ ˈɛs',
    'Node.js': 'nˈoʊd dʒˌeɪ ˈɛs', 'NestJS': 'nˈɛst dʒˌeɪ ˈɛs',
    'API': 'ˌeɪ pˌiː ˈaɪ', 'APIs': 'ˌeɪ pˌiː ˈaɪz',
    'PostgreSQL': 'pˈoʊstɡɹɛs kjˌuː ˈɛl', 'RabbitMQ': 'ɹˈæbɪt ˌɛm kjˈuː',
    'PDF': 'pˌiː dˌiː ˈɛf', 'résumé': 'ɹˈɛzʊmˌeɪ',
}

def render(line):
    words = line.split()
    sounds = tokenizer.phonemize(line.replace('’', "'")).split()
    if len(sounds) != len(words):
        sounds = [tokenizer.phonemize(word.replace('’', "'")) for word in words]
    for i, word in enumerate(words):
        stem = word.rstrip('.,!?')
        if stem in names:
            sounds[i] = names[stem] + word[len(stem):]
    ids = []
    starts = []
    for sound in sounds:
        if ids:
            ids.extend(tokenizer.tokenize(' '))
        starts.append(len(ids)+1)
        ids.extend(tokenizer.tokenize(sound))
    assert 0 < len(ids) <= 510, line
    wave, duration = session.run(None, {
        'input_ids': np.array([[0, *ids, 0]], dtype=np.int64),
        'style': voice[len(ids)].astype(np.float32),
        'speed': np.array([1.05], dtype=np.float32),
    })
    wave = wave.flatten()
    frames = np.r_[0, duration.flatten().cumsum()]
    assert len(frames) == len(ids)+3
    ms = round(len(wave)/24)
    offsets = (ms * frames[starts] / frames[-1]).round().astype(int).tolist()
    offsets[0] = 0
    return wave, {'ms': ms, 'words': offsets}

index = out/'manifest.json'
old = json.loads(index.read_text('utf8')) if index.exists() else {}
result = {}
for i, line in enumerate(dict.fromkeys([slots['N8445a119e745'], slots['N57152af1b425'], *lines])):
    filename = hashlib.sha256(line.encode()).hexdigest()[:16]+'.wav'
    metadata = out/(filename+'.json')
    if metadata.exists() and (out/filename).exists():
        result[line] = json.loads(metadata.read_text('utf8'))
        continue
    if line in old and (out/filename).exists():
        result[line] = old[line]
        continue
    if len(sys.argv) > 2 and line != slots[sys.argv[2]]:
        continue
    samples, timing = render(line)
    sf.write(out/filename, samples, 24000, subtype='PCM_16')
    result[line] = {'src': '/guide/'+filename, **timing}
    metadata.write_text(json.dumps(result[line]),'utf8')
    if i % 10 == 0:
        print(i, filename, timing['ms'], flush=True)
if len(sys.argv) == 2:
    index.write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n', 'utf8')
    print(len(result), 'lines ready')
