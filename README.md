# GNUBLOX 교육과정 스튜디오 & 인터랙티브 가이드북

경상국립대학교 교육혁신처 모듈형 전공교육과정(GNUBLOX) 관리·배포용 정적 웹앱.

- **입력자모드 (오른쪽 위 버튼 → `/studio`)**: 입력코드로 들어가 표준 `.xlsx` / `.csv` 업로드 → 진단 → 검토 요청 → 본부 승인·공개, A4 PDF 인쇄
- **Viewer (`/`)**: 학생용 인터랙티브 가이드북 (서버 공개본, 없으면 `src/data/published-curriculum.json`)

업로드한 엑셀은 브라우저 안에서만 읽고, 검토 요청 때 정리된 교육과정 데이터만 서버(Vercel Blob)에 저장합니다.

## 실행

Node.js 22 이상이 필요합니다.

```bash
npm install
npm run dev              # 개발 서버 + API (개발용 입력코드 ADMIN-DEV / DEPT-DEV)
npm test                 # 단위 테스트 (파서·검증기·API 권한)
npm run build            # 빌드 + 첫 화면 묶음 검사
npm run check            # lint + 테스트 + 빌드 (CI와 같음)
npm run editor:code      # 입력코드 발급
npm run sample           # 샘플 CSV로 published-curriculum.json 재생성
```

## 구조

```text
src/
├── components/common/   GNULogo, Badge, CareerTag, AppHeader
├── components/studio/   업로더, 진단 대시보드, 출력 설정
├── components/editor/   입력자모드 패널 (공개본 받기·검토 요청·승인)
├── editor/              입력코드 창, 입력자모드 상태, API 클라이언트
├── components/print/    A4 인쇄 문서 (표지·목차·안내·FAQ·간지·학과 Part 1·2)
├── components/viewer/   학생용 Viewer (검색·로드맵·이수 시뮬레이터)
├── content/guidebook.ts 안내·FAQ 문구 (인쇄물과 Viewer 공용)
├── data/                published-curriculum.json (공개 사이트가 읽는 유일한 데이터)
├── pages/               ViewerPage, StudioPage
├── styles/              tokens.css (GNU 공식 색상), print.css (A4 인쇄)
├── types/curriculum.ts  데이터 모델
└── utils/               파서·검증기·로드맵 배치·검색·엑셀 내보내기 (+ 테스트)
server/                  입력자모드 API (입력코드·토큰, 초안·공개, 저장소)
api/                     Vercel Functions 진입점
```

## 문서

- [입력자모드 운영 안내](docs/EDITOR_MODE.md)
- [배포 가이드](docs/DEPLOYMENT.md)
- [QA 체크리스트](docs/QA_CHECKLIST.md)
- [CI 에셋](docs/CI_ASSETS.md)
- [단계별 구현 계획](docs/IMPLEMENTATION_PLAN.md)
