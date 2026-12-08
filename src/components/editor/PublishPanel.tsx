import { useState } from 'react'
import type { PublishRecord } from '../../editor/editorApi'
import type { BatchDept } from '../../utils/batch'
import { describeDiff } from '../../utils/deptDiff'
import { usePersistentState } from '../../hooks/usePersistentState'
import { Notice } from './ui'
import { field, outline, panel, primary } from './styles'

interface Props {
  selected: BatchDept[]
  meta: { academicYear: string; title: string }
  busy: boolean
  message: { tone: 'ok' | 'error'; text: string } | null
  onPublish: (record: PublishRecord) => Promise<boolean>
}

/** ④ 공개 반영: 선택한 학과를 한 번에 공개하고, 공문 정보와 함께 이력을 남긴다 */
export function PublishPanel({ selected, meta, busy, message, onPublish }: Props) {
  // 담당자 이름은 다음에도 쓰도록 이 브라우저에 기억한다
  const [who, setWho] = usePersistentState('gnublox.editor.publisher', { by: '' })
  const [receiptNo, setReceiptNo] = useState('')
  const [receiptDate, setReceiptDate] = useState('')
  const [note, setNote] = useState('')
  const [confirming, setConfirming] = useState(false)
  const warnings = selected.reduce((s, d) => s + d.warnings, 0)

  const go = async () => {
    const ok = await onPublish({ by: who.by.trim() || undefined, receiptNo: receiptNo.trim() || undefined, receiptDate: receiptDate || undefined, note: note.trim() || undefined })
    setConfirming(false)
    if (ok) {
      setReceiptNo('')
      setReceiptDate('')
      setNote('')
    }
  }

  return (
    <section className={panel} aria-labelledby="publish-title">
      <h2 id="publish-title" className="text-lg font-bold">
        ④ 공개 반영
      </h2>
      <p className="mt-1 text-sm text-ui-ink-muted">
        ②에서 고른 학과 {selected.length}곳을 공개 화면에 한 번에 반영합니다. 학년도·제목은 오른쪽 출력 설정 값({meta.academicYear} · {meta.title})으로 함께 바뀌고,
        반영 직전 공개본은 이력으로 보관됩니다.
      </p>

      {selected.length > 0 && (
        <ul className="mt-2 max-h-40 overflow-auto rounded-lg border border-ui-line bg-ui-bg px-3 py-1 text-sm">
          {selected.map((d) => (
            <li key={d.key} className="py-0.5">
              <b>{d.dept.name}</b> <span className="text-xs text-ui-ink-muted">{d.dept.college}</span>
              <span className="ml-2 text-xs">{describeDiff(d.diff)}</span>
              {d.warnings > 0 && <span className="ml-1 text-xs text-amber-600 dark:text-amber-400">· 경고 {d.warnings}</span>}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <label className="text-xs font-semibold text-ui-ink-muted">
          반영 담당자
          <input className={`${field} mt-1`} value={who.by} maxLength={50} onChange={(e) => setWho({ by: e.target.value })} placeholder="예: 홍길동" />
        </label>
        <label className="text-xs font-semibold text-ui-ink-muted">
          공문 접수번호 (선택)
          <input className={`${field} mt-1`} value={receiptNo} maxLength={100} onChange={(e) => setReceiptNo(e.target.value)} placeholder="예: 교육혁신처-1234" />
        </label>
        <label className="text-xs font-semibold text-ui-ink-muted">
          공문 접수일 (선택)
          <input type="date" className={`${field} mt-1`} value={receiptDate} onChange={(e) => setReceiptDate(e.target.value)} />
        </label>
      </div>
      <label className="mt-3 block text-xs font-semibold text-ui-ink-muted">
        메모 (선택)
        <textarea
          className={`${field} mt-1`}
          rows={2}
          maxLength={1000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="예: 2027학년도 1차 신청분, 영어영문학부 취업B 교과목 교체"
        />
      </label>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {confirming ? (
          <>
            <b className="text-sm">
              {selected.length}개 학과를 공개 화면에 반영할까요?{warnings > 0 && ` (경고 ${warnings}건 포함)`}
            </b>
            <button type="button" className={primary} disabled={busy} onClick={go}>
              {busy ? '반영 중…' : '공개 반영'}
            </button>
            <button type="button" className={outline} disabled={busy} onClick={() => setConfirming(false)}>
              취소
            </button>
          </>
        ) : (
          <button type="button" className={primary} disabled={selected.length === 0 || busy} onClick={() => setConfirming(true)}>
            선택한 {selected.length}개 학과 공개 반영
          </button>
        )}
      </div>
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
    </section>
  )
}
