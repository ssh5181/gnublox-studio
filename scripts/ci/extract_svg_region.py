"""Extract vector shapes inside a crop rect (pt) into a standalone tight SVG."""
import sys
from svgelements import SVG, Shape, Path, Matrix
src, out, x0, y0, x1, y1 = sys.argv[1], sys.argv[2], *map(float, sys.argv[3:7])
remap = dict(a.split('=') for a in sys.argv[7:])  # e.g. #0098d8=#009edb
svg = SVG.parse(src, reify=True)
shapes = []
for e in svg.elements():
    if isinstance(e, Shape):
        bb = e.bbox()
        if bb and bb[0] >= x0 and bb[1] >= y0 and bb[2] <= x1 and bb[3] <= y1 and e.fill is not None and str(e.fill) != 'None':
            shapes.append(e)
bx0 = min(s.bbox()[0] for s in shapes); by0 = min(s.bbox()[1] for s in shapes)
bx1 = max(s.bbox()[2] for s in shapes); by1 = max(s.bbox()[3] for s in shapes)
w, h = bx1 - bx0, by1 - by0
parts = []
for s in shapes:
    p = Path(s) * Matrix(f'translate({-bx0},{-by0})')
    p.reify()
    fill = str(s.fill).lower(); fill = remap.get(fill, fill)
    op = '' if (s.fill.opacity is None or s.fill.opacity >= 0.999) else f' fill-opacity="{s.fill.opacity:.3f}"'
    rule = ' fill-rule="evenodd"' if getattr(s, 'values', {}).get('fill-rule') == 'evenodd' else ''
    d = p.d()
    parts.append(f'<path fill="{fill}"{op}{rule} d="{d}"/>')
with open(out, 'w') as f:
    f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.3f} {h:.3f}" width="{w:.2f}pt" height="{h:.2f}pt">\n')
    f.write('\n'.join(parts)); f.write('\n</svg>\n')
print(out, len(shapes), f'{w:.1f}x{h:.1f}pt')
