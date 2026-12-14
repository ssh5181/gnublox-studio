import { useRef, useState, type DragEvent } from 'react'
import type { Department } from '../../types/curriculum'
import { downloadDepartmentsXlsx } from '../../utils/exportXlsx'
import { btn, outline, panel } from './styles'

interface Props {
  onFiles: (files: File[]) => void
  onSample: () => void
  onLoadPublished: (dept: Department) => void
  publishedDepts: Department[]
  loading: boolean
  errors: string[]
}

/** ① 신청서식 여러 개 올리기 + 공개본 받기/불러오기 */
export function BatchUploader({ onFiles, onSample, onLoadPublished, publishedDepts, loading, errors }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [pickId, setPickId] = useState('')
  const picked = publishedDepts.find((d) => d.id === pickId) ?? publishedDepts[0]

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const files = [...(e.dataTransfer.files ?? [])]
    if (files.length) onFiles(files)
  }

  return (
    <section className={panel} aria-labelledby="batch-upload-title">
      <h2 id="batch-upload-title" className="text-lg font-bold">
        ① 신청서식 올리기
      </h2>
      <p className="mt-1 text-sm text-ui-ink-muted">공문으로 접수한 학과 신청서식(표준 양식 .xlsx)을 한꺼번에 올리세요. 파일마다 학과별로 나눠 검증합니다.</p>
      <div
        role="button"
        tabIndex={0}
        aria-label="신청서식 파일 여러 개 올리기"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`mt-3 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-7 text-center transition ${
          dragging ? 'border-gnu-blue bg-ui-hover' : 'border-ui-line hover:border-gnu-blue'
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-9 w-9 text-gnu-blue" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <p className="mt-2 font-bold">{loading ? '읽는 중…' : '파일 여러 개를 끌어다 놓거나 클릭해서 선택하세요'}</p>
        <p className="mt-1 text-xs text-ui-ink-muted">.xlsx (1. 모듈편성표_입력 시트 자동 탐색) 또는 .csv · 한 파일에 여러 학과가 있어도 됩니다</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])]
            if (files.length) onFiles(files)
            e.target.value = ''
          }}
        />
      </div>
      {errors.length > 0 && (
        <ul role="alert" className="mt-3 space-y-1 rounded-lg bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-600 dark:text-red-400">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      <div className="mt-4 grid gap-3 border-t border-ui-line pt-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">공개본 받기·바로 고치기</span>
            <button type="button" className={outline} onClick={() => downloadDepartmentsXlsx([], 'GNUBLOX_모듈형교육과정_편성표_빈양식.xlsx')}>
              빈 양식 받기
            </button>
          </div>
          <p className="text-xs text-ui-ink-muted">빈 양식이나 현재 공개본을 학과에 보낼 때, 또는 공문 없이 오탈자만 고칠 때 씁니다. 받은 파일에는 작성안내·작성예시 시트가 함께 들어 있습니다.</p>
          {publishedDepts.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              <select
                aria-label="공개 중인 학과"
                value={picked?.id ?? ''}
                onChange={(e) => setPickId(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-ui-line bg-ui-bg px-2 py-1.5 text-sm"
              >
                {publishedDepts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.college} · {d.name}
                  </option>
                ))}
              </select>
              <button type="button" className={outline} disabled={!picked} onClick={() => picked && onLoadPublished(picked)}>
                불러와 고치기
              </button>
              <button
                type="button"
                className={outline}
                disabled={!picked}
                onClick={() => picked && downloadDepartmentsXlsx([picked], `GNUBLOX_${picked.name.replace(/\s+/g, '_')}_공개본.xlsx`)}
              >
                엑셀 받기
              </button>
              <button type="button" className={outline} onClick={() => downloadDepartmentsXlsx(publishedDepts, 'GNUBLOX_전체_공개본.xlsx')}>
                전체 받기
              </button>
            </div>
          )}
        </div>
        <div className="self-end">
          <button type="button" onClick={onSample} className={`${btn} border border-gnu-blue text-gnu-blue hover:bg-ui-hover`}>
            샘플로 체험
          </button>
        </div>
      </div>
      <p className="mt-3 text-xs text-ui-ink-muted">
        🔒 올린 파일은 이 브라우저 안에서만 읽습니다. 공개 반영을 누를 때만 정리된 교육과정 데이터가 서버에 저장되고, 원본 파일은 전송되지 않습니다. 작업 중인 목록은 이 브라우저에 임시로 남아 있다가 반영하면 비워집니다.
      </p>
    </section>
  )
}
