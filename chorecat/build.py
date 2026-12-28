"""Draws every sprite and writes sprites/*.png, sprites/manifest.json, preview.html,
plus options.html, the page for comparing looks.
Run:  python3 build.py      (needs numpy and pillow)"""
import base64, io, json
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from cats import *
from props import *
from looks import LOOKS, look_sheet

HERE = Path(__file__).parent
OUTDIR = HERE / 'sprites'
POSES = {a: frames(a) for a in ANIMS}


def strip(rows):
    w, h = rows[0][0].size
    im = Image.new('RGBA', (w * max(map(len, rows)), h * len(rows)))
    for j, r in enumerate(rows):
        for i, f in enumerate(r):
            im.paste(f, (i * w, j * h))
    return im


def png(im):
    b = io.BytesIO()
    im.save(b, 'PNG', optimize=True)
    return b.getvalue()


def uri(b):
    return 'data:image/png;base64,' + base64.b64encode(b).decode()


# Each job runs in a worker process and returns finished PNG bytes.
def make(job):
    kind, *a = job
    if kind == 'cats':
        return png(strip([[cat(*a, **p) for p in POSES[n]] for n in ANIMS]))
    if kind == 'looks':
        return png(look_sheet(*a))
    if kind == 'monsters':
        return png(strip([monster_frames(a[0])]))
    if kind == 'packs':
        return png(strip([pack_frames(a[0])]))
    if kind == 'items':
        return png(food(a[0]))
    if kind == 'rooms':
        return png(room(a[0]))
    if kind == 'classic':            # current look in the same layout as looks.py
        return png(strip([[cat(a[0], o, **p) for p in POSES[n][:5 if n != 'idle' else 4]]
                          for o, n in (('None', 'idle'), ('Ninja', 'slash'), ('Chef', 'cook'))]))
    if kind == 'outfits':
        return png(strip([[cat(a[0], o, **p) for o in OUTFITS[1:]] for p in (POSES['idle'][0], POSES['idle'][2])]))
    if kind == 'lineup':
        return png(strip([monster_frames(m)[:4] for m in MONSTERS]))


if __name__ == '__main__':
    jobs = [('cats', c, o) for c in COATS for o in OUTFITS] + [('looks', l, c) for l in LOOKS for c in COATS]
    jobs += [('monsters', m) for m in MONSTERS] + [('packs', p) for p in PACKS] + [('items', f) for f in FOODS]
    jobs += [('rooms', 'kitchen'), ('rooms', 'laundry'), ('lineup',)]
    jobs += [(k, c) for k in ('classic', 'outfits') for c in COATS]
    with ProcessPoolExecutor(6) as pool:
        done = dict(zip(jobs, pool.map(make, jobs, chunksize=4)))

    data, opts = {}, {}
    for (kind, *a), b in done.items():
        slug = '-'.join(a).lower().replace(' ', '-')
        if kind in ('classic', 'outfits'):
            opts[f'{kind}/{a[0]}'] = uri(b)
            continue
        if kind == 'lineup':
            opts['monsters'] = uri(b)
            continue
        if kind == 'looks':
            opts[f'{a[0]}/{a[1]}'] = uri(b)
        else:
            data[f'{kind}/{slug}'] = uri(b)
        p = OUTDIR / kind / f'{slug}.png'
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(b)

    manifest = dict(
        cat=dict(frame=[W, H], ground=G, rows=[dict(name=a, frames=len(POSES[a]), fps=ANIMS[a]) for a in ANIMS]),
        monster=dict(frame=[W, H], idle=[0, 1, 2, 3], flash=4, hurt=5, puff=[6, 7, 8]),
        pack=dict(frame=[W, H], closed=0, wiggle=1, tear=[2, 3, 4], open=5),
        item=dict(frame=[32, 32]), coats=list(COATS), outfits=OUTFITS,
        monsters=list(MONSTERS), packs=list(PACKS), items=FOODS)
    (OUTDIR / 'manifest.json').write_text(json.dumps(manifest, indent=1))
    meta = dict(coats=list(COATS), outfits=OUTFITS[1:], monsters=list(MONSTERS),
                looks={'classic': [W, G]} | {l: [n, g] for l, (n, g, _) in LOOKS.items()})
    for page, img, m in (('preview', data, manifest), ('options', opts, meta)):
        html = (HERE / f'{page}.template.html').read_text()
        out = HERE / f'{page}.html'
        out.write_text(html.replace('/*DATA*/', f'const IMG={json.dumps(img)};const M={json.dumps(m)};'))
        print(out.name, len(img), 'images', round(out.stat().st_size / 1024), 'KB')
