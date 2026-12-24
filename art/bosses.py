"""Five bosses as jointed rigs, drawn facing left. Every part is placed by its pivot (its joint).
Limbs: thigh/shin pivot at hip and knee; arm/fore pivot at shoulder and elbow. `_r` parts replace the calm ones as health falls."""
from pix import *
import details

def pair(o, n, p):
    """One drawing for both sides; finish() adds the darker far-side twin."""
    o[n] = p
def cloth(o, p, **k): o['cape'] = p; p.sway = k
def finish(k, o):
    """Carve the fine ornament, then outline, mirror limbs and set cloth in motion."""
    details.ALL[k](o); r = {}
    for n, p in o.items():
        if n == 'cape': r.update({f'cape{i}': q.outline(p.edge) for i, q in enumerate(sway(p, 6, **p.sway))}); continue
        p.outline(p.edge)
        if n in ('thigh', 'shin', 'arm', 'fore'): r[n+'F'] = p; r[n+'B'] = p.dim()
        else: r[n] = p
    return r

# ================================================================ 1. Enyalios
def spartan():
    o = {}; SK = ramp('3c1a24 6b3230 9c5238 c87c4e e8a872 ffd8a4'); G = GOLD; CR = ((255,236,150), (255,96,30))
    c = Part(80, 112, (28, 8)); c.shade(c.poly((14,4),(46,2),(60,30),(68,66),(78,102),(66,97),(58,108),(46,98),(34,107),(20,95),(10,50)), RED, 10, 'cloth')
    c.shade(c.line((21,93),(34,104),(46,95),(58,105),(66,94),(76,99), w=3), G, 2, 'metal', ink=False); cloth(o, c)
    t = Part(28, 40, (14, 7), 1.14); t.shade(t.limb((14,8,11),(13,28,9)), SK, 8, 'skin'); t.shade(t.poly((4,2),(24,2),(25,15),(19,19),(13,15),(8,19),(3,14)), LEATHER, 4); t.trim(t.line((4,14),(8,18),(13,14),(19,18),(24,14)), G); pair(o, 'thigh', t.edged())
    s = Part(36, 38, (20, 5), 1.14); s.shade(s.poly((13,4),(28,4),(28,27),(15,27)), G, 7, 'metal'); s.shade(s.ell(19,6,8,6), G, 5, 'metal'); s.engrave(G, (15,5),(19,9),(23,5)); s.engrave(G, (18,13),(18,25)); s.engrave(G, (24,13),(24,25))
    s.trim(s.rect(13,24,16,3), G); s.shade(s.poly((3,34),(7,28),(14,26),(28,26),(29,34)), SK, 4); s.flat(s.rect(3,33,27,2), LEATHER[2]); 
    for x in (9,15,21): s.flat(s.line((x,27),(x+3,33), w=2), LEATHER[3])
    pair(o, 'shin', s.edged())
    def torso(r):
        t = Part(82, 82, (40, 74))
        for i in range(7): t.shade(t.poly((13+i*8,54),(21+i*8,54),(22+i*8,77),(17+i*8,80),(12+i*8,77)), LEATHER if i % 2 else RED, 3); t.rivet(17+i*8, 73)
        for i in range(8): t.shade(t.poly((11+i*7.4,54),(18+i*7.4,54),(18+i*7.4,65),(11+i*7.4,65)), LEATHER, 3, bias=.05); t.trim(t.rect(int(11+i*7.4),63,7,2), G)
        t.shade(t.poly((9,12),(26,4),(54,4),(72,13),(68,36),(60,55),(20,55),(12,36)), G, 13, 'metal')
        t.shade(t.ell(29,24,14,9), G, 8, 'metal', ink=False, bias=.02); t.shade(t.ell(53,24,14,9), G, 8, 'metal', ink=False)
        t.engrave(G, (16,28),(22,33),(33,34),(40,30)); t.engrave(G, (42,30),(49,34),(60,33),(66,27)); t.engrave(G, (41,16),(41,52))
        for y in (38,45):
            for x in (27,42): t.shade(t.rect(x,y,12,6), G, 3, 'metal', ink=False, bias=-.04)
        t.engrave(G, (27,44),(54,44)); t.engrave(G, (28,51),(53,51))
        for x, y in ((18,18),(21,15),(62,15),(65,18)): t.rivet(x, y)
        t.shade(t.poly((22,10),(58,38),(56,44),(18,16)), RED, 4, 'cloth'); t.shade(t.ell(24,13,5,5), G, 4, 'metal'); t.flat(t.rect(22,12,2,2), INK); t.flat(t.rect(26,12,2,2), INK)
        t.shade(t.rect(16,53,49,6), LEATHER, 3); [t.rivet(x, 56) for x in (21,28,54,61)]
        t.shade(t.ell(41,56,8,6), G, 5, 'metal'); t.flat(t.rect(37,54,2,2), INK); t.flat(t.rect(43,54,2,2), INK); t.flat(t.rect(38,59,6,1), INK)   # lion buckle
        t.shade(t.poly((8,6),(30,0),(58,0),(74,8),(66,16),(50,14),(30,15),(14,16)), RED, 6, 'cloth')
        if r:
            for p in (((64,20),(57,27),(60,34),(52,41),(55,50)),((57,27),(49,24)),((52,41),(44,38)),((18,30),(24,37),(21,44),(28,52)),((24,37),(31,36))): t.glow(t.line(*p), *CR)
        return t.edged((92,60,120))
    o['torso'] = torso(0); o['torso_r'] = torso(1)
    def head(r):
        h = Part(82, 82, (35, 69), 0.8)
        h.shade(h.poly((9,17),(13,5),(24,1),(38,1),(52,6),(63,16),(71,32),(76,54),(79,74),(70,69),(65,72),(60,54),(52,36),(42,23),(28,19)), RED, 9, 'fur')
        h.shade(h.poly((18,20),(28,17),(42,20),(53,33),(50,36),(40,26),(28,23)), G, 3, 'metal'); [h.rivet(x, y) for x, y in ((24,20),(32,20),(39,23),(45,28))]
        h.shade(h.poly((10,37),(14,27),(24,21),(37,21),(48,26),(54,38),(55,54),(51,65),(42,71),(36,70),(35,60),(24,60),(23,71),(15,69),(10,58)), G, 13, 'metal')
        h.shade(h.poly((44,34),(54,40),(55,54),(51,65),(43,70),(45,54)), G, 7, 'metal', ink=False, bias=-.16)
        h.shade(h.poly((9,38),(16,33),(25,36),(33,33),(46,35),(53,40),(46,41),(33,38),(25,42),(16,38),(10,42)), G, 3, 'metal', bias=.06)
        h.engrave(G, (16,30),(22,26),(30,25)); h.engrave(G, (36,26),(44,29),(49,35)); h.engrave(G, (47,46),(50,52),(47,59),(42,64))
        h.flat(h.poly((12,41),(21,42),(23,47),(20,52),(13,50)), INK); h.flat(h.poly((29,46),(32,41),(44,41),(45,49),(36,53),(32,52)), INK); h.flat(h.poly((21,52),(32,53),(35,61),(35,71),(23,71)), INK)
        h.shade(h.poly((24,35),(28,35),(29,52),(25,56),(23,51)), G, 3, 'metal', bias=.12)
        e, l = (hexc('ff5a2a'), hexc('ffd27a')) if not r else (hexc('ffd24a'), hexc('ffffff'))
        for x, w in ((15,4),(36,5)): h.flat(h.rect(x,44,w,4), e); h.flat(h.rect(x,44,2,2), l)
        h.flat(h.line((48,36),(43,45)), G[1]); h.flat(h.line((50,38),(46,46)), G[1])   # battle scars
        if r:
            for p in (((38,22),(34,29),(39,34),(35,40)),((52,48),(46,52),(48,58),(42,62)),((12,54),(16,60),(14,66))): h.glow(h.line(*p), *CR)
            h.flat(h.line((40,43),(52,39),(60,41)), hexc('ff8a3a')); h.flat(h.line((14,43),(6,39)), hexc('ff8a3a'))
        return h.edged((110,60,120))
    o['head'] = head(0); o['head_r'] = head(1)
    a = Part(40, 42, (20, 12)); a.shade(a.limb((20,14,10),(20,33,8)), SK, 8, 'skin'); a.trim(a.rect(11,28,18,3), G)
    for y, w in ((15,11),(10,13),(5,12)): a.shade(a.ell(20,y+3,w,8) & ~a.rect(0,y+9,40,40), G, 6, 'metal')
    a.engrave(G, (12,8),(20,4),(28,8)); a.rivet(20, 12); pair(o, 'arm', a.edged())
    f = Part(28, 40, (15, 7)); f.shade(f.limb((15,7,8),(13,30,6)), SK, 7, 'skin'); f.shade(f.poly((6,9),(23,10),(20,27),(7,26)), G, 6, 'metal'); f.engrave(G, (10,12),(11,24)); f.engrave(G, (16,12),(15,24)); f.trim(f.rect(6,24,15,3), G)
    f.shade(f.ell(13,32,7,6), SK, 4, 'skin'); [f.flat(f.line((8,30+i*2),(12,30+i*2)), SK[1]) for i in range(3)]; pair(o, 'fore', f.edged())
    s = Part(70, 72, (35, 36)); s.shade(s.ell(35,36,33,34), G, 8, 'metal'); s.shade(s.ell(35,36,27,28), RED, 14, 'metal'); s.flat(s.ring(35,36,25,26), G[1])
    for i in range(20): A = i*math.pi/10; s.rivet(int(35+30*math.cos(A)), int(36+31*math.sin(A)))
    s.shade(s.poly((35,14),(52,54),(43,54),(35,33),(27,54),(18,54)), G, 4, 'metal'); s.flat(s.line((46,16),(56,30)), RED[0]); s.flat(s.line((47,16),(57,30)), RED[4]); s.flat(s.line((14,40),(22,50)), RED[0]); o['shield'] = s.edged((110,60,120))
    def weapon(r):
        w = Part(28, 170, (14, 100)); w.shade(w.rect(12,34,5,126), WOOD, 2, 'bark'); w.shade(w.poly((14,2),(24,28),(18,41),(10,41),(4,28)), STEEL, 8, 'metal'); w.flat(w.line((14,6),(14,40)), STEEL[5]); w.flat(w.line((15,8),(15,40)), STEEL[1])
        w.trim(w.rect(8,39,13,5), G); w.trim(w.rect(10,46,9,3), G); w.shade(w.poly((9,49),(20,49),(23,64),(17,58),(14,67),(10,58),(5,63)), RED, 4, 'fur')
        w.shade(w.rect(11,90,7,20), LEATHER, 3); [w.flat(w.line((11,y),(17,y+2)), G[3]) for y in range(91,109,4)]; w.shade(w.poly((10,158),(19,158),(14,168)), STEEL, 3, 'metal')
        if r: w.glow(w.line((14,8),(12,18),(16,26),(13,37)), *CR); w.flat(w.line((14,2),(24,28)), hexc('ffb04a')); w.flat(w.line((14,2),(4,28)), hexc('ffb04a'))
        return w.edged()
    o['weapon'] = weapon(0); o['weapon_r'] = weapon(1)
    return o

