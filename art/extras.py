"""Projectiles, hazards, impact effects, animated scenery and the app icon."""
from PIL import ImageDraw
from pix import *
from arenas import noise, rock, fbm

ROCK = ramp('1c1826 3a3440 5a5260 82788a aea4b0 dcd4d8'); SEA = ramp('08183a 0e305e 18588c 2a8cb4 66c8da d4fbff'); SOUL = ramp('08303e 0f5a6a 1f9aa0 4ff0e0 a4fff0 ffffff'); SAND = ramp('40241c 6a4420 a06e34 d8a858 f6d088 fff4c8')
FIRE = ramp('4a0e1a 9c1f1c e0501c ff9a34 ffe07a fffbe0'); DUAT = ramp('062a3a 0c5a6a 1a9aa0 4ae8d8 b0fff0 ffffff'); MOSS = ramp('1c3020 2c4a28 44703a 649450 8ab868 b0d888')

def paint(p, m, v, r, n=11): i = np.clip((v*(n-1)).round(), 0, n-1).astype(int); p.a[m] = np.concatenate([expand(r, n)[i], np.full((*m.shape, 1), 255, np.uint8)], -1)[m]
def fire(w, h, r, seed, n=6, base=1.0, tip=.02):
    """Looping flame: a heat field with noise that scrolls upward by one whole cell per frame."""
    out = []; c = w/2; G = 6
    for f in range(n):
        p = Part(w, h, (w//2, h-1)); t = 1-p.Y/h; q = noise(w, h, 5.5, 8, seed, (0, f*G/n), (9, G))*.7+noise(w, h, 2.8, 4, seed+1, (0, f*G/n), (17, G))*.3; side = np.abs(p.X-c-(q-.5)*t*7)/(w*.46*base*np.sqrt(np.clip(1-(np.clip(tip-t, 0, 1)/tip)**2, 0, 1))+.01)
        heat = 1.12-side**1.6-t**1.25*1.05+(q-.5)*1.5*(.25+t)
        paint(p, heat > .16, np.clip(heat*.98, 0, 1), r); out.append(p)
    return out
def sideways(p, pivot):
    """Turn an upright flame into one flying left."""
    q = Part(p.h, p.w, pivot); q.a = np.rot90(p.a, -1).copy(); return q

def parts():
    o = {}
    # Boulder: chiselled, mossy, with old carvings.
    p = Part(36, 36, (18, 18)); m = ((p.X-18)/16.4)**2+((p.Y-18)/15.6)**2+(noise(36, 36, 9, 9, 3)-.5)*.5 < 1; p.shade(m, ROCK, 13); t = rock(36, 36, 9, 5); L = np.clip(.62-((p.X-18)*.5+(p.Y-18)*.62)/26, .05, 1); paint(p, m, np.clip(t*.62+L*.5-.12, 0, 1), ROCK); [p.shade(p.ell(*e) & m, MOSS, 2, 'fur', ink=False) for e in ((11, 6, 6, 3), (24, 8, 4, 2), (6, 17, 2, 4))]; p.flat(p.hair((18, 14), (22, 18), (18, 23), (14, 18), (18, 14)) & m, ROCK[0]); o['x_boulder'] = p.outline()
    # Souls: a small screaming skull trailing cold fire.
    for i, f in enumerate(fire(20, 36, SOUL, 11, 6, 1.0, .28)):
        q = sideways(f, (10, 10)); q.shade(q.ell(9, 9.4, 6, 5.6) | q.rect(4.5, 12, 7, 4), ramp('0f5a6a 2fa0a8 7ce8dc c8fff4 ffffff ffffff'), 5); [q.flat(q.ell(x, 9, 1.6, 2), INK) for x in (5.6, 10.6)]; q.flat(q.ell(8, 13.4, 1.3, 1.6), INK); o[f'x_soul{i}'] = q
    for i, f in enumerate(fire(32, 56, FIRE, 21, 6, 1.0, .3)): o[f'x_flame{i}'] = sideways(f, (22, 16))
    for k, r, sd in (('fire', FIRE, 31), ('firec', DUAT, 41)): o.update({f'x_{k}{i}': q for i, q in enumerate(fire(30, 44, r, sd))})
    # Hounds of Duat: a jackal's head on a body of spirit fire.
    for i, f in enumerate(fire(46, 74, SOUL, 51, 6, .92, .34)):
        q = sideways(f, (34, 24)); C = ramp('062a3a 0f5a6a 1f9aa0 5af0e0 c8fff8 ffffff'); q.shade(q.poly((2, 28), (9, 20), (22, 15), (26, 2), (32, 13), (38, 4), (41, 20), (38, 34), (24, 36), (10, 33)), C, 8, 'fur'); q.flat(q.sharp((20, 20), (29, 18.6), (27, 23)), (255, 255, 255)); q.flat(q.sharp((4, 29.4), (24, 28), (22, 34+(i % 3)), (8, 33+(i % 3))), INK); [q.shade(q.sharp((x, 29), (x+2.4, 29), (x+1, 33)), BONE, 1) for x in (6, 10, 14, 18)]; o[f'x_ghost{i}'] = q
    # Ground shock: shards of floor thrown up in three beats.
    for i in range(3):
        p = Part(34, 32, (17, 31)); r = np.random.default_rng(i+2)
        for k in range(7): x = 3+k*4.6; h = (9+18*math.exp(-((x-16)/8)**2))*r.uniform(.7, 1.1); l = r.uniform(-3, 3); p.shade(p.poly((x-3, 32), (x+l-1, 32-h), (x+l+1.4, 31-h), (x+3.4, 32)), SAND, 3)
        [p.shade(p.ell(r.uniform(3, 31), r.uniform(2, 16), 1.1, .9), SAND, 1) for _ in range(6)]; o[f'x_shock{i}'] = p.outline()
    # Sand spike: layered sandstone, carved.
    p = Part(42, 104, (21, 103)); p.shade(p.poly((3, 104), (9, 62), (6, 42), (14, 49), (20, 2), (27, 47), (36, 36), (32, 64), (39, 104)), SAND, 9); on = p.a[..., 3] > 0; n = fbm(42, 104, 12, 5, 7); st = np.sin(p.Y*.9+n*9) > .62; p.a[on & st, :3] = (p.a[on & st, :3]*.8).astype(np.uint8); [p.engrave(SAND, (12+k, 70+k*9), (20, 66+k*9), (29-k, 70+k*9)) for k in range(4)]; p.scratch(on, SAND, 9, 3, 6); o['x_sand'] = p.outline()
    # Water: spouts, breaking waves, bubbles.
    for i in range(6):
        p = Part(52, 232, (26, 231)); n = noise(52, 232, 3.4, 26, 61, (0, i*2), (18, 12)); e = 18+2.6*np.sin(p.Y/10+i*1.047)+1.6*np.sin(p.Y/4.7-i*2.094)+np.clip((p.Y-206)/26, 0, 1)**2*7+np.clip((22-p.Y)/22, 0, 1)**2*7; u = (p.X-26)/e; m = (np.abs(u) < 1) & (p.Y > 7+3*np.sin(p.X/2.6+i*1.047)); v = .30+.42*np.sqrt(np.clip(1-u*u, 0, 1))-u*.17+(n-.5)*.75+.4*(np.abs(u) > .9); paint(p, m, np.clip(v, 0, 1), SEA)
        r = np.random.default_rng(i); [p.shade(p.ell(26+r.uniform(-22, 22), r.uniform(222, 232), r.uniform(2, 4.5), r.uniform(1.6, 3)), BONE, 3) for _ in range(12)]; [p.shade(p.ell(26+r.uniform(-23, 23), 9+r.uniform(-4, 5), r.uniform(2, 4.4), r.uniform(1.8, 3.4)), BONE, 3) for _ in range(15)]; [p.flat(p.ell(26+r.choice((-1, 1))*r.uniform(17, 24), r.uniform(4, 216), r.uniform(.5, 1.5), r.uniform(.7, 2)), SEA[5]) for _ in range(34)]; o[f'x_spout{i}'] = p.outline()
    for i in range(4):
        p = Part(62, 66, (31, 65)); m = p.poly((4, 66), (8, 44), (14, 25), (25, 12), (37, 8), (47, 13), (49, 22), (43, 27), (41, 21), (34, 22), (31, 31), (35, 46), (54, 66)); n = noise(62, 66, 15, 4, 71, (i*1.5, 0), (6, 20)); a = np.sin((p.X*.55+p.Y*.75)/3-i*1.571+n*4); p.shade(m, SEA, 11, 'water'); hi = m & (a > .72); p.a[hi, :3] = SEA[4]; p.a[m & (a > .93), :3] = (255, 255, 255)
        r = np.random.default_rng(i); [p.shade(p.ell(x+r.uniform(-1, 1), y+r.uniform(-1, 1), r.uniform(2, 3.8), r.uniform(1.8, 3)), BONE, 3) for x, y in ((22, 14), (28, 10), (34, 8), (40, 9), (46, 13), (49, 19), (47, 25), (43, 28), (8, 62), (16, 63), (26, 64), (36, 63), (46, 64), (53, 65))]; [p.flat(p.ell(r.uniform(20, 58), r.uniform(1, 40), .8, .8), (235, 255, 255)) for _ in range(14)]; o[f'x_wave{i}'] = p.outline()
    p = Part(26, 26, (13, 13)); m = p.ell(13, 13, 11, 11); d = np.hypot(p.X-13, p.Y-13)/11.3; paint(p, m, np.clip(.12+.8*d**4+.2*np.clip((p.Y-13)/12, 0, 1), 0, 1), SEA); p.flat(p.ell(8.6, 7.6, 2.8, 1.8), (255, 255, 255)); p.flat(p.ell(17.6, 18.6, 1.2, .8), SEA[5]); p.shade(p.ell(12.6, 14, 4, 2.4) | p.sharp((15, 14), (20, 11), (20, 17)), BONE, 2); p.flat(p.ell(10.4, 13.4, .8, .8), INK); o['x_bubble'] = p.outline()
    # Lightning: fractal arc with forks, a white core and stepped glow.
    for i in range(3):
        p = Part(72, 306, (36, 305)); r = np.random.default_rng(80+i)
        def arc(a, b, amp, w):
            q = [a, b]
            for _ in range(6): q = [z for u, v in zip(q, q[1:]) for z in (u, ((u[0]+v[0])/2+r.uniform(-amp, amp), (u[1]+v[1])/2))]+[q[-1]]; amp *= .56
            return p.line(*q, w=w), q
        m, q = arc((36+r.uniform(-8, 8), 0), (36, 304), 17, 1.6); k = np.zeros_like(m)
        for j in r.integers(8, 52, 5): a = q[j]; k |= arc(a, (a[0]+r.choice((-1, 1))*r.uniform(12, 26), a[1]+r.uniform(18, 46)), 6, .7)[0]
        d = edt(~m)/S; d2 = edt(~k)/S
        for lim, c, al in ((8, '2a5ad0', 46), (5, '3a8af0', 96), (2.8, '7ad0ff', 190)): p.a[(d < lim) | (d2 < lim*.4)] = (*hexc(c), al)
        p.flat(k, hexc('d0f4ff')); p.flat(d < 1.3, hexc('d0f4ff')); p.flat(m, (255, 255, 255)); [p.flat(p.line((36, 304), (36+18*math.cos(z), 304-14*math.sin(z)), w=.8), (255, 255, 255)) for z in (.3, .8, 1.5, 2.3, 2.8)]; o[f'x_bolt{i}'] = p
    p = Part(30, 60, (12, 30)); m = p.ell(18, 30, 17, 29) & ~p.ell(28.5, 30, 18, 25.6); d = edt(m)/S; paint(p, m, np.clip(.35+d*.16+(noise(30, 60, 2, 14, 9)-.5)*.5, 0, 1), SOUL); o['x_crescent'] = p.outline()
    # Impact flash, dust, glint, particle and light.
    for i in range(5):
        p = Part(72, 72, (36, 36)); r = np.random.default_rng(5); k = i/4
        for z in np.linspace(0, 6.283, 12, endpoint=False)+.2: ln = r.uniform(16, 34); a, b = ln*k**.7, ln*(k*.6+.4)+3; w = (1-k)*2.6+.3; X, Y = p.X-36, p.Y-36; u, v = X*math.cos(z)+Y*math.sin(z), -X*math.sin(z)+Y*math.cos(z); p.flat((u > a*.8) & (u < b) & (np.abs(v) < w*(1-(u-a*.8)/(b-a*.8+.1))), hexc(('ffffff', 'fff2c0', 'fcc758', 'f0903a', 'c8502a')[i]))
        if i < 2: p.flat(p.ell(36, 36, 8-i*4, 8-i*4), (255, 255, 255))
        if 0 < i < 4: d = np.hypot(p.X-36, p.Y-36); p.flat(np.abs(d-10-i*6) < 1.2-i*.28, hexc('fff2c0'))
        o[f'x_hit{i}'] = p
        p = Part(56, 30, (28, 29)); D = ramp('4a4248 6e6468 948a88 b8aea4 d8d0c0 f0eadc')
        for j in range(9): x = 28+(j-4)*(2.2+i*1.5)+r.uniform(-2, 2); q = (6.4-abs(j-4)*.7)*(1-.17*i)*(.7+.3*min(1, i)); y = 28-q-i*2.2*r.random(); p.shade(p.ell(x, y, max(.6, q), max(.6, q*.86)) & (noise(56, 30, 3, 3, j+i) > i*.13), D, 5, ink=False)
        p.a[..., 3] = p.a[..., 3]*(1-.16*i); o[f'x_dust{i}'] = p
    p = Part(22, 22, (11, 11)); d = np.abs(p.X-11)*np.abs(p.Y-11); q = np.hypot(p.X-11, p.Y-11); p.flat((d < 1.5-q*.13) | (q < 2.6), (255, 255, 255)); o['x_glint'] = p
    p = Part(3, 3, (1.5, 1.5)); p.flat(p.rect(0, 0, 3, 3), (255, 255, 255)); o['x_px'] = p
    p = Part(96, 96, (48, 48)); d = np.hypot(p.X-48, p.Y-48)/48; p.a[..., :3] = 255; p.a[..., 3] = np.round(np.clip(1-d, 0, 1)**1.7*22)/22*200; o['x_glow'] = p
    # Scenery that moves.
    p = Part(34, 44, (17, 43)); [p.shade(p.line((17, 26), (x, 43), w=2.4), STEEL, 2, 'metal', bias=-.25) for x in (6, 28)]; p.shade(p.line((17, 14), (17, 43), w=2.4), STEEL, 2, 'metal', bias=-.2); p.shade(p.poly((3, 3), (31, 3), (27, 14), (7, 14)), ramp('1c1210 3c2418 6a4024 9a6434 c89050 f0c880'), 6, 'metal'); p.trim(p.rect(2, 2, 30, 3), GOLD); [p.rivet(x, 10) for x in (9, 17, 25)]; o['x_brazier'] = p.outline()
    for i in range(6):
        p = Part(66, 132, (6, 131)); t = np.clip((p.X-8)/50, 0, 1); dy = 4.2*t*np.sin(p.X/8-i*1.047); y = p.Y-dy; m = (p.X > 8) & (p.X < 58-np.abs(y-30)*.34) & (y > 8) & (y < 52) & ~((p.X > 58-14+np.abs(y-30)*.9)); p.shade(m, ramp('2a0814 4c1018 7c1a1e a82c24 d04a30 f08a58'), 5); f = m; sh = np.cos(p.X/8-i*1.047); p.a[f, :3] = np.clip(p.a[f, :3]*(1+.24*sh[f])[:, None], 0, 255).astype(np.uint8)
        g = lambda q: p.flat(q & m, hexc('d89a44')); g((np.abs((40-y)-(9-np.abs(p.X-26))*2.3) < 2.6) & (np.abs(p.X-26) < 9.4)); g((np.abs(y-11) < .7) | (np.abs(y-49) < .7))
        p.shade(p.rect(5, 6, 3, 126), WOOD, 2, 'bark', bias=-.1); p.shade(p.poly((6.5, 0), (10, 6), (6.5, 9), (3, 6)), GOLD, 2, 'metal'); o[f'x_flag{i}'] = p.outline()
    return o

def icon():
    """Home-screen icon: the hero's helmet on a dusk disc."""
    import hero
    P = hero.parts(); im = Image.new('RGBA', (96, 96), (*hexc('2c1a34'), 255)); d = ImageDraw.Draw(im); d.rectangle((0, 60, 96, 96), fill=hexc('6b2c3c')); d.ellipse((16, 16, 84, 84), fill=hexc('f4bc6c'))
    b, pl = P['h_body'], P['h_plume0']; bx, by = 50, 124; im.alpha_composite(pl.img(), (int(bx-4-pl.pivot[0]*S), int(by-86-pl.pivot[1]*S))); im.paste(b.img(), (int(bx-b.pivot[0]*S), int(by-b.pivot[1]*S)), b.img()); im.resize((192, 192), 0).convert('RGB').save('public/icon.png', optimize=True)
