import { expect, it } from 'vitest'
import { publishedCurriculum } from '../data'
import { currentTitle } from './title'
import { DEFAULT_META } from './validator'

it('저장된 예전 기본 제목만 새 제목으로 바꾼다', () => {
  expect(currentTitle('GNUBLOX 교육과정 가이드북')).toBe(DEFAULT_META.title)
  expect(currentTitle(publishedCurriculum.meta.title)).toBe(DEFAULT_META.title)
  expect(currentTitle('간호대학 모듈 안내')).toBe('간호대학 모듈 안내')
})
