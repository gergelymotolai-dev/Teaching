"""sheet.py CHAPTER [t1 t2 ...]: a contact sheet of one chapter, by default at the moments that matter: just after each word that has a cue, and at the end of each line"""
import sys,json,subprocess,os,glob,cv2,numpy as np
D=os.path.dirname(os.path.abspath(__file__)); V=os.path.join(D,'work',''); ch=sys.argv[1]; d=json.load(open(V+f'shots/{ch}.json')); VO=json.load(open(V+'vo/index.json')); T=[float(a) for a in sys.argv[2:] if not a.startswith('-')]; W=int(os.environ.get('W','960')); COLS=int(os.environ.get('COLS','2')); lab={}
if not T:
    T=[0.1]
    for e in d['ev']:
        if e['k']=='say':
            v=VO[e['id']]
            for k,c in v['cues'].items(): t=e['t']+c+0.9; T.append(t); lab[round(t,2)]=f"{e['id']}.{k}"
            t=e['t']+v['dur']+0.5; T.append(t); lab[round(t,2)]=e['id']+' end'
    T.append(d['end']-0.1)
T=sorted(set(round(min(t,d['end']-0.05),2) for t in T)); out=V+f'look/{ch}'; os.makedirs(out,exist_ok=True)
subprocess.run([sys.executable,'-I',D+'/comp.py','stills',out,*map(str,T),ch],check=True)
ims=[]
for t in T:
    i=cv2.imread(out+f'/{t:07.2f}.jpg'); i=cv2.resize(i,(W,int(W*1080/1920)),interpolation=cv2.INTER_AREA); cv2.putText(i,f'{t:.1f} {lab.get(t,"")}',(8,22),cv2.FONT_HERSHEY_SIMPLEX,0.62,(0,0,0),4); cv2.putText(i,f'{t:.1f} {lab.get(t,"")}',(8,22),cv2.FONT_HERSHEY_SIMPLEX,0.62,(255,255,0),2); ims.append(i)
while len(ims)%COLS: ims.append(np.zeros_like(ims[0]))
R=int(os.environ.get('ROWS','4'))*COLS
for k in range(0,len(ims),R): p=ims[k:k+R]; cv2.imwrite(V+f'look/{ch}_{k//R}.jpg',np.vstack([np.hstack(p[i:i+COLS]) for i in range(0,len(p),COLS)]),[cv2.IMWRITE_JPEG_QUALITY,88]); print(V+f'look/{ch}_{k//R}.jpg')
