"""Fine ornament for each boss: engraving, inlay, scars, stitching. Runs before outlines are drawn, at pixel level."""
from pix import *

MEANDER = '########|#......#|#.####.#|#.#..#.#|#.#.##.#|#.#....#|#.######'
KNOT = '..###....###..|.#...#..#...#.|#..#..##..#..#|#...##..##...#|#...##..##...#|#..#..##..#..#|.#...#..#...#.|..###....###..'
WAVE = '....####....|..##....#...|.#...##..#..|#...#..#..#.|#..#...#...#|###.......##'
LOTUS = '...#....|..###...|#.###.#.|##.#.##.|.#####..|..###...|########'
FEATHER = '.#######.|#.......#|#..###..#|#.#...#.#|#..#.#..#|.#..#..#.|..#.#.#..|...###...'
CHEV = '#...|.#.#|..#.'
RUNE = '#..#.#.##..#.#.#.#..|##.#.#.#.#.##..#.##.|#.##.#.##..#.#.#.#.#|#..#..##.#.#.#.#.#..|#..#..#..#.#.#..#...'
HIERO = '.##...#...#.#..###..|#..#.###..#.#.#...#.|.##...#..#####..#.#.|.#...#.#...#...###..|.##..#.#...#...#.#..|.#..#...#.###.#...#.'

def arc(cx, cy, r, a0, a1, n=14, sq=1.0): return [(cx+r*math.cos(a0+(a1-a0)*i/n), cy+r*sq*math.sin(a0+(a1-a0)*i/n)) for i in range(n+1)]
def spiral(cx, cy, r, a0, turns=1.6, d=1, n=26): return [(cx+r*(1-i/n*.86)*math.cos(a0+d*turns*6.283*i/n), cy+r*(1-i/n*.86)*math.sin(a0+d*turns*6.283*i/n)) for i in range(n+1)]
def both(o, n):
    """The calm and the enraged version of a part."""
    return [o[k] for k in (n, n+'_r') if k in o]
def on(p): return p.a[..., 3] > 0
def near(p, *cols, tol=1):
    """Mask of pixels whose colour belongs to a ramp: lets ornament follow a material."""
    c = np.concatenate([expand(r) for r in cols]).astype(int); d = np.abs(p.a[..., None, :3].astype(int)-c[None, None]).sum(-1).min(-1); return on(p) & (d <= tol)
def veins(p, c, *paths):
    for q in paths: g = p.hair(*q); p.flat(shift(g, 1, 1), c[1], True); p.flat(g, c[3], True)
def hem(p, y, n, seed, depth=9):
    """Battle damage: slits torn upward from the bottom edge of cloth."""
    r = np.random.default_rng(seed)
    for _ in range(n): x = r.uniform(p.w*.25, p.w*.92); d = r.uniform(.4, 1)*depth; p.a[p.sharp((x, y-d), (x+1.6, y+30), (x-1.6, y+30)) & (p.Y > y-d)] = 0
def studs(p, pts, r=GOLD):
    for x, y in pts: p.rivet(x, y, r)
def gorgon(p, x, y, r, c):
    """Medusa's face in relief."""
    for i in range(12): a = i*.5236; g = p.line(*[(x+(r+k*.7)*math.cos(a+math.sin(k*1.3)*.22), y+(r+k*.7)*math.sin(a+math.sin(k*1.3)*.22)) for k in range(6)], w=1.4); p.shade(g & on(p), c, 1.2, 'metal')
    p.shade(p.ell(x, y, r, r*1.08), c, r*.8, 'metal', bias=.06)
    for d in (-1, 1): p.flat(p.ell(x+d*r*.4, y-r*.12, r*.24, r*.17), INK); p.flat(p.ell(x+d*r*.38, y-r*.12, r*.09, r*.09), hexc('ff7a3a')); p.engrave(c, (x+d*r*.12, y-r*.42), (x+d*r*.7, y-r*.52))
    p.shade(p.poly((x-r*.12, y-r*.1), (x+r*.12, y-r*.1), (x+r*.22, y+r*.3), (x-r*.22, y+r*.3)), c, 1, 'metal', ink=False, bias=.14); p.flat(p.ell(x, y+r*.56, r*.46, r*.2), INK); p.flat(p.rect(x-r*.34, y+r*.44, r*.68, .8), BONE[4]); p.flat(p.rect(x-r*.12, y+r*.62, r*.24, r*.34), hexc('b03a30'))

