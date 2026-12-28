"""hear.py wav...: what a listener understands (Whisper small, offline), with the time of each word if WORDS=1"""
import sys, os, subprocess, numpy as np
from faster_whisper import WhisperModel
M=WhisperModel(os.path.join(os.path.dirname(os.path.abspath(__file__)),'work','whisper'), device='cpu', compute_type='int8', cpu_threads=3, local_files_only=True)
def load(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True,check=True).stdout,dtype=np.float32)
def hear(f, words=False):
    s,_=M.transcribe(load(f) if isinstance(f,str) else f, language='en', beam_size=5, word_timestamps=words, condition_on_previous_text=False); s=list(s)
    return ' '.join(q.text.strip() for q in s), [(w.start,w.end,w.word) for q in s for w in (q.words or [])]
if __name__=='__main__':
    for f in sys.argv[1:]:
        t,w=hear(f, bool(os.environ.get('WORDS'))); print(os.path.basename(f), '|', t)
        if w: print('   ', ' '.join(f'{a:.2f}:{x.strip()}' for a,b,x in w))
