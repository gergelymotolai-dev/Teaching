"""look.py FILM OUT.jpg t1 t2 ...            : these moments of the film on one sheet, time in the corner
   look.py FILM OUT.jpg FROM-TO/STEP         : a row of moments, e.g. 40-52/0.5
   env COLS (default 3), W (width of one picture, default 640; 1920 = full size)"""
import sys, os, subprocess, numpy as np, cv2
film, out = sys.argv[1:3]; T = []
for a in sys.argv[3:]:
    if '/' in a: r, s = a.split('/'); x, y = map(float, r.split('-')); T += list(np.arange(x, y + 1e-6, float(s)))
    else: T.append(float(a))
W = int(os.environ.get('W', 640)); H = W * 9 // 16; C = min(int(os.environ.get('COLS', 3)), len(T)); I = []
for t in T:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{t:.3f}', '-i', film, '-frames:v', '1', '-vf', f'scale={W}:{H}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], capture_output=True).stdout
    i = np.frombuffer(raw, np.uint8).reshape(H, W, 3).copy() if len(raw) == W * H * 3 else np.zeros((H, W, 3), np.uint8); s = f'{int(t//60)}:{t%60:05.2f}'
    cv2.putText(i, s, (6, 18), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 0), 4); cv2.putText(i, s, (6, 18), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 0), 1); I.append(i)
while len(I) % C: I.append(np.zeros((H, W, 3), np.uint8))
cv2.imwrite(out, np.vstack([np.hstack(I[k:k + C]) for k in range(0, len(I), C)]), [cv2.IMWRITE_JPEG_QUALITY, 90]); print(out, len(T), 'moments')
