# GNUBLOX 교육과정 스튜디오 & 인터랙티브 가이드북 — 구현 계획

PRD(`PRD.md`, Google Drive "GNUBLOX 웹페이지 및 pdf 자료 빌더 개발" 폴더) 기준 단계별 계획.
각 단계는 독립 PR로 올리고, 이전 단계 결과 위에 쌓는다.

| 단계 | 범위 | 주요 산출물 | 완료 기준 |
| --- | --- | --- | --- |
| **1. 기반 + 데이터 엔진** ✅ | Vite + React + TS + Tailwind 스캐폴드, GNU 디자인 토큰, 타입, xlsx/csv 파서, 검증·계층화 엔진, 샘플 JSON, 라우팅·`VITE_ENABLE_STUDIO` | `types/curriculum.ts`, `utils/excelParser.ts`, `utils/validator.ts`, `styles/tokens.css`, `styles/print.css`(기반), `data/published-curriculum.json`, `GNULogo`(폴백) | 표준 양식 샘플이 원본 로드맵(9/9, 9/9, 9/15, 9/12)과 같게 변환, 단위 테스트 통과, Studio 비활성 빌드에서 Studio 코드 제거 |
| **2. Studio 모드** ✅ | 드래그앤드롭 업로더, 검증 대시보드(요약 카드·오류 리스트·학기별 통계표/차트), 출력 설정 사이드바(학년도·제목·발행처·출력 범위·진단 오버레이), JSON 내보내기 | `components/studio/*` | 업로드→진단→JSON 다운로드가 브라우저 안에서 완결 |
| **3. 인쇄 엔진 ① 학과 Part 1** ✅ | `PrintDocument` 골격, 학과 헤더, 모듈 구성표(`break-inside: avoid`), 인쇄 버튼 | `components/print/PrintDocument`, `DeptModuleTable`, `print.css` 확장 | Chrome 인쇄 미리보기에서 모듈이 페이지 경계에서 잘리지 않음 |
| **4. 인쇄 엔진 ② 이수체계도 로드맵** ✅ | 186mm 고정 그리드(32/126/28mm), 8→10→12학기 동적 확장, 과목 블록·흐름선·도착점 카드·범례, 7개 초과 시 분할 + 학기 헤더 반복 | `DeptRoadmapPrint` | 샘플·5~6학년 테스트 데이터로 A4 1쪽 출력 확인 |
| 5. 합본 가이드북 페이지 | 표지, 목차(자동), GNUBLOX 이해(인라인 SVG 다이어그램), 이수체계도 안내·FAQ 5문항, 단과대 간지, 출력 범위(합본/선택 학과) | `CoverPage`, `TocPage`, `IntroPage`, `FaqPage`, `CollegeDivider` | 합본 PDF 페이지 순서·쪽 나눔이 PRD 구조와 일치 |
| 6. Viewer 모드 | 단과대→학과 트리, 실시간 검색, 진로 필터 칩, 인터랙티브 로드맵(중복 과목 하이라이트·툴팁), 이수 시뮬레이터(진행 바·인증 충족 배지), 학과 PDF 저장 | `components/viewer/*` | 배포 JSON만으로 동작, 모바일 대응 |
| 7. 배포·QA | Vercel/Cloudflare Pages 설정, 공개(`VITE_ENABLE_STUDIO=false`)·내부 빌드 분리, 인쇄 회귀 체크리스트, 실제 CI 에셋 적용 | `vercel.json`, `public/_redirects`, README | 공개 URL에서 `/studio` 접근 불가, PDF 품질 확인 |