# ================================================================ 2. Polyphemus
def cyclops():
    o = {}; SK = ramp('1e2a2c 384a3c 5a7050 86986a b2bc88 dcdcae'); FUR = ramp('1c1018 38211e 5a3828 805638 a67c4e ccaa74'); ROPE = ramp('3a2620 5e4430 866642 ae8c5a d0b47e f0dca8'); CR = ((255,190,150), (220,40,40))
    def moss(p, *spots):
        for x, y in spots: p.shade(p.ell(x,y,4,2)|p.ell(x+3,y+2,3,2), ramp('1c3020 2c4a28 44703a 649450 8ab868 b0d888'), 2, 'fur', ink=False)
    t = Part(36, 38, (18, 8), 1.14); t.shade(t.limb((18,10,15),(17,25,12)), SK, 10, 'skin'); t.shade(t.poly((2,2),(34,2),(33,16),(27,12),(22,20),(16,13),(9,19),(3,13)), FUR, 5, 'fur'); pair(o, 'thigh', t.edged())
    s = Part(44, 34, (24, 5), 1.14); s.shade(s.limb((24,6,12),(23,20,11)), SK, 9, 'skin'); s.shade(s.poly((3,31),(5,24),(14,18),(33,18),(37,31)), SK, 6, 'skin'); s.shade(s.ell(22,7,7,5), SK, 4, 'skin', ink=False, bias=.08)
    for i in range(4): s.shade(s.rect(4+i*6,27,4,4), BONE, 2)
    s.shade(s.line((13,17),(34,18), w=4), ROPE, 2, 'bark'); pair(o, 'shin', s.edged())
    def torso(r):
        t = Part(114, 98, (57, 92))
        t.shade(t.poly((9,24),(26,6),(58,1),(90,7),(106,26),(103,54),(94,82),(21,82),(10,56)), SK, 17, 'skin')
        t.shade(t.ell(32,32,20,13), SK, 11, 'skin', ink=False, bias=.05); t.shade(t.ell(76,32,21,13), SK, 11, 'skin', ink=False)
        t.shade(t.ell(50,62,34,24), SK, 19, 'skin', ink=False, bias=.05); t.flat(t.line((16,40),(28,46),(42,46),(52,41)), SK[1]); t.flat(t.line((56,41),(66,46),(84,45),(96,38)), SK[1])
        t.flat(t.ell(47,66,2,3), SK[0]); t.flat(t.rect(28,36,3,3), hexc('8c5a50')); t.flat(t.rect(80,36,3,3), hexc('8c5a50'))
        for x, y in ((18,30),(94,48),(84,60),(24,60),(70,70),(63,22)): t.shade(t.ell(x,y,2,2), SK, 2, bias=.1)
        for a in (((70,50),(88,62)),((74,47),(92,58)),((67,54),(82,66))): t.flat(t.line(*a, w=2), hexc('5c2a30')); t.flat(t.line(*[(x,y-1) for x, y in a]), hexc('b06a60'))
        moss(t, (14,22),(98,30),(90,74))
        t.shade(t.poly((14,74),(100,74),(98,90),(90,97),(80,89),(70,97),(58,90),(46,97),(34,89),(24,96),(15,90)), FUR, 7, 'fur'); t.shade(t.line((14,75),(100,75), w=6), ROPE, 3, 'bark'); [t.flat(t.line((x,72),(x+3,78)), ROPE[0]) for x in range(16,100,6)]
        # necklace of bones and skulls
        t.shade(t.line((22,14),(36,28),(56,33),(76,28),(92,13), w=2), ROPE, 2)
        for x, y in ((30,24),(43,31),(68,31),(82,23)): t.shade(t.poly((x-2,y),(x+2,y),(x,y+9)), BONE, 2)
        for x, y, q in ((56,38,7),(38,82,6)): t.shade(t.ell(x,y,q,q)|t.rect(x-4,y+q-3,8,6), BONE, 5); t.flat(t.rect(x-4,y-1,3,4), INK); t.flat(t.rect(x+1,y-1,3,4), INK); [t.flat(t.rect(x-3+i*2,y+q,1,3), INK) for i in range(4)]
        if r:
            for p in (((16,34),(26,40),(24,52),(34,60),(30,70)),((26,40),(38,42)),((96,34),(88,42),(92,54),(82,62)),((56,48),(60,58),(54,66))): t.glow(t.line(*p), *CR)
        return t.edged((70,120,130))
    o['torso'] = torso(0); o['torso_r'] = torso(1)
    def head(r):
        h = Part(76, 76, (42, 64), 0.86); h.shade(h.poly((55,34),(73,24),(70,40),(58,50)), SK, 5, 'skin'); h.shade(h.poly((59,37),(68,30),(66,39),(60,44)), ramp('3a1e28 5c3034 7e4a42 9e6a56 bc8c70 d8b090'), 3, ink=False); h.trim(h.ring(67,44,2,4), GOLD)
        h.shade(h.poly((11,32),(15,17),(30,9),(48,11),(60,22),(62,44),(57,60),(44,71),(22,70),(9,59),(7,45)), SK, 13, 'skin')
        h.shade(h.poly((28,12),(26,4),(31,0),(38,2),(41,12)), BONE, 5); [h.flat(h.line((27,y),(39,y)), BONE[1], True) for y in (6,9)]
        h.flat(h.ell(27,34,16,12), INK); h.flat(h.ell(27,34,14,10), hexc('f0e6cc')); h.flat(h.ell(30,38,10,5) & h.ell(27,34,14,10), hexc('d4c2a4'))
        for p in (((40,30),(35,32)),((39,38),(34,37)),((15,30),(18,32))): h.flat(h.line(*p), hexc('c04a3a'))
        I = ramp('5a1e10 a8481a e0842a ffc85a') if not r else ramp('6a0a10 c01c1c ff4a2a ffc08a'); h.flat(h.ell(23,34,8,8), I[0]); h.flat(h.ell(23,34,7,7), I[1]); h.flat(h.ell(22,33,5,5), I[2]); h.flat(h.ring(22,33,4,5), I[3]); h.flat(h.ell(22,34,2 if r else 3,4), INK); h.flat(h.rect(18,29,3,3), (255,255,255))
        h.shade(h.poly((7,28),(18,17) if not r else (18,21),(40,19),(47,27),(44,30),(28,23) if not r else (28,28),(12,33)), SK, 4, 'skin', bias=.04)
        h.shade(h.ell(15,50,8,5), SK, 5, 'skin', bias=.04); h.flat(h.rect(11,52,3,2), SK[0]); h.flat(h.rect(17,53,3,1), SK[0])
        h.flat(h.poly((10,58),(28,56),(46,57),(42,66 if not r else 69),(18,66 if not r else 70)), hexc('24090f')); h.flat(h.poly((20,64),(38,63),(36,67),(22,67)), hexc('9a3a40'))
        for x, y, d in ((12,58,5),(19,57,4),(26,57,3),(34,57,4),(41,58,5)): h.shade(h.poly((x,y),(x+4,y),(x+2,y+d)), BONE, 2)
        for x in (16,38): h.shade(h.poly((x,67),(x+2,57),(x+5,67)), BONE, 2)
        for x, y in ((50,28),(54,34),(50,52),(46,62)): h.shade(h.ell(x,y,2,2), SK, 2, bias=.08)
        moss(h, (46,14)); 
        if r: [h.glow(h.line(*p), *CR) for p in (((44,20),(50,26),(48,34),(54,42)),((50,26),(57,26)),((36,46),(44,48),(48,56)))]
        return h.edged((70,120,130))
    o['head'] = head(0); o['head_r'] = head(1)
    a = Part(46, 52, (24, 14)); a.shade(a.limb((24,17,16),(23,40,11)), SK, 12, 'skin'); a.shade(a.ell(20,16,10,9), SK, 7, 'skin', ink=False, bias=.05); moss(a, (24,5),(34,11)); a.shade(a.line((12,34),(35,35), w=4), ROPE, 2, 'bark'); pair(o, 'arm', a.edged())
    f = Part(42, 50, (22, 9)); f.shade(f.limb((22,10,12),(20,32,11)), SK, 9, 'skin'); f.shade(f.poly((9,18),(33,20),(32,30),(9,28)), STEEL, 4, 'metal', bias=-.12); [f.rivet(x, 24, STEEL) for x in (13,20,27)]
    for i, y in enumerate((31,36,41)): f.shade(f.ell(33+(i%2)*2,y,3,3) & ~f.ell(33+(i%2)*2,y,1,1), STEEL, 2, bias=-.08)
    f.shade(f.ell(20,38,12,10), SK, 7, 'skin'); [f.flat(f.line((9+i*4,38),(10+i*4,45)), SK[1]) for i in range(4)]; [f.flat(f.rect(9+i*4,45,2,2), BONE[3]) for i in range(4)]; pair(o, 'fore', f.edged())
    def weapon(r):
        w = Part(56, 130, (28, 106)); w.shade(w.poly((23,126),(34,126),(37,80),(49,30),(43,7),(28,1),(12,5),(6,26),(18,80)), WOOD, 12, 'bark')
        for x, y in ((18,24),(38,40),(27,62)): w.flat(w.ring(x,y,2,3), WOOD[0]); w.flat(w.rect(x,y,1,1), WOOD[1])
        for y in (14,46): w.shade(w.line((8,y),(27,y+5),(47,y), w=5), STEEL, 3, 'metal', bias=-.1); [w.rivet(x, y+3, STEEL) for x in (16,28,39)]
        for x0, y0, x1, y1 in ((8,24,0,20),(47,24,55,19),(14,60,6,57),(43,58,51,54),(20,4,16,0),(38,5,43,0)): w.shade(w.poly((x0,y0-3),(x0,y0+4),(x1,y1)), STEEL, 2, 'metal')
        w.shade(w.poly((30,34),(35,30),(50,48),(46,51)), STEEL, 2, 'metal'); w.trim(w.line((28,38),(38,29), w=3), GOLD)   # a sailor's sword, still stuck in it
        w.shade(w.rect(21,92,14,24), ROPE, 3, 'bark'); [w.flat(w.line((21,y),(34,y+3)), ROPE[0]) for y in range(93,115,4)]
        if r: [w.glow(w.line(*p), (255,220,150), (230,70,30)) for p in (((20,20),(26,32),(20,42)),((36,18),(32,28),(38,38)),((26,54),(30,68),(26,80)))]
        return w.edged()
    o['weapon'] = weapon(0); o['weapon_r'] = weapon(1)
    return o

