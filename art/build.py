"""python3 art/build.py -> src/art/{parts.png,frames.json}"""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__)); os.chdir(os.path.join(os.path.dirname(__file__), '..'))
import hero, bosses
from pix import pack
P = dict(hero.parts())
for k, f in bosses.ALL.items():
    for n, p in f().items(): P[f'{k}_{n}'] = p
try:
    import extras; P.update(extras.parts()); extras.backgrounds(); extras.icon()
except ImportError: pass
im, fr = pack(P); im.save('src/art/parts.png', optimize=True); json.dump(fr, open('src/art/frames.json', 'w'), separators=(',', ':'))
print(im.size, len(fr), os.path.getsize('src/art/parts.png'))
