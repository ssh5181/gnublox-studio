"""
원형 엠블럼 SVG(추출본)를 배경 없는 버전으로 변환한다.

원본은 파란 면 위에 흰 면을 덧칠해 글자·문양을 표현한다(흰 면 = 녹아웃).
흰 면을 그냥 지우면 아래 파란 면이 드러나므로, 그리는 순서를 그대로 살린 SVG mask로
'파랑 = 보임, 흰색 = 뚫림'을 만들어 실제로 투명하게 뚫는다.

출력 (name = gnu-emblem-a 등):
  name.svg           GNU Blue 고정, 투명 배경 (인쇄·문서용)
  name-white.svg     흰색 고정, 투명 배경 (파란/어두운 배경용)
  name-adaptive.svg  브라우저 테마 대응: 라이트 GNU Blue, 다크 흰색

사용: python emblem_variants.py SRC.svg OUT_DIR NAME
"""
import re
import sys

BLUE = '#009edb'
WHITE = '#ffffff'

src, out_dir, name = sys.argv[1:4]
text = open(src, encoding='utf-8').read()
view_box = re.search(r'viewBox="([^"]+)"', text).group(1)
paths = re.findall(r'<path fill="(#[0-9a-fA-F]{6})"([^>]*)/>', text)
if not paths:
    sys.exit('no paths')

mask_id = f'{name}-knockout'
mask_paths = []
for fill, rest in paths:
    keep = fill.lower() != WHITE  # 흰 면은 뚫는다
    mask_paths.append(f'<path fill="{"#fff" if keep else "#000"}"{rest}/>')

_, _, w, h = view_box.split()


def build(fill_css: str) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view_box}" width="{float(w):.2f}pt" height="{float(h):.2f}pt">\n'
        f'{fill_css}'
        f'<mask id="{mask_id}" maskUnits="userSpaceOnUse" x="0" y="0" width="{w}" height="{h}">\n'
        + '\n'.join(mask_paths)
        + '\n</mask>\n'
        f'<rect class="emblem" width="{w}" height="{h}" mask="url(#{mask_id})"/>\n'
        '</svg>\n'
    )


fixed = lambda c: f'<style>.emblem{{fill:{c}}}</style>\n'
adaptive = (
    f'<style>.emblem{{fill:{BLUE}}}'
    f'@media (prefers-color-scheme: dark){{.emblem{{fill:{WHITE}}}}}</style>\n'
)
for suffix, css in (('', fixed(BLUE)), ('-white', fixed(WHITE)), ('-adaptive', adaptive)):
    path = f'{out_dir}/{name}{suffix}.svg'
    open(path, 'w', encoding='utf-8').write(build(css))
    print(path)
