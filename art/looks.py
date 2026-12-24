"""python3 art/looks.py -> src/toon/art/{ink,fog}_*.webp. Regrades the painted cave for two darker style tests."""
import os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, median_filter
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); D = 'src/toon/art/'
hx = lambda s: np.array([int(s[i:i+2], 16) for i in (0, 2, 4)])/255
def ramp(L, stops): xs = [a for a, _ in stops]; cs = np.array([hx(c) for _, c in stops]); return np.dstack([np.interp(L, xs, cs[:, i]) for i in range(3)])
def load(n): a = np.asarray(Image.open(D+n+'.webp').convert('RGBA'), float)/255; return a[..., :3]@[.3, .59, .11], a[..., 3]
def save(n, c, al): al = np.clip(al, 0, 1); im = Image.fromarray((np.dstack([np.clip(c, 0, 1), al])*255).round().astype(np.uint8), 'RGBA'); im = im if al.min() < 1 else im.convert('RGB'); im.save(D+n+'.webp', quality=80, method=6); print(n, os.path.getsize(D+n+'.webp')//1024, 'KB')
def flat(L, k, s): return blur(median_filter(L, k), s)   # brushwork melts into big calm shapes
def grid(L): h, w = L.shape; return np.mgrid[0:h, 0:w]/2
def glow(L, x, y, r): Y, X = grid(L); return np.exp(-(np.hypot(X-x, Y-y)/r)**2)[..., None]
# --- dark hand-drawn: navy masses, one pool of light
L, a = load('far'); L = flat(L, 9, 1.5); Y, X = grid(L); c = ramp(L, [(0, '16203a'), (.35, '27406a'), (.6, '4a7394'), (.85, '8fbcc4'), (1, 'cfe6e0')]); c = c*(.62+.38*glow(L, 408, 150, 190)); c = c+(1-c)*glow(L, 408, 104, 120)*.38; d = np.hypot(X-408, Y-104); c = c+(hx('eef7f0')-c)*np.clip((31-d)*1.5, 0, 1)[..., None]; save('ink_far', c, a)
L, a = load('mid'); L = flat(L, 13, 2); Y, X = grid(L); c = ramp(L, [(.1, '0d1226'), (.45, '1d2a4a'), (.8, '38527a')]); e = np.clip(blur(1-a, 10)*2, 0, 1)[..., None]; c = c+(hx('6f9fb4')-c)*e*.5; save('ink_mid', c, blur(a, 1))
L, a = load('near'); L = flat(L, 7, 1); c = ramp(L, [(.1, '090c1a'), (.5, '18213c'), (.9, '3c5074')]); save('ink_near', c, a)
L, a = load('ground'); L = flat(L, 3, .6); Y, X = grid(L); c = ramp(L, [(.1, '0a0d1b'), (.6, '18203a'), (.95, '4a6284')])*np.clip(1.15-Y/60, .3, 1)[..., None]; c = c+(hx('9cc0cc')-c)*np.clip(1.6-Y, 0, 1)[..., None]*.8; save('ink_ground', c, a)
L, a = load('front'); save('ink_front', ramp(L*0, [(0, '05070f'), (1, '05070f')]), blur(a, 5))
# --- back-lit silhouette: grey fog, black shapes
L, a = load('far'); L = blur(flat(L, 9, 2), 5); Y, X = grid(L); c = ramp(L, [(0, '4c5050'), (.4, '7d8281'), (.8, 'bfc3c0'), (1, 'e2e4e0')]); c = c+(1-c)*glow(L, 408, 170, 170)*.5; save('fog_far', c, a)
L, a = load('mid'); L = blur(flat(L, 13, 2), 2.5); c = ramp(L, [(.1, '161818'), (.5, '2c2f2f'), (.9, '4e5352')]); a2 = blur(a, 5); e = np.clip(blur(1-a, 22)*2, 0, 1)[..., None]; c = c+(hx('9da2a0')-c)*e*.55; save('fog_mid', c, a2)
L, a = load('near'); save('fog_near', ramp(L*0, [(0, '0d0e0f'), (1, '0d0e0f')]), blur(a, 1.6))
L, a = load('ground'); save('fog_ground', ramp(L*0, [(0, '030304'), (1, '030304')]), a)
L, a = load('front'); save('fog_front', ramp(L*0, [(0, '000000'), (1, '000000')]), blur(a, 9))
