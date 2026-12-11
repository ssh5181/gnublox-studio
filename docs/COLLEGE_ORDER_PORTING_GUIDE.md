# 단과대학·학과 공식 순서 정렬 이식 가이드

> 경상국립대학교 GNUBLOX 스튜디오(`ssh5181/gnublox-studio`)에서 쓰는 "단과대학·학과를 **2027학년도 대학 정원표(학칙 별표 1) 순서**로 정렬하는 규칙"을 **다른 웹앱에 그대로 옮기기 위한 문서**입니다.
> 이 문서 하나만 있으면 됩니다. 다른 코드베이스의 Claude(또는 개발자)에게 **이 파일 전체를 붙여넣고**, 아래 1장의 프롬프트를 함께 주면 됩니다.

---

## 0. 한눈에 보기

| 항목 | 규칙 |
|---|---|
| 단과대학 순서 | 정원표 순서: 인문 → 사회과학 → 자연과학 → 경영 → 공과 → 농업생명과학 → 법과 → 사범 → 수의과 → 의과 → 간호 → 해양과학 → 약학 → 건설환경공과 → IT공과 → AI → 우주항공방산 → 본부대학 → 자율전공학부 (19개) |
| 학과 순서 | 대학마다 정원표의 모집단위(학부·학과) 순서 |
| 이름 비교 | 공백(전각 공백 포함)과 `*`(각주 표시)를 무시 |
| 전공이 붙은 이름 | 목록과 정확히 같으면 그 자리, 아니면 **목록 이름으로 시작하는 것 중 가장 긴 것**의 자리 (예: `경영학부 ○○전공` → `경영학부` 자리) |
| 목록에 없는 단과대학 | 아는 대학들 **뒤**. 모르는 대학이 여럿이면 서로 **가나다순**으로 묶음. 입력 화면이 있으면 **경고**(막지는 않음) |
| 목록에 없는 학과 | 그 대학의 아는 학과들 **뒤**, **입력된 순서 그대로** (안정 정렬) |
| 원본 데이터 | 바꾸지 않음. 항상 정렬된 **새 배열**을 돌려줌 |
| 관리 위치 | 순서 목록은 **파일 한 곳**(`collegeOrder.ts`). 새 학년도 정원표가 나오면 그 파일만 고침 |

---

## 1. 붙여넣기용 프롬프트

다른 웹앱의 저장소에서 Claude Code를 열고, 이 문서 전체와 함께 아래 프롬프트를 붙여넣으세요.

```text
이 저장소의 웹앱에서 단과대학·학과가 나오는 모든 곳을 경상국립대학교 2027학년도 대학 정원표(학칙 별표 1) 순서로 정렬해 줘.
규칙, 순서 목록, 정렬 코드, 테스트는 함께 붙인 「단과대학·학과 공식 순서 정렬 이식 가이드」에 다 있어. 목록과 규칙은 문서 그대로 쓰고 임의로 바꾸지 마.

진행 순서:
1. 먼저 코드를 고치지 말고 데이터 흐름부터 조사해. 단과대학/학과 데이터가 어디서 들어오고(DB, API, JSON, 엑셀·CSV 업로드, 하드코딩 상수 등), 어디서 가공되고, 어디서 화면·드롭다운·필터·표·인쇄·PDF·내보내기로 나가는지 찾아서 목록으로 보여 줘.
   - 단과대학/학과를 뜻하는 필드 이름(college, collegeName, dept, department, major, univ, 대학, 학부(과) 등)을 찾고, 실제 값이 문서의 목록 이름과 같은 표기인지(공백, 약칭, '대학' 생략 여부) 확인해 줘.
   - 지금 쓰는 정렬(가나다순 sort, localeCompare, ORDER BY name, id 순, 입력 순서 등)을 모두 찾아 줘.
2. 가이드 3장의 collegeOrder.ts(순서 목록)와 4장의 collegeOrderUtils.ts(정렬 유틸)를 이 저장소 구조에 맞는 위치에 한 번만 추가해. 목록은 한 파일에만 두고, 다른 곳에 단과대학 순서를 다시 적지 마.
   - TypeScript가 아니면 같은 로직으로 옮겨(JS는 타입만 빼면 되고, Python은 6장 참고). 서버와 브라우저가 둘 다 정렬한다면 같은 목록·같은 규칙을 쓰게 해.
3. 1에서 찾은 지점마다 정렬을 적용해. 원칙: 데이터가 "들어오는 곳"(불러오기·저장·업로드 처리)과 "나가는 곳"(화면 목록·드롭다운·내보내기)에서 정렬하고, 기존 가나다순/이름순 정렬은 공식 순서로 바꿔.
   - DB에서 ORDER BY로 정렬하던 곳은 쿼리 결과를 받은 뒤 유틸로 정렬하거나, 꼭 DB에서 해야 하면 같은 목록으로 순위를 매기는 방식(CASE 식 또는 순위 테이블)으로 바꾸되 목록 원본은 하나만 두는 방법을 제안해 줘.
   - 이미 저장된 예전 데이터도 화면에서는 공식 순서로 보이게 해 (읽어 올 때 정렬).
4. 입력·업로드 기능이 있으면, 목록에 없는 단과대학 이름이 들어왔을 때 경고를 보여 줘(저장·공개는 막지 마).
5. 가이드 5장의 테스트를 이 저장소의 테스트 도구로 옮기고, 적용 지점마다 "입력 순서와 관계없이 공식 순서로 나온다"는 테스트를 하나씩 더해. 기존 테스트 중 가나다순을 기대하던 것은 공식 순서로 고쳐.
6. 끝나면 바꾼 파일, 적용한 지점, 표기가 목록과 달라 확인이 필요한 단과대학·학과 이름을 정리해서 알려 줘.
```

