"""comp.py OUT.mp4 [chapter ...]: puts the recorded chapters together: camera, pointer, clicks, rings, labels, captions, sound.
   PART=a/b renders only part a of b of the frames (run by itself four times at once), FROM/TO = seconds, for a look at a piece.
   comp.py stills OUTDIR t1 t2 ... [chapter ...]: only those moments, as pictures."""
import sys, os, json, re, subprocess, numpy as np, cv2, soundfile as sf
V=os.path.join(os.path.dirname(os.path.abspath(__file__)),'work',''); FPS=30; OW,OH=1920,1080; AH=972; SH=OH-AH; FADE=0.5
cv2.setNumThreads(1)
GOLD,DARK=(0,206,255),(20,34,16)
VO=json.load(open(V+'vo/index.json')); BOOK=json.load(open(V+'book.json'))   # book: the chapters in order, with their titles
def ease(u): u=np.clip(u,0,1); return u*u*u*(u*(6*u-15)+10)
class Chapter:
    def __init__(s, ch):
        d=json.load(open(V+f'shots/{ch}.json')); s.ch=ch; s.take=d['take']; s.end=d['end']; s.W,s.H=d['W'],d['H']; ev=d['ev']; g=lambda k:[e for e in ev if e['k']==k]
        s.shots=g('shot'); s.st=np.array([e['t'] for e in s.shots]); s.cams=g('cam'); s.rings=g('ring'); s.says=g('say'); s.hides=g('hide'); s.notes=g('note'); s.downs=[e['t'] for e in g('down')]; s.ups=[e['t'] for e in g('up')]
        s.mv=sorted(g('mv')+g('path'), key=lambda e:e['t']); s.cache={}; s.wc={}
    def img(s,i):
        if i not in s.cache:
            if len(s.cache)>5: s.cache.pop(next(iter(s.cache)))
            s.cache[i]=cv2.imread(V+f'shots/{s.take}/'+s.shots[i]['f'])
        return s.cache[i]
    def cam(s,t):
        z,x,y=1.0,s.W/2,s.H/2
        for c in s.cams:
            if t<c['t']-1e-6: break
            u=1 if c['d']<=0 else ease((t-c['t'])/c['d'])
            z,x,y=(z+(c['z']-z)*u, x+(c['x']-x)*u, y+(c['y']-y)*u) if u<1 else (c['z'],c['x'],c['y'])
        hw,hh=s.W/2/z,s.H/2/z; return z,min(max(x,hw),s.W-hw),min(max(y,hh),s.H-hh)   # the picture stays inside the window
    def pointer(s,t):
        p=None
        for e in s.mv:
            if t<e['t']:
                if p is None: p=(e['x0'],e['y0']) if e['k']=='mv' else tuple(e['pts'][0][1:])
                break
            if e['k']=='mv': u=ease((t-e['t'])/e['d']); p=(e['x0']+(e['x1']-e['x0'])*u, e['y0']+(e['y1']-e['y0'])*u)
            else:
                P=e['pts']; T=[q[0] for q in P]; p=(float(np.interp(t,T,[q[1] for q in P])), float(np.interp(t,T,[q[2] for q in P])))
        return p
    def hidden(s,t):
        h=False
        for e in s.hides:
            if e['t']<=t: h=e['on']
        return h
    def base(s,i,z,cx,cy):
        key=(i,round(z,4),round(cx,2),round(cy,2))
        if key not in s.wc:
            im=s.img(i); k=im.shape[1]/s.W; a=OW*z/s.W   # source pixels per screen pixel; picture pixels per screen pixel
            SS=2 if a/k<0.95 else 1; m=np.array([[a/k*SS,0,(OW/2-cx*a)*SS+(SS-1)/2],[0,a/k*SS,(AH/2-cy*a)*SS+(SS-1)/2]],dtype=np.float64)
            big=cv2.warpAffine(im,m,(OW*SS,AH*SS),flags=cv2.INTER_LINEAR if a/k*SS>=0.99 else cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE)
            if len(s.wc)>3: s.wc.pop(next(iter(s.wc)))
            s.wc[key]=cv2.resize(big,(OW,AH),interpolation=cv2.INTER_AREA) if SS>1 else big
        return s.wc[key]
    def state(s,t):
        """everything the picture at the time t depends on; the same state is the same picture"""
        t=min(max(t,0),s.end); i=max(0,int(np.searchsorted(s.st,t+1e-6,'right'))-1); z,cx,cy=s.cam(t)
        x=s.shots[i].get('x',0); mix=float(ease((t-s.shots[i]['t'])/x)) if x and i and t<s.shots[i]['t']+x else 1.0; old=tuple(round(v,4) for v in s.cam(s.shots[i]['t']-1/FPS)) if mix<1 else None
        rings=[(tuple(r['r']),round(max(0.0,min(1,(t-r['t'])/0.2,(r['t']+r['d']-t)/0.25)),3)) for r in s.rings if r['t']<=t<=r['t']+r['d']]
        notes=[(e['n'],e['x'],e['y'],round(max(0.0,min(1,(t-e['t'])/0.25,(e['t']+e['d']-t)/0.25)),3)) for e in s.notes if e['t']<=t<=e['t']+e['d']]
        p=None if s.hidden(t) else s.pointer(t); hit=None
        if p:
            dn=[q for q in s.downs if q<=t+1e-6]
            if dn:
                q=dn[-1]; up=[w for w in s.ups if w>=q]; held=not up or t<up[0]; age=t-(up[0] if up and not held else t)
                if held or age<0.32: hit=0.0 if held else round(age/0.32,3)
        return i,round(mix,3),round(z,4),round(cx,2),round(cy,2),tuple(rings),tuple(notes),None if p is None else (round(p[0],2),round(p[1],2)),hit,old
    def draw(s,q):
        i,mix,z,cx,cy,rings,notes,p,hit,old=q
        out=s.base(i,z,cx,cy).copy() if mix>=1 else cv2.addWeighted(s.base(i-1,*old),1-mix,s.base(i,z,cx,cy),mix,0)   # the picture that goes keeps the camera it had
        a=OW*z/s.W; px=lambda x,y:((x-cx)*a+OW/2,(y-cy)*a+AH/2)
        for r,f in rings:
            x0,y0=px(r[0]-5,r[1]-5); x1,y1=px(r[0]+r[2]+5,r[1]+r[3]+5); x0,y0,x1,y1=max(x0,5),max(y0,5),min(x1,OW-6),min(y1,AH-6); box(out,x0,y0,x1,y1,DARK,9,0.42*f); box(out,x0,y0,x1,y1,GOLD,5,f)
        for n,x,y,f in notes: label(out,n,x,y,f)
        if p:
            x,y=px(*p)
            if hit is not None: circ(out,x,y,27+18*hit,1-hit)
            arrow(out,x,y)
        return out
def blend(out,x0,y0,patch,al):
    h,w=al.shape; X0,Y0=max(0,x0),max(0,y0); X1,Y1=min(out.shape[1],x0+w),min(out.shape[0],y0+h)
    if X1<=X0 or Y1<=Y0: return
    A=al[Y0-y0:Y1-y0,X0-x0:X1-x0,None]; P=patch if patch.ndim==1 else patch[Y0-y0:Y1-y0,X0-x0:X1-x0]; o=out[Y0:Y1,X0:X1]; o[:]=(o*(1-A)+P*A+0.5).astype(np.uint8)
def circ(out,x,y,r,f):
    R=int(r)+8; x0,y0=int(np.floor(x))-R,int(np.floor(y))-R; yy,xx=np.mgrid[0:2*R+1,0:2*R+1]; d=np.hypot(xx+x0-x,yy+y0-y)
    blend(out,x0,y0,np.array(DARK,np.float32),(np.clip(4.6-np.abs(d-r),0,1)*0.42*f).astype(np.float32)); blend(out,x0,y0,np.array(GOLD,np.float32),(np.clip(2.8-np.abs(d-r),0,1)*f+np.clip(r-d,0,1)*0.16*f*(np.abs(d-r)>2.8)).astype(np.float32))
def box(out,x0,y0,x1,y1,col,w,f):
    a,b,c,d=int(x0)-w-2,int(y0)-w-2,int(x1)+w+3,int(y1)+w+3; m=np.zeros(((d-b),(c-a)),np.uint8); cv2.rectangle(m,(int((x0-a)*16),int((y0-b)*16)),(int((x1-a)*16),int((y1-b)*16)),255,w,cv2.LINE_AA,4); blend(out,a,b,np.array(col,dtype=np.float32),m.astype(np.float32)/255*f)
_nt={}
def label(out,n,x,y,f):
    if n not in _nt: q=cv2.imread(V+f'notes/{n}.png',cv2.IMREAD_UNCHANGED).astype(np.float32); _nt[n]=(q[:,:,:3],q[:,:,3]/255)
    p,al=_nt[n]; blend(out,int(x),int(y),p,al*f)
