"""Projectiles, hazards and the five arenas."""
import os, random, math
import numpy as np
from PIL import Image, ImageDraw
from pix import *
W, H, GY = 640, 360, 300

def parts():
    o = {}; ROCK = ramp('221e2c 3a3440 5a5260 82788a aea4b0 dcd4d8'); SEA = ramp('08183a 0e305e 18588c 2a8cb4 66c8da d4fbff'); SOUL = ramp('08303e 0f5a6a 1f9aa0 4ff0e0 a4fff0 ffffff'); SAND = ramp('40241c 6a4420 a06e34 d8a858 f6d088 fff4c8'); BOLT = ramp('3a7ad0 7ac8ff d0f4ff ffffff')
    p = Part(34, 34, (17, 17)); p.shade(p.poly((8,3),(22,1),(31,9),(32,22),(24,31),(10,32),(2,23),(1,11)), ROCK, 7); p.flat(p.line((10,10),(16,16),(14,24)), ROCK[0]); p.flat(p.line((22,8),(25,16)), ROCK[0]); o['x_boulder'] = p.outline()
    p = Part(26, 18, (10, 9)); p.shade(p.poly((1,9),(5,3),(11,2),(24,8),(17,10),(22,14),(11,15),(5,14)), SOUL, 5); p.flat(p.rect(4,6,2,3), INK); p.flat(p.rect(9,6,2,3), INK); o['x_soul'] = p.outline()
    p = Part(30, 26, (15, 25)); p.shade(p.poly((2,25),(5,14),(3,6),(11,11),(14,1),(19,12),(27,8),(25,17),(28,25)), SAND, 5); o['x_shock'] = p.outline()
    p = Part(46, 58, (23, 57)); p.shade(p.poly((1,57),(4,36),(10,18),(20,6),(31,3),(39,9),(38,18),(31,15),(27,22),(30,38),(44,57)), SEA, 7); p.flat(p.line((8,50),(12,30),(20,16), w=2), SEA[3]); p.flat(p.line((18,54),(20,36)), SEA[3]); o['x_wave'] = p.outline()
    p = Part(44, 230, (22, 229)); rng = random.Random(3)
    pts = [(22+18+int(3*math.sin(y/9)), y) for y in range(229, 0, -6)]; pl = [(22-18-int(3*math.sin(y/11)), y) for y in range(1, 230, 6)]
    p.shade(p.poly(*pts, *pl), SEA, 9)
    for _ in range(26): x, y = rng.randint(6,30), rng.randint(6,220); p.flat(p.line((x,y),(x+rng.randint(5,10),y+3), w=2), SEA[3] if rng.random() < .6 else SEA[0])
    o['x_spout'] = p.outline()
    p = Part(48, 304, (24, 303)); pts = [(24,0)]; y = 0; s = 1
    while y < 300: y += rng.randint(16,30); pts.append((24+s*rng.randint(3,14), min(y,303))); s = -s
    p.flat(p.line(*pts, w=9), BOLT[0]); p.flat(p.line(*pts, w=5), BOLT[1]); p.flat(p.line(*pts, w=2), BOLT[3])
    for i in (3,6,9):
        if i < len(pts): x, y = pts[i]; p.flat(p.line((x,y),(x+(12 if i%2 else -12),y+18), w=2), BOLT[1])
    o['x_bolt'] = p
    p = Part(40, 100, (20, 99)); p.shade(p.poly((2,99),(8,60),(5,40),(13,46),(19,1),(26,44),(34,34),(31,62),(38,99)), SAND, 7); p.flat(p.line((19,12),(18,90)), SAND[3]); o['x_sand'] = p.outline()
    p = Part(24, 24, (12, 12)); p.shade(p.ell(12,12,10,10), SEA, 7); p.flat(p.ell(12,12,6,6), SEA[0]); p.flat(p.rect(6,6,4,2), SEA[3]); o['x_bubble'] = p.outline()
    p = Part(16, 16, (8, 8))
    for a in ((8,0,8,15),(0,8,15,8)): p.flat(p.line(a[:2], a[2:]), (255,255,255))
    p.flat(p.ell(8,8,2,2), (255,255,255)); o['x_glint'] = p
    p = Part(3, 3, (1, 1)); p.flat(p.rect(0,0,3,3), (255,255,255)); o['x_px'] = p
    FL = ramp('6a1322 b02a1c ee6a24 ffa83c ffe07a fffbe0')
    p = Part(48, 34, (22, 17)); p.shade(p.poly((1,19),(6,9),(14,5),(20,8),(31,1),(29,9),(46,8),(35,16),(46,22),(31,22),(35,31),(20,27),(9,29)), FL, 7, 'fur', bias=.1); p.flat(p.ell(12,18,5,4), FL[5]); o['x_flame'] = p.outline()
    p = Part(26, 52, (10, 26)); p.shade(p.ell(16,26,15,25) & ~p.ell(25,26,16,22), SOUL, 5, 'metal', bias=.15); o['x_crescent'] = p.outline()
    # Jackal spirit that crosses the arena in Anubis's last phase.
    p = Part(64, 48, (32, 24)); p.shade(p.poly((2,26),(8,18),(22,16),(24,2),(32,14),(37,3),(42,18),(62,8),(52,22),(63,24),(50,31),(60,40),(42,38),(26,42),(14,34),(4,33)), SOUL, 8, 'fur'); p.flat(p.poly((22,19),(30,18),(28,24)), (255,255,255)); p.flat(p.line((5,31),(22,30)), INK); [p.shade(p.poly((x,31),(x+3,31),(x+1,36)), BONE, 1) for x in (8,13,18)]; o['x_ghost'] = p.outline()
    return o