> 팁: 대상 앱이 단과대학만 다루고 학과는 없으면 `DEPARTMENT_ORDER`는 그대로 두고 `sortCollegesBy`만 쓰면 됩니다.

---

## 2. 규칙 자세히

### 2.1 순서의 근거
- 출처: **학칙 [별표 1] 2027학년도 대학 정원표** (제6조, 제36조제1항 및 제62조제2항 관련). 정원표에 실린 순서를 그대로 옮겼습니다.
- 학과(모집단위)도 정원표에 실린 순서입니다. 전공이 있는 학부는 `학부 전공` 형식으로 전공 순서도 적혀 있습니다.
- 정원표에 함께 실린 **이전 학년도 모집단위(통폐합 전 이름)**도 남겨 두었습니다. 예전 이름으로 저장된 데이터도 같은 자리에 옵니다.
- `기계공학부`는 공과대학과 우주항공방산대학 양쪽에 있습니다. 학과 순위는 **대학별로** 따로 매기므로 문제없습니다.

### 2.2 이름 비교(표기 변형)
- 비교 전에 모든 공백(일반 공백, 탭, 전각 공백 `U+3000`)과 `*`를 지웁니다. 따라서 `' 인문 대학 '`, `'AI대학　'`, `'공과대학*'`은 모두 목록의 이름과 같다고 봅니다.
- 화면에 보여 주는 이름은 바꾸지 않습니다. 정규화는 **비교할 때만** 합니다.
- 약칭(`공대`, `인문대`)이나 옛 명칭처럼 공백 제거로 맞지 않는 표기는 자동으로 맞추지 않습니다. 대상 앱에 그런 값이 있으면 (a) 데이터를 공식 이름으로 고치거나 (b) 정규화 전에 별칭 표(`{'공대': '공과대학'}`)를 거치게 하세요. 별칭 표를 둔다면 `collegeOrder.ts` 안에 함께 둡니다.

### 2.3 학과 순위 매기기
1. 대학 안에서 이름이 목록과 **정확히 같으면** 그 자리.
2. 아니면 목록의 이름들 중 학과 이름이 **그것으로 시작하는** 것 중 **가장 긴 것**의 자리.
   - `영어영문학부 영어전공` → 정확히 일치 → 그 자리
   - `경영학부 빅데이터전공`(목록에 없음) → `경영학부`로 시작 → `경영학부` 자리
3. 둘 다 아니면 순위 없음(`Infinity`) → 그 대학의 아는 학과들 뒤. 순위가 같은 것끼리는 **원래 순서 유지**(안정 정렬, JS `Array.prototype.sort`는 ES2019부터 안정).

### 2.4 목록에 없는 단과대학
- 순위 `Infinity` → 아는 대학들 **뒤**.
- 모르는 대학이 둘 이상이면 서로 **가나다순**(`localeCompare(…, 'ko')`)으로 정렬해, 평평한 목록에서 같은 대학의 학과들이 흩어지지 않게 묶습니다.
- 입력·업로드 화면이 있으면 경고 문구 예: `단과대학 '미래대학'은(는) 2027학년도 대학 정원표 (학칙 별표 1)에 없는 이름입니다. 표기를 확인해 주세요. (목록에서는 정원표의 대학들 뒤에 놓입니다)` — 경고만 하고 저장·공개는 막지 않습니다.

