/** 이름을 바꾸기 전 기본 제목. 서버 공개본과 브라우저 출력 설정에 저장되어 있을 수 있다 */
const OLD_DEFAULT_TITLE = 'GNUBLOX 교육과정 가이드북'
const DEFAULT_TITLE = 'GNUBLOX 교육과정 가이드'

/** 저장된 예전 기본 제목을 새 제목으로 읽는다. 담당자가 직접 고친 제목은 그대로 둔다 */
export const currentTitle = (title: string) => (title === OLD_DEFAULT_TITLE ? DEFAULT_TITLE : title)