def eye(h, x, y, w, sk, iris, rage=False):
    """Deep-set eye: socket shadow, almond, iris with a catchlight, heavy upper lid."""
    k = w/9; h.flat(h.poly((x-1.6, y-1), (x+w*.4, y-3.4*k-1), (x+w+1.6, y), (x+w*.6, y+4.4*k)), sk[0]); a = h.poly((x, y+.6), (x+w*.38, y-2*k), (x+w, y+.6), (x+w*.55, y+3*k)); h.flat(a, hexc('e8f0e8') if not rage else iris); c = x+w*.42
    if not rage: h.flat(h.ell(c, y+.4*k, 2.4*k, 2.6*k) & a, iris); h.flat(h.ell(c, y+.4*k, 1.1*k, 1.5*k) & a, INK); h.flat(h.ell(c-1*k, y-.6*k, .8*k, .8*k) & a, (255, 255, 255))
    else: h.flat(h.ell(c, y+.4*k, 2.6*k, 1.4*k) & a, (255, 255, 255))
    h.flat(h.line((x-1, y+.2), (x+w*.38, y-2.4*k), (x+w+1, y+.4), w=1) , INK); h.flat(h.hair((x-1, y-1.2), (x+w*.38, y-3.6*k), (x+w+1, y-1)), sk[3], True); h.flat(h.hair((x+1, y+3.4*k), (x+w*.55, y+4.6*k), (x+w, y+2.6*k)), sk[3], True)
def sp(o):
    G, sk = GOLD, ramp('3c1a24 6b3230 9c5238 c87c4e e8a872 ffd8a4')
    c = o['cape']; c.band(MEANDER, 14, 74, lambda x: 78+3.2*math.sin(x/5.3)+x*.05, G[3], RED[0]); c.band('########', 14, 76, lambda x: 76.4+3.2*math.sin(x/5.3)+x*.05, G[4]); c.band('########', 14, 76, lambda x: 82.4+3.2*math.sin(x/5.3)+x*.05, G[2]); hem(c, 98, 5, 3, 12)
    for t in both(o, 'torso'):
        gold = near(t, G); t.scratch(gold & (t.Y > 14) & (t.Y < 53), G, 16, 4)
        for d, x in ((-1, 27), (1, 55)): t.engrave(G, *spiral(x, 25, 6.5, 0 if d > 0 else 3.14, 1.5, d)); t.engrave(G, *arc(x, 24, 10, .3, 2.8, sq=.75)); [t.engrave(G, (41+d*(5+i*4.5), 51-i*1.5), (41+d*(9+i*4.6), 46-i*3.4)) for i in range(4)]; [t.engrave(G, *arc(41+d*(22-i), 38+i*4.5, 5, 1.9 if d > 0 else -.2, 3.4 if d > 0 else 1.3)) for i in range(3)]
        t.band(MEANDER, 17, 64, 54.2, G[3], LEATHER[0]); t.shade(t.ell(41, 56, 8, 6), G, 5, 'metal'); gorgon(t, 41, 56, 4.2, G); gorgon(t, 41, 21, 5, G)
        for i in range(8): x = 14.5+i*7.4; t.engrave(G, (x-2.4, 64.3), (x+2.4, 64.3)); t.shade(t.poly((x-1.4, 58.6), (x+1.4, 58.6), (x, 62)), G, 1, 'metal')
        for i in range(7): [t.flat(t.hair((14.5+i*8+k*1.5, 76), (14.5+i*8+k*1.5, 80)), G[3 if k % 2 else 2], True) for k in range(4)]; t.shade(t.ell(17+i*8, 69, 1.7, 1.7), G, 1.5, 'metal')
        t.flat(t.hair((23, 12), (57, 41)), RED[5], True); t.band(CHEV, 24, 56, lambda x: 11+x*.84-18.6, G[3])
    for h in both(o, 'head'):
        gold = near(h, G); h.scratch(gold, G, 14, 8, 5); cr = near(h, RED)
        for i in range(17): a = -1.95+i*.135; x, y = 31+30*math.cos(a)*1.12, 45+41*math.sin(a); X, Y = 33+52*math.cos(a), 48+58*math.sin(a); g = h.line((x, y), (X, Y), w=1.6) & cr; h.a[g, :3] = (h.a[g, :3]*(.62 if i % 4 else .3)).astype(np.uint8)
        h.engrave(G, *arc(28, 40, 15, 3.5, 5.6)); h.engrave(G, *arc(28, 41, 18, 3.6, 5.7)); h.engrave(G, *spiral(44, 44, 4.5, 2.4, 1.4)); h.engrave(G, *spiral(18, 31, 3.6, 0, 1.3, -1)); h.engrave(G, *spiral(38, 29, 4, 3, 1.4)); h.band(MEANDER, 12, 51, lambda x: 33.4+1.5*math.sin((x-10)/6.5)+max(0, x-34)*.13, G[0]); h.engrave(G, (52, 42), (52.6, 54), (49, 63), (43, 69)); h.engrave(G, (37, 60), (37.6, 68)); studs(h, ((50, 44), (51, 50), (50, 56), (47, 62)))
    s = o['shield']
    for i in range(64):
        a = i/64*6.283
        if i % 4 != 3: s.flat(s.hair((35+24.4*math.cos(a), 36+25.2*math.sin(a)), (35+27*math.cos(a), 36+27.8*math.sin(a))), G[4], True)
    for r0, c0 in ((23.6, 3), (27.8, 4)): s.flat(s.ell(35, 36, r0, r0*1.03) & ~s.ell(35, 36, r0-.6, (r0-.6)*1.03), G[c0])
    for i in range(16): a = i/16*6.283+.2; s.engrave(RED, (35+13*math.cos(a), 36+13*math.sin(a)), (35+22*math.cos(a), 36+22*math.sin(a)))
    s.scratch(near(s, RED), RED, 14, 2, 9); s.scratch(near(s, G), G, 14, 3, 5); s.engrave(G, (35, 18), (48, 50)); s.engrave(G, (35, 18), (22, 50))
    s = o['shin']; gorgon(s, 19, 6.5, 3.4, G); s.engrave(G, *spiral(18, 17, 3, 0)); s.engrave(G, *spiral(24, 20, 2.6, 3, 1.4, -1)); s.scratch(near(s, G), G, 7, 5, 5); s.band(MEANDER, 14, 28, 23.4, G[1])
    t = o['thigh']; t.shade(t.ell(10, 24, 5, 9) & on(t), sk, 5, 'skin', ink=False, bias=.05); t.shade(t.ell(18, 26, 5, 9) & on(t), sk, 5, 'skin', ink=False); t.flat(t.hair((8, 30), (13, 27)), hexc('7a2a2a'), True)
    a = o['arm']; [a.engrave(G, (x, 9+i*5), (x+1.5, 12+i*5)) for i in range(2) for x in range(12, 28, 4)]; a.scratch(near(a, G), G, 8, 6, 4); a.shade(a.ell(17, 25, 4.5, 6) & on(a), sk, 4, 'skin', ink=False, bias=.04); veins(a, sk, ((24, 21), (23, 25), (24.5, 28)))
    f = o['fore']; f.engrave(G, *spiral(11, 15, 3, 0)); f.engrave(G, *spiral(17, 19, 3, 3, 1.4, -1)); f.scratch(near(f, G), G, 6, 7, 4); f.band(MEANDER, 7, 21, 10.2, G[1])
    for w in both(o, 'weapon'): w.engrave(STEEL, (9, 27), (12, 15)); w.engrave(STEEL, (19, 27), (16.4, 15)); w.scratch(near(w, STEEL) & (w.Y < 40), STEEL, 6, 9, 5); w.band('##..|.##.|..##|#..#', 11, 18, 46, G[4]); [w.flat(w.hair((11, y), (17.5, y+2)), LEATHER[0], True) for y in np.arange(90, 110, 1.5)]

