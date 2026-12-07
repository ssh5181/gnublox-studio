import { describe, expect, it } from 'vitest'
import { publishedCurriculum as data } from '../data'
import { moduleProgress, searchCurriculum } from './viewer'

const dept = data.colleges[0].departments[0]
const mod = (code: string) => dept.modules.find((m) => m.code === code)!

describe('searchCurriculum', () => {
  it('학과·모듈·교과목·진출분야를 공백·대소문자 무시로 찾는다', () => {
    expect(searchCurriculum(data, '영어 영문')[0].reasons).toContain('학과')
    expect(searchCurriculum(data, '항공')[0].reasons.some((r) => r.startsWith('모듈 취업B'))).toBe(true)
    expect(searchCurriculum(data, 'pbl', 10)[0].reasons.filter((r) => r.startsWith('교과목')).length).toBeGreaterThan(1)
    expect(searchCurriculum(data, '대사관')[0].reasons[0]).toMatch(/^진출분야/)
    expect(searchCurriculum(data, '없는단어')).toEqual([])
    expect(searchCurriculum(data, '  ')).toEqual([])
  })
})

describe('moduleProgress', () => {
  it('선택 학점을 합산하고 최소인증학점 충족 시 인증으로 본다', () => {
    const a = mod('취업A')
    const keys = a.courses.map((c) => c.key)
    expect(moduleProgress(a, new Set())).toMatchObject({ earned: 0, certified: false, ratio: 0 })
    expect(moduleProgress(a, new Set(keys.slice(0, 2)))).toMatchObject({ earned: 6, required: 9, certified: false })
    expect(moduleProgress(a, new Set(keys))).toMatchObject({ earned: 9, ratio: 1, certified: true })
  })

  it('공통 편성 과목은 여러 모듈에 함께 반영된다', () => {
    const shared = mod('취업A').courses.find((c) => c.sharedModuleCodes.includes('취업C'))!
    const selected = new Set([shared.key])
    expect(moduleProgress(mod('취업A'), selected).earned).toBe(3)
    expect(moduleProgress(mod('취업C'), selected).earned).toBe(3)
    expect(moduleProgress(mod('취업B'), selected).earned).toBe(0)
  })
})
