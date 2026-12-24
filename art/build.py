"""python3 art/build.py [sprites] -> src/art. With `sprites`, the arenas are left as they are."""
import json, os, sys
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import arenas, bosses, extras, hero
from pix import pack

def boss(k): return {f'{k}_{n}': p for n, p in bosses.ALL[k]().items()}
if __name__ == '__main__':
    P = dict(hero.parts())
    with ProcessPoolExecutor() as e:
        for d in e.map(boss, bosses.ALL): P.update(d)
    P.update(extras.parts()); extras.icon()
    im, fr = pack(P); im.save('src/art/parts.webp', lossless=True, method=6); json.dump(fr, open('src/art/frames.json', 'w'), separators=(',', ':'))
    print(im.size, len(fr), os.path.getsize('src/art/parts.webp'))
    if 'sprites' not in sys.argv: arenas.build()
