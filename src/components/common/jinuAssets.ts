/**
 * 경상국립대학교 공식 캐릭터 '지누' (GNU Character Design Development Manual 원본 벡터).
 * 매뉴얼 규정상 응용동작은 수록 데이터를 그대로 써야 하므로 색·형태를 바꾸지 않고 잘라 내기만 했다.
 *
 * 포즈마다 역할을 하나로 고정한다. 학생이 포즈만 봐도 무슨 안내인지 알 수 있게 하기 위함이다.
 * - hello  (AS-I 01 희·기쁨)  인사·환영: 표지, 웹 첫 화면
 * - study  (AS-I 02 교육)     설명·팁: 가이드북 3쪽, 이수 시뮬레이터 안내
 * - guide  (BS-01 조합형 2D)   안내·질문: FAQ, 검색 결과 없음
 *   (단과대학별 응용동작은 각 단과대 시그니처라 쓰지 않는다)
 */
export type JinuPose = 'hello' | 'study' | 'guide'

export const JINU_SRC: Record<JinuPose, string> = {
  hello: '/assets/jinu/jinu-hello.svg',
  study: '/assets/jinu/jinu-study.svg',
  guide: '/assets/jinu/jinu-guide.svg',
}

/** 원본 잘라 낸 영역의 가로:세로 비율 */
export const JINU_ASPECT: Record<JinuPose, number> = {
  hello: 175 / 187,
  study: 178 / 155,
  guide: 239 / 279,
}
