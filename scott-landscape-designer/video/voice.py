"""voice.py: one line of narration with the Kokoro voice, and the exact time of every mark in it.
Text may hold marks: {1} {2} ... = a cue for the screen, | = the caption may break here. Pronunciations: SAY below."""
import os, re, numpy as np, soundfile as sf, onnxruntime as ort
from kokoro_onnx.tokenizer import Tokenizer
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'work','voice','')
_so=ort.SessionOptions(); _so.intra_op_num_threads=2
S=ort.InferenceSession(D+'kokoro-q8-dur.onnx', _so, providers=['CPUExecutionProvider'])
TK=Tokenizer(); _v={}
SPEAK={}      # spelling -> how to read it, as regular expressions
PH={}         # phonemes to correct
SR=24000; HOP=600            # samples for one unit of a token's duration
def style(n):
    if n not in _v: _v[n]=np.fromfile(D+f'voices/{n}.bin', dtype=np.float32).reshape(-1,1,256)
    return _v[n]
def phon(t): return TK.phonemize(t, 'en-us')
def line(text, voice='af_heart', speed=1.0, fix=None):
    """-> audio (24 kHz, silence at the ends trimmed), {mark: seconds}, seconds of the | breaks, length, phonemes"""
    parts=re.split(r'(\{\d+\}|\|)', text); plain=''; marks=[]
    for q in parts:
        if re.fullmatch(r'\{\d+\}', q) or q=='|': marks.append((q, len(re.sub(r'\s+',' ',plain).strip()))); continue
        plain+=q if q.startswith(' ') or not plain or plain.endswith(' ') else q
    plain=re.sub(r'\s+',' ',plain).strip()
    def ph_(t):
        t2=t
        for a_,b_ in SPEAK.items(): t2=re.sub(a_,b_,t2)
        r=phon(t2) if t2.strip() else ''
        for a_,b_ in {**PH,**(fix or {})}.items(): r=r.replace(a_,b_)
        return r.strip()
    ph=ph_(plain); G=ph.split(' '); at={}; bars=[]
    for m,i in marks:
        before,after=plain[:i].strip(),plain[i:].strip(); nb,na=len(ph_(before).split()),len(ph_(after).split())
        if nb+na!=len(G): print('  ! words joined at',m,repr(before[-20:]),'|',repr(after[:20]),nb,na,len(G)); nb=round(len(G)*nb/max(1,nb+na))
        k=len(TK.tokenize(' '.join(G[:nb])))+(1 if nb else 0)
        if m=='|': bars.append(k)
        else: at[int(m[1:-1])]=k
    ids=TK.tokenize(ph)[:508]; st=style(voice)[len(ids)]
    a,d=S.run(['waveform','/encoder/Clip_output_0'], {'input_ids': np.array([[0]+ids+[0]],dtype=np.int64), 'style': st.astype(np.float32), 'speed': np.array([speed],dtype=np.float32)})
    a=np.asarray(a).squeeze(); d=np.asarray(d).reshape(-1); k=np.concatenate([[0],np.cumsum(d)])*HOP/SR     # k[i] = where token i starts; token 0 is the pad
    env=np.abs(a); on=np.where(env>0.012)[0]; s0=max(0,on[0]-int(0.04*SR)); s1=min(len(a),on[-1]+int(0.12*SR)); t0=s0/SR
    f=lambda i: float(max(0,k[min(i+1,len(k)-1)]-t0))
    return a[s0:s1], {m:round(f(i),3) for m,i in at.items()}, [round(f(i),3) for i in bars], (s1-s0)/SR, ph
if __name__=='__main__':
    import sys,time
    t=time.time(); a,at,bars,dur,ph=line("Open the program and click {1}New, at the top. | There are three ways to start, | and a {2}professional project works for any lot and any house.")
    print(at,bars,round(dur,2),ph, 'took',round(time.time()-t,2)); sf.write(D+'try.wav',a,SR)
    # check: energy just before each mark should be low when a pause or word boundary is there
    e=np.array([np.sqrt(np.mean(a[i:i+240]**2)) for i in range(0,len(a)-240,240)])
    for m,s in list(at.items())+[('|',b) for b in bars]: i=int(s*100); print(m,s,'around:',' '.join(f'{x:.3f}' for x in e[max(0,i-12):i+13:2]))
