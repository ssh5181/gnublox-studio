"""
원형 엠블럼 SVG(추출본)를 배경 없는 버전으로 변환한다.

원본은 파란 면 위에 흰 면을 덧칠해 글자·문양을 표현한다(흰 면 = 녹아웃).
흰 면을 그냥 지우면 아래 파란 면이 드러나므로, 그리는 순서대로
'파랑 = 합집합, 흰색 = 차집합' 불리언 연산(skia-pathops)을 해서 실제 구멍이 뚫린 단일 패스를 만든다.
SVG mask를 쓰지 않으므로 브라우저 인쇄·PDF에서도 그대로 투명하게 나온다.

출력 (name = gnu-emblem-a 등):
  name.svg           GNU Blue 고정, 투명 배경 (인쇄·문서용)
  name-white.svg     흰색 고정, 투명 배경 (파란/어두운 배경용)
  name-adaptive.svg  브라우저 테마 대응: 라이트 GNU Blue, 다크 흰색

사용: python emblem_variants.py SRC.svg OUT_DIR NAME
필요: pip install svgelements skia-pathops
"""
import re
import sys

import pathops
from svgelements import Arc, Close, CubicBezier, Line, Move, Path, QuadraticBezier

BLUE = '#009edb'
WHITE = '#ffffff'

src, out_dir, name = sys.argv[1:4]
text = open(src, encoding='utf-8').read()
view_box = re.search(r'viewBox="([^"]+)"', text).group(1)
paths = re.findall(r'<path fill="(#[0-9a-fA-F]{6})"[^>]*?\sd="([^"]+)"', text)
if not paths:
    sys.exit('no paths')


def to_skia(d: str) -> pathops.Path:
    sp = pathops.Path()
    for seg in Path(d):
        if isinstance(seg, Move):
            sp.moveTo(seg.end.x, seg.end.y)
        elif isinstance(seg, Line):
            sp.lineTo(seg.end.x, seg.end.y)
        elif isinstance(seg, CubicBezier):
            sp.cubicTo(seg.control1.x, seg.control1.y, seg.control2.x, seg.control2.y, seg.end.x, seg.end.y)
        elif isinstance(seg, QuadraticBezier):
            sp.quadTo(seg.control.x, seg.control.y, seg.end.x, seg.end.y)
        elif isinstance(seg, Arc):
            for c in seg.as_cubic_curves():
                sp.cubicTo(c.control1.x, c.control1.y, c.control2.x, c.control2.y, c.end.x, c.end.y)
        elif isinstance(seg, Close):
            sp.close()
    return sp


acc = pathops.Path()
for fill, d in paths:
    p = to_skia(d)
    op = pathops.PathOp.DIFFERENCE if fill.lower() == WHITE else pathops.PathOp.UNION
    acc = pathops.op(acc, p, op)


class DPen:
    def __init__(self):
        self.parts = []

    def moveTo(self, p):
        self.parts.append(f'M{p[0]:.3f} {p[1]:.3f}')

    def lineTo(self, p):
        self.parts.append(f'L{p[0]:.3f} {p[1]:.3f}')

    def curveTo(self, *pts):
        self.parts.append('C' + ' '.join(f'{x:.3f} {y:.3f}' for x, y in pts))

    def qCurveTo(self, *pts):
        self.parts.append('Q' + ' '.join(f'{x:.3f} {y:.3f}' for x, y in pts))

    def closePath(self):
        self.parts.append('Z')

    def endPath(self):
        pass


pen = DPen()
acc.draw(pen)
d = ''.join(pen.parts)
rule = 'evenodd' if acc.fillType == pathops.FillType.EVEN_ODD else 'nonzero'
_, _, w, h = view_box.split()


def build(style: str) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view_box}" width="{float(w):.2f}pt" height="{float(h):.2f}pt">\n'
        f'{style}<path class="emblem" fill-rule="{rule}" d="{d}"/>\n</svg>\n'
    )


fixed = lambda c: f'<style>.emblem{{fill:{c}}}</style>\n'
adaptive = (
    f'<style>.emblem{{fill:{BLUE}}}'
    f'@media (prefers-color-scheme: dark){{.emblem{{fill:{WHITE}}}}}</style>\n'
)
for suffix, css in (('', fixed(BLUE)), ('-white', fixed(WHITE)), ('-adaptive', adaptive)):
    path = f'{out_dir}/{name}{suffix}.svg'
    open(path, 'w', encoding='utf-8').write(build(css))
    print(path, len(d))