### 2.5 원본 앱에서 적용한 지점 (참고용)
원본(gnublox-studio)에서는 아래 모든 곳이 같은 유틸을 씁니다. 대상 앱에서도 비슷한 지점을 찾으면 됩니다.

| 지점 | 원본 파일 | 하는 일 |
|---|---|---|
| 데이터 불러오기 | `src/data/CurriculumProvider.tsx` | 서버·내장 JSON을 받은 뒤 `useMemo`로 정렬 (예전에 저장된 데이터도 공식 순서로 보임) |
| 엑셀 검증·변환 | `src/utils/validator.ts` | 결과를 정렬하고, 없는 대학이면 경고 |
| 공개 반영(병합) | `src/utils/merge.ts` | 새 학과가 붙어도 결과를 다시 정렬 |
| 일괄 업로드 결과 | `src/utils/batch.ts` | 파일 순서가 아니라 공식 순서로 결과 표시 |
| JSON 내보내기 | `src/utils/exportJson.ts` | 내보내는 데이터도 정렬 |

---

## 3. 순서 목록: `collegeOrder.ts` (그대로 복사)

> 이 파일이 **유일한 원본**입니다. 대상 앱에 단과대학 순서가 다른 곳(상수, DB 시드, 설정)에 적혀 있다면 이 파일을 참조하도록 바꾸세요.