## 1단계에서 정한 사항
- **입력 양식**: 표준 양식은 1행이 병합 제목, 2행이 헤더다. 파서는 상단 15행에서 `모듈코드`·`교과목명`이 있는 행을 헤더로 자동 탐색한다. 시트는 이름에 `모듈편성표`가 들어간 시트를 우선 고른다(실제 양식 시트명: `1. 모듈편성표_입력`).
- **중복 과목 키**: 학수번호 우선, `신설`이면 교과목명(공백 제거) 기준. 같은 학과 안에서만 매핑한다.
- **학기 통계**: 학과 내 중복 제거 과목 기준. 양학기(`1,2`) 과목은 두 학기에 모두 집계하고, `전학년` 과목은 학기 슬롯 통계에서 제외한다.
- **병목 기준**: 단일 학기 4과목 이상 또는 12학점 이상(학과 전체), 모듈 내 단일 학기 4과목 이상. `buildCurriculum(rows, { bottleneckCourseCount, bottleneckCredits })`로 조정 가능.
- **심각도**: 컬럼/값 누락·숫자 오류는 `error`, 학점 미달·병목·모듈 정보 불일치·비표준 이수구분은 `warning`.
- **Studio 비활성화**: `VITE_ENABLE_STUDIO=false` 빌드 시 `/studio` 라우트와 Studio 청크(SheetJS 포함)가 번들에서 빠진다.

## 남은 확인 사항
- CI 에셋(`gnu-signature-vertical`, `gnu-emblem-a/b`) 원본 파일 제공 필요. 없으면 SVG 텍스트 폴백으로 표시된다.
- SheetJS: npm 레지스트리 최신은 0.18.5이며 알려진 취약점(프로토타입 오염·ReDoS)이 있다. 공식 CDN 배포판 0.20.3으로 교체 권장:
  `npm i https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`

## 2단계에서 정한 사항
- 업로드 데이터는 저장하지 않고, 출력 설정(학년도·제목·발행처·범위·병목 기준)만 브라우저 `localStorage`에 저장한다.
- 병목 기준(과목 수·학점)은 Studio 사이드바에서 바꿀 수 있고 진단·통계에 즉시 반영된다.
- 배포용 JSON은 출력 범위와 상관없이 **전체 데이터**를 내보내며, 진단용 `rowNumber`는 뺀다.
- 화면 UI는 브라우저 라이트/다크 테마를 따르고, 인쇄는 항상 라이트로 출력한다.
- `A4 PDF 인쇄` 버튼은 인쇄 문서가 붙는 3단계 이후 활성화한다.

## 3단계에서 정한 사항
- 모듈 구성표는 `<table>`로 만들고 모듈 1개 = 1행(`break-inside: avoid`). 머리글(`thead`)이 다음 쪽에서 반복된다.
- 쪽 번호는 `@page { @bottom-center }` 여백 상자로 넣는다 (Chrome 131+ 지원).
- 인쇄 문서 색은 테마 토큰이 아닌 BS13 고정값(`printColors.ts`, `--p-*`)을 쓴다.
- Studio에 `A4 인쇄 미리보기` 탭을 두어 화면에서 종이 모양으로 확인한다. 실제 쪽 나눔은 인쇄 시 확정된다.
- 지금은 출력 범위와 상관없이 학과 Part 1만 출력하며, 표지·목차·간지(5단계)와 로드맵(4단계)이 이어서 붙는다.

## 4단계에서 정한 사항
- 배치 계산은 `utils/roadmap.ts`로 분리해 6단계 Viewer 인터랙티브 로드맵에서 다시 쓴다.
- 학기 컬럼: 기본 8학기(1-1~4-2), 5학년 과목이 있으면 10, 6학년이면 12. 컬럼 폭 = 126mm ÷ 학기 수.
- 양학기(`1,2`) 과목은 첫 학기 칸에 놓고 `1·2학기`로 표시한다. `전학년` 과목은 진출분야 칸 아래 "전학년:"으로 모은다.
- 흐름선은 모듈의 첫 과목 칸에서 시작해 진출분야 카드까지 이어지며, 뒤 학기 블록 왼쪽에 작은 화살표를 단다.
- 과목명은 잘리지 않도록 최대 6줄까지 허용하고, 10·12학기 판형은 글자를 줄인다.
