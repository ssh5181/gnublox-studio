# 경상국립대학교 CI 에셋

공식 CI PDF 3종(BS07 시그니처 세로조합, BS13 전용색상, 원형 GNU 엠블럼)에서 추출했다.
세 PDF 모두 Illustrator 벡터 원본이라 래스터 이미지가 아닌 **벡터 패스 그대로** SVG로 옮겼다.

## 파일 (`public/assets/`)

| 파일 | 내용 | 원본 |
| --- | --- | --- |
| `gnu-signature-vertical.svg` / `.png` | 국영문 세로조합 (기본) | BS07 |
| `gnu-signature-vertical-ko.svg` / `.png` | 국문 세로조합 | BS07 |
| `gnu-signature-vertical-en.svg` / `.png` | 영문 세로조합 | BS07 |
| `gnu-emblem-{a,b,c}.svg` / `.png` | 엠블럼 A(선형)·B(외곽 링 채움)·C(내부 원 채움), GNU Blue 고정 | 원형 GNU 엠블럼 |
| `gnu-emblem-{a,b,c}-white.svg` / `.png` | 같은 엠블럼, 흰색 고정 (GNU Blue·어두운 배경용) | 〃 |
| `gnu-emblem-{a,b,c}-adaptive.svg` | 브라우저 테마 대응: 라이트 GNU Blue, 다크 흰색 (화면·파비콘용) | 〃 |

### 엠블럼 배경 제거 (녹아웃)
원본 엠블럼은 파란 면 위에 흰 면을 덧칠해 글자·월계수·방패 안쪽을 표현한다. 흰 면을 그냥 지우면 아래 파란 면이
드러나므로, 그리는 순서대로 '파랑 = 합집합, 흰색 = 차집합' 패스 불리언 연산(skia-pathops)을 해서
구멍이 실제로 뚫린 단일 패스로 만들었다 (`scripts/ci/emblem_variants.py`). 어떤 배경 위에서도 배경이 비쳐 보인다.
처음에는 SVG `mask`를 썼으나 Chrome 인쇄·PDF에서 `<img>` 안의 mask가 무시되어 엠블럼이 사각형으로 찍히는 문제가 있어 교체했다.

앱에서는 `GNULogo`의 `tone` 속성으로 고른다: `auto`(기본, 테마 대응) / `color`(인쇄) / `white`(색 배경).
화면 UI는 `prefers-color-scheme`에 따라 라이트/다크로 바뀌고, 인쇄는 항상 라이트로 출력된다.
파비콘은 `gnu-emblem-c-adaptive.svg`다.

- SVG는 여백 없이 도형 경계에 맞춘 viewBox이며 배경은 투명하다. 앱과 인쇄에서는 SVG를 쓴다.
- PNG는 투명 배경, 시그니처 가로 1200px / 엠블럼 1024px (문서·슬라이드용).
- 비율·자간 변형 금지 규정에 따라 `object-contain`으로만 배치한다 (`GNULogo` 컴포넌트).

## 색상 (BS13 전용색상)

| 이름 | PANTONE | CMYK | RGB | HEX |
| --- | --- | --- | --- | --- |
| GNU Blue (Main) | 2192 C | C80 M20 | 0 158 219 | `#009EDB` |
| GNU Grey (Sub) | Coolgray 11 C | C20 K80 | 67 82 90 | `#43525A` |
| Silver (Sub) | 877 C | K30 | 188 190 192 | `#BCBEC0` |
| Gold (Sub) | 871 C | M10 Y40 K35 | 179 161 119 | `#B3A177` |

PRD의 토큰 값과 BS13 문서 값이 모두 일치한다.

## 추출 시 보정한 점
- **시그니처 색상**: PDF는 CMYK로 정의되어 화면 변환 시 `#0098D8`(파랑), `#485157`(회색)로 나온다.
  BS13에 명시된 RGB 값과 맞추기 위해 각각 `#009EDB`, `#43525A`로 치환했다. 형태는 그대로다.
- **엠블럼 색상**: 엠블럼 PDF의 파랑은 `#3A9FDF`로 BS13 GNU Blue와 달라, 요청에 따라 `#009EDB`로 통일했다.
  재추출 시 `#3a9fdf=#009edb` 치환 인자를 넘긴다.

## 다시 추출하기
`pdftocairo -svg 원본.pdf page.svg` 후
`python scripts/ci/extract_svg_region.py page.svg out.svg x0 y0 x1 y1 [#원래색=#바꿀색 ...]`
(좌표는 pt 단위 페이지 좌표, `pip install svgelements` 필요)