```ts
/**
 * 경상국립대학교 단과대학·모집단위 공식 순서 (위계 순서)
 *
 * 출처: 학칙 [별표 1] 2027학년도 대학 정원표 (제6조, 제36조제1항 및 제62조제2항 관련)
 * 정원표에 실린 순서를 그대로 옮겼다. 웹앱의 단과대학·학과 순서(뷰어, 입력 화면, 인쇄 목차·간지, 내보내기)는 모두 이 목록을 따른다.
 *
 * 고치는 방법: 새 학년도 정원표가 나오면 이 파일만 고친다.
 * - COLLEGE_ORDER: 단과대학 이름을 정원표 순서대로.
 * - DEPARTMENT_ORDER: 대학마다 모집단위(학부·학과)를 정원표 순서대로. 전공이 있는 학부는 '학부 전공' 형식으로 전공 순서도 적는다.
 * - 이름 비교는 공백을 무시한다. 학과 이름이 목록 이름으로 시작하면(예: '영어영문학부 영어전공') 그 자리로 간다.
 * - 목록에 없는 단과대학·학과는 아는 것들 뒤에, 입력된 순서대로 붙는다. 없는 단과대학은 입력 화면에서 경고로 알린다.
 * - 정원표에 함께 실린 이전 학년도 모집단위(통폐합 전 이름)도 남겨 두어 예전 이름으로 입력해도 같은 자리에 온다.
 */

export const COLLEGE_ORDER_SOURCE = '2027학년도 대학 정원표 (학칙 별표 1)'

export const COLLEGE_ORDER: readonly string[] = [
  '인문대학',
  '사회과학대학',
  '자연과학대학',
  '경영대학',
  '공과대학',
  '농업생명과학대학',
  '법과대학',
  '사범대학',
  '수의과대학',
  '의과대학',
  '간호대학',
  '해양과학대학',
  '약학대학',
  '건설환경공과대학',
  'IT공과대학',
  'AI대학',
  '우주항공방산대학',
  '본부대학',
  '자율전공학부',
]

export const DEPARTMENT_ORDER: Readonly<Record<string, readonly string[]>> = {
  '인문대학': [
    '영어영문학부',
    '영어영문학부 영어영문학전공',
    '영어영문학부 영어전공',
    '국어국문학과',
    '독어독문학과',
    '러시아학과',
    '민속예술무용학과',
    '불어불문학과',
    '사학과',
    '중어중문학과',
    '철학과',
    '한문학과',
  ],
  '사회과학대학': [
    '경제학부',
    '사회복지학부',
    '미디어커뮤니케이션학과',
    '사회학과',
    '심리학과',
    '아동가족학과',
    '정치외교학과',
    '행정학과',
  ],
  '자연과학대학': [
    '생명과학부',
    '수학물리학부',
    '수학물리학부 수학전공',
    '수학물리학부 물리전공',
    '물리학과',
    '수학과',
    '식품영양학과',
    '의류학과',
    '정보통계학과',
    '제약공학과',
    '지질과학과',
    '항노화신소재과학과',
    '화학과',
  ],
  '경영대학': [
    '경영학부',
    '회계세무학부',
    '회계세무학부 회계학전공',
    '회계세무학부 세무학전공',
    '경영정보학과',
    '국제통상학과',
    '산업경영학과(야간/성인학습자과정)',
    '스마트유통물류학과',
  ],
  '공과대학': [
    '기계공학부',
    '기계공학부 기계공학전공',
    '기계공학부 기계설계학전공',
    '건축공학부',
    '건축공학부 건축공학전공',
    '건축공학부 건축시스템공학전공',
    '나노신소재공학부',
    '나노신소재공학부 고분자공학전공',
    '나노신소재공학부 금속재료공학전공',
    '나노신소재공학부 세라믹공학전공',
    '신소재공학부',
    '신소재공학부 고분자공학전공',
    '신소재공학부 금속재료공학전공',
    '신소재공학부 세라믹공학전공',
    '산업시스템공학부',
    '산업시스템공학부 산업공학전공',
    '산업시스템공학부 산업정보공학전공',
    '산업시스템공학부 산업시스템공학전공',
    '건축학과',
    '기계융합공학과',
    '도시공학과',
    '미래자동차공학과',
    '에너지공학과',
    '에너지시스템공학과',
    '토목공학과',
    '화학공학과',
  ],
  '농업생명과학대학': [
    '식품자원경제학과',
    '동물생명융합학부',
    '식품공학부',
    '원예과학부',
    '축산과학부',
    '환경산림과학부',
    '환경산림과학부 산림환경자원학전공',
    '환경산림과학부 산림융복합학전공',
    '농학과',
    '스마트농산업학과',
    '식물의학과',
    '환경생명화학과',
    '환경재료과학과',
    '생물산업기계공학과',
    '지역시스템공학과',
  ],
  '법과대학': [
    '법학부',
    '법학부 법학전공',
    '법학부 법조법학전공',
    '법학과',
  ],
  '사범대학': [
    '교육학과',
    '국어교육과',
    '역사교육과',
    '영어교육과',
    '유아교육과',
    '윤리교육과',
    '일반사회교육과',
    '일어교육과',
    '지리교육과',
    '물리교육과',
    '생물교육과',
    '수학교육과',
    '화학교육과',
    '미술교육과',
    '음악교육과',
    '체육교육과',
  ],
  '수의과대학': [
    '수의예과',
    '수의학과',
  ],
  '의과대학': [
    '의예과',
    '의학과',
  ],
  '간호대학': [
    '간호학과',
  ],
  '해양과학대학': [
    '해양수산경영학과',
    '해양식품생명의학부',
    '해양식품생명의학부 해양식품공학전공',
    '해양식품생명의학부 수산생명의학전공',
    '해양식품공학·수산생명의학부',
    '해양식품공학·수산생명의학부 해양식품공학전공',
    '해양식품공학·수산생명의학부 수산생명의학전공',
    '미래산업융합학과(야간/성인학습자과정)',
    '해양경찰시스템학과',
    '수산생명의학과',
    '해양생명과학과',
    '해양식품공학과',
    '기계시스템공학과',
    '스마트에너지기계공학과',
    '조선해양공학과',
    '해양토목공학과',
    '해양환경공학과',
  ],
  '약학대학': [
    '약학과',
  ],
  '건설환경공과대학': [
    '건설시스템공학과',
    '인테리어재료공학과',
    '조경학과',
    '환경공학과',
    '디자인비즈니스학과',
  ],
  'IT공과대학': [
    '메카트로닉스공학부',
    '메카트로닉스공학부 메카트로닉스공학전공',
    '메카트로닉스공학부 스마트전력공학전공',
    '전자공학부',
    '전자공학부 전자공학전공',
    '전자공학부 융합전자공학전공',
    '반도체공학과',
    '소프트웨어공학과',
    '전기공학과',
    '제어로봇공학과',
    '컴퓨터공학부',
    '컴퓨터공학부 컴퓨터학전공',
    '컴퓨터공학부 ICT융합전공',
    '컴퓨터공학과',
    'AI정보공학과',
  ],
  'AI대학': [
    'AI컴퓨터공학부',
    'AI컴퓨터공학부 컴퓨터공학전공',
    'AI컴퓨터공학부 인공지능전공',
  ],
  '우주항공방산대학': [
    '항공우주공학부',
    '항공우주공학부 항공우주시스템공학전공',
    '항공우주공학부 항공우주모빌리티전공',
    '항공우주공학부 항공우주방산시스템전공',
    '항공우주공학부 항공우주AI응용전공',
    '항공우주공학부 항공우주ICT전공',
    '기계공학부',
    '기계공학부 기계공학전공',
    '기계공학부 기계설계학전공',
  ],
  '본부대학': [
    '휴먼헬스케어학과',
    '스포츠헬스케어학과',
    '글로벌자율전공학부',
    '글로벌자율전공학부 글로벌한국어교육전공',
    '글로벌자율전공학부 글로벌경영전공',
  ],
  '자율전공학부': [
    '인문사회자율전공',
    '자연과학자율전공',
    '자율전공학부',
  ],
}
```