# ================================================================ 3. Anubis
def anubis():
    o = {}; SK = ramp('0c0c1a 191b30 2a2e4c 434a70 687498 9caac4'); LIN = ramp('5a4a50 8c7a70 bcab92 e0d4b4 f6eed4 ffffff'); BL = ramp('0c1e3e 143c66 1e6690 2f9ab4 6ad2d8 c4fff4'); G = GOLD; CR = ((230,255,250), (40,220,210))
    c = Part(64, 94, (24, 6)); c.shade(c.poly((10,2),(38,2),(48,34),(61,88),(49,80),(40,90),(28,79),(15,86),(8,40)), BL, 8, 'cloth'); c.shade(c.line((15,83),(28,76),(40,87),(49,77),(60,85), w=3), G, 2, 'metal', ink=False); [c.flat(c.rect(int(20+i*7),62,3,5), G[3]) for i in range(5)]; cloth(o, c, amp=7)
    t = Part(26, 42, (13, 7), 1.14); t.shade(t.limb((13,8,9),(12,30,6)), SK, 7, 'skin'); t.shade(t.poly((3,2),(23,2),(25,22),(14,26),(2,21)), LIN, 5, 'cloth'); pair(o, 'thigh', t.edged())
    s = Part(34, 42, (19, 6), 1.14); s.shade(s.limb((18,6,7),(20,22,4),(18,33,4)), SK, 5, 'skin'); s.trim(s.rect(13,20,12,3), G); s.trim(s.rect(13,28,11,4), G); s.flat(s.rect(16,29,3,2), BL[4]); s.shade(s.poly((3,39),(8,33),(24,32),(26,39)), G, 3, 'metal'); s.engrave(G, (9,36),(20,36)); pair(o, 'shin', s.edged())
    def torso(r):
        t = Part(70, 90, (34, 82)); t.shade(t.poly((8,14),(22,6),(47,6),(61,15),(55,38),(47,54),(22,54),(14,38)), SK, 10, 'skin')
        t.shade(t.ell(24,26,11,7), SK, 6, 'skin', ink=False, bias=.08); t.shade(t.ell(45,26,11,7), SK, 6, 'skin', ink=False, bias=.05)
        for y in (36,42,48):
            for x in (26,35): t.shade(t.rect(x,y,8,5), SK, 3, ink=False, bias=.08)
        t.shade(t.poly((17,54),(52,54),(64,82),(50,87),(34,80),(17,87),(5,80)), LIN, 9, 'cloth')
        t.shade(t.poly((27,54),(41,54),(42,87),(34,89),(26,87)), BL, 4, 'cloth'); [t.trim(t.rect(27,y,14,2), G) for y in (60,68,76,83)]; [t.flat(t.rect(33,y,2,4), CR[1]) for y in (63,71,79)]
        t.trim(t.rect(14,50,41,7), G); [t.flat(t.rect(x,52,3,3), BL[3 if i % 2 else 4]) for i, x in enumerate(range(17,52,5))]
        t.shade(t.poly((34,46),(40,50),(38,58),(34,61),(30,58),(28,50)), G, 4, 'metal'); t.flat(t.rect(33,51,3,4), hexc('d83a3a'))
        # broad collar: concentric bead rows
        for k, r2 in ((0,G),(5,BL),(9,RED),(13,G),(16,BL)): t.shade(t.poly((7+k,9+k*.2),(22,1+k*.3),(47,1+k*.3),(62-k,9+k*.2),(54-k,20-k*.35),(34,30-k),(15+k,20-k*.35)), r2, 2 if k else 5, 'metal')
        for x in range(12,60,4): t.flat(t.rect(x,int(24-abs(x-34)*.33),1,2), G[5], True)
        t.shade(t.ell(34,31,3,3) & ~t.ell(34,31,1,1) | t.rect(33,34,3,9) | t.rect(29,36,11,2), G, 2, 'metal')
        if r:
            for p in (((14,24),(18,30),(17,36)),((55,24),(51,30),(52,36)),((22,40),(22,48)),((47,40),(47,48)),((18,30),(24,32)),((51,30),(45,32))): t.glow(t.line(*p), *CR)
        return t.edged((90,110,190))
    o['torso'] = torso(0); o['torso_r'] = torso(1)
    def head(r):
        h = Part(78, 88, (50, 78), 0.88); h.shade(h.poly((44,34),(46,8),(54,2),(60,18),(58,42)), SK, 5, 'skin', bias=-.1); h.flat(h.poly((49,32),(50,12),(53,10),(55,32)), hexc('6a2c48'))
        h.shade(h.poly((42,34),(66,36),(74,74),(66,85),(50,83),(44,60)), G, 8, 'metal'); [h.shade(h.line((44,42+i*6),(72,45+i*6), w=3), BL, 2, 'metal', ink=False) for i in range(7)]
        h.shade(h.poly((3,55),(8,47),(24,43),(33,34),(45,30),(57,35),(60,51),(53,63),(36,66),(24,62),(7,62)), SK, 9, 'skin'); h.shade(h.poly((8,48),(24,44),(30,48),(20,53),(8,53)), SK, 4, 'skin', ink=False, bias=.14)
        h.shade(h.poly((31,36),(28,8),(36,1),(45,16),(48,36)), SK, 6, 'skin'); h.flat(h.poly((35,33),(33,12),(37,8),(41,30)), hexc('8a3a56')); h.flat(h.line((34,12),(36,30)), hexc('c06a7c')); h.trim(h.rect(28,16,16,3), G); h.trim(h.ring(28,22,1,3), G)
        h.flat(h.rect(2,50,6,5), INK); h.flat(h.rect(3,50,2,1), SK[4]); h.flat(h.line((8,59),(28,57),(33,54)), hexc('4a1626'))
        for x in (12,17,23): h.shade(h.poly((x,59),(x+3,59),(x+1,63)), BONE, 2)
        h.flat(h.line((26,44),(41,45),(50,51), w=3), G[3]); h.flat(h.line((38,49),(43,57)), G[3]); h.flat(h.rect(30,43,8,5), INK); h.flat(h.rect(31,44,6,3), CR[1] if not r else hexc('ffe27a')); h.flat(h.rect(32,44,2,2), (255,255,255))
        h.trim(h.line((33,34),(45,29),(58,34), w=4), G); h.shade(h.poly((37,31),(35,22),(39,18),(42,24),(41,31)), G, 3, 'metal'); h.flat(h.rect(37,22,2,2), hexc('d83a3a'))
        if r: h.glow(h.line((52,56),(47,60),(38,62)), *CR); h.flat(h.line((36,43),(48,38),(56,40)), CR[1]); h.glow(h.line((38,20),(39,30)), *CR); h.glow(h.line((10,51),(22,49)), *CR)
        return h.edged((90,110,190))
    o['head'] = head(0); o['head_r'] = head(1)
    a = Part(32, 44, (16, 10)); a.shade(a.limb((16,12,9),(15,34,5)), SK, 7, 'skin'); a.shade(a.poly((5,4),(16,0),(27,5),(29,14),(16,11),(3,14)), G, 4, 'metal'); a.engrave(G, (8,8),(16,5),(24,9)); a.trim(a.rect(8,24,15,4), G); a.flat(a.rect(13,25,4,2), BL[4]); pair(o, 'arm', a.edged())
    f = Part(26, 42, (14, 6)); f.shade(f.limb((14,6,6),(12,29,4)), SK, 5, 'skin'); f.shade(f.poly((6,14),(20,15),(18,28),(6,27)), G, 4, 'metal'); [f.flat(f.rect(8,y,9,1), BL[3]) for y in (18,21,24)]; f.shade(f.ell(12,33,5,5), SK, 4, 'skin', bias=.06); [f.shade(f.poly((8+i*3,36),(10+i*3,36),(8+i*3,40)), BONE, 1) for i in range(3)]; pair(o, 'fore', f.edged())
    def weapon(r):
        w = Part(56, 116, (36, 94)); w.shade(w.rect(34,60,6,52), WOOD, 2, 'bark'); w.shade(w.poly((33,64),(41,64),(44,46),(37,28),(23,12),(6,2),(1,12),(13,22),(23,36),(29,52)), G, 8, 'metal')
        w.shade(w.poly((3,11),(14,21),(24,36),(30,52),(33,51),(27,34),(17,18),(6,8)), STEEL, 3, 'metal', ink=False, bias=.1); [w.flat(w.line(*p), BL[1] if not r else CR[0]) for p in (((22,18),(25,16)),((27,24),(31,21)),((32,31),(36,28)),((35,39),(40,37)),((37,47),(42,46)))]
        w.trim(w.rect(30,60,14,5), G); w.trim(w.rect(32,67,10,3), BL); [w.flat(w.line((34,y),(39,y+2)), G[4]) for y in range(74,104,5)]; w.shade(w.ell(37,110,5,4), G, 3, 'metal'); w.flat(w.rect(36,109,2,2), hexc('d83a3a'))
        if r: w.glow(w.line((4,12),(14,22),(24,37),(30,53)), *CR)
        return w.edged()
    o['weapon'] = weapon(0); o['weapon_r'] = weapon(1)
    return o

