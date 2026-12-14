/**
 * 학과 배포용 입력 양식(엑셀)의 작성 안내 문구.
 * "빈 양식 받기"와 공개본 내려받기에서 '0. 작성안내' 시트, 입력 시트의 힌트 행, 헤더 메모, '작성예시' 시트를 만든다.
 * 열 이름은 excelParser의 REQUIRED_COLUMNS·OPTIONAL_COLUMNS와 같아야 한다 (exportXlsx.test에서 확인).
 */
import type { ColumnKey } from '../types/curriculum'

export interface ColumnGuide {
  /** 누가 적는가 */
  writer: '학과' | '학과(선택)' | '본부'
  /** 입력 시트 헤더 바로 위에 보이는 한 줄 힌트 */
  hint: string
  /** 작성안내 시트와 헤더 메모에 쓰는 입력 규칙 */
  rule: string
  example: string
  /** 결과보고서 서식의 연결 항목 */
  report: string
}

export const COLUMN_GUIDE: Record<ColumnKey, ColumnGuide> = {
  연번: {
    writer: '본부',
    hint: '본부 기재(비워 두세요)',
    rule: '본부가 취합하며 매깁니다. 비워 두세요.',
    example: '',
    report: '',
  },
  대학: {
    writer: '학과',
    hint: '모든 행에 반복',
    rule: '단과대학 정식 명칭. 모든 행에 똑같이 적습니다.',
    example: '인문대학',
    report: '표지',
  },
  '학부(과)': {
    writer: '학과',
    hint: '모든 행에 반복',
    rule: '학부(과)·전공 정식 명칭. 모든 행에 똑같이 적습니다.',
    example: '영어영문학부 영어전공',
    report: '표지 (OO학부(과))',
  },
  모듈구분: {
    writer: '학과',
    hint: '필수 / 선택',
    rule: "'필수' 또는 '선택'. 모든 학생이 이수하는 공통 모듈은 필수, 특정 진로용 심화 모듈은 선택.",
    example: '선택',
    report: 'Ⅲ-2.1 모듈 구분(필수/선택)',
  },
  모듈코드: {
    writer: '학과',
    hint: '진로유형+영문 (예: 취업A)',
    rule: "진로 유형(연구·취업·창업) 뒤에 영문 대문자를 붙입니다. 예: 연구A, 취업A, 취업B, 창업A. 웹 가이드는 앞 글자로 진로를 나누므로, 보고서의 'C-1' 같은 표기는 쓰지 마세요. 공통 필수 모듈이나 그 밖의 진로(예: 공통A, 글로벌A)는 '기타' 진로로 묶입니다. 같은 모듈의 모든 행에 똑같이 적습니다.",
    example: '취업A',
    report: 'Ⅲ-2.1 진로 유형 / 4.1 연계 진로',
  },
  모듈명: {
    writer: '학과',
    hint: '직무 지향 명칭',
    rule: "도착점이 드러나는 직무 중심 명칭(예: 산업 데이터 분석). '전공선택1', '심화과정A' 같은 명칭은 피합니다. 같은 모듈의 모든 행에 똑같이 적습니다.",
    example: '외교·통역·공공 영어통번역',
    report: 'Ⅲ-2.1 도출 모듈명 / 4.1 모듈명',
  },
  모듈최소인증학점: {
    writer: '학과',
    hint: '숫자 (9~15)',
    rule: '모듈 이수를 인증받는 최소 학점. 숫자만 적습니다(9~15). 같은 모듈의 모든 행에 똑같이 적습니다.',
    example: '9',
    report: "Ⅲ-4.1 '○학점 이상 이수 시 모듈 이수 인증'",
  },
  학수번호: {
    writer: '학과',
    hint: "8자리 / 신설은 '신설'",
    rule: "기존 교과목은 학수번호 8자리. 새로 만드는 교과목은 '신설'이라고 적습니다.",
    example: '11026828',
    report: 'Ⅲ-3.1 교과목 매트릭스',
  },
  교과목명: {
    writer: '학과',
    hint: '한 행에 교과목 하나',
    rule: '교과목 하나에 한 행. 같은 과목을 여러 모듈에 넣으면 모듈마다 한 행씩 적습니다.',
    example: '영어통번역의이론과실제',
    report: 'Ⅲ-4.1 모듈 구성 교과목',
  },
  이수구분: {
    writer: '학과',
    hint: '전필 / 전선',
    rule: "'전필' 또는 '전선'만 씁니다. 그 밖의 값은 오류로 처리되어 공개에서 빠집니다.",
    example: '전선',
    report: 'Ⅲ-4.1 이수구분',
  },
  학점: {
    writer: '학과',
    hint: '숫자',
    rule: '교과목 학점. 숫자만 적습니다.',
    example: '3',
    report: 'Ⅲ-4.1 학점',
  },
  개설학년: {
    writer: '학과',
    hint: '1~4 또는 전학년',
    rule: "숫자(1~6) 또는 '전학년'.",
    example: '2',
    report: 'Ⅲ-4.1 개설 학년-학기',
  },
  개설학기: {
    writer: '학과',
    hint: '1 / 2 / 1,2',
    rule: "1, 2, 또는 양학기면 '1,2'.",
    example: '1',
    report: 'Ⅲ-4.1 개설 학년-학기',
  },
  '진출분야(도착점)': {
    writer: '학과',
    hint: '같은 모듈은 똑같이',
    rule: '모듈을 이수한 학생이 진출하는 직무·분야. 같은 모듈의 모든 행에 똑같이 적습니다(첫 행을 복사해 붙여 넣기).',
    example: '대사관 직원, 공무원, 통역사 등 외교·공공 분야',
    report: 'Ⅲ-2.1 진로 유형 / 4.1 연계 진로',
  },
  모듈설명: {
    writer: '학과',
    hint: '2~3줄, 같은 모듈은 똑같이',
    rule: '모듈을 이수하면 갖추게 되는 능력을 2~3줄로. 같은 모듈의 모든 행에 똑같이 적습니다(첫 행을 복사해 붙여 넣기).',
    example: '영어통번역 핵심 모듈. 통번역 이론과 실무를 익히고 AI 번역 감수 역량을 갖춤.',
    report: 'Ⅲ-4.1 모듈 교육목표',
  },
  모듈내필수: {
    writer: '학과(선택)',
    hint: 'O 또는 빈칸',
    rule: "모듈 안에서 반드시 들어야 하는 교과목이면 'O', 아니면 비워 둡니다.",
    example: 'O',
    report: 'Ⅲ-4.1 모듈 구성 교과목',
  },
  모듈연번: {
    writer: '본부',
    hint: '본부 기재(비워 두세요)',
    rule: '본부가 전체 모듈에 일련번호를 매깁니다. 비워 두세요.',
    example: '',
    report: '',
  },
  모듈개설시기: {
    writer: '본부',
    hint: '본부 기재(비워 두세요)',
    rule: '본부가 모듈 운영 시작 학기를 적습니다(예: 2027.1학기). 비워 두세요.',
    example: '',
    report: '',
  },
}

