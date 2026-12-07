# GNUBLOX 교육과정 스튜디오 & 인터랙티브 가이드북

경상국립대학교 교육혁신처 모듈형 전공교육과정(GNUBLOX) 관리·배포용 정적 웹앱.

- **Studio (`/studio`)**: 표준 `.xlsx` / `.csv` 업로드 → 검증 → 미리보기 → A4 PDF 인쇄 → 배포용 JSON 내보내기
- **Viewer (`/`)**: 배포 JSON(`src/data/published-curriculum.json`) 기반 학생용 인터랙티브 가이드북

업로드 파일은 브라우저 메모리 안에서만 처리되며 서버로 전송되지 않습니다 (Zero-Backend).

## 실행

Node.js 22 이상이 필요합니다.

```bash
npm install
npm run dev              # 개발 서버 (Studio 포함): http://localhost:5173/, /studio
npm test                 # 단위 테스트
npm run build            # 공개용 빌드 (Studio 제외 + 자동 검사)
npm run build:internal   # 내부용 빌드 (Studio 포함)
npm run check            # lint + 테스트 + 공개 빌드 (CI와 같음)
npm run sample           # 샘플 CSV로 published-curriculum.json 재생성
```

## 구조

```text
src/
├── components/common/   GNULogo, Badge, CareerTag, AppHeader
├── components/studio/   업로더, 진단 대시보드, 출력 설정
├── components/print/    A4 인쇄 문서 (표지·목차·안내·FAQ·간지·학과 Part 1·2)
├── components/viewer/   학생용 Viewer (검색·로드맵·이수 시뮬레이터)
├── content/guidebook.ts 안내·FAQ 문구 (인쇄물과 Viewer 공용)
├── data/                published-curriculum.json (공개 사이트가 읽는 유일한 데이터)
├── pages/               ViewerPage, StudioPage
├── styles/              tokens.css (GNU 공식 색상), print.css (A4 인쇄)
├── types/curriculum.ts  데이터 모델
└── utils/               파서·검증기·로드맵 배치·검색 (+ 테스트)
```

## 문서

- [배포 가이드와 데이터 갱신 절차](docs/DEPLOYMENT.md)
- [QA 체크리스트](docs/QA_CHECKLIST.md)
- [CI 에셋](docs/CI_ASSETS.md)
- [단계별 구현 계획](docs/IMPLEMENTATION_PLAN.md)