# the pointer: the usual arrow, white with a dark edge, tip at (0, 0), drawn eight times as large and scaled down
def make_arrow(s=2.4,k=8,edge=5.4):
    P=np.array([(0,0),(0,16.2),(3.7,12.9),(6.1,18.6),(8.6,17.5),(6.2,11.9),(11.2,11.4)])*s; m=8; w,h=int(P[:,0].max()+2*m),int(P[:,1].max()+2*m); big=lambda q:np.round((q+m)*k).astype(np.int32)
    a=np.zeros((h*k,w*k),np.uint8); b=a.copy(); cv2.fillPoly(a,[big(P)],255); cv2.polylines(a,[big(P)],True,255,int(edge*k),cv2.LINE_AA); cv2.fillPoly(b,[big(P)],255); sh=cv2.GaussianBlur(a,(0,0),2.4*k); f=lambda q:cv2.resize(q,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    return m,f(a),f(b),f(sh)
_m,_e,_i,_s=make_arrow()
def shift(a,dx,dy): return cv2.warpAffine(a,np.float32([[1,0,dx],[0,1,dy]]),(a.shape[1]+1,a.shape[0]+1),flags=cv2.INTER_LINEAR)
def arrow(out,x,y):
    ix,iy=int(np.floor(x)),int(np.floor(y)); dx,dy=x-ix,y-iy
    blend(out,ix-_m-2,iy-_m+4,np.zeros(3,np.float32),shift(_s,dx,dy)*0.38); blend(out,ix-_m,iy-_m,np.full(3,20,np.float32),shift(_e,dx,dy)); blend(out,ix-_m,iy-_m,np.full(3,255,np.float32),shift(_i,dx,dy))
STILLS=sys.argv[1]=='stills'
args=sys.argv[3:] if STILLS else sys.argv[2:]; TS=[float(a) for a in args if re.fullmatch(r'[\d.]+',a)]; names=[a for a in args if not re.fullmatch(r'[\d.]+',a)] or [b['ch'] for b in BOOK]; C=[Chapter(c) for c in names]; t=0
for c in C: c.t0=t; t+=c.end-(FADE if c is not C[-1] else 0)
TOTAL=t; F0,F1=int(float(os.environ.get('FROM',0))*FPS),int(min(TOTAL,float(os.environ.get('TO',1e9)))*FPS)
STRIPS=json.load(open(V+'strips/index.json')); _sc={}
def strip(name):
    if name not in _sc: _sc[name]=cv2.imread(V+'strips/'+STRIPS[name])
    return _sc[name]
def glide(q,u):
    """two chapters fade into each other: one pointer goes from where it was to where it will be, instead of two that fade"""
    P=[]; L=[]
    for i,s in q: z,cx,cy=s[2:5]; a=OW*z/C[i].W; P.append(((s[7][0]-cx)*a+OW/2,(s[7][1]-cy)*a+AH/2)); L.append(C[i].draw(s[:7]+(None,None)+s[9:]))
    top=cv2.addWeighted(L[0],1-u,L[1],u,0); arrow(top,*(P[0][k]+(P[1][k]-P[0][k])*u for k in (0,1))); return top
# which caption when: one list for the whole film
CAPS=[]
for c in C:
    for e in c.says:
        for i,q in enumerate(VO[e['id']]['caps']): CAPS.append((c.t0+e['t']+q['t0']-0.05,c.t0+e['t']+q['t1']+0.05,f"{e['id']}_{i}",q['text']))
CAPS.sort()
for i in range(len(CAPS)-1):   # a caption stays until the next one if the gap is short
    a,b,n,x=CAPS[i]; g=CAPS[i+1][0]-b; CAPS[i]=(a,CAPS[i+1][0] if g<0.9 else b+0.6,n,x)
if CAPS: a,b,n,x=CAPS[-1]; CAPS[-1]=(a,b+0.8,n,x)
def look(n):
    t=n/FPS; on=[c for c in C if c.t0<=t<c.t0+c.end+1e-6] or [C[-1]]
    if len(on)>1: u=round(float(ease((t-on[1].t0)/FADE)),3); ch=on[1] if u>0.5 else on[0]
    else: u=0.0; ch=on[0]
    cap=next((k for a,b,k,_ in CAPS if a<=t<b),''); key=f'{ch.ch}|{cap}'
    return tuple((C.index(c),c.state(t-c.t0)) for c in on[:2]),u,key if key in STRIPS else f'{ch.ch}|'
_last=[None,None]
def frame(n):
    q=look(n)
    if q==_last[0]: return _last[1]
    on,u,key=q
    if len(on)>1 and all(s[7] for _,s in on): top=glide(on,u)
    else:
        top=C[on[0][0]].draw(on[0][1])
        if len(on)>1: top=cv2.addWeighted(top,1-u,C[on[1][0]].draw(on[1][1]),u,0)
    out=np.empty((OH,OW,3),np.uint8); out[:AH]=top; out[AH:]=strip(key); _last[:]=[q,out]
    return out
def audio(path):
    sr=48000; a=np.zeros(int((TOTAL+0.2)*sr),np.float32)
    for c in C:
        for e in c.says:
            w,r=sf.read(V+f"vo/{e['id']}.wav",dtype='float32'); assert r==sr; k=int((c.t0+e['t'])*sr); a[k:k+len(w)]+=w[:len(a)-k]
    sf.write(path,a,sr)
clock=lambda s,ms=False:f'{int(s//3600):02d}:{int(s%3600//60):02d}:{s%60:06.3f}' if ms else f'{int(s//60)}:{int(s%60):02d}'
if __name__=='__main__':
    if sys.argv[1]=='times':      # comp.py times: when each chapter starts; two labels name a time
        for c in C: print(clock(round(c.t0)),c.ch,round(c.t0,2),round(c.end,2))
        ch=next(c for c in C if c.ch=='change'); json.dump({'change':clock(round(ch.t0)),'tree':clock(int(ch.t0+next(e['t'] for e in ch.says if e['id']=='23')))},open(V+'times.json','w')); print('length',clock(TOTAL)); sys.exit()
    if STILLS:
        os.makedirs(sys.argv[2],exist_ok=True)
        for q in TS: cv2.imwrite(sys.argv[2]+f'/{q:07.2f}.jpg',frame(int(round(q*FPS))),[cv2.IMWRITE_JPEG_QUALITY,90])
        print('length',round(TOTAL,1),'chapters',[(c.ch,round(c.t0,2)) for c in C]); sys.exit()
    out=sys.argv[1]; part=os.environ.get('PART')
    if part:
        i,n=map(int,part.split('/')); a,b=F0+(F1-F0)*i//n,F0+(F1-F0)*(i+1)//n; keys=','.join(f'{max(0,c.t0-a/FPS):.3f}' for c in C if a/FPS<=c.t0<b/FPS)
        ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{OW}x{OH}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-threads','1','-preset',os.environ.get('PRESET','medium'),'-crf',os.environ.get('CRF','20'),*(['-tune',os.environ['TUNE']] if os.environ.get('TUNE') else []),'-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709:out_range=tv','-g','240',*(['-force_key_frames',keys] if keys else []),f'{out}.{i}.mp4'],stdin=subprocess.PIPE)
        for f in range(a,b): ff.stdin.write(frame(f).tobytes())
        ff.stdin.close(); ff.wait(); sys.exit(ff.returncode)
    n=4; ps=[subprocess.Popen([sys.executable,'-I',__file__]+sys.argv[1:],env=dict(os.environ,PART=f'{i}/{n}')) for i in range(n)]
    if any([p.wait() for p in ps]): sys.exit('a part failed')
    audio(out+'.wav'); open(out+'.txt','w').write(''.join(f"file '{os.path.abspath(out)}.{i}.mp4'\n" for i in range(n)))
    title=lambda c:next(((f"{b['no']} " if b['no'] else '')+b['title'] for b in BOOK if b['ch']==c.ch),c.ch)
    meta=out+'.meta'; open(meta,'w').write(';FFMETADATA1\ntitle=Verdant Studio: how to make these yard designs\n'+''.join(f"[CHAPTER]\nTIMEBASE=1/1000\nSTART={int(c.t0*1000)}\nEND={int((C[i+1].t0 if i+1<len(C) else TOTAL)*1000)}\ntitle={title(c)}\n" for i,c in enumerate(C)))
    open(out[:-4]+'-captions.vtt','w').write('WEBVTT\n\n'+''.join(f'{clock(a,True)} --> {clock(b,True)}\n{x}\n\n' for a,b,_,x in CAPS)); open(out[:-4]+'-chapters.txt','w').write(''.join(f'{clock(round(c.t0))} {title(c)}\n' for c in C))
    # loudness: the voice evened out a little, measured, then one steady change of volume with the few highest peaks held down
    even='highpass=f=60,acompressor=threshold=-22dB:ratio=2:attack=6:release=140:knee=6'
    m=subprocess.run(['ffmpeg','-hide_banner','-i',out+'.wav','-af',even+',ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',m)[-1])
    ln=f"{even},volume={-16-I:.2f}dB,aresample=192000,alimiter=limit=0.77:attack=2:release=50:level=disabled,aresample=48000"
    subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',out+'.txt','-ss',str(F0/FPS),'-t',str((F1-F0)/FPS),'-i',out+'.wav','-i',meta,'-map','0:v','-map','1:a','-map_metadata','2','-map_chapters','2','-c:v','copy','-af',ln,'-ar','48000','-c:a','aac','-b:a','96k','-metadata:s:a:0','language=eng','-movflags','+faststart',out],check=True)
    print(out, round((F1-F0)/FPS,1),'s', round(os.path.getsize(out)/1e6,1),'MB')
