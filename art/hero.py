"""Cuts the supplied 64x64 hero (stored at 32x) into movable parts."""
import numpy as np
from PIL import Image
from pix import *

PAL = [(204,54,33),(130,26,22),(92,22,16),(252,199,88),(207,140,44),(145,80,26),(112,55,20),(255,255,255),(246,243,238),(200,182,172)]

def grid():
    im = Image.open('art/src/hero-original.png').convert('RGB')
    g = np.zeros((64, 64, 4), np.uint8)
    for y in range(60):            # rows below hold only the generator watermark
        for x in range(64):
            p = im.crop((x*32+9, y*32+9, x*32+23, y*32+23)).resize((1, 1), Image.BOX).getpixel((0, 0))
            if sum(p) >= 60:
                g[y, x] = (*min(PAL, key=lambda c: sum((a-b)**2 for a, b in zip(c, p))), 255)
    return g

def cut(g, m, pivot, solid=True):
    """Copy masked cells, ink the gaps (closing) and add the outline."""
    from scipy.ndimage import label
    lb, n = label(m & (g[..., 3] > 0), np.ones((3, 3)))
    for i in range(1, n+1):
        if (lb == i).sum() < 2: m = m & (lb != i)   # stray single cells
    a = np.where(m[..., None], g, 0).astype(np.uint8)
    on = a[..., 3] > 0
    if solid:
        def dil(q):
            p = np.pad(q, 1); return p[1:-1,1:-1]|p[:-2,1:-1]|p[2:,1:-1]|p[1:-1,:-2]|p[1:-1,2:]
        from scipy.ndimage import binary_fill_holes
        c = binary_fill_holes(dil(dil(on)))
        e = ~dil(~c)
        a[(e | dil(on)) & ~on] = (*INK, 255)
    ys, xs = np.nonzero(a[..., 3])
    x0, x1, y0, y1 = xs.min(), xs.max()+1, ys.min(), ys.max()+1
    p = Part(x1-x0, y1-y0, (pivot[0]-x0, pivot[1]-y0)); p.a = a[y0:y1, x0:x1].copy(); return p

def parts():
    g = grid(); Y, X = np.mgrid[0:64, 0:64]; on = g[..., 3] > 0
    spear = X <= 18
    shield = ((X-43.3)/7.6)**2 + ((Y-47.8)/7.9)**2 <= 1
    hand = (X >= 33) & (X <= 35) & (Y >= 46) & (Y <= 49)
    legL = (Y >= 54) & (X >= 22) & (X <= 28) & ~((Y == 54) & (X > 25))
    legR = (Y >= 55) & (X >= 34) & (X <= 40)
    out = {}
    body = on & ~spear & ~shield & ~hand & ~legL & ~legR
    gb = g.copy()
    # The shield hid part of the cape: paint it back in so a moved shield leaves no hole.
    hole = shield & (Y > 40); gb[hole] = (130, 26, 22, 255); gb[hole & ((X + Y//3) % 5 == 0)] = (92, 22, 16, 255)
    gb[hand] = (145, 80, 26, 255)
    out['h_body'] = cut(gb, body | hole | hand, (32, 59))
    out['h_legL'] = cut(g, legL, (25, 54)); out['h_legR'] = cut(g, legR, (37, 54))
    out['h_shield'] = cut(g, (shield | hand) & on, (43, 48))
    # Straight copy of the slanted spear so it stays crisp when it turns. Points up; pivot at the hand.
    s = Part(13, 66, (6, 40)); H, M, D, DD = (252,199,88), (207,140,44), (145,80,26), (112,55,20)
    s.flat(s.rect(5, 12, 1, 52), M); s.flat(s.rect(6, 12, 1, 52), D)
    s.flat(s.rect(4, 12, 4, 1), D); s.flat(s.rect(4, 13, 3, 1), M); s.flat(s.rect(5, 63, 2, 1), DD)
    for i, (l, r) in enumerate([(5,5),(5,6),(5,6),(4,7),(4,7),(3,8),(3,8),(3,8),(3,8),(4,7),(4,7)]):
        s.flat(s.rect(l, 1+i, r-l+1, 1), M); s.flat(s.rect(l, 1+i, max(1, (r-l+1)//2-(i > 7)), 1), H)
    out['h_spear'] = s.outline()
    f = Part(7, 7, (3, 3)); f.flat(f.rect(1, 1, 4, 4), (200,182,172)); f.flat(f.rect(1, 1, 3, 3), (246,243,238)); out['h_hand'] = f.outline()
    return out
