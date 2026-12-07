import type { CurriculumData } from '../types/curriculum'
import published from './published-curriculum.json'

/** Viewer 모드가 읽는 유일한 데이터 소스 (정적 배포 JSON) */
export const publishedCurriculum = published as CurriculumData