def cy(o):
    sk = ramp('1e2a2c 384a3c 5a7050 86986a b2bc88 dcdcae'); T = hexc('2c4a60'); T2 = hexc('5a86a0')
    def tattoo(p, *q):
        for z in q: g = p.line(*z, w=1.2) & near(p, sk); p.flat(shift(g, 0, 1) & on(p), T2, True); p.flat(g, T)
    def warts(p, n, seed, m):
        r = np.random.default_rng(seed); ys, xs = np.nonzero(m & near(p, sk))
        for _ in range(n): i = r.integers(len(ys)); q = r.uniform(.6, 1.7); p.shade(p.ell(xs[i]/p.S, ys[i]/p.S, q, q), sk, 1.5, bias=.1)
    def hairs(p, n, seed, m, c='2a2420', ln=2.4):
        r = np.random.default_rng(seed); ys, xs = np.nonzero(m & near(p, sk))
        for _ in range(n): i = r.integers(len(ys)); x, y = xs[i]/p.S, ys[i]/p.S; p.flat(p.hair((x, y), (x+r.uniform(-.8, .8), y+r.uniform(.5, 1)*ln)), hexc(c), True)
    for t in both(o, 'torso'):
        tattoo(t, spiral(30, 31, 9, 0, 2), spiral(82, 31, 9, 3.14, 2, -1), *[arc(48, 62, 16+i*5, 3.5, 5.9, sq=.62) for i in range(2)]); hairs(t, 120, 4, (t.Y > 20) & (t.Y < 34) & (np.abs(t.X-56) < 15)); hairs(t, 60, 5, (np.abs(t.X-48) < 3+(t.Y-50)*.2) & (t.Y > 66)); warts(t, 26, 3, t.Y < 72)
        for x0, y0, x1, y1 in ((24, 50, 34, 62), (88, 24, 94, 40)):   # old wounds, badly sewn
            t.flat(t.line((x0, y0), (x1, y1), w=1.6), hexc('4a2028')); t.flat(t.hair((x0+.5, y0), (x1+.5, y1)), hexc('b05a58'))
            for i in range(5): u = (i+.5)/5; x, y = x0+(x1-x0)*u, y0+(y1-y0)*u; t.flat(t.hair((x-2.4, y+1.4), (x+2.4, y-1.4)), hexc('1a1214'))
        for x in range(16, 100, 5): t.flat(t.hair((x, 79), (x-1, 90)), hexc('1c1018'), True)
        [t.flat(t.hair((x, 73.5), (x+2.5, 76.5)), hexc('f0dca8'), True) for x in np.arange(15, 100, 3)]
    for h in both(o, 'head'):
        warts(h, 16, 6, h.Y > 14); hairs(h, 46, 7, (h.Y > 55) | ((h.Y > 14) & (h.Y < 20)), ln=1.8)
        for i in range(3): h.engrave(sk, *arc(28, 29+i*1, 19+i*3.4, 4.0, 5.5, sq=.72))
        for i in range(3): h.engrave(sk, *arc(27, 36, 17+i*2.2, .5, 1.5, sq=.72))
        for i in range(24): a = i*.2618; h.flat(h.hair((22+3.4*math.cos(a), 33+3.6*math.sin(a)), (22+6.4*math.cos(a+.1), 33+6.4*math.sin(a+.1))) & h.ell(23, 34, 7, 7) & ~h.ell(22, 34, 3, 4), hexc('ffc060' if i % 2 else '8a3a14'), True)
        h.flat(h.ell(19.4, 30, 1.6, 1.3), (255, 255, 255)); h.flat(h.ell(26, 38, .8, .8), (255, 240, 210))
        for p in (((40, 30), (37, 31), (35, 30), (33, 31)), ((39, 38), (36, 37), (34, 38.5)), ((37, 31), (36, 34)), ((14, 38), (16, 36), (17, 37)), ((27, 23), (28, 26))): h.flat(h.hair(*p), hexc('c83a34'), True)
        h.engrave(BONE, (28, 4), (32, 8)); h.engrave(BONE, (33, 2.5), (36, 8)); [h.flat(h.hair((x, 58), (x+.6, 60)), BONE[1], True) for x in (14, 21, 28, 36, 43)]; tattoo(h, ((50, 38), (56, 40), (52, 46), (58, 48)))
    a = o['arm']; tattoo(a, *[((10+i, 26+i*3), (17, 29+i*3), (24, 26+i*3), (31, 29+i*3), (37-i, 26+i*3)) for i in range(2)], spiral(21, 15, 7.5, 0, 2)); warts(a, 7, 8, on(a)); veins(a, sk, ((14, 39), (17, 43), (16, 47)), ((28, 38), (26, 43), (28, 47)))
    f = o['fore']; warts(f, 6, 9, on(f)); veins(f, sk, ((16, 11), (18, 14), (17, 17)), ((27, 12), (25, 16))); f.scratch(near(f, STEEL), STEEL, 7, 3, 5); [f.engrave(sk, *arc(11+i*4, 36, 1.8, 3.4, 6)) for i in range(4)]
    t = o['thigh']; warts(t, 5, 10, t.Y > 18); hairs(t, 26, 11, t.Y > 18); s = o['shin']; hairs(s, 34, 12, s.Y < 24); warts(s, 4, 13, s.Y < 28); [s.flat(s.rect(4.4+i*6, 27.6, 2.4, .6), BONE[5], True) for i in range(4)]
    for w in both(o, 'weapon'):
        for x, y in ((18, 24), (38, 40), (27, 62), (30, 78)): [w.engrave(WOOD, *arc(x, y, r, 0, 6.283, sq=1.3)) for r in (1.6, 3.2, 5)]
        w.scratch(near(w, STEEL), STEEL, 12, 5, 4); r = np.random.default_rng(4); ys, xs = np.nonzero(near(w, STEEL)); [w.flat(w.ell(xs[i]/w.S, ys[i]/w.S, r.uniform(.5, 1.4), .7) & near(w, STEEL), hexc('8a4a2c')) for i in r.integers(0, len(ys), 16)]
        for x, y in ((12, 10), (44, 20), (8, 27)): g = w.ell(x, y, 4, 2.6) & on(w); w.a[g, :3] = (w.a[g, :3]*.45+np.array(hexc('8a1420'))*.55).astype(np.uint8)
        [w.flat(w.hair((21, y), (34.5, y+2.5)), hexc('f0dca8' if int(y) % 3 else '3a2620'), True) for y in np.arange(93, 114, 1.5)]

def an(o):
    G, SK, LIN = GOLD, ramp('0c0c1a 191b30 2a2e4c 434a70 687498 9aaac4'), ramp('5a4a50 8c7a70 bcab92 e0d4b4 f6eed4 ffffff'); BL = ramp('0c1e3e 143c66 1e6690 2f9ab4 6ad2d8 c4fff4')
    c = o['cape']
    for j in range(9): c.band(FEATHER, 6, 60, lambda x, j=j: 14+j*6.6+2*math.sin(x/9), BL[4 if j % 3 else 3], BL[0])
    c.band(LOTUS, 10, 60, lambda x: 72+3*math.sin(x/6), G[3], BL[0]); hem(c, 86, 3, 5, 8)
    for t in both(o, 'torso'):
        lin = near(t, LIN)
        for i in range(17): x = 8+i*3.3; g = t.hair((34+(x-34)*.55, 57), (x, 88)) & lin; t.flat(shift(g, 1, 0) & lin, LIN[1]); t.flat(g, LIN[5])
        for y in (62.6, 70.6, 78.6): t.band(HIERO, 29, 40, y, G[4], BL[0])
        t.band('##.|#.#|.##', 14, 55, 50.6, G[5]); t.shade(t.poly((34, 46), (39.5, 50), (37.5, 57), (34, 60), (30.5, 57), (28.5, 50)), G, 3, 'metal')   # scarab buckle
        t.shade(t.ell(34, 53.5, 3, 3.6), ramp('4a0c18 80162a b82a38 e84a48 ff9078 ffe0d0'), 3, 'metal'); t.engrave(G, (34, 50.5), (34, 57)); [t.engrave(G, (34+d*3, 51+i*2), (34+d*6, 50+i*2.6)) for d in (-1, 1) for i in range(3)]
        for d in (-1, 1): [t.shade(t.poly((34+d*(8+i*2.4), 53), (34+d*(10+i*2.4), 52.6), (34+d*(16+i*1.4), 58+i), (34+d*(13+i*1.4), 58.6+i)), (BL, G)[i % 2], 1, 'metal') for i in range(3)]
        t.shade(t.ell(24, 25, 9, 5.5) & near(t, SK), SK, 5, 'skin', ink=False, bias=.10); t.shade(t.ell(45, 25, 9, 5.5) & near(t, SK), SK, 5, 'skin', ink=False, bias=.05)
        for d in (-1, 1): [t.engrave(SK, *arc(34+d*(17-i), 33+i*4, 4, 1.7 if d > 0 else 0, 3.2 if d > 0 else 1.5)) for i in range(4)]; t.flat(t.hair(*arc(34+d*15, 40, 6, 1.2 if d < 0 else .3, 2.8 if d < 0 else 1.9)), G[3], True)
        for x in np.arange(10, 60, 2.2): y = 26-abs(x-34)*.42; t.shade(t.ell(x, y, .9, 1.7), (G, BL, RED)[int(x*5) % 3], 1, 'metal')
    for h in both(o, 'head'):
        fur = near(h, SK); r = np.random.default_rng(6); ys, xs = np.nonzero(fur)
        for _ in range(170): i = r.integers(len(ys)); x, y = xs[i]/h.S, ys[i]/h.S; h.flat(h.hair((x, y), (x+r.uniform(1.4, 3), y+r.uniform(-.3, .9))) & fur, SK[int(r.choice((1, 3, 4)))])
        for i in range(7): h.band('#..|.#.', 44, 73, lambda x, i=i: 41.4+i*6+(x-44)*.11, G[4]); h.engrave(G, (45, 44+i*6), (73, 47+i*6))
        for x, y in ((10, 54), (13, 53), (16, 54.5), (12, 56)): h.flat(h.ell(x, y, .5, .5), SK[0], True)
        h.flat(h.hair((26, 42.5), (32, 41.6), (40, 43), (46, 41)), G[5], True); h.engrave(G, *spiral(43, 57, 3, 4.7, 1.2)); [h.flat(h.hair((36+i, 30-i*1.6), (40-i*.4, 30-i*1.6)), G[0], True) for i in range(5)]; [h.flat(h.hair((34.5, 14+i*4), (38, 11+i*4)), hexc('d88a96'), True) for i in range(5)]
        h.band('##.#', 28, 44, 17, BL[4])
    a = o['arm']; a.band(FEATHER, 4, 29, lambda x: 7.4-abs(x-16)*.05, BL[3], G[0]); a.band(HIERO, 8, 23, 25.4, BL[4]); [a.flat(a.hair((9, y), (16, y+2), (22, y)), G[3], True) for y in (17, 19)]
    f = o['fore']; f.engrave(G, *spiral(12, 20.5, 3.4, 0)); f.band(LOTUS, 7, 20, 14.6, BL[1])
    t = o['thigh']; [t.flat(t.hair((13+(x-13)*.8, 4), (x, 24)) & near(t, LIN), LIN[1]) for x in range(3, 26, 2)]; t.band(LOTUS, 2, 25, lambda x: 19.4+1.5*math.sin(x/4), G[2])
    s = o['shin']; s.shade(s.ell(17, 13, 4, 7) & near(s, SK), SK, 4, 'skin', ink=False, bias=.09); s.band(HIERO, 13, 25, 28.7, BL[1]); s.engrave(G, *spiral(18, 7, 3, 0)) 
    for w in both(o, 'weapon'):
        for i, (x, y) in enumerate(((13, 13), (19, 18), (25, 24), (29.5, 31), (33.5, 39))): w.flat(w.hair((x, y), (x+3, y-1.4)), BL[4], True); w.flat(w.hair((x+1, y+1.6), (x+3.6, y+.6)), BL[1], True); w.engrave(G, *arc(x+2, y+3, 1.6, 0, 5))
        w.scratch(near(w, STEEL), STEEL, 7, 3, 4); [w.flat(w.hair((34, y), (39.5, y+1.6)), LEATHER[0], True) for y in np.arange(73, 106, 2)]; w.band(LOTUS, 31, 43, 60.8, G[1])

