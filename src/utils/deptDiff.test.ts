import { describe, expect, it } from 'vitest'
import { publishedCurriculum } from '../data'
import { describeDiff, diffDepartment } from './deptDiff'

const dept = publishedCurriculum.colleges[0].departments[0]

describe('diffDepartment', () => {
  it('모듈 추가·삭제·변경을 찾는다', () => {
    expect(describeDiff(diffDepartment(dept, dept))).toBe('바뀐 내용 없음')
    expect(describeDiff(diffDepartment(undefined, dept))).toBe('새 학과')
    const [a, ...rest] = dept.modules
    const after = { ...dept, modules: [...rest.map((m, i) => (i === 0 ? { ...m, name: '변경' } : m)), { ...a, code: '연구A' }] }
    const d = diffDepartment(dept, after)
    expect(d).toMatchObject({ added: ['연구A'], removed: [a.code], changed: [rest[0].code] })
  })
})
