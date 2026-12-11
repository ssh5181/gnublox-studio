# GNU 파비콘·테마 색상(톤앤매너) 이식 가이드

> 경상국립대학교 GNUBLOX 가이드북(`ssh5181/gnublox-studio`, https://gnublox-studio.vercel.app)의 **파비콘, 로고, 색상 토큰, 라이트/다크 테마, 화면 톤앤매너**를 다른 웹앱에 그대로 옮기기 위한 문서입니다.
> 함께 전달하는 **`gnu-brand-kit.zip`**(에셋·CSS·컴포넌트)과 이 문서를 다른 코드베이스의 Claude(또는 개발자)에게 주고, 1장의 프롬프트를 붙여넣으면 됩니다.

---

## 0. 한눈에 보기

| 항목 | 규칙 |
|---|---|
| 파비콘 | `gnu-emblem-c-adaptive.svg` (라이트 테마 GNU Blue, 다크 테마 흰색으로 자동 전환) + PNG 대체 `gnu-emblem-c.png` |
| 메인 색 | **GNU Blue `#009EDB`** (BS13 전용색상). 엠블럼·시그니처 모두 이 값으로 통일 |
| 보조 색 | GNU Grey `#43525A`(글자·헤딩), Silver `#BCBEC0`(테두리·선), Gold `#B3A177`(배지·강조), 기능색 Teal `#0D9488` |
| 테마 | 브라우저 설정(`prefers-color-scheme`)을 따르는 라이트/다크. **브랜드 색은 고정**, 배경·면·글자·선만 바뀜 |
| 인쇄 | 테마와 무관하게 **항상 라이트**, 브랜드 색은 HEX 고정값 |
| 글꼴 | Pretendard → 시스템 한글 글꼴 순 대체 스택, `word-break: keep-all` |
| 로고 배치 | 비율 변형 금지 → 항상 `object-fit: contain`. 색 배경 위에는 흰색(`-white`) 버전 |
| 금지 | 엠블럼에 **SVG `mask` 사용 금지**(Chrome 인쇄·PDF에서 무시되어 사각형으로 찍힘). 이미 구멍이 뚫린 키트의 SVG를 그대로 쓴다 |

---

## 1. 붙여넣기용 프롬프트

```text
이 저장소의 웹앱에 경상국립대학교 GNUBLOX 가이드북과 같은 파비콘, 로고, 색상, 라이트/다크 테마, 화면 톤앤매너를 적용해 줘.
함께 준 「GNU 파비콘·테마 색상 이식 가이드」와 gnu-brand-kit.zip 의 파일을 그대로 쓰고, 색 값·에셋을 임의로 바꾸거나 새로 그리지 마.

진행 순서:
1. 먼저 코드를 고치지 말고 조사해서 보여 줘.
   - 프레임워크와 스타일 방식(Tailwind v3/v4, 일반 CSS, CSS Modules, styled-components, MUI 등 UI 라이브러리 테마)
   - 정적 파일 폴더(public/, static/ 등)와 파비콘·<head>를 정하는 곳(index.html, Next.js app/layout 의 metadata, _document 등)
   - 지금 쓰는 색 값이 정의된 곳(CSS 변수, tailwind 설정, 테마 객체)과 하드코딩된 HEX 색이 많은 곳
   - 다크 모드가 이미 있는지, 있다면 어떤 방식(class 토글, media)인지
   - 인쇄/PDF 출력 기능이 있는지
2. 키트의 assets/ 를 정적 폴더의 /assets/ 아래로 복사하고, 가이드 3장대로 파비콘과 <head> 메타를 바꿔. 기존 파비콘(favicon.ico 등)은 지우거나 교체해서 남지 않게 해.
3. styles/gnu-tokens.css 를 전역 CSS 맨 앞에서 불러오고, 스타일 방식에 맞게 연결해(Tailwind v4 → gnu-tailwind-v4.css, v3 → gnu-tailwind-v3.config.snippet.js, 그 외 → gnu-base.css, UI 라이브러리 → 가이드 4.4 대응표로 테마 객체에 매핑).
4. 기존 색을 토큰으로 바꿔. 메인/강조 색 → GNU Blue, 본문 글자 → --ui-ink, 흐린 글자 → --ui-ink-muted, 테두리 → --ui-line, 페이지 배경 → --ui-bg, 카드·헤더 면 → --ui-surface, hover 배경 → --ui-hover. 다크 모드에서 흰 배경·검은 글자가 고정으로 남는 곳이 없게 해.
5. 로고: 헤더에는 엠블럼 C(테마 대응), 색 배경 위에는 -white 버전, 인쇄물에는 색 고정 버전. React면 components/GNULogo.tsx 를 쓰고, 아니면 가이드 5장 규칙대로 <img> 로 넣어. SVG mask 로 로고 색을 바꾸지 마.
6. 가이드 6장의 톤앤매너(헤더, 히어로, 섹션 제목, 카드, 버튼, 배지)에 맞춰 주요 화면을 정리해. 기능·문구·레이아웃 구조는 바꾸지 마.
7. 인쇄/PDF 기능이 있으면 인쇄는 항상 라이트로 나오게 해(가이드 4.3).
8. 끝나면 라이트/다크 두 테마로 주요 화면 스크린샷을 찍어 확인하고, 바꾼 파일과 토큰으로 못 바꾼(판단이 필요한) 색을 정리해서 알려 줘.
```

---

## 2. 키트 구성 (`gnu-brand-kit.zip`)

| 경로 | 내용 |
|---|---|
| `assets/gnu-emblem-{a,b,c}.svg/.png` | 원형 엠블럼 A(선형)·B(외곽 링 채움)·C(내부 원 채움), **GNU Blue 고정** (인쇄·흰 배경) |
| `assets/gnu-emblem-{a,b,c}-white.svg/.png` | 같은 엠블럼 **흰색 고정** (GNU Blue·어두운 배경) |
| `assets/gnu-emblem-{a,b,c}-adaptive.svg` | **테마 대응**: 라이트 GNU Blue, 다크 흰색 (화면 UI·파비콘) |
| `assets/gnu-signature-vertical{,-ko,-en}.svg/.png` | BS07 시그니처 세로조합 (국영문 / 국문 / 영문) |
| `styles/gnu-tokens.css` | 색상·테마·글꼴 토큰 (원본 `src/styles/tokens.css` 그대로) |
| `styles/gnu-tailwind-v4.css` | Tailwind v4 연결 (`bg-gnu-blue`, `text-ui-ink` 등) |
| `styles/gnu-tailwind-v3.config.snippet.js` | Tailwind v3 설정 조각 |
| `styles/gnu-base.css` | Tailwind 없는 앱용 기본 스타일·컴포넌트 클래스 |
| `components/GNULogo.tsx` | React 로고 컴포넌트 (tone: auto/color/white, 로드 실패 시 대체 SVG) |
| `head-snippet.html` | 파비콘·메타 태그 |
| `CI_ASSETS.md` | 원본 앱의 CI 에셋 설명서 (출처, 추출·보정 내역) |

- SVG는 여백 없이 도형에 맞춘 viewBox, 배경 투명. 화면·인쇄에는 SVG를 씁니다.
- PNG는 투명 배경, 시그니처 가로 1200px / 엠블럼 1024px (문서·슬라이드·OG 이미지용).
- 엠블럼 원본 PDF의 파랑(`#3A9FDF`)은 BS13 GNU Blue와 달라 **`#009EDB`로 통일**했습니다(사용자 결정). 시그니처도 CMYK 변환값(`#0098D8`, `#485157`)을 BS13 RGB(`#009EDB`, `#43525A`)로 맞췄습니다. 키트 파일은 이미 보정되어 있으니 그대로 쓰세요.

---

## 3. 파비콘과 `<head>`

```html
<!-- index.html 의 <head> 안에 넣는다. 경로는 에셋을 둔 위치에 맞게 고친다. -->
<link rel="icon" type="image/svg+xml" href="/assets/gnu-emblem-c-adaptive.svg" />
<link rel="icon" type="image/png" href="/assets/gnu-emblem-c.png" sizes="any" />
<link rel="apple-touch-icon" href="/assets/gnu-emblem-c.png" />
<meta name="color-scheme" content="light dark" />
<meta name="theme-color" content="#009edb" />
<meta property="og:image" content="/assets/gnu-signature-vertical.png" />
```

- SVG 파비콘 안의 `<style>`에 `@media (prefers-color-scheme: dark)`가 들어 있어, 브라우저 탭이 다크일 때 흰색 엠블럼으로 바뀝니다. SVG 파비콘을 지원하지 않는 브라우저(구형 Safari 등)는 PNG를 씁니다.
- **Next.js(App Router)**: `app/layout.tsx`의 `metadata`에 `icons: { icon: [{ url: '/assets/gnu-emblem-c-adaptive.svg', type: 'image/svg+xml' }, { url: '/assets/gnu-emblem-c.png' }], apple: '/assets/gnu-emblem-c.png' }`, `themeColor`는 `viewport` export에 `'#009edb'`. `app/favicon.ico`가 있으면 지워야 우선순위에서 밀리지 않습니다.
- CSP를 쓰는 앱이면 `img-src 'self' data:` 정도면 충분합니다(외부 요청 없음).

---

## 4. 색상·테마 토큰

### 4.1 `gnu-tokens.css` (키트 파일과 같음)

```css
/* 경상국립대학교 BS13 전용색상 기반 전역 디자인 토큰 (docs/CI_ASSETS.md 참고) */
:root {
  --gnu-blue: #009edb; /* PANTONE 2192 C · C80 M20 — 메인 브랜드, [연구] 진로, 전공필수 강조 */
  --gnu-grey: #43525a; /* PANTONE Coolgray 11 C · C20 K80 — 헤딩, 표 헤더, 본문 다크 텍스트 */
  --gnu-silver: #bcbec0; /* PANTONE 877 C · K30 — 테두리, 그리드, 로드맵 연결선 */
  --gnu-gold: #b3a177; /* PANTONE 871 C · M10 Y40 K35 — [창업] 진로, 인증 배지, [신설] 배지 */
  --gnu-teal: #0d9488; /* 보조 기능색 — [취업] 진로 */
  --gnu-blue-tint: #ebf7fc; /* 연배경, 모듈 헤더 틴트 */
  --gnu-bg: #f8fafc; /* 웹 대시보드 배경 (인쇄 시 #fff) */

  /* 진로 유형 매핑 */
  --career-research: var(--gnu-blue);
  --career-employment: var(--gnu-teal);
  --career-startup: var(--gnu-gold);
  --career-etc: var(--gnu-grey);

  /* 이수구분 매핑 */
  --category-required: var(--gnu-blue); /* 전필 */
  --category-elective: var(--gnu-silver); /* 전선 */

  /*
   * 화면 UI 시맨틱 토큰 (브라우저 테마 대응).
   * 브랜드 색(--gnu-*)은 고정이고, 화면 배경·글자·테두리만 테마에 따라 바뀐다.
   * 인쇄에는 적용하지 않는다 (screen 한정).
   */
  --ui-bg: var(--gnu-bg);
  --ui-surface: #ffffff;
  --ui-ink: var(--gnu-grey);
  --ui-ink-muted: rgb(67 82 90 / 0.7);
  --ui-line: rgb(188 190 192 / 0.7);
  --ui-hover: var(--gnu-blue-tint);
  color-scheme: light dark;

  --font-sans: 'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, system-ui,
    'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif;
}

@media screen and (prefers-color-scheme: dark) {
  :root {
    --ui-bg: #0f1a20;
    --ui-surface: #17242c;
    --ui-ink: #e6edf1;
    --ui-ink-muted: rgb(230 237 241 / 0.65);
    --ui-line: rgb(188 190 192 / 0.22);
    --ui-hover: rgb(0 158 219 / 0.16);
  }
}
```

### 4.2 토큰 쓰는 원칙
- **브랜드 토큰(`--gnu-*`)**: 고정. 강조·버튼·배지·선택 상태·진로/이수구분 색.
- **화면 토큰(`--ui-*`)**: 테마 대응. 페이지 배경 `--ui-bg`, 카드·헤더 `--ui-surface`, 글자 `--ui-ink`, 흐린 글자 `--ui-ink-muted`, 선 `--ui-line`, hover 배경 `--ui-hover`.
- 컴포넌트에 `#fff`, `#000`, `gray-*` 같은 고정 색을 쓰지 않습니다. 예외: GNU Blue·Gold 등 **색 면 위의 글자는 흰색 고정**.
- 다크 모드는 브라우저 설정을 따르는 **media 방식**입니다. 대상 앱에 이미 class 토글(`.dark`) 방식이 있으면, `@media` 블록 내용을 `.dark { … }`(또는 `[data-theme=dark]`)에도 똑같이 넣어 두 방식을 함께 지원하세요.

### 4.3 인쇄는 항상 라이트
- 다크 토큰은 `@media screen and (prefers-color-scheme: dark)`로 **화면에만** 적용됩니다. Tailwind의 `dark:` 변형도 `screen` 한정으로 정의합니다(키트 v4 파일 참고).
- 인쇄 CSS에는 `background:#fff; color:#43525a;`와 `print-color-adjust: exact;`(배경색이 인쇄되도록)를 둡니다.
- 인쇄물·PDF를 JS로 그리는 경우(차트, canvas 등)는 CSS 변수 대신 HEX 고정값을 씁니다:
  `연구 #009EDB · 취업 #0D9488 · 창업 #B3A177 · 기타 #43525A · 전필 #009EDB · 전선 #BCBEC0`

### 4.4 UI 라이브러리 테마 대응표

| 용도 | 토큰 | 라이트 | 다크 |
|---|---|---|---|
| primary / accent | `--gnu-blue` | `#009EDB` | `#009EDB` |
| secondary / 배지 | `--gnu-gold` | `#B3A177` | `#B3A177` |
| background.default | `--ui-bg` | `#F8FAFC` | `#0F1A20` |
| background.paper / surface | `--ui-surface` | `#FFFFFF` | `#17242C` |
| text.primary | `--ui-ink` | `#43525A` | `#E6EDF1` |
| text.secondary | `--ui-ink-muted` | `rgb(67 82 90 / .7)` | `rgb(230 237 241 / .65)` |
| divider / border | `--ui-line` | `rgb(188 190 192 / .7)` | `rgb(188 190 192 / .22)` |
| hover / selected 배경 | `--ui-hover` | `#EBF7FC` | `rgb(0 158 219 / .16)` |
| success 계열 | `--gnu-teal` | `#0D9488` | `#0D9488` |

MUI, Chakra, Ant Design, Vuetify 등은 이 표대로 라이트/다크 팔레트를 만들고, 모드는 `prefers-color-scheme`을 따르게 합니다.

---

## 5. 로고(엠블럼·시그니처) 사용 규칙

| 상황 | 쓸 파일 | `GNULogo` |
|---|---|---|
| 화면 헤더·일반 UI (테마 따라 바뀜) | `gnu-emblem-c-adaptive.svg` | `<GNULogo variant="emblem-c" />` (tone 기본 `auto`) |
| GNU Blue 히어로·표지·어두운 면 위 | `gnu-emblem-*-white.svg` | `tone="white"` |
| 인쇄물·흰 배경 고정 | `gnu-emblem-*.svg` | `tone="color"` |
| 공식 표기(푸터, 표지, OG 이미지) | `gnu-signature-vertical.svg` (국영문) / `-ko` / `-en` | `variant="signature"` 등 |

- 헤더 엠블럼 크기는 36px(`h-9 w-9`)로 원본과 같게 합니다.
- **비율·자간 변형 금지**: `width`와 `height`를 둘 다 줄 때는 `object-fit: contain`. 늘리거나 자르지 않습니다.
- **색을 바꾸려고 SVG `mask`, CSS `mask-image`, `filter`를 쓰지 않습니다.** Chrome 인쇄·PDF에서 `<img>` 안의 mask가 무시되어 엠블럼이 사각형으로 찍힌 문제가 있었습니다. 키트의 엠블럼은 흰 면을 패스 불리언 연산으로 실제로 뚫어 둔(녹아웃) 단일 패스라 어떤 배경에서도 배경이 비쳐 보입니다. 다른 색이 필요하면 원본 앱의 `scripts/ci/emblem_variants.py`로 새로 만듭니다.
- `GNULogo.tsx`는 `/assets/...` 절대 경로를 씁니다. 에셋을 다른 경로에 두었거나 base path가 있으면 `srcOf`의 경로만 고칩니다. Tailwind가 없으면 `className="object-contain"` 대신 인라인 `style={{ objectFit: 'contain' }}`로 바꿉니다.
- React가 아니면: 같은 규칙으로 `<img src="/assets/gnu-emblem-c-adaptive.svg" alt="GNU 엠블럼" style="object-fit:contain">`.

---

## 6. 톤앤매너 (원본 화면 기준)

원본 가이드북의 화면을 이루는 패턴입니다. Tailwind 클래스와, Tailwind가 없을 때 쓸 `gnu-base.css` 클래스를 함께 적었습니다.

| 요소 | 원본 Tailwind | gnu-base.css |
|---|---|---|
| 헤더 | `sticky top-0 h-14 border-b border-ui-line bg-ui-surface/95 backdrop-blur`, 엠블럼 36px + 제목 `text-[15px] font-extrabold` + 부제 `text-[11px] text-ui-ink-muted` | `.gnu-header` |
| 내비 링크 | `rounded px-3 py-1.5 text-sm font-semibold`, 현재 페이지 `bg-gnu-blue text-white`, 그 외 `hover:bg-ui-hover` | `.gnu-nav-link(.is-active)` |
| 히어로 | `rounded-2xl bg-gnu-blue p-8 text-white`, 큰 제목 `text-3xl font-extrabold`, 숫자 지표 `text-2xl font-extrabold`, 흰 버튼 `bg-white text-gnu-blue font-bold rounded-lg` | `.gnu-hero` |
| 섹션 제목 | `border-l-4 border-gnu-blue pl-2 text-lg font-bold` | `.gnu-section-title` |
| 카드 | `rounded-xl border border-ui-line bg-ui-surface p-4`, hover 시 `border-gnu-blue shadow-md`, 카드 제목 hover `text-gnu-blue` | `.gnu-card` |
| 보조 버튼 | `rounded-lg border border-ui-line px-2.5 py-1.5 text-sm font-semibold`, hover `border-gnu-blue text-gnu-blue` | `.gnu-btn` |
| 주 버튼 | `rounded-lg bg-gnu-blue text-white font-semibold` | `.gnu-btn--primary` |
| 배지 | `rounded px-1.5 py-0.5 text-[11px] font-semibold leading-none`, 색 면 + 흰 글자 (blue/gold/grey/teal) 또는 outline | `.gnu-badge--*` |
| 상태 띠 | 특별 모드(관리자 등)일 때 헤더 위 `h-1 bg-gnu-gold`, 알약 배지 `rounded-full bg-gnu-gold/15 text-gnu-gold` | — |
| 레이아웃 | 본문 폭 `max-w-7xl mx-auto px-4`, 카드 그리드 `gap-3 sm:grid-cols-2 xl:grid-cols-3`, 섹션 간격 `space-y-7` | — |

전체 인상: 흰(다크에선 짙은 남청) 바탕에 **GNU Blue 한 가지 강조색**, 회색 글자, 얇은 은색 선, 둥근 모서리(8~16px), 그림자는 hover 때만. 글자 굵기는 제목 800, 라벨·버튼 600~700. 색을 여러 개 섞지 않고 Gold·Teal은 배지·작은 강조에만 씁니다.

---

## 7. 완료 확인 체크리스트

- [ ] 브라우저 탭 파비콘이 GNU 엠블럼이고, OS를 다크로 바꾸면 흰색으로 바뀐다. 예전 파비콘(favicon.ico)이 남아 있지 않다.
- [ ] `<meta name="theme-color" content="#009edb">`, `color-scheme: light dark`가 있다.
- [ ] 색은 토큰으로만 쓴다 (`#fff`, `#000`, `gray-*` 같은 고정 색 검색 결과가 색 면 위 흰 글자 정도만 남음).
- [ ] 라이트/다크 모두에서 글자가 읽히고, 다크에서 흰 박스가 튀지 않는다.
- [ ] 헤더 엠블럼이 테마를 따르고, 파란 면 위 로고는 흰색이다. 로고 비율이 찌그러지지 않았다.
- [ ] SVG mask / mask-image / filter로 로고 색을 바꾸는 코드가 없다.
- [ ] 인쇄 미리보기(또는 PDF)가 다크 테마에서도 라이트로 나오고 엠블럼이 사각형으로 찍히지 않는다.

## 8. 원본이 바뀌면
색이나 에셋을 고칠 때는 원본 앱(gnublox-studio)의 `src/styles/tokens.css`와 `public/assets/`를 먼저 고치고, 같은 파일을 다른 앱에도 복사합니다. 여러 앱이 같은 브랜드를 쓰므로 한쪽에서만 값을 바꾸지 않습니다.