def th(o):
    G, SK, HR, FUR = GOLD, ramp('4a2430 7c4238 ae6e4e d69c70 f2c698 ffe8c8'), ramp('3e1018 6c2016 a03c16 d2661e f49a3c ffd078'), ramp('2a2028 4a3c42 706058 988874 c4b698 ece2c8'); CP = ramp('240c20 48142a 742030 a4343a cc5444 ec8a60'); NV = ramp('0c1024 1a2140 2c3a62 465a88 6c86b0 a4c0d8')
    def strands(p, r, n, seed, m, ln=5, dx=.4):
        q = np.random.default_rng(seed); g = near(p, r) & m; ys, xs = np.nonzero(g)
        for _ in range(n): i = q.integers(len(ys)); x, y = xs[i]/p.S, ys[i]/p.S; b = q.uniform(-dx, dx); l = q.uniform(.4, 1)*ln; p.flat(p.hair((x, y), (x+b*l*.6, y+l*.5), (x+b*l*.4, y+l)) & g, r[int(q.choice((1, 2, 4, 5)))])
    c = o['cape']; c.band(KNOT, 12, 76, lambda x: 74+x*.12+2*math.sin(x/7), G[3], CP[0]); [c.band('########', 12, 78, lambda x, k=k: k+x*.12+2*math.sin(x/7), G[2]) for k in (72.4, 79.2)]; strands(c, FUR, 90, 2, c.Y > 86, 6); hem(c, 100, 3, 6, 6)
    for t in both(o, 'torso'):
        strands(t, FUR, 150, 3, t.Y < 30, 6); t.band(RUNE, 20, 75, 57.4, G[4], LEATHER[0]); le = near(t, LEATHER)
        for a, b in (((25.4, 17), (55, 58)), ((68.6, 17), (39, 58))): g = t.hair(a, b); q = ((t.X*2).astype(int)//2 % 2 == 0); t.flat(g & q, LEATHER[5], True)
        for x, y in ((29, 24), (65, 24)): t.engrave(G, *spiral(x, y, 7, 0, 1.6)); t.flat(t.ell(x, y, 8.6, 8.6) & ~t.ell(x, y, 8, 8), G[1]); studs(t, [(x+7.4*math.cos(i*.785), y+7.4*math.sin(i*.785)) for i in range(8)], STEEL)
        t.engrave(G, *arc(47, 41, 6, 0, 6.283)); t.band(KNOT, 38, 56, 57.6, G[1], G[5]); [t.engrave(NV, (x, 66), (x-(47-x)*.12, 82)) for x in range(33, 63, 5)]
        for x in (14, 66): [t.flat(t.hair((x+2+i*3, 58), (x+1.6+i*3.2, 75)) & le & ((t.Y*2).astype(int) % 3 > 0), LEATHER[5], True) for i in range(4)]
        t.scratch(near(t, STEEL), STEEL, 9, 6, 4)
    for h in both(o, 'head'):
        strands(h, HR, 330, 5, h.Y > 30, 8, .5); st = near(h, STEEL); h.scratch(st, STEEL, 9, 3, 5); h.band(RUNE, 13, 58, 33.3, G[1], G[5]); h.engrave(G, *arc(28, 16, 2, 0, 6.283)); h.engrave(G, (28, 20), (28, 40)); [h.engrave(G, (26, y), (28, y+1.6), (30, y)) for y in (22, 26, 30)]
        h.engrave(STEEL, *spiral(41, 26, 5.4, 3, 1.5)); h.engrave(STEEL, *spiral(19, 28, 4, 0, 1.3, -1)); h.engrave(STEEL, *arc(35, 40, 27, 4.1, 5.6))
        for i, (x1, y1) in enumerate(((82, 4), (81, 12.5), (76, 20.5), (70, 27))):
            for u in np.linspace(.12, .92, 13): x, y = 48+(x1-48)*u, 27-i*.5+(y1-27+i*.5)*u-3*math.sin(u*3.1); h.flat(h.hair((x, y), (x+1.6, y+3)) & near(h, BONE), BONE[2])
        for x in (12, 16): h.engrave(SK, (x, 46), (x+2, 47.6)); 
        h.engrave(SK, (31, 46), (35, 47.4), (40, 46)); [h.shade(h.ell(x, y, 2.6, 2), G, 2, 'metal') for x, y in ((25, 68), (41, 71), (33, 62))]
    a = o['arm']; strands(a, FUR, 70, 7, on(a), 6); kn = near(a, SK); g = np.zeros_like(kn)
    for q in (spiral(17, 31, 5, 0, 1.6), spiral(26, 33, 4, 3.1, 1.5, -1), [(13, 24), (18, 27), (23, 24), (28, 27)], [(13, 37), (20, 40), (28, 37)]): g |= a.line(*q, w=1)
    a.flat(g & kn, hexc('2c4c78')); a.flat(shift(g, 0, 1) & kn & ~g, hexc('6a8ab0'))
    f = o['fore']; f.band(KNOT, 7, 28, lambda x: 16.6+(x-7)*.05, G[3], LEATHER[0]); veins(f, SK, ((13, 28), (15, 31), (13, 34))); strands(f, SK, 14, 8, f.Y > 26, 2)
    t = o['thigh']; [t.flat(t.hair((x, 4), (x, 19)) & near(t, LEATHER) & ((t.Y*2).astype(int) % 3 > 0), LEATHER[5]) for x in (6, 12, 20, 26)]; t.band(CHEV, 4, 29, 23.5, NV[4]); s = o['shin']; strands(s, FUR, 70, 9, on(s), 5); s.engrave(STEEL, *spiral(21, 6, 4, 0)); s.scratch(near(s, STEEL), STEEL, 5, 2, 3); [s.flat(s.hair((12, y), (32, y+2.6)) & near(s, LEATHER), LEATHER[5]) for y in (8, 16)]
    for w in both(o, 'weapon'):
        w.engrave(STEEL, (18, 5), (45.5, 5), (45.5, 30), (18, 30), (18, 5)); w.band(RUNE, 19, 45, 26.4, STEEL[1], STEEL[5]); w.band(RUNE, 19, 45, 6, STEEL[1], STEEL[5]); w.scratch(near(w, STEEL), STEEL, 14, 4, 5)
        for x in (12, 47): w.band('.##.|#..#|.##.', x+.4, x+4.8, 12, G[0]); w.band('.##.|#..#|.##.', x+.4, x+4.8, 21, G[0])
        for x in (6, 58): w.engrave(STEEL, *spiral(x, 17, 3, 0, 1.4)); 
        [w.flat(w.hair((29, y), (35.5, y+2)), LEATHER[0], True) for y in np.arange(33, 71, 2.5)]; w.band(KNOT, 27, 38, 72.4, G[1])

def po(o):
    G, SK, SEA, BD, CO = GOLD, ramp('102838 1c4a5a 2f7078 52a096 8ccab0 d0f2d8'), ramp('08183a 0e305e 18588c 2a8cb4 66c8da d4fbff'), ramp('3e5a78 6a8aa0 9cbcc4 cce2e2 eef8f4 ffffff'), ramp('4a1430 80243e b8404a e2705c f8a880 ffe0c0'); P = ramp('8a7a90 b8a8b8 dcd0d8 f4ecee ffffff ffffff')
    def strands(p, r, n, seed, m, ln=8):
        q = np.random.default_rng(seed); g = near(p, r) & m; ys, xs = np.nonzero(g)
        for _ in range(n): i = q.integers(len(ys)); x, y = xs[i]/p.S, ys[i]/p.S; l = q.uniform(.4, 1)*ln; k = q.uniform(0, 6); p.flat(p.hair(*[(x+1.1*math.sin(k+u*1.1), y+l*u/6) for u in range(7)]) & g, r[int(q.choice((0, 1, 2, 5)))])
    def barnacles(p, spots, seed=1):
        r = np.random.default_rng(seed)
        for x, y in spots:
            for _ in range(4): a, b, q = x+r.uniform(-3, 3), y+r.uniform(-2.4, 2.4), r.uniform(.9, 1.9); p.shade(p.ell(a, b, q, q) & on(p), P, 1.4, bias=-.12); p.flat(p.ell(a, b, q*.4, q*.4) & on(p), hexc('2c3a50'))
    c = o['cape']; c.band(WAVE, 12, 92, lambda x: 82+x*.05+3*math.sin(x/8), BD[3], SEA[0]); c.band(WAVE, 12, 92, lambda x: 72+x*.05+3*math.sin(x/8), SEA[4], SEA[0]); [c.shade(c.ell(x, 89+x*.05+3*math.sin(x/8), 1.2, 1.2), P, 1.2) for x in range(16, 90, 6)]
    for i in range(6):
        l = o[f'legs{i}']; [l.shade(l.ell(58+d*(9+k*9+k*k*.8), 12+k*10+3*math.sin(i*1.047+k), 1.5, 1.5) & on(l), P, 1.5) for d in (-1, 1) for k in range(5)]
        r = np.random.default_rng(i); [l.flat(l.ell(r.uniform(12, 104), r.uniform(56, 64), r.uniform(.4, 1.1), r.uniform(.4, 1.1)) & on(l), (255, 255, 255)) for _ in range(34)]
    for t in both(o, 'torso'):
        sk = near(t, SK); T = hexc('1c5a78'); g = np.zeros_like(sk)
        for q in (spiral(29, 26, 8, 0, 1.8), spiral(70, 27, 7, 3.1, 1.7, -1), arc(29, 26, 10.6, .4, 3)): g |= t.line(*q, w=1)
        t.flat(shift(g, 0, 1) & sk, hexc('a8ecd8')); t.flat(g & sk, T); [t.engrave(SK, *arc(47+d*(24-i), 42+i*5, 5, 1.8 if d > 0 else 0, 3.2 if d > 0 else 1.4)) for d in (-1, 1) for i in range(4)]
        t.band(WAVE, 17, 76, 62, G[1], G[5]); barnacles(t, ((14, 24), (82, 30), (20, 48))); [t.flat(t.hair((66+i*4-(i*1.0), 6), (28+i*4, 70)) & near(t, SEA), SEA[1 if i % 2 else 5]) for i in range(4)]
        for a in range(8): z = a*.785; t.shade(t.ell(46+8.2*math.cos(z), 68+8.2*math.sin(z), 1, 1) & on(t), P, 1)
    for h in both(o, 'head'):
        strands(h, BD, 420, 3, h.Y > 30, 13); gold = near(h, G); h.scratch(gold, G, 8, 3, 4); h.band(WAVE, 13, 61, lambda x: 36.6-2.2*math.sin((x-12)/16), G[1], G[5])
        for x, y in ((14, 24), (26, 16), (46, 14), (58, 20)): h.engrave(G, *spiral(x, y+6, 3.4, 0, 1.4)); h.shade(h.poly((x, y+9), (x+1.6, y+12), (x, y+15), (x-1.6, y+12)), SEA, 1.4, 'metal')
        barnacles(h, ((60, 34), (15, 33)), 4); h.engrave(SK, (15, 52), (17, 54)); h.engrave(SK, (30, 53), (35, 54), (41, 52.4)); h.engrave(SK, *arc(36, 42, 12, 4.2, 5.4, sq=.5))
        [h.shade(h.ell(x, y, 1.5, 1.5), P, 1.4) for x, y in ((29, 80), (31, 86), (30, 92), (48, 76), (49, 82))]
    a = o['arm']; [a.engrave(CO, *arc(23, 20, r, 3.4, 6.0)) for r in (8, 12, 16)]; g = near(a, SK); a.shade(g & (a.X < 21) & (a.Y > 20) & (a.Y < 31), SK, 5, 'scale', ink=False); a.band(WAVE, 12, 32, 31.6, G[1], G[5]); barnacles(a, ((36, 12),), 6)
    f = o['fore']; f.band(WAVE, 8, 30, lambda x: 16+(x-8)*.1, G[1], G[5]); f.band('########', 8, 30, lambda x: 14.6+(x-8)*.1, G[5]); f.shade(near(f, SK) & (f.Y < 13), SK, 5, 'scale', ink=False, bias=.04); veins(f, SK, ((14, 31), (16, 34), (14, 37)))
    for w in both(o, 'weapon'):
        w.scratch(near(w, STEEL), STEEL, 10, 3, 5); [w.engrave(STEEL, (27+d*18.4, 18), (27+d*17.6, 32), (27+d*7, 45)) for d in (-1, 1)]; w.band(WAVE, 19, 36, 47.4, G[1], G[5]); [w.flat(w.hair((24, y), (30, y+3)), G[0 if int(y) % 2 else 5], True) for y in np.arange(116, 162, 3.5)]; [w.flat(w.hair((24, y), (30, y+3)), G[0], True) for y in np.arange(66, 92, 3.5)]; barnacles(w, ((27, 130), (28, 150)), 8)

ALL = dict(sp=sp, cy=cy, an=an, th=th, po=po)
