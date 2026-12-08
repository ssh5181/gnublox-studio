/** 입력 화면 공용 스타일 */
export const panel = 'rounded-xl border border-ui-line bg-ui-surface p-4'
export const btn = 'rounded-lg px-3 py-1.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40'
export const primary = `${btn} bg-gnu-blue text-white hover:brightness-110`
export const outline = `${btn} border border-ui-line hover:bg-ui-hover`
export const field = 'w-full rounded-lg border border-ui-line bg-ui-bg px-2.5 py-1.5 text-sm focus:border-gnu-blue focus:outline-none'

export const formatTime = (iso: string) => new Date(iso).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })
