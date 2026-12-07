# GNUBLOX 교육과정 스튜디오 & 인터랙티브 가이드북

경상국립대학교 교육혁신처 모듈형 전공교육과정(GNUBLOX) 관리·배포용 정적 웹앱.

- **Studio (`/studio`)**: 표준 `.xlsx` / `.csv` 업로드 → 검증 → 미리보기 → A4 PDF 인쇄 → 배포용 JSON 내보내기
- **Viewer (`/`)**: 배포 JSON(`src/data/published-curriculum.json`) 기반 학생용 인터랙티브 가이드북

업로드 파일은 브라우저 메모리 안에서만 처리되며 서버로 전송되지 않습니다 (Zero-Backend).

## 실행

```bash
npm install
npm run dev            # 개발 서버
npm test               # 단위 테스트 (파서·검증기)
npm run build          # 내부용 빌드 (Studio 포함)
npm run build:public   # 공개용 빌드 (VITE_ENABLE_STUDIO=false, /studio 제거)
npm run sample         # 샘플 CSV로 published-curriculum.json 재생성
```

## 구조

```text
src/
├── components/common/   GNULogo(폴백 SVG), Badge, CareerTag, AppHeader
├── data/                published-curriculum.json, sample-english.csv
├── pages/               ViewerPage, StudioPage
├── styles/              tokens.css (GNU 공식 색상), print.css (A4 인쇄)
├── types/curriculum.ts  데이터 모델
└── utils/               excelParser.ts, validator.ts (+ 테스트)
```

CI 에셋은 `public/assets/`에 `gnu-signature-vertical.png`, `gnu-emblem-a.png`, `gnu-emblem-b.png`로 넣으면 자동 적용됩니다.

단계별 계획: [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md)
