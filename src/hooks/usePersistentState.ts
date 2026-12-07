import { useEffect, useState } from 'react'

/** localStorage에 저장되는 상태 (출력 설정 등 작은 값 전용. 업로드 데이터는 저장하지 않는다) */
export function usePersistentState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? { ...initial, ...JSON.parse(raw) } : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* 저장 공간이 없거나 비공개 모드 */
    }
  }, [key, value])
  return [value, setValue] as const
}
