import { describe, expect, it } from 'vitest'
import type { Course, Module } from '../types/curriculum'
import { flowSegment, placeModule, roadmapColumns } from './roadmap'

const course = (name: string, year: Course['year'], semesters: number[]): Course => ({
  key: name, code: name, name, category: '전선', credits: 3, year, semesters,
  isNew: false, isCoreInModule: false, sharedModuleCodes: [],
})
const mod = (courses: Course[]): Module => ({
  code: '연구A', name: 'm', kind: '선택', career: '연구', minCredits: 9, totalCredits: 9, destination: '', description: '', courses,
})

describe('roadmap', () => {
  it('학년에 따라 8/10/12학기 컬럼을 만든다', () => {
    expect(roadmapColumns(4).map((c) => c.label)).toEqual(['1-1', '1-2', '2-1', '2-2', '3-1', '3-2', '4-1', '4-2'])
    expect(roadmapColumns(5)).toHaveLength(10)
    expect(roadmapColumns(6)).toHaveLength(12)
    expect(roadmapColumns(2)).toHaveLength(8)
  })

  it('과목을 학기 칸에 놓고, 양학기는 첫 학기에, 전학년은 따로 모은다', () => {
    const cols = roadmapColumns(4)
    const row = placeModule(mod([course('a', 2, [2]), course('b', 3, [1, 2]), course('c', '전학년', [1]), course('d', 2, [2])]), cols)
    expect(row.cells[3].map((p) => p.course.name)).toEqual(['a', 'd'])
    expect(row.cells[4]).toEqual([{ course: expect.objectContaining({ name: 'b' }), bothSemesters: true }])
    expect(row.unplaced.map((c) => c.name)).toEqual(['c'])
    expect([row.firstCol, row.lastCol]).toEqual([3, 4])
  })

  it('흐름선은 첫 과목 칸에서 시작해 진출분야까지 이어진다', () => {
    const row = placeModule(mod([course('a', 2, [1]), course('b', 3, [2])]), roadmapColumns(4))
    expect([1, 2, 3, 5, 7].map((c) => flowSegment(row, c))).toEqual(['none', 'start', 'through', 'through', 'through'])
    const empty = placeModule(mod([course('c', '전학년', [1])]), roadmapColumns(4))
    expect(flowSegment(empty, 0)).toBe('none')
  })
})
