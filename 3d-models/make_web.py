"""Packs the case files for the 3D view on the website: python make_web.py
Writes ../vendor/case-*.js from the .stl files here, without the surfaces hidden inside the watch. Run it again after make_models.py. Needs numpy."""
import base64
import pathlib
import numpy as np

HERE = pathlib.Path(__file__).parent
PARTS = ('case-body', 'bezel-ring', 'case-back')
CASES = {'cushion': 'cushion', 'cushionRound': 'cushion-round', 'round': 'round', 'square': 'square', 'tonneau': 'tonneau',
         'barrelWindow': 'barrel', 'roundSport': 'breakwater'}


def triangles(path):
    data = path.read_bytes()
    if data[:5] == b'solid' and b'facet' in data[:400]:
        spots = [line.split()[1:] for line in data.decode().splitlines() if line.strip().startswith('vertex')]
        return np.array(spots, float).reshape(-1, 3, 3)
    kind = np.dtype([('normal', '<f4', 3), ('spots', '<f4', (3, 3)), ('extra', '<u2')])
    return np.frombuffer(data[84:], kind)['spots'].astype(float)


def seen(spots, part, barrel):
    """Leaves out what the dial, crystal and case back cover."""
    middle = np.hypot(spots[:, :, 0], spots[:, :, 1]).max(1)
    low, high = spots[:, :, 2].min(1), spots[:, :, 2].max(1)
    if part == 'case-back':
        return spots[low < 0.99]
    if barrel:   # the crystal sits on a ledge in the case that you can see
        return spots[~((middle < 18.3) & (high < 6.4))]
    return spots[~((middle < 18.3) & (high < 6.8)) & ~((middle < 18.3) & (low > 8.1) & (high < 8.66))]


def packed(path):
    """Points in 1/500 mm, each kept once, and three point numbers per triangle."""
    points, faces = np.unique(np.rint(seen(triangles(path), path.stem, path.parent.name in ('barrel', 'breakwater')) * 500).astype('<i2').reshape(-1, 3), axis=0, return_inverse=True)
    faces = faces.reshape(-1, 3)
    faces = faces[(faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 0] != faces[:, 2])]
    text = [base64.b64encode(a.tobytes()).decode() for a in (points.astype('<i2'), faces.astype('<u2'))]
    return f'["{text[0]}","{text[1]}"]'


for name, folder in CASES.items():
    found = [(p, HERE / folder / f'{p}.stl') for p in PARTS]
    out = HERE.parent / 'vendor' / f'case-{folder}.js'
    out.write_text('// Made by 3d-models/make_web.py from the case files. Don\'t edit it by hand.\n'
                   + f"(window.CASE3D ||= {{}}).{name} = {{ " + ', '.join(f"'{p}': {packed(f)}" for p, f in found if f.exists()) + ' };\n')
    print(out.name, out.stat().st_size // 1024, 'KB')