---

## 4. 정렬 유틸: `collegeOrderUtils.ts` (그대로 복사)

원본의 유틸을 **데이터 구조에 매이지 않게** 일반화한 버전입니다. 대상 앱의 필드 이름이 무엇이든 "꺼내는 함수"만 넘기면 됩니다. (import 경로는 대상 앱에 맞게 고치세요.)

```ts
/**
 * 단과대학·학과 공식 순서 정렬 유틸 (데이터 구조에 의존하지 않는 버전)
 * 순서 목록은 collegeOrder.ts 한 곳에서만 관리한다.
 */
import { COLLEGE_ORDER, DEPARTMENT_ORDER } from './collegeOrder'

/** 이름 비교용: 공백(전각 포함)과 각주 표시(*)를 무시한다 */
export const normalizeName = (s: string) => String(s ?? '').replace(/[\s　*]/g, '')

const collegeRanks = new Map(COLLEGE_ORDER.map((name, i) => [normalizeName(name), i]))
const deptRanks = new Map(
  Object.entries(DEPARTMENT_ORDER).map(([college, names]) => {
    const ranks = new Map<string, number>()
    names.forEach((n, i) => {
      if (!ranks.has(normalizeName(n))) ranks.set(normalizeName(n), i) // 같은 이름이 두 번 있으면 앞 자리
    })
    return [normalizeName(college), ranks] as const
  }),
)

/** 공식 목록에 있는 단과대학인가 */
export const isKnownCollege = (name: string) => collegeRanks.has(normalizeName(name))

/** 단과대학 순위 (목록에 없으면 Infinity → 맨 뒤) */
export const collegeRank = (name: string) => collegeRanks.get(normalizeName(name)) ?? Infinity

/**
 * 대학 안에서의 학과 순위.
 * 1) 이름이 목록과 정확히 같으면 그 자리
 * 2) 아니면 목록 이름으로 "시작하는" 것 중 가장 긴 것의 자리 (예: '경영학부 ○○전공' → '경영학부' 자리)
 * 3) 둘 다 없으면 Infinity (그 대학의 아는 학과들 뒤)
 */
export function departmentRank(college: string, name: string): number {
  const ranks = deptRanks.get(normalizeName(college))
  if (!ranks) return Infinity
  const n = normalizeName(name)
  const exact = ranks.get(n)
  if (exact !== undefined) return exact
  let best = Infinity
  let bestLen = 0
  for (const [key, rank] of ranks) {
    if (key.length > bestLen && n.startsWith(key)) {
      best = rank
      bestLen = key.length
    }
  }
  return best
}

const byRank = (a: number, b: number) => (a === b ? 0 : a < b ? -1 : 1)

// 둘 다 목록에 없는 서로 다른 대학은 순위가 같으므로, 같은 대학 학과가 흩어지지 않게 이름순(가나다)으로 묶는다
const unknownCollegeOrder = (a: string, b: string) =>
  normalizeName(a) === normalizeName(b) || isKnownCollege(a) ? 0 : a.localeCompare(b, 'ko')

/** 단과대학 이름 비교 */
export const compareColleges = (a: string, b: string) => byRank(collegeRank(a), collegeRank(b)) || unknownCollegeOrder(a, b)

/** (단과대학, 학과) 비교: 대학 순서 → 대학 안 학과 순서. 같으면 0 (안정 정렬이라 원래 순서 유지) */
export const compareDepartments = (
  a: { college: string; department: string },
  b: { college: string; department: string },
) =>
  compareColleges(a.college, b.college) ||
  byRank(departmentRank(a.college, a.department), departmentRank(b.college, b.department))

/** 대학 이름 목록 또는 대학 객체 목록 정렬 (원본은 그대로) */
export const sortCollegesBy = <T>(list: readonly T[], getCollege: (x: T) => string): T[] =>
  [...list].sort((a, b) => compareColleges(getCollege(a), getCollege(b)))

/** 평평한 학과(또는 과목·모듈 행) 목록 정렬: 대학 → 학과 순 (원본은 그대로) */
export const sortDepartmentsBy = <T>(
  list: readonly T[],
  key: (x: T) => { college: string; department: string },
): T[] => [...list].sort((a, b) => compareDepartments(key(a), key(b)))

/**
 * 중첩 구조 { 대학, 학과[] }[] 정렬: 대학 순서 + 각 대학 안 학과 순서.
 * 예) sortNested(colleges, c => c.name, c => c.departments, d => d.name, (c, ds) => ({ ...c, departments: ds }))
 */
export function sortNested<C, D>(
  colleges: readonly C[],
  collegeName: (c: C) => string,
  departmentsOf: (c: C) => readonly D[],
  departmentName: (d: D) => string,
  withDepartments: (c: C, sorted: D[]) => C,
): C[] {
  return sortCollegesBy(colleges, collegeName).map((c) => {
    const name = collegeName(c)
    const depts = [...departmentsOf(c)].sort((a, b) =>
      byRank(departmentRank(name, departmentName(a)), departmentRank(name, departmentName(b))),
    )
    return withDepartments(c, depts)
  })
}
```

### 4.1 쓰는 법 예시

```ts
// (1) 중첩 구조: [{ name, departments: [{ name }] }]
const sorted = sortNested(
  colleges,
  (c) => c.name,
  (c) => c.departments,
  (d) => d.name,
  (c, departments) => ({ ...c, departments }),
)

// (2) 평평한 목록: 학과·과목·모듈 행 등 [{ collegeName, deptName, ... }]
const rows2 = sortDepartmentsBy(rows, (r) => ({ college: r.collegeName, department: r.deptName }))

// (3) 대학 이름만 있는 드롭다운·필터
const options = sortCollegesBy(collegeNames, (x) => x)

// (4) React: 불러온 데이터를 화면에 쓰기 전에 한 번
const data = useMemo(() => sortNested(raw.colleges, /* ... */), [raw])

// (5) 그룹핑(groupBy)으로 대학별 묶음을 만드는 경우: 묶은 뒤 키 목록을 정렬
const groups = Object.entries(groupBy(rows, (r) => r.college))
const ordered = sortCollegesBy(groups, ([college]) => college)
```

> 주의: `Object.keys()`나 `Map`의 순서에 기대어 대학을 나열하던 코드는 반드시 위 (5)처럼 **명시적으로 정렬**해야 합니다.

### 4.2 DB에서 정렬해야 할 때
가능하면 쿼리 결과를 받아 유틸로 정렬하세요(목록 원본이 하나로 유지됨). 페이지네이션 등으로 DB 정렬이 꼭 필요하면:
- 순위 테이블(`college_order(name, rank)`, `department_order(college, name, rank)`)을 **`collegeOrder.ts`에서 생성하는 시드/마이그레이션 스크립트**로 채우고 `LEFT JOIN … ORDER BY COALESCE(rank, 9999), name`으로 정렬합니다.
- 이 경우 공백 제거 비교는 `REPLACE(name, ' ', '')` 등으로 맞추고, 전공 접두어 규칙(2.3의 2번)은 DB에서 흉내 내기 어려우므로 화면에 내기 전에 유틸로 한 번 더 정렬하는 것을 권장합니다.

---

## 5. 테스트 (Vitest 기준, Jest도 거의 그대로)

```ts
import { describe, expect, it } from 'vitest'
import { COLLEGE_ORDER } from './collegeOrder'
import {
  collegeRank,
  departmentRank,
  isKnownCollege,
  sortCollegesBy,
  sortDepartmentsBy,
  sortNested,
} from './collegeOrderUtils'

describe('단과대학 공식 순서 (2027 정원표)', () => {
  it('정원표 순서를 담고 있다', () => {
    expect(COLLEGE_ORDER[0]).toBe('인문대학')
    expect(COLLEGE_ORDER.indexOf('공과대학')).toBeLessThan(COLLEGE_ORDER.indexOf('농업생명과학대학'))
    expect(COLLEGE_ORDER.at(-1)).toBe('자율전공학부')
    expect(new Set(COLLEGE_ORDER).size).toBe(COLLEGE_ORDER.length)
  })

  it('공백·전각 공백·* 는 무시하고 비교한다', () => {
    expect(isKnownCollege(' 인문 대학 ')).toBe(true)
    expect(isKnownCollege('AI대학　')).toBe(true)
    expect(isKnownCollege('공과대학*')).toBe(true)
    expect(isKnownCollege('미래대학')).toBe(false)
    expect(collegeRank('미래대학')).toBe(Infinity)
  })

  it('학과는 정원표 순서, 전공 이름은 학부(또는 전공) 자리를 따른다', () => {
    expect(departmentRank('인문대학', '영어영문학부 영어전공')).toBeLessThan(departmentRank('인문대학', '국어국문학과'))
    expect(departmentRank('인문대학', '영어영문학부 영어영문학전공')).toBeLessThan(departmentRank('인문대학', '영어영문학부 영어전공'))
    expect(departmentRank('경영대학', '경영학부 새전공')).toBe(departmentRank('경영대학', '경영학부'))
    expect(departmentRank('인문대학', '없는학과')).toBe(Infinity)
  })

  it('중첩 구조: 모르는 대학·학과는 뒤에, 모르는 학과는 입력 순서대로', () => {
    const data = [
      { name: '미래대학', departments: [{ name: 'B' }] },
      { name: '공과대학', departments: [{ name: '화학공학과' }, { name: '새학과' }, { name: '기계공학부' }] },
      { name: '인문대학', departments: [{ name: '사학과' }] },
    ]
    const sorted = sortNested(data, (c) => c.name, (c) => c.departments, (d) => d.name, (c, departments) => ({ ...c, departments }))
    expect(sorted.map((c) => c.name)).toEqual(['인문대학', '공과대학', '미래대학'])
    expect(sorted[1].departments.map((d) => d.name)).toEqual(['기계공학부', '화학공학과', '새학과'])
    expect(data[0].name).toBe('미래대학') // 원본은 바뀌지 않는다
  })

  it('평평한 목록: 대학 → 학과, 목록에 없는 대학끼리는 가나다로 묶인다', () => {
    const rows = [
      { college: '하늘대학', department: 'Y' },
      { college: '미래대학', department: 'X' },
      { college: '사범대학', department: '체육교육과' },
      { college: '하늘대학', department: 'Z' },
      { college: '인문대학', department: '철학과' },
      { college: '사범대학', department: '교육학과' },
    ]
    expect(sortDepartmentsBy(rows, (r) => r).map((r) => `${r.college}/${r.department}`)).toEqual([
      '인문대학/철학과',
      '사범대학/교육학과',
      '사범대학/체육교육과',
      '미래대학/X',
      '하늘대학/Y',
      '하늘대학/Z',
    ])
  })

  it('대학 이름만 있는 목록(드롭다운 등)', () => {
    expect(sortCollegesBy(['AI대학', '간호대학', '인문대학'], (x) => x)).toEqual(['인문대학', '간호대학', 'AI대학'])
  })
})
```

대상 앱의 적용 지점마다 아래 모양의 테스트를 하나씩 더하세요.

```ts
it('<지점 이름>: 입력 순서와 관계없이 공식 순서', () => {
  const result = /* 해당 함수에 [미래대학, 공과대학(화학공학과, 건축학과), 인문대학] 순서로 넣기 */
  expect(/* 대학 이름들 */).toEqual(['인문대학', '공과대학', '미래대학'])
  expect(/* 공과대학 학과 이름들 */).toEqual(['건축학과', '화학공학과'])
})
```

---

## 6. TypeScript가 아닌 경우 (Python 이식판)

JS 프로젝트라면 4장 코드에서 타입 표기만 지우면 됩니다. Python 백엔드라면 아래를 쓰고, `COLLEGE_ORDER`·`DEPARTMENT_ORDER`에는 3장의 목록을 **그대로** 옮기세요(작은따옴표·대괄호 문법이 같아 거의 복사만 하면 됩니다). 가능하면 목록을 JSON 파일 하나로 빼서 TS와 Python이 같은 파일을 읽게 하는 것이 가장 좋습니다.

