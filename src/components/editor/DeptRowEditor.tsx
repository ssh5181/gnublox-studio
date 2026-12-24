import { useState } from 'react'
import type { ColumnKey, RawRow, ValidationIssue } from '../../types/curriculum'
import { ISSUE_TYPE_LABEL, SEVERITY_LABEL, sortIssues } from '../../utils/issueReport'
import { outline } from './styles'

interface Props {
  rows: RawRow[]
  issues: ValidationIssue[]
  onCell: (rowNumber: number, column: ColumnKey, value: string) => void
  onDelete: (rowNumber: number) => void
  onDuplicate: (rowNumber: number) => void
}

/** 표에서 고칠 수 있는 칸. 대학·학부(과)는 학과를 나누는 기준이라 여기서는 고치지 않는다 */
const COLUMNS: { key: ColumnKey; label: string; w: string }[] = [
  { key: '모듈구분', label: '구분', w: 'w-14' },
  { key: '모듈코드', label: '모듈코드', w: 'w-20' },
  { key: '모듈명', label: '모듈명', w: 'w-36' },
  { key: '모듈최소인증학점', label: '최소학점', w: 'w-14' },
  { key: '학수번호', label: '학수번호', w: 'w-24' },
  { key: '교과목명', label: '교과목명', w: 'w-40' },
  { key: '이수구분', label: '이수', w: 'w-14' },
  { key: '학점', label: '학점', w: 'w-12' },
  { key: '개설학년', label: '학년', w: 'w-14' },
  { key: '개설학기', label: '학기', w: 'w-14' },
  { key: '모듈내필수', label: '모듈내필수', w: 'w-14' },
  { key: '진출분야(도착점)', label: '진출분야', w: 'w-44' },
  { key: '모듈설명', label: '모듈설명', w: 'w-64' },
  { key: '모듈연번', label: '모듈연번', w: 'w-14' },
  { key: '모듈개설시기', label: '개설시기', w: 'w-24' },
]

const sevStyle = { error: 'bg-red-600 text-white', warning: 'bg-amber-500 text-white', info: 'bg-gnu-grey text-white' }

/** 학과 한 곳의 검증 결과와 행 편집 표. 칸에서 벗어나면(blur) 바로 다시 검증한다 */
export function DeptRowEditor({ rows, issues, onCell, onDelete, onDuplicate }: Props) {
  const [onlyProblems, setOnlyProblems] = useState(false)
  const rowSeverity = new Map<number, 'error' | 'warning'>()
  for (const i of issues) {
    if (!i.rowNumber || i.severity === 'info') continue
    if (rowSeverity.get(i.rowNumber) !== 'error') rowSeverity.set(i.rowNumber, i.severity)
  }
  const shown = onlyProblems ? rows.filter((r) => rowSeverity.has(r.rowNumber)) : rows

  return (
    <div className="space-y-3">
      {issues.length === 0 ? (
        <p className="text-sm font-semibold text-gnu-teal">✓ 발견된 문제가 없습니다.</p>
      ) : (
        <ul className="max-h-56 divide-y divide-ui-line overflow-auto rounded-lg border border-ui-line bg-ui-bg px-3 text-sm">
          {sortIssues(issues).map((i, idx) => (
            <li key={idx} className="flex items-start gap-2 py-1.5">
              <span className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[11px] font-bold ${sevStyle[i.severity]}`}>{SEVERITY_LABEL[i.severity]}</span>
              <span className="shrink-0 rounded border border-ui-line px-1.5 py-0.5 text-[11px]">{ISSUE_TYPE_LABEL[i.type]}</span>
              <span className="min-w-0">
                {i.rowNumber ? (
                  <a href={`#row-${i.rowNumber}`} className="underline decoration-dotted underline-offset-2">
                    {i.message}
                  </a>
                ) : (
                  i.message
                )}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="font-semibold">행 {rows.length}개</span>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={onlyProblems} onChange={(e) => setOnlyProblems(e.target.checked)} className="h-4 w-4 accent-[var(--gnu-blue)]" />
          문제 있는 행만
        </label>
        <span className="text-xs text-ui-ink-muted">칸을 고치고 다른 곳을 누르면 바로 다시 검증합니다. 원본 파일은 바뀌지 않습니다.</span>
      </div>

      <div className="max-h-[32rem] overflow-auto rounded-lg border border-ui-line">
        <table className="min-w-max border-collapse text-xs">
          <thead className="sticky top-0 z-[1] bg-ui-surface">
            <tr className="text-left">
              <th className="border-b border-ui-line px-2 py-1.5">행</th>
              {COLUMNS.map((c) => (
                <th key={c.key} className="border-b border-ui-line px-1 py-1.5 font-semibold">
                  {c.label}
                </th>
              ))}
              <th className="border-b border-ui-line px-2 py-1.5" />
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const sev = rowSeverity.get(r.rowNumber)
              return (
                <tr
                  key={r.rowNumber}
                  id={`row-${r.rowNumber}`}
                  className={`scroll-mt-10 ${sev === 'error' ? 'bg-red-500/10' : sev === 'warning' ? 'bg-amber-500/10' : ''}`}
                >
                  <td className="border-b border-ui-line px-2 py-1 font-mono text-ui-ink-muted">{r.rowNumber}</td>
                  {COLUMNS.map((c) => {
                    const value = r.values[c.key] ?? ''
                    return (
                      <td key={c.key} className="border-b border-ui-line px-0.5 py-0.5">
                        <input
                          // 값이 바뀌면(다시 검증된 뒤) 새로 그린다
                          key={value}
                          defaultValue={value}
                          aria-label={`${r.rowNumber}행 ${c.label}`}
                          onBlur={(e) => e.target.value !== value && onCell(r.rowNumber, c.key, e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                          className={`${c.w} rounded border border-transparent bg-transparent px-1 py-0.5 hover:border-ui-line focus:border-gnu-blue focus:bg-ui-bg focus:outline-none`}
                        />
                      </td>
                    )
                  })}
                  <td className="whitespace-nowrap border-b border-ui-line px-1 py-0.5">
                    <button type="button" className={`${outline} !px-1.5 !py-0.5 !text-xs`} onClick={() => onDuplicate(r.rowNumber)} title="아래에 같은 모듈로 새 행 추가">
                      +행
                    </button>
                    <button
                      type="button"
                      className={`${outline} ml-1 !px-1.5 !py-0.5 !text-xs text-red-600 dark:text-red-400`}
                      onClick={() => onDelete(r.rowNumber)}
                      title="이 행 삭제"
                    >
                      삭제
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
