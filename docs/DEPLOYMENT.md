# 배포 가이드

이 앱은 서버가 없는 정적 웹앱입니다. `npm run build` 결과물(`dist/`)을 정적 호스팅에 올리면 됩니다.

## 구성

공개 화면(학생)과 입력 화면(입력자모드)이 한 사이트에 있습니다. 화면은 정적 파일이고, 입력자모드의 저장·승인은
Vercel Functions(`api/`)와 Vercel Blob 저장소가 맡습니다. 운영 방법은 [EDITOR_MODE.md](EDITOR_MODE.md)를 보세요.

| 명령 | 내용 |
| --- | --- |
| `npm run build` | 빌드. 직후 `scripts/verify-public-build.mjs`가 입력 화면·엑셀 파서가 학생 화면 첫 묶음에 섞이지 않았는지 검사한다 |
| `npm run dev` | 개발 서버 (API 포함, 개발용 입력코드·로컬 저장소) |
| `npm run editor:code` | (선택) 본부 담당자별 입력코드 발급 |

## 공개 사이트

### Vercel
1. Vercel에서 **Add New → Project**로 GitHub 저장소 `gnublox-studio`를 가져온다.
2. 설정은 `vercel.json`에 들어 있어 바꿀 것이 없다 (Framework: Vite, Build: `npm run build`, Output: `dist`).
3. `main`에 머지할 때마다 자동 배포되고, PR마다 미리보기 URL이 생긴다.

### Cloudflare Pages
학생 화면만 필요하면 Cloudflare Pages에도 올릴 수 있습니다 (Build `npm run build`, Output `dist`, `NODE_VERSION=22`).
다만 입력자모드의 서버 기능(`api/`)은 Vercel 전용이라 Cloudflare에서는 입력자모드를 쓸 수 없습니다.

### 응답 헤더 (두 호스팅 공통)
- `Content-Security-Policy`: 자기 도메인의 스크립트·글꼴·이미지만 허용 (외부 요청 없음. 글꼴 Pretendard도 자체 호스팅)
- `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'`(다른 사이트에 iframe으로 삽입 금지)
- `/static/*`(파일명에 해시가 붙는 번들·글꼴)은 1년 캐시, `/assets/*`(로고)는 1일 캐시

## 교육과정 데이터 갱신

입력자모드(본부 전용)로 합니다: 공문으로 접수한 학과 신청서식을 한꺼번에 올려 검증·수정하고, 한 번에 공개 반영합니다.
자세한 흐름과 입력코드 설정은 [EDITOR_MODE.md](EDITOR_MODE.md)를 보세요.

저장소의 `src/data/published-curriculum.json`은 서버 저장본이 없을 때 쓰는 **기본값**입니다. 학년도를 새로 시작할 때처럼
기본값을 바꾸고 싶으면 입력 화면의 `배포 JSON 내보내기`로 받은 파일로 교체해 PR을 올리면 됩니다.

인쇄용 PDF는 입력 화면의 `A4 PDF 인쇄`(전체 합본) 또는 공개 사이트의 학과별 `현재 학과 PDF 저장`으로 만듭니다.
인쇄 전 확인 항목은 [QA_CHECKLIST.md](QA_CHECKLIST.md)를 따릅니다.
