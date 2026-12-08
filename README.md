# GNUBLOX 교육과정 스튜디오 & 인터랙티브 가이드북

경상국립대학교 교육혁신처 모듈형 전공교육과정(GNUBLOX) 관리·배포용 정적 웹앱.

- **입력자모드 (오른쪽 위 버튼 → `/studio`)**: 교육혁신처 전용. 공문으로 받은 신청서식 여러 개 일괄 업로드 → 학과별 검증·바로 수정 → 미리보기 → 한 번에 공개 반영 (반영 이력 기록), A4 PDF 인쇄
- **Viewer (`/`)**: 학생용 인터랙티브 가이드북 (서버 공개본, 없으면 `src/data/published-curriculum.json`)

업로드한 엑셀은 브라우저 안에서만 읽고, 공개 반영 때 정리된 교육과정 데이터만 서버(Vercel Blob)에 저장합니다.

## 실행

Node.js 22 이상이 필요합니다.

```bash
npm install
npm run dev              # 개발 서버 + API (개발용 본부 코드 ADMIN-DEV)
npm test                 # 단위 테스트 (파서·검증기·API 권한)
npm run build            # 빌드 + 첫 화면 묶음 검사
npm run check            # lint + 테스트 + 빌드 (CI와 같음)
npm run editor:code      # (선택) 본부 담당자별 입력코드 발급
npm run sample           # 샘플 CSV로 published-curriculum.json 재생성
```

## 구조

```text
src/
├── components/common/   GNULogo, Badge, CareerTag, AppHeader
├── components/studio/   미리보기 카드, 학기 통계, 출력 설정
├── components/editor/   일괄 업로드, 학과별 검증·행 편집, 공개 반영, 반영 이력
├── editor/              입력코드 창, 입력자모드 상태, API 클라이언트
├── components/print/    A4 인쇄 문서 (표지·목차·안내·FAQ·간지·학과 Part 1·2)
├── components/viewer/   학생용 Viewer (검색·로드맵·이수 시뮬레이터)
├── content/guidebook.ts 안내·FAQ 문구 (인쇄물과 Viewer 공용)
├── data/                published-curriculum.json (공개 사이트가 읽는 유일한 데이터)
├── pages/               ViewerPage, StudioPage
├── styles/              tokens.css (GNU 공식 색상), print.css (A4 인쇄)
├── types/curriculum.ts  데이터 모델
└── utils/               파서·검증기·일괄 검증·로드맵 배치·검색·엑셀 내보내기 (+ 테스트)
server/                  입력자모드 API (본부 입력코드·토큰, 공개 반영·이력, 저장소)
api/                     Vercel Functions 진입점
```

## 문서

- [입력자모드 운영 안내](docs/EDITOR_MODE.md)
- [배포 가이드](docs/DEPLOYMENT.md)
- [QA 체크리스트](docs/QA_CHECKLIST.md)
- [CI 에셋](docs/CI_ASSETS.md)
- [단계별 구현 계획](docs/IMPLEMENTATION_PLAN.md)
