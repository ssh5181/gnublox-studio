import type { Course, Module } from '../../types/curriculum'

/** 로드맵·모듈 카드에서 같은 과목을 함께 강조하기 위한 상태 */
export interface CourseFocus {
  key: string
  /** 툴팁을 띄울 칸: `${module.code}|${course.key}` */
  instance: string
  course: Course
  module: Module
  /** 툴팁 위치 (화면 좌표) */
  rect?: { left: number; top: number; bottom: number; width: number }
  /** 클릭(탭)으로 고정했는지 */
  pinned: boolean
}

export type CareerFilterValue = '전체' | '연구' | '취업' | '창업'

export const deptPath = (id: string) => `/dept/${encodeURIComponent(id)}`
