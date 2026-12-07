/**
 * 이수체계도(로드맵) 배치 계산. 인쇄 로드맵(4단계)과 Viewer 인터랙티브 로드맵(6단계)이 함께 쓴다.
 */
import type { Course, Department, Module } from '../types/curriculum'

export interface SemesterColumn {
  year: number
  semester: number
  /** '3-1' */
  label: string
  index: number
}

/** 학과 최대 학년에 맞춘 학기 컬럼: 기본 8학기, 5학년 과목이 있으면 10, 6학년이면 12 */
export function roadmapColumns(maxYear: number): SemesterColumn[] {
  const years = Math.min(6, Math.max(4, maxYear))
  const cols: SemesterColumn[] = []
  for (let y = 1; y <= years; y++) {
    for (const s of [1, 2]) cols.push({ year: y, semester: s, label: `${y}-${s}`, index: cols.length })
  }
  return cols
}

export interface PlacedCourse {
  course: Course
  /** 양학기 과목이면 true (첫 학기 칸에 배치하고 '1·2학기'로 표시) */
  bothSemesters: boolean
}

export interface ModuleRoadmapRow {
  module: Module
  /** 컬럼 index → 그 학기에 놓이는 과목 (학년·학기 순) */
  cells: PlacedCourse[][]
  /** 학기 칸에 놓이지 않는 과목 (전학년, 학년 범위 밖) */
  unplaced: Course[]
  /** 과목이 있는 첫·마지막 컬럼 (없으면 -1) */
  firstCol: number
  lastCol: number
}

export function placeModule(module: Module, columns: SemesterColumn[]): ModuleRoadmapRow {
  const cells: PlacedCourse[][] = columns.map(() => [])
  const unplaced: Course[] = []
  for (const course of module.courses) {
    if (course.year === '전학년') {
      unplaced.push(course)
      continue
    }
    const semester = course.semesters[0] ?? 1
    const col = columns.find((c) => c.year === course.year && c.semester === semester)
    if (!col) {
      unplaced.push(course)
      continue
    }
    cells[col.index].push({ course, bothSemesters: course.semesters.length > 1 })
  }
  const occupied = cells.map((c, i) => (c.length ? i : -1)).filter((i) => i >= 0)
  return {
    module,
    cells,
    unplaced,
    firstCol: occupied.length ? occupied[0] : -1,
    lastCol: occupied.length ? occupied[occupied.length - 1] : -1,
  }
}

export function departmentRoadmap(dept: Department) {
  const columns = roadmapColumns(dept.maxYear)
  return { columns, rows: dept.modules.map((m) => placeModule(m, columns)) }
}

/**
 * 흐름선 구간: 컬럼 i 칸에서 선이 어디를 지나는지.
 * - none: 선 없음 / start: 칸 중앙→오른쪽 / through: 칸 전체
 * 마지막 과목 이후로는 진출분야까지 이어지므로 lastCol 오른쪽 칸은 through.
 */
export type FlowSegment = 'none' | 'start' | 'through'

export function flowSegment(row: ModuleRoadmapRow, col: number): FlowSegment {
  if (row.firstCol < 0 || col < row.firstCol) return 'none'
  if (col === row.firstCol) return 'start'
  return 'through'
}
