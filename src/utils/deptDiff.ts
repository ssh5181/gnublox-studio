/** 공개본과 초안을 비교한 요약 (검토 화면용) */
import type { Department } from '../types/curriculum'

export interface DeptDiff {
  isNew: boolean
  added: string[]
  removed: string[]
  changed: string[]
  courseDelta: number
}

const courseCount = (d?: Department) => new Set(d?.modules.flatMap((m) => m.courses.map((c) => c.key)) ?? []).size

export function diffDepartment(before: Department | undefined, after: Department): DeptDiff {
  const prev = new Map((before?.modules ?? []).map((m) => [m.code, JSON.stringify(m)]))
  const next = new Map(after.modules.map((m) => [m.code, JSON.stringify(m)]))
  return {
    isNew: !before,
    added: [...next.keys()].filter((k) => !prev.has(k)),
    removed: [...prev.keys()].filter((k) => !next.has(k)),
    changed: [...next.keys()].filter((k) => prev.has(k) && prev.get(k) !== next.get(k)),
    courseDelta: courseCount(after) - courseCount(before),
  }
}

export function describeDiff(d: DeptDiff): string {
  if (d.isNew) return '새 학과'
  const parts = [
    d.added.length && `모듈 추가 ${d.added.join(', ')}`,
    d.removed.length && `모듈 삭제 ${d.removed.join(', ')}`,
    d.changed.length && `모듈 변경 ${d.changed.join(', ')}`,
    d.courseDelta && `교과목 ${d.courseDelta > 0 ? '+' : ''}${d.courseDelta}`,
  ].filter(Boolean)
  return parts.length ? parts.join(' · ') : '바뀐 내용 없음'
}
