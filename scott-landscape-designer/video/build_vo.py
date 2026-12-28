"""build_vo.py: lines.json -> vo/<id>.wav (48 kHz) and vo/index.json with the length, the cues and the captions of each line.
   Only lines that changed are spoken again."""
import json, os, re, sys, hashlib, subprocess, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import voice
V = os.path.join(os.path.dirname(os.path.abspath(__file__)),'work','')
os.makedirs(V + 'vo', exist_ok=True)
B = json.load(open(V + 'lines.json'))
voice.SPEAK.update(B.get('speak', {})); voice.PH.update(B.get('ph', {}))
VOICE, SPEED = B.get('voice', 'af_heart'), B.get('speed', 0.94)
old = json.load(open(V + 'vo/index.json')) if os.path.exists(V + 'vo/index.json') else {}
new = {}
for q in B['lines']:
    h = hashlib.md5(json.dumps([q['text'], VOICE, q.get('speed', SPEED), B.get('speak'), B.get('ph')] + ([q['gaps']] if q.get('gaps') else [])).encode()).hexdigest()
    if q['id'] in old and old[q['id']]['h'] == h and os.path.exists(V + f"vo/{q['id']}.wav"):
        new[q['id']] = dict(old[q['id']], ch=q['ch']); continue
    sp = q.get('speed', SPEED); a, cues, bars, dur, ph = voice.line(q['text'], VOICE, sp)
    rate = len(re.findall(r'[aeiouæɑɐɒɔəɚɛɜɝɪʊʌAIOQWYᵊᵻ]+', ph)) / dur     # syllables a second; a quick line is spoken again, a little slower
    if rate > 3.9 and 'speed' not in q: sp = max(0.79, round(SPEED * 3.85 / rate, 3)); a, cues, bars, dur, ph = voice.line(q['text'], VOICE, sp)
    n = int(0.012 * 24000); a = a.copy(); a[:n] *= np.linspace(0, 1, n); a[-n:] *= np.linspace(1, 0, n)
    for k, g in sorted(((int(k), g) for k, g in (q.get('gaps') or {}).items()), reverse=True):      # silence at the quietest place of a caption break; everything after it comes later
        b = bars[k - 1]; w = 240; i0, i1 = int(max(0, b - 0.22) * 24000), int((b + 0.06) * 24000); at = min(range(i0, i1, 60), key=lambda i: float(np.mean(a[i:i + w] ** 2))) + w // 2; f = 120
        x, y = a[:at].copy(), a[at:].copy(); x[-f:] *= np.linspace(1, 0, f); y[:f] *= np.linspace(0, 1, f); a = np.concatenate([x, np.zeros(int(g * 24000), a.dtype), y]); dur += g
        bars = [t if j < k - 1 else t + g for j, t in enumerate(bars)]; cues = {m: (t if t < at / 24000 else round(t + g, 3)) for m, t in cues.items()}
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '24000', '-ac', '1', '-i', '-', '-ar', '48000', V + f"vo/{q['id']}.wav"], input=a.astype(np.float32).tobytes(), check=True)
    T = [0] + bars + [dur]
    parts = [re.sub(r'\s+', ' ', re.sub(r'\{\d+\}', '', s)).strip() for s in q['text'].split('|')]
    new[q['id']] = {'h': h, 'dur': round(dur, 3), 'cues': cues, 'caps': [{'t0': T[i], 't1': T[i + 1], 'text': p} for i, p in enumerate(parts)], 'ph': ph, 'ch': q['ch']}
    print(q['id'], sp, round(rate, 2), round(dur, 2), cues, [len(p) for p in parts], flush=True)
json.dump(new, open(V + 'vo/index.json', 'w'), indent=0)
print('total speech', round(sum(v['dur'] for v in new.values()), 1), 's', len(new), 'lines')
