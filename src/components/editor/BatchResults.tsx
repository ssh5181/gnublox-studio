import { Fragment } from 'react'
import type { ColumnKey } from '../../types/curriculum'
import { hasChanges, rowsOfDept, type BatchDept, type BatchResult } from '../../utils/batch'
import { describeDiff } from '../../utils/deptDiff'
import { downloadIssuesXlsx, safeFileName } from '../../utils/issueReport'
import { DeptRowEditor } from './DeptRowEditor'
import { CountBadge } from './ui'
import { outline, panel } from './styles'

interface Props {
  batch: BatchResult
  picked: (d: BatchDept) => boolean
  onPick: (d: BatchDept, on: boolean) => void
  onPickAll: (on: boolean) => void
  expanded: string | null
  onExpand: (key: string | null) => void
  onRemoveFile: (fileId: string) => void
  onCell: (fileId: string, rowNumber: number, column: ColumnKey, value: string) => void
  onDeleteRow: (fileId: string, rowNumber: number) => void
  onDuplicateRow: (fileId: string, rowNumber: number) => void
}

const today = () => new Date().toISOString().slice(0, 10)

function status(d: BatchDept) {
  if (d.errors) return { text: '보완 필요', cls: 'text-red-600 dark:text-red-400' }
  if (!hasChanges(d)) return { text: '변경 없음', cls: 'text-ui-ink-muted' }
  if (d.warnings) return { text: '공개 가능(경고 확인)', cls: 'text-amber-600 dark:text-amber-400' }
  return { text: '공개 가능', cls: 'text-gnu-teal' }
}