# ================================================================ 4. Thor
def thor():
    o = {}; SK = ramp('4a2430 7c4238 ae6e4e d69c70 f2c698 ffe8c8'); NV = ramp('0c1024 1a2140 2c3a62 465a88 6c86b0 a4c0d8'); FUR = ramp('2a2028 4a3c42 706058 988874 c4b698 ece2c8'); HR = ramp('3e1018 6c2016 a03c16 d2661e f49a3c ffd078'); G = GOLD; CR = ((255,255,255), (90,200,255)); CP = ramp('240c20 48142a 742030 a4343a cc5444 ec8a60')
    c = Part(84, 108, (30, 8)); c.shade(c.poly((10,4),(50,2),(64,32),(72,66),(82,102),(68,96),(59,106),(46,95),(33,104),(18,93),(8,46)), CP, 10, 'cloth')
    for i in range(6): c.shade(c.poly((16+i*11,90),(27+i*11,90),(22+i*11,102)), FUR, 3, 'fur', ink=False)
    cloth(o, c, amp=6)
    t = Part(32, 38, (16, 8), 1.14); t.shade(t.limb((16,9,12),(15,27,10)), NV, 9, 'cloth'); t.shade(t.poly((3,2),(29,2),(30,18),(16,22),(2,18)), LEATHER, 5); [t.rivet(x, 14) for x in (8,16,24)]; pair(o, 'thigh', t.edged())
    s = Part(40, 36, (22, 5), 1.14); s.shade(s.poly((11,3),(33,3),(32,25),(13,25)), FUR, 7, 'fur'); [s.shade(s.line((11,y),(32,y+3), w=3), LEATHER, 2) for y in (9,17)]; s.shade(s.poly((3,32),(8,24),(32,23),(33,32)), LEATHER, 5); s.trim(s.poly((3,32),(5,27),(11,26),(11,32)), STEEL); s.shade(s.ell(21,6,8,6), STEEL, 5, 'metal'); s.rivet(21, 6); pair(o, 'shin', s.edged())
    def torso(r):
        t = Part(94, 86, (46, 80)); t.shade(t.poly((15,50),(77,50),(82,82),(64,78),(47,85),(29,78),(10,82)), NV, 8, 'cloth'); [t.shade(t.poly((x,56),(x+13,56),(x+14,76),(x+6,80),(x-1,76)), LEATHER, 4) for x in (14,66)]
        t.shade(t.poly((9,16),(28,4),(64,4),(84,16),(79,40),(72,60),(20,60),(13,40)), STEEL, 13, 'scale', bias=-.12)
        t.shade(t.poly((24,16),(32,16),(62,58),(54,58)), LEATHER, 3); t.shade(t.poly((62,16),(70,16),(38,58),(30,58)), LEATHER, 3); [t.rivet(x, y) for x, y in ((34,26),(40,34),(53,50),(60,26),(54,34),(40,50))]
        for x, y in ((29,24),(65,24)): t.shade(t.ell(x,y,9,9), G, 6, 'metal'); t.engrave(G, (x-5,y),(x,y-5),(x+5,y),(x,y+5),(x-5,y)); t.shade(t.ell(x,y,2,2), STEEL if not r else NV, 2, bias=.2)
        t.shade(t.ell(47,41,8,8), G, 6, 'metal'); t.flat(t.line((47,36),(44,41),(50,41),(47,46)), CR[1] if r else G[0])
        t.shade(t.rect(16,55,62,8), LEATHER, 4); [t.rivet(x, 59) for x in (22,30,64,72)]; t.shade(t.poly((37,51),(57,51),(59,59),(55,68),(39,68),(35,59)), G, 5, 'metal'); t.engrave(G, (41,55),(53,64)); t.engrave(G, (53,55),(41,64))
        t.shade(t.poly((3,17),(12,4),(32,0),(63,0),(83,5),(91,18),(83,26),(74,19),(66,27),(57,18),(47,24),(38,18),(28,27),(20,19),(11,26)), FUR, 7, 'fur')
        if r: [t.glow(t.line(*p), *CR) for p in (((18,34),(24,38),(21,44),(27,50)),((76,34),(70,38),(73,44),(67,50)),((47,28),(44,32),(50,36)))]
        return t.edged((90,130,210))
    o['torso'] = torso(0); o['torso_r'] = torso(1)
    def head(r):
        h = Part(86, 92, (42, 64), 0.82); h.shade(h.poly((44,30),(66,32),(72,56),(66,72),(58,64),(52,72),(46,56)), HR, 7, 'fur')
        h.shade(h.poly((16,34),(54,34),(56,52),(47,64),(21,64),(14,50)), SK, 9, 'skin')
        h.shade(h.poly((11,50),(22,54),(38,52),(55,46),(57,62),(48,74),(42,80),(35,89),(27,82),(17,72),(9,60)), HR, 9, 'fur')
        for x, y in ((21,70),(36,73)): h.shade(h.poly((x,y),(x+8,y),(x+7,y+15),(x+4,y+18),(x+1,y+15)), HR, 4, 'fur'); h.trim(h.rect(x,y+8,9,3), G); [h.flat(h.line((x+1,q),(x+7,q+2)), HR[1]) for q in (y+3,y+13)]
        h.shade(h.poly((15,51),(24,48),(34,48),(42,53),(33,55),(24,53),(16,57)), HR, 4, 'fur', bias=.08); h.flat(h.rect(21,56,11,2) if not r else h.rect(19,56,15,5), hexc('30080e')); 
        if r: h.flat(h.rect(20,56,13,1), BONE[4])
        h.shade(h.poly((16,41),(21,41),(24,50),(14,51)), SK, 4, 'skin', bias=.05)
        for x, w in ((13,8),(31,11)): details.eye(h, x, 42, w, SK, CR[1] if r else hexc('4aa8e0'), bool(r))
        h.shade(h.poly((12,37),(20,37),(21,40),(13,40)), HR, 2); h.shade(h.poly((31,39),(42,36),(43,39),(32,41)), HR, 2); h.flat(h.line((38,40),(42,50)), hexc('8a3a3a'))
        h.shade(h.poly((12,34),(15,18),(29,9),(46,11),(56,23),(58,37),(35,35)), STEEL, 10, 'metal'); h.engrave(STEEL, (18,28),(28,16),(44,16)); h.engrave(STEEL, (40,30),(50,24)); h.trim(h.rect(11,32,48,5), G); [h.rivet(x, 34) for x in range(16,57,8)]; h.shade(h.poly((23,36),(26,9),(31,9),(30,44),(25,45)), G, 3, 'metal')
        for i, (x1, y1) in enumerate(((84,3),(83,12),(78,20),(72,27))): h.shade(h.poly((45,30-i),(49,18+i*3),(62+(3-i),8+i*5),(x1,y1),(66,18+i*5),(54,31)), BONE, 4, 'metal', bias=.03)
        h.shade(h.ell(49,29,5,5), G, 4, 'metal')
        if r: h.flat(h.line((40,42),(48,38),(52,40)), CR[1]); h.glow(h.line((26,14),(29,20),(26,26),(29,32)), *CR)
        return h.edged((90,130,210))
    o['head'] = head(0); o['head_r'] = head(1)
    a = Part(44, 46, (22, 12)); a.shade(a.limb((22,15,12),(21,36,9)), SK, 10, 'skin'); a.flat(a.line((16,28),(22,24),(28,28),(22,32),(16,28)), hexc('3a5a8a')); a.shade(a.poly((4,16),(8,4),(22,0),(36,4),(41,17),(34,23),(28,17),(21,24),(14,17),(8,22)), FUR, 7, 'fur'); pair(o, 'arm', a.edged())
    f = Part(34, 42, (18, 7)); f.shade(f.limb((18,8,9),(16,28,8)), SK, 8, 'skin'); f.shade(f.poly((7,10),(28,12),(26,28),(7,26)), LEATHER, 5); f.trim(f.line((7,12),(28,14), w=3), G); f.trim(f.line((7,25),(26,27), w=3), G); f.engrave(G, (12,16),(16,22),(20,16),(23,22)); f.shade(f.ell(16,32,8,7), SK, 5, 'skin'); [f.flat(f.line((9,30+i*2),(14,30+i*2)), SK[1]) for i in range(3)]; pair(o, 'fore', f.edged())
    def weapon(r):
        w = Part(64, 80, (32, 66)); w.shade(w.rect(29,28,7,46), LEATHER, 3); [w.flat(w.line((29,y),(35,y+3)), G[3]) for y in range(34,70,5)]; w.trim(w.rect(27,72,11,5), G); w.trim(w.rect(26,30,13,5), G)
        w.shade(w.poly((7,3),(57,3),(62,9),(62,26),(57,32),(7,32),(2,26),(2,9)), STEEL, 10, 'metal'); [w.shade(w.rect(x,3,5,30), G, 2, 'metal') for x in (12,47)]; [w.rivet(x, y) for x in (14,49) for y in (8,17,26)]
        w.engrave(STEEL, (20,17),(26,9),(32,17),(38,9),(44,17),(38,25),(32,17),(26,25),(20,17)); w.engrave(STEEL, (5,10),(5,24)); w.engrave(STEEL, (58,10),(58,24))
        if r: w.glow(w.line((22,17),(27,10),(32,17),(37,10),(42,17),(37,24),(32,17),(27,24),(22,17)), *CR); w.glow(w.line((5,10),(8,17),(4,25)), *CR); w.glow(w.line((58,10),(55,17),(59,25)), *CR)
        return w.edged((90,130,210))
    o['weapon'] = weapon(0); o['weapon_r'] = weapon(1)
    return o

