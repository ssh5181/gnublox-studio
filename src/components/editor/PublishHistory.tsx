import { useState } from 'react'
import type { PublishLogEntry } from '../../editor/editorApi'
import { formatTime, outline, panel } from './styles'

interface Props {
  entries: PublishLogEntry[] | null
  error: string
  onRefresh: () => void
}

const PAGE = 10

/** 반영 이력: 누가·언제·어떤 공문으로·어느 학과를 바꿨는지 */
export function PublishHistory({ entries, error, onRefresh }: Props) {
  const [limit, setLimit] = useState(PAGE)
  return (
    <section className={panel} aria-labelledby="history-title">
      <div className="flex items-center gap-2">
        <h2 id="history-title" className="mr-auto text-lg font-bold">
          반영 이력 {entries && <span className="text-sm font-normal text-ui-ink-muted">{entries.length}건</span>}
        </h2>
        <button type="button" className={outline} onClick={onRefresh}>
          새로고침
        </button>
      </div>
      {error ? (
        <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : !entries ? (
        <p className="mt-3 text-sm text-ui-ink-muted">불러오는 중…</p>
      ) : entries.length === 0 ? (
        <p className="mt-3 text-sm text-ui-ink-muted">아직 반영 이력이 없습니다.</p>
      ) : (
        <>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[40rem] border-collapse text-sm">
              <thead>
                <tr className="border-b border-ui-line text-left text-xs text-ui-ink-muted">
                  <th className="py-2 pr-2">반영 일시</th>
                  <th className="py-2 pr-2">담당자</th>
                  <th className="py-2 pr-2">공문</th>
                  <th className="py-2">바뀐 학과</th>
                </tr>
              </thead>
              <tbody>
                {entries.slice(0, limit).map((e) => (
                  <tr key={e.id} className="border-b border-ui-line align-top">
                    <td className="whitespace-nowrap py-2 pr-2">{formatTime(e.at)}</td>
                    <td className="py-2 pr-2">
                      {e.by}
                      {e.by !== e.account && <div className="text-xs text-ui-ink-muted">{e.account}</div>}
                    </td>
                    <td className="py-2 pr-2 text-xs">
                      {e.receiptNo || e.receiptDate ? (
                        <>
                          <div>{e.receiptNo ?? '-'}</div>
                          {e.receiptDate && <div className="text-ui-ink-muted">접수 {e.receiptDate}</div>}
                        </>
                      ) : (
                        <span className="text-ui-ink-muted">-</span>
                      )}
                    </td>
                    <td className="py-2">
                      <ul className="space-y-0.5">
                        {e.departments.map((d) => (
                          <li key={d.id}>
                            <b>{d.name}</b> <span className="text-xs text-ui-ink-muted">{d.change}</span>
                          </li>
                        ))}
                      </ul>
                      {e.note && <div className="mt-1 text-xs text-ui-ink-muted">메모: {e.note}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {entries.length > limit && (
            <button type="button" className={`${outline} mt-2`} onClick={() => setLimit((n) => n + PAGE)}>
              더 보기
            </button>
          )}
        </>
      )}
    </section>
  )
}