```python
"""단과대학·학과 공식 순서 정렬 (Python 이식판). COLLEGE_ORDER / DEPARTMENT_ORDER 는 TS 목록과 같은 내용으로 채운다."""
import math
import re
from functools import cmp_to_key

COLLEGE_ORDER: list[str] = []          # collegeOrder.ts 의 COLLEGE_ORDER 를 그대로 옮긴다
DEPARTMENT_ORDER: dict[str, list[str]] = {}  # collegeOrder.ts 의 DEPARTMENT_ORDER 를 그대로 옮긴다


def normalize_name(s) -> str:
    return re.sub(r"[\s　*]", "", str(s or ""))


def _build():
    global _college_ranks, _dept_ranks
    _college_ranks = {normalize_name(n): i for i, n in enumerate(COLLEGE_ORDER)}
    _dept_ranks = {}
    for college, names in DEPARTMENT_ORDER.items():
        ranks: dict[str, int] = {}
        for i, n in enumerate(names):
            ranks.setdefault(normalize_name(n), i)
        _dept_ranks[normalize_name(college)] = ranks


def is_known_college(name) -> bool:
    return normalize_name(name) in _college_ranks


def college_rank(name) -> float:
    return _college_ranks.get(normalize_name(name), math.inf)


def department_rank(college, name) -> float:
    ranks = _dept_ranks.get(normalize_name(college))
    if not ranks:
        return math.inf
    n = normalize_name(name)
    if n in ranks:
        return ranks[n]
    best, best_len = math.inf, 0
    for key, rank in ranks.items():
        if len(key) > best_len and n.startswith(key):
            best, best_len = rank, len(key)
    return best


def _cmp(a, b) -> int:
    return (a > b) - (a < b)


def compare_colleges(a: str, b: str) -> int:
    r = _cmp(college_rank(a), college_rank(b))
    if r or normalize_name(a) == normalize_name(b) or is_known_college(a):
        return r
    return _cmp(a, b)  # 둘 다 모르는 대학: 이름순으로 묶음 (가나다 = 유니코드 순)


def compare_departments(a: tuple[str, str], b: tuple[str, str]) -> int:
    return compare_colleges(a[0], b[0]) or _cmp(department_rank(*a), department_rank(*b))


def sort_departments_by(items, key):
    """key(x) -> (단과대학, 학과). 파이썬 sorted 는 안정 정렬이라 같은 순위는 입력 순서 유지."""
    return sorted(items, key=cmp_to_key(lambda x, y: compare_departments(key(x), key(y))))


def sort_colleges_by(items, key):
    return sorted(items, key=cmp_to_key(lambda x, y: compare_colleges(key(x), key(y))))


_build()  # 목록을 채운 뒤 이 줄이 실행되도록 파일 맨 아래에 둔다
```

```python
rows = sort_departments_by(rows, key=lambda r: (r["college"], r["department"]))
```

---

## 7. 완료 확인 체크리스트

- [ ] 단과대학 순서 목록이 저장소에 **한 곳**에만 있다 (다른 상수·시드는 이 파일을 참조).
- [ ] 데이터가 들어오는 곳(불러오기·업로드·저장)과 나가는 곳(화면 목록·드롭다운·필터·인쇄·PDF·내보내기)이 모두 공식 순서다.
- [ ] 기존의 가나다순·id순 정렬이 남아 있지 않다 (`sort(`, `localeCompare`, `ORDER BY` 검색으로 확인).
- [ ] 이미 저장된 예전 데이터도 화면에서 공식 순서로 보인다.
- [ ] `인문 대학`, `AI대학　`(전각 공백) 같은 표기도 제자리에 온다.
- [ ] 목록에 없는 대학은 뒤에 오고, 입력 화면이 있으면 경고가 뜬다(공개는 막지 않음).
- [ ] `경영학부 ○○전공`처럼 목록에 없는 전공은 해당 학부 자리에 온다.
- [ ] 5장 테스트와 지점별 테스트가 통과한다.

## 8. 새 학년도 정원표가 나오면

`collegeOrder.ts`의 `COLLEGE_ORDER`(단과대학)와 `DEPARTMENT_ORDER`(대학별 모집단위)만 새 정원표 순서로 고치고, `COLLEGE_ORDER_SOURCE`의 학년도 문구를 바꿉니다. 통폐합 전 이름은 지우지 말고 남겨 두면 예전 데이터도 제자리에 옵니다. 여러 웹앱이 같은 목록을 쓴다면, 한 앱에서 고친 파일을 다른 앱에도 똑같이 복사하세요.