/** 작성안내 시트 위쪽의 작성 원칙 */
export const GUIDE_PRINCIPLES: string[] = [
  "① '1. 모듈편성표_입력' 시트에만 적습니다. 3행(열 이름) 아래 4행부터 입력합니다.",
  '② 한 행에 교과목 하나를 적습니다. 교과목 3개로 이뤄진 모듈은 3행이 됩니다.',
  '③ 같은 교과목을 여러 모듈에 넣으면 모듈마다 한 행씩 적습니다.',
  '④ 모듈 정보(모듈구분·모듈코드·모듈명·모듈최소인증학점·진출분야·모듈설명)는 같은 모듈의 모든 행에 똑같이 적습니다. 첫 행을 복사해 붙여 넣으면 됩니다.',
  "⑤ '본부 기재' 열(연번·모듈연번·모듈개설시기)은 비워 둡니다.",
  '⑥ 1~3행(제목·힌트·열 이름)과 열 순서는 바꾸거나 지우지 마세요. 시트 이름도 그대로 둡니다.',
  "⑦ '작성예시' 시트는 참고용입니다. 업로드할 때 읽지 않으므로 지우지 않아도 됩니다.",
  '⑧ 결과보고서 Ⅲ-2.1(진로 맞춤형 모듈 설정)·Ⅲ-4.1(모듈 명세서)과 내용이 같아야 합니다.',
]

/** 작성예시 시트 (영어영문학부 영어전공 공개본 일부) */
export const EXAMPLE_DEPT = { college: '인문대학', name: '영어영문학부 영어전공' }

export interface ExampleModule {
  kind: string
  code: string
  name: string
  minCredits: number
  destination: string
  description: string
  courses: { code: string; name: string; category: string; credits: number; year: string; semester: string; core?: boolean }[]
}

export const EXAMPLE_MODULES: ExampleModule[] = [
  {
    kind: '선택',
    code: '취업A',
    name: '외교·통역·공공 영어통번역',
    minCredits: 9,
    destination: '대사관 직원, 공무원, 통역사 등 외교·공공 분야',
    description:
      '영어통번역 핵심 모듈. 통번역 이론과 국제행사·비즈니스 통번역, 직업별 통번역 실무를 익히고 AI 번역 포스트에디팅·감수 역량을 갖춤.',
    courses: [
      { code: '11026828', name: '영어통번역의이론과실제', category: '전선', credits: 3, year: '2', semester: '1' },
      { code: '11027491', name: '국제행사및비즈니스영어통번역', category: '전선', credits: 3, year: '2', semester: '2' },
      { code: '신설', name: 'AI활용직업별영어통번역연습', category: '전선', credits: 3, year: '3', semester: '1' },
    ],
  },
  {
    kind: '선택',
    code: '취업D',
    name: '영어교육 PBL',
    minCredits: 9,
    destination: '영어교사 등 영어교육 분야',
    description:
      '영어교육 핵심 모듈. 어휘학습·발표·토론·문해력 PBL 수업을 통해 영어교육 실천 역량과 AI 튜터링·학습자료 활용 역량을 갖춤.',
    courses: [
      { code: '11026821', name: '뇌기반영어어휘학습PBL', category: '전선', credits: 3, year: '2', semester: '2' },
      { code: '11021509', name: '영어프리젠테이션PBL', category: '전필', credits: 3, year: '3', semester: '2' },
      { code: '11026822', name: '영어발표와토론PBL', category: '전선', credits: 3, year: '4', semester: '1' },
      { code: '신설', name: 'AI시대영어문해력PBL', category: '전선', credits: 3, year: '4', semester: '2' },
    ],
  },
]