def lay(w=W+120, h=H, c=None):
    im = Image.new('RGBA', (w, h), (0,0,0,0) if c is None else (*c, 255)); return im, ImageDraw.Draw(im)
def sky(d, w, cols, y1=GY):
    """Banded sky with an ordered-dither seam between bands."""
    n = len(cols); bh = y1/n
    for i, c in enumerate(cols):
        d.rectangle((0, int(i*bh), w, H), fill=c)
        if i:
            y = int(i*bh)
            for x in range(0, w, 2): d.point((x, y-1), fill=c); d.point((x+1, y+1), fill=cols[i-1])
            for x in range(0, w, 4): d.point((x+1, y-3), fill=c)
def ridge(d, w, base, amp, c, seed, step=12, sharp=1.0):
    r = random.Random(seed); pts = [(0, H)]; y = base
    for x in range(0, w+step, step): y += r.uniform(-amp, amp)*sharp; y = min(max(y, base-amp*3), base+amp*2); pts.append((x, int(y)))
    d.polygon(pts+[(w, H)], fill=c); return pts[1:]
def column(d, x, y0, y1, w, c, broken=False, seed=0):
    a, m, b = c; r = random.Random(seed)
    if broken: d.polygon([(x, y1), (x, y0+r.randint(4,14)), (x+w//3, y0), (x+2*w//3, y0+r.randint(8,18)), (x+w-1, y0+r.randint(2,10)), (x+w-1, y1)], fill=m)
    else: d.rectangle((x, y0, x+w-1, y1), fill=m); d.rectangle((x-5, y0-8, x+w+4, y0), fill=m); d.rectangle((x-5, y0-8, x+w+4, y0-7), fill=b)
    for i in range(3, w-1, 5): d.line((x+i, y0+(18 if broken else 2), x+i, y1), fill=a)
    d.line((x+1, y0+(18 if broken else 2), x+1, y1), fill=b); d.rectangle((x-4, y1-8, x+w+3, y1), fill=m); d.line((x-4, y1-8, x+w+3, y1-8), fill=b)
def ground(cols, seed, tile=None):
    im = Image.new('RGBA', (900, 60), (*cols[1], 255)); d = ImageDraw.Draw(im); r = random.Random(seed)
    d.rectangle((0,0,900,3), fill=cols[3]); d.rectangle((0,4,900,7), fill=cols[2])
    if tile:
        for j, y in enumerate((8, 24, 42)):
            d.line((0,y,900,y), fill=cols[0])
            for x in range((j%2)*tile//2, 900, tile): d.line((x,y,x,y+18), fill=cols[0]); d.line((x+1,y+1,x+tile-2,y+1), fill=cols[2])
    for _ in range(170): x, y = r.randint(0,900), r.randint(8,59); d.line((x,y,x+r.randint(2,9),y), fill=r.choice((cols[0],cols[2])))
    for _ in range(90): x = r.randint(0,900); d.line((x,3,x+r.randint(3,8),3+r.randint(1,3)), fill=cols[2])
    d.rectangle((0,48,900,60), fill=cols[0]); return im
def stars(d, n, seed, c, y1=170):
    r = random.Random(seed)
    for _ in range(n): d.point((r.randint(0,760), r.randint(0,y1)), fill=c)

def icon():
    """Home-screen icon: the hero's helmet on a dusk disc."""
    import hero
    P = hero.parts(); im = Image.new('RGBA', (48, 48), (*hexc('2c1a34'), 255)); d = ImageDraw.Draw(im); d.rectangle((0, 30, 48, 48), fill=hexc('6b2c3c')); d.ellipse((8, 8, 42, 42), fill=hexc('f4bc6c'))
    b, pl = P['h_body'], P['h_plume0']; bx, by = 25, 62; im.alpha_composite(pl.img(), (bx-2-pl.pivot[0], by-43-pl.pivot[1])); im.paste(b.img(), (bx-b.pivot[0], by-b.pivot[1]), b.img())
    im.resize((192, 192), 0).convert('RGB').save('public/icon.png', optimize=True)

def backgrounds():
    hx = hexc; out = 'src/art/'; r = random.Random(9)
    def save(k, far, near, g):
        for n, im in (('far', far), ('near', near), ('ground', g)): im.save(f'{out}{k}_{n}.png', optimize=True)
    # Thermopylae at dusk
    f, d = lay(c=(0,0,0)); sky(d, 760, [hx(x) for x in ('1c1426','2c1a34','47223c','6b2c3c','94403a','bc5e3c')], 250)
    d.ellipse((330,120,430,220), fill=hx('e89a52')); d.ellipse((338,128,422,212), fill=hx('f4bc6c'))
    for y in range(165, 220, 9): d.rectangle((320,y,440,y+2), fill=hx('94403a'))
    ridge(d, 760, 205, 9, hx('5a2838'), 2); ridge(d, 760, 235, 8, hx('3e1f30'), 5, 8)
    n, d = lay(840); d.polygon([(0,H),(0,60),(40,80),(70,140),(96,170),(130,260),(150,H)], fill=hx('24141f')); d.polygon([(840,H),(840,40),(800,70),(775,150),(735,190),(715,H)], fill=hx('24141f'))
    d.line((0,60,40,80,70,140,96,170,130,260), fill=hx('4a2632'), width=2); d.line((840,40,800,70,775,150,735,190), fill=hx('4a2632'), width=2)
    for i, x in enumerate(range(170, 700, 23)): y = 214+r.randint(-14,14); d.line((x,y,x+r.randint(-7,7),H), fill=hx('2c1822'), width=2); d.polygon([(x-3,y),(x+3,y),(x,y-13)], fill=hx('5a3038'))
    for x in (250,430,600): d.line((x,150,x,H), fill=hx('24141f'), width=3); d.polygon([(x+2,152),(x+44,158),(x+34,174),(x+46,190),(x+2,196)], fill=hx('7a1c1c')); d.line((x+2,152,x+44,158), fill=hx('a83022'))
    save('sp', f, n, ground([hx(x) for x in ('2a1a20','43282a','5e3a32','8a5a42')], 1))
    # Cyclops cave
    f, d = lay(c=hx('0e1216')); d.polygon([(200,H),(215,170),(262,96),(350,62),(440,70),(515,120),(552,200),(560,H)], fill=hx('1c3036')); d.polygon([(240,H),(256,180),(300,116),(360,90),(430,94),(490,140),(518,210),(524,H)], fill=hx('2e5458')); d.polygon([(270,H),(290,190),(330,140),(375,118),(420,122),(462,160),(486,220),(490,H)], fill=hx('4c8080'))
    d.ellipse((370,140,404,174), fill=hx('d8ecd0')); ridge(d, 760, 262, 5, hx('1c3a40'), 3)
    n, d = lay(840)
    for x in range(-10, 850, 34): h = 40+abs(x-420)//5+r.randint(0,44); d.polygon([(x-24,0),(x+30,0),(x+r.randint(-4,8),h)], fill=hx('0b0e13')); d.line((x-20,0,x,h-4), fill=hx('26323a'))
    d.rectangle((0,0,840,18), fill=hx('0b0e13'))
    for x in (30,90,740,800): h = r.randint(70,130); d.polygon([(x-34,H),(x+34,H),(x+4,GY-h)], fill=hx('11171c')); d.line((x-30,GY,x+3,GY-h), fill=hx('2c3a42'), width=2)
    for x in (180,640):  # embers and bones
        for i in range(5): d.line((x+i*9,GY-3,x+i*9+7,GY-9), fill=hx('8c8a78'), width=2)
        d.ellipse((x+8,GY-20,x+22,GY-7), fill=hx('a8a48e')); d.point([(x+12,GY-14),(x+13,GY-14),(x+17,GY-14),(x+18,GY-14)], fill=hx('11171c'))
    save('cy', f, n, ground([hx(x) for x in ('14191e','232c32','344048','56666a')], 2))
    # Temple of Anubis
    f, d = lay(c=(0,0,0)); sky(d, 760, [hx(x) for x in ('0c1026','131a38','1e274a','33345a','584664','8a6060')], 260); stars(d, 130, 4, hx('b8c0e0')); d.ellipse((520,40,572,92), fill=hx('f0e4c0')); d.ellipse((536,36,584,84), fill=hx('131a38'))
    for x, s in ((130,150),(330,95),(560,190)): d.polygon([(x-s,270),(x,270-int(s*.82)),(x+s,270)], fill=hx('4a3a4c')); d.polygon([(x,270-int(s*.82)),(x+s,270),(x+s//4,270)], fill=hx('30283e'))
    d.rectangle((0,262,760,H), fill=hx('2a2236'))
    n, d = lay(840); C = (hx('241a26'), hx('3c2a34'), hx('6a4a44'))
    for x in (40,170,620,750):
        column(d, x, 60, GY, 46, C)
        for y in range(84, 280, 28):
            for i in range(3): d.rectangle((x+7+i*13,y,x+11+i*13,y+r.randint(3,9)), fill=hx('8a6a3c'))
    d.rectangle((0,22,840,52), fill=C[1]); d.line((0,22,840,22), fill=C[2], width=2); d.line((0,51,840,51), fill=C[0], width=3)
    for x in range(10,840,40): d.polygon([(x,46),(x+10,28),(x+20,46)], fill=hx('8a6a3c')); d.ellipse((x+25,32,x+35,42), fill=hx('1f7a80'))
    save('an', f, n, ground([hx(x) for x in ('33242a','523a38','74544a','b08a5e')], 3, 44))
    # Norse peak with aurora
    f, d = lay(c=(0,0,0)); sky(d, 760, [hx(x) for x in ('080e20','0c1630','122040','1a2e50','284664')], 270); stars(d, 150, 7, hx('d0e0f8'))
    for k, (c, off) in enumerate((('1c5a5c',70),('2c8a78',84),('5ac49a',104))):
        for x in range(0, 760): y = off+26*math.sin(x/70+k*.4)+12*math.sin(x/23+k); hgt = [54,34,8][k]+8*math.sin(x/9); d.line((x,y,x,y+hgt), fill=hx(c))
    for seed, b, c, s in ((3,200,'2a4060',20),(8,240,'1a2a44',16)):
        p = ridge(d, 760, b, 26, hx(c), seed, s)
        for (_,ya),(x0,y0),(_,yb) in zip(p, p[1:], p[2:]):
            if y0 <= ya and y0 < yb: d.polygon([(x0,y0),(x0-6,y0+12),(x0,y0+8),(x0+7,y0+14)], fill=hx('8ab0c8'))
    n, d = lay(840)
    for x in (70,770): d.polygon([(x-18,H),(x-14,130),(x,104),(x+14,126),(x+18,H)], fill=hx('1a2438')); d.line((x-14,130,x,104), fill=hx('a8c4d8'), width=3); [d.line((x-4+(i%2)*5,160+i*18,x+4-(i%2)*8,170+i*18), fill=hx('4ab8d8'), width=2) for i in range(6)]
    for x in (150,196,640,700): h = r.randint(110,150); [d.polygon([(x-30+i*5,GY-i*h//5),(x+30-i*5,GY-i*h//5),(x,GY-i*h//5-h//3)], fill=hx('14203a')) for i in range(5)]; [d.line((x-22+i*5,GY-i*h//5-6,x,GY-i*h//5-h//3), fill=hx('6a90ac')) for i in range(5)]
    save('th', f, n, ground([hx(x) for x in ('26344e','3e5674','7ea4be','e0f0f8')], 4))
    # Poseidon's drowned temple
    f, d = lay(c=(0,0,0)); sky(d, 760, [hx(x) for x in ('0a141c','10202a','182e38','234048','35565a')], 240)
    for i in range(16): x, y = r.randint(-40,760), r.randint(0,80); d.ellipse((x,y,x+r.randint(90,190),y+r.randint(18,40)), fill=hx(r.choice(('0c181f','14262f','1b323b'))))
    d.line((520,60,508,96,522,104,500,150,512,156,496,205), fill=hx('9ac8c0'), width=2)
    for b, c, hi in ((205,'1c4450','3a7078'),(228,'16384a','2f6270'),(254,'102c3e','28586a')):
        for x in range(0,760,1): y = b+7*math.sin(x/19+b)+4*math.sin(x/7); d.line((x,y,x,H), fill=hx(c)); d.point((x,y), fill=hx(hi))
    n, d = lay(840); C = (hx('16242c'), hx('263c44'), hx('5a7e80'))
    column(d,50,70,GY,40,C); column(d,150,170,GY,40,C,True,1); column(d,650,140,GY,40,C,True,2); column(d,750,70,GY,40,C)
    d.polygon([(0,62),(0,34),(100,34),(130,52),(112,62)], fill=C[1]); d.line((0,34,100,34,130,52), fill=C[2], width=2); d.polygon([(840,62),(840,34),(745,34),(722,62)], fill=C[1]); d.line((722,62,745,34,840,34), fill=C[2], width=2)
    save('po', f, n, ground([hx(x) for x in ('12242c','1f3c44','356068','74a8a4')], 5, 52))
