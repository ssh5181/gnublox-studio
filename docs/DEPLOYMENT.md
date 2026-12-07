# 배포 가이드

이 앱은 서버가 없는 정적 웹앱입니다. `npm run build` 결과물(`dist/`)을 정적 호스팅에 올리면 됩니다.

## 빌드 종류

| 명령 | 용도 | Studio(`/studio`) |
| --- | --- | --- |
| `npm run build` | **공개용** (학생·교직원 열람) | 제외. 빌드 직후 `scripts/verify-public-build.mjs`가 Studio·엑셀 파서 코드가 없는지 검사하고, 섞여 있으면 빌드를 실패시킨다 |
| `npm run build:internal` | 내부용 (교육혁신처 담당자) | 포함 (`.env.internal`) |
| `npm run dev` | 개발 서버 | 포함 (`.env.development`) |

Studio는 `VITE_ENABLE_STUDIO=true`일 때만 들어갑니다. 환경 변수를 빠뜨려도 공개 사이트에 Studio가 노출되지 않도록 기본값을 "제외"로 두었습니다.

## 공개 사이트

### Vercel
1. Vercel에서 **Add New → Project**로 GitHub 저장소 `gnublox-studio`를 가져온다.
2. 설정은 `vercel.json`에 들어 있어 바꿀 것이 없다 (Framework: Vite, Build: `npm run build`, Output: `dist`).
3. `main`에 머지할 때마다 자동 배포되고, PR마다 미리보기 URL이 생긴다.

### Cloudflare Pages
1. **Workers & Pages → Create → Pages → Connect to Git**에서 저장소를 고른다.
2. Build command `npm run build`, Build output directory `dist`, 환경 변수 `NODE_VERSION=22`.
3. SPA 라우팅은 `public/_redirects`, 보안·캐시 헤더는 `public/_headers`가 맡는다.

### 응답 헤더 (두 호스팅 공통)
- `Content-Security-Policy`: 자기 도메인의 스크립트·글꼴·이미지만 허용 (외부 요청 없음. 글꼴 Pretendard도 자체 호스팅)
- `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'`(다른 사이트에 iframe으로 삽입 금지)
- `/static/*`(파일명에 해시가 붙는 번들·글꼴)은 1년 캐시, `/assets/*`(로고)는 1일 캐시

## 내부용 Studio

Studio도 업로드 파일을 브라우저 안에서만 처리하므로 서버가 필요 없습니다. 다음 중 하나를 고릅니다.

1. **담당자 PC에서 실행 (권장, 가장 단순)**: 저장소를 받아 `npm install && npm run dev` → http://localhost:5173/studio
2. **비공개 배포**: Vercel에 같은 저장소로 프로젝트를 하나 더 만들고 Build Command를 `npm run build:internal`로 바꾼 뒤,
   Settings → Deployment Protection에서 **Vercel Authentication**(팀 계정만 접근) 또는 Password Protection을 켠다.
   Cloudflare라면 Build command를 `npm run build:internal`로 하고 Cloudflare Access로 접근을 제한한다.

## 교육과정 데이터 갱신 절차

1. 학과에서 받은 표준 양식(`.xlsx`/`.csv`)을 Studio에 올려 진단 결과(오류·학점 부족·학기 병목)를 확인하고, 학과와 수정한다.
2. 오류가 없으면 Studio에서 **배포용 JSON 내보내기**로 `published-curriculum.json`을 받는다.
3. 저장소의 `src/data/published-curriculum.json`을 받은 파일로 바꿔 PR을 올린다. GitHub 화면에서 파일 업로드로도 할 수 있다.
4. PR의 CI(검사·테스트·빌드)와 미리보기 URL을 확인하고 머지하면 공개 사이트에 반영된다.
5. 인쇄용 PDF는 Studio의 `A4 PDF 인쇄`(전체 합본) 또는 공개 사이트의 학과별 `현재 학과 PDF 저장`으로 만든다.
   인쇄 전 확인 항목은 [QA_CHECKLIST.md](QA_CHECKLIST.md)를 따른다.