/** ② 학과별 검증 결과: 한 화면에서 모든 학과의 오류·경고·변경 내용을 보고, 펼쳐서 바로 고친다 */
export function BatchResults({ batch, picked, onPick, onPickAll, expanded, onExpand, onRemoveFile, onCell, onDeleteRow, onDuplicateRow }: Props) {
  const { depts, files } = batch
  const withProblems = depts.filter((d) => d.errors || d.warnings)
  const errorDepts = depts.filter((d) => d.errors).length
  const pickable = depts.filter((d) => d.errors === 0)
  const allPicked = pickable.length > 0 && pickable.every(picked)

  return (
    <section className={panel} aria-labelledby="batch-results-title">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="batch-results-title" className="mr-auto text-lg font-bold">
          ② 학과별 검증 결과
          <span className="ml-2 text-sm font-normal text-ui-ink-muted">
            파일 {files.length}개 · 학과 {depts.length}곳 · 보완 필요 {errorDepts}곳
          </span>
        </h2>
        <button
          type="button"
          className={outline}
          disabled={withProblems.length === 0}
          onClick={() => downloadIssuesXlsx(depts, `GNUBLOX_검증결과_${today()}.xlsx`)}
          title="학과별 요약과 오류·경고 목록을 엑셀로 받습니다 (학과 보완 요청용)"
        >
          전체 검증 결과 엑셀
        </button>
      </div>

      {files.some((f) => f.issues.length > 0 || f.deptKeys.length === 0) && (
        <ul className="mt-3 space-y-1 text-sm">
          {files
            .filter((f) => f.issues.length > 0 || f.deptKeys.length === 0)
            .map((f) => (
              <li key={f.file.id} className="rounded-lg bg-red-500/10 px-3 py-1.5 text-red-700 dark:text-red-300">
                <b>{f.file.name}</b>: {f.issues.map((i) => i.message).join(' ') || '학과를 찾지 못했습니다.'}
                <button type="button" className="ml-2 text-xs underline" onClick={() => onRemoveFile(f.file.id)}>
                  목록에서 빼기
                </button>
              </li>
            ))}
        </ul>
      )}

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[46rem] table-fixed border-collapse text-sm">
          <colgroup>
            <col className="w-8" />
            <col className="w-[22%]" />
            <col className="w-[16%]" />
            <col />
            <col className="w-12" />
            <col className="w-12" />
            <col className="w-28" />
            <col className="w-44" />
          </colgroup>
          <thead>
            <tr className="border-b border-ui-line text-left text-xs text-ui-ink-muted">
              <th className="w-8 py-2">
                <input
                  type="checkbox"
                  aria-label="공개 가능한 학과 모두 선택"
                  checked={allPicked}
                  disabled={pickable.length === 0}
                  onChange={(e) => onPickAll(e.target.checked)}
                  className="h-4 w-4 accent-[var(--gnu-blue)]"
                />
              </th>
              <th className="py-2">대학 · 학과</th>
              <th className="py-2">파일</th>
              <th className="py-2">공개본 대비</th>
              <th className="py-2 text-center">오류</th>
              <th className="py-2 text-center">경고</th>
              <th className="py-2">상태</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody>
            {depts.map((d) => {
              const s = status(d)
              const open = expanded === d.key
              const file = files.find((f) => f.file.id === d.fileId)!.file
              return (
                <Fragment key={d.key}>
                  <tr className={`border-b border-ui-line align-top ${open ? 'bg-ui-hover' : ''}`}>
                    <td className="py-2">
                      <input
                        type="checkbox"
                        aria-label={`${d.dept.name} 공개 반영`}
                        disabled={d.errors > 0}
                        checked={d.errors === 0 && picked(d)}
                        onChange={(e) => onPick(d, e.target.checked)}
                        className="h-4 w-4 accent-[var(--gnu-blue)]"
                      />
                    </td>
                    <td className="py-2 pr-2">
                      <div className="font-semibold">{d.dept.name}</div>
                      <div className="text-xs text-ui-ink-muted">{d.dept.college}</div>
                    </td>
                    <td className="max-w-[12rem] py-2 pr-2 text-xs">
                      <div className="truncate" title={d.fileName}>
                        {d.origin === 'published' ? '공개본에서 불러옴' : d.fileName}
                      </div>
                      <button type="button" className="text-ui-ink-muted underline" onClick={() => onRemoveFile(d.fileId)}>
                        파일 빼기
                      </button>
                    </td>
                    <td className="py-2 pr-2 text-xs">{describeDiff(d.diff)}</td>
                    <td className="py-2 text-center">
                      <CountBadge n={d.errors} tone="error" />
                    </td>
                    <td className="py-2 text-center">
                      <CountBadge n={d.warnings} tone="warning" />
                    </td>
                    <td className={`py-2 pr-2 text-xs font-semibold ${s.cls}`}>{s.text}</td>
                    <td className="whitespace-nowrap py-2 text-right">
                      {(d.errors > 0 || d.warnings > 0) && (
                        <button
                          type="button"
                          className={`${outline} !px-2 !text-xs`}
                          onClick={() => downloadIssuesXlsx([d], `GNUBLOX_검증결과_${safeFileName(d.dept.name)}_${today()}.xlsx`)}
                          title="이 학과의 오류·경고 목록 (학과에 보완 요청할 때 첨부)"
                        >
                          결과 엑셀
                        </button>
                      )}
                      <button type="button" className={`${outline} ml-1 !px-2 !text-xs`} aria-expanded={open} onClick={() => onExpand(open ? null : d.key)}>
                        {open ? '접기' : '보기·수정'}
                      </button>
                    </td>
                  </tr>
                  {open && (
                    <tr className="border-b border-ui-line">
                      <td colSpan={8} className="py-3">
                        <DeptRowEditor
                          rows={rowsOfDept(file.parsed, d.dept)}
                          issues={d.issues}
                          onCell={(row, col, v) => onCell(d.fileId, row, col, v)}
                          onDelete={(row) => onDeleteRow(d.fileId, row)}
                          onDuplicate={(row) => onDuplicateRow(d.fileId, row)}
                        />
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