# ================================================================ 5. Poseidon
def poseidon():
    o = {}; SK = ramp('102838 1c4a5a 2f7078 52a096 8ccab0 d0f2d8'); SEA = ramp('08183a 0e305e 18588c 2a8cb4 66c8da d4fbff'); BD = ramp('3e5a78 6a8aa0 9cbcc4 cce2e2 eef8f4 ffffff'); CO = ramp('4a1430 80243e b8404a e2705c f8a880 ffe0c0'); G = GOLD; CR = ((235,255,255), (60,230,240))
    c = Part(98, 118, (36, 8)); c.shade(c.poly((12,4),(54,2),(70,32),(80,66),(96,98),(82,96),(84,113),(64,103),(53,115),(38,103),(23,112),(10,62)), SEA, 11, 'cloth'); c.shade(c.line((22,109),(38,100),(53,112),(64,100),(82,110),(81,95),(94,97), w=3), BD, 2, 'water', ink=False); cloth(o, c, amp=7)
    base = Part(116, 70, (58, 6)); W = base.poly((28,2),(88,2),(84,22),(91,42),(108,58),(113,67),(3,67),(9,57),(26,42),(34,22))
    for i in range(6):
        l = base.copy(); l.Y = base.Y + i*3.56; l.X = base.X + i*2.7; l.shade(W, SEA, 14, 'water', bias=.02); l.Y, l.X = base.Y, base.X
        for k, (y, x0, x1) in enumerate(((13,36,82),(26,34,86),(39,28,92),(52,18,100))): q = (i*6 + k*13) % 36; l.flat(l.line((x0+q-8,y+2),(x0+q+8,y+5),(x0+q+24,y+3), w=2) & W, SEA[5]); l.flat(l.line((x0+q-4,y+6),(x0+q+18,y+7)) & W, SEA[0])
        for k in range(14): x = 6+k*8+(i*2) % 8; l.shade(l.ell(x,65-(k+i) % 3,5,3) & l.rect(1,1,114,67), BD, 2)
        o[f'legs{i}'] = l.edged()
    def torso(r):
        t = Part(96, 82, (47, 76)); t.shade(t.poly((8,16),(28,5),(66,5),(86,16),(81,38),(72,66),(22,66),(13,38)), SK, 13, 'skin')
        t.shade(t.ell(32,26,17,10), SK, 9, 'skin', ink=False, bias=.04); t.shade(t.ell(62,26,17,10), SK, 9, 'skin', ink=False); t.flat(t.line((18,33),(30,38),(44,34)), SK[1]); t.flat(t.line((50,34),(64,38),(78,31)), SK[1])
        for y in (41,48,55):
            for x in (33,47): t.shade(t.rect(x,y,13,6), SK, 4, 'skin', ink=False, bias=.02)
        t.shade(t.poly((13,38),(22,36),(28,52),(26,66),(22,66)), SK, 5, 'scale', ink=False, bias=.05); t.shade(t.poly((81,38),(73,36),(68,52),(68,66),(72,66)), SK, 5, 'scale', ink=False, bias=-.1)
        t.shade(t.poly((64,3),(82,9),(44,72),(22,70)), SEA, 7, 'cloth'); t.trim(t.line((64,4),(23,69), w=2), G)
        t.shade(t.line((22,10),(32,20),(47,25),(62,20),(74,9), w=2), BD, 2); [t.shade(t.ell(x,y,2.4,2.4), BD, 2, bias=.1) for x, y in ((26,15),(33,21),(40,24),(54,24),(61,21),(68,15))]; t.shade(t.poly((47,24),(53,31),(47,38),(41,31)), CO, 4, 'metal')
        t.shade(t.poly((16,61),(77,61),(75,73),(64,80),(55,73),(43,81),(32,73),(22,79)), G, 6, 'metal'); [t.engrave(G, (x,65),(x+4,70),(x+8,65)) for x in (22,34,54,64)]; t.shade(t.ell(46,68,8,8), SEA, 6, 'metal'); t.trim(t.ring(46,68,7,9), G); t.shade(t.poly((46,62),(49,67),(46,74),(43,67)), BD, 2)
        for x, y in ((14,14),(80,14)): t.shade(t.line((x,y),(x-4,y-10), w=2)|t.line((x,y-3),(x+5,y-11), w=2), CO, 2)
        if r: [t.glow(t.line(*p), *CR) for p in (((20,24),(25,30),(22,38),(28,44),(26,52)),((25,30),(32,32)),((76,26),(70,32),(74,40)),((40,40),(44,46),(40,53)),((56,42),(53,50)))]
        return t.edged((90,200,220))
    o['torso'] = torso(0); o['torso_r'] = torso(1)
    def head(r):
        h = Part(92, 112, (44, 74), 0.82); h.shade(h.poly((46,30),(70,34),(80,58),(86,88),(74,80),(70,98),(58,82),(52,90),(46,58)), BD, 8, 'fur')
        h.shade(h.poly((57,42),(74,34),(70,46),(76,52),(66,55),(60,58)), SK, 3, 'metal'); h.shade(h.poly((16,38),(56,38),(60,56),(50,68),(22,68),(14,54)), SK, 9, 'skin')
        h.shade(h.poly((10,54),(24,58),(42,57),(60,52),(63,70),(56,82),(59,96),(47,92),(39,109),(29,95),(17,100),(17,84),(7,76),(11,66)), BD, 10, 'fur'); [h.flat(h.line(*p), BD[1], True) for p in (((20,64),(23,78),(20,92)),((32,66),(34,84),(38,100)),((46,64),(48,78),(46,88)),((56,62),(56,74)))]
        for x, y in ((15,78),(29,92),(52,86)): h.flat(h.ring(x,y,2,3), BD[1], True)
        h.shade(h.poly((16,56),(27,52),(38,52),(48,57),(37,60),(27,58),(16,62)), BD, 4, 'fur', bias=.08); h.flat(h.rect(22,61,14,2) if not r else h.rect(21,60,16,6), hexc('081826'))
        h.shade(h.poly((16,45),(21,45),(24,55),(12,55)), SK, 4, 'skin', bias=.05)
        h.shade(h.poly((11,39),(21,42),(21,45),(12,43)), BD, 2); h.shade(h.poly((26,43),(40,38),(42,41),(28,45)), BD, 2)
        for x, w in ((12,7),(28,12)): details.eye(h, x, 49, w, SK, CR[1] if r else hexc('e8b83c'), bool(r))
        h.shade(h.poly((11,40),(6,12),(18,24),(24,3),(34,21),(44,1),(50,22),(64,9),(61,42),(36,36)), G, 8, 'metal'); h.trim(h.poly((11,41),(12,35),(36,31),(61,37),(61,43),(36,37)), G)
        for x, y in ((24,8),(44,6),(7,15),(63,12)): h.shade(h.ell(x,y,2.5,2.5), BD, 2, bias=.1)
        h.shade(h.ell(35,27,5,6), SEA, 5, 'metal'); h.flat(h.rect(32,24,2,2), (255,255,255)); [h.shade(h.ell(x,31,2,2), CO, 2, bias=.1) for x in (20,50)]
        for p in (((54,30),(60,20),(58,12)),((60,20),(67,18))): h.shade(h.line(*p, w=3), CO, 2)
        if r: h.glow(h.line((38,44),(48,40),(56,43)), *CR); h.glow(h.line((12,45),(4,42)), *CR); [h.glow(h.line(*p), *CR) for p in (((25,10),(27,20),(24,28)),((44,8),(42,18),(46,28)))]
        return h.edged((90,200,220))
    o['head'] = head(0); o['head_r'] = head(1)
    a = Part(46, 48, (23, 13)); a.shade(a.limb((23,16,12),(22,37,9)), SK, 10, 'skin'); a.trim(a.rect(12,31,20,4), G); a.shade(a.poly((3,19),(9,5),(24,0),(38,5),(44,20),(35,17),(29,24),(22,17),(15,24),(11,17)), CO, 8, 'metal'); [a.flat(a.line((23,3),p), CO[1], True) for p in ((8,16),(15,20),(23,16),(30,20),(39,17))]; pair(o, 'arm', a.edged())
    f = Part(38, 44, (20, 7)); f.shade(f.poly((26,10),(37,16),(32,20),(36,27),(28,27)), SK, 3, 'metal'); f.shade(f.limb((20,8,9),(17,30,8)), SK, 8, 'skin'); f.shade(f.poly((8,13),(30,15),(27,30),(8,28)), G, 5, 'metal'); f.engrave(G, (12,18),(16,23),(20,18),(24,23)); f.shade(f.ell(17,34,8,7), SK, 5, 'skin'); [f.flat(f.line((10,32+i*2),(15,32+i*2)), SK[1]) for i in range(3)]; pair(o, 'fore', f.edged())
    def weapon(r):
        w = Part(54, 176, (27, 104)); w.shade(w.rect(24,44,6,126), G, 3, 'metal'); w.shade(w.poly((27,1),(33,16),(31,48),(23,48),(21,16)), STEEL, 5, 'metal'); w.flat(w.line((27,4),(27,46)), STEEL[5])
        for m in (1,-1): X = lambda x: 27+m*(x-27); w.shade(w.poly((X(5),5),(X(12),20),(X(12),33),(X(22),42),(X(22),51),(X(9),44),(X(4),32)), STEEL, 4, 'metal'); w.shade(w.poly((X(5),20),(X(0),26),(X(5),29)), STEEL, 2, 'metal')
        w.trim(w.rect(18,46,19,6), G); w.shade(w.ell(27,56,7,7), SEA, 5, 'metal'); w.trim(w.ring(27,56,6,8), G); w.shade(w.line((24,66),(18,60),(16,54), w=2)|w.line((30,68),(37,62), w=2), CO, 2)
        w.shade(w.rect(22,94,10,20), SEA, 3, 'scale'); w.trim(w.rect(21,92,12,3), G); w.trim(w.rect(21,113,12,3), G); w.shade(w.poly((21,166),(33,166),(27,174)), G, 3, 'metal')
        if r: [w.glow(w.line(*p), *CR) for p in (((27,6),(27,44)),((8,12),(9,30),(18,42)),((46,12),(45,30),(36,42)))]; w.glow(w.ell(27,56,3,3), *CR)
        return w.edged((90,200,220))
    o['weapon'] = weapon(0); o['weapon_r'] = weapon(1)
    return o

ALL = {k: (lambda k=k, f=f: finish(k, f())) for k, f in dict(sp=spartan, cy=cyclops, an=anubis, th=thor, po=poseidon).items()}
