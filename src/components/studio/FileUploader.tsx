import { useRef, useState, type DragEvent } from 'react'

interface Props {
  onFile: (file: File) => void
  onSample: () => void
  loading: boolean
  sourceLabel?: string
  sourceDetail?: string
}

export function FileUploader({ onFile, onSample, loading, sourceLabel, sourceDetail }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) onFile(file)
  }

  return (
    <section>
      <div
        role="button"
        tabIndex={0}
        aria-label="편성표 파일 올리기"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition ${
          dragging ? 'border-gnu-blue bg-ui-hover' : 'border-ui-line bg-ui-surface hover:border-gnu-blue'
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-9 w-9 text-gnu-blue" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <p className="mt-2 font-bold">
          {loading ? '읽는 중…' : '편성표 파일을 끌어다 놓거나 클릭해서 선택하세요'}
        </p>
        <p className="mt-1 text-xs text-ui-ink-muted">
          표준 양식 .xlsx (1. 모듈편성표_입력 시트 자동 탐색) 또는 .csv (UTF-8 / EUC-KR)
        </p>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) onFile(f)
            e.target.value = ''
          }}
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
        <button
          type="button"
          onClick={onSample}
          className="rounded border border-gnu-blue px-3 py-1.5 font-bold text-gnu-blue hover:bg-ui-hover"
        >
          샘플 데이터로 체험 (영어영문학부 영어전공)
        </button>
        {sourceLabel && (
          <span>
            불러온 데이터: <b>{sourceLabel}</b>
            {sourceDetail && <span className="ml-1 text-ui-ink-muted">({sourceDetail})</span>}
          </span>
        )}
      </div>
      <p className="mt-2 text-xs text-ui-ink-muted">
        🔒 올린 파일은 이 브라우저 안에서만 읽습니다. 검토 요청(초안 저장)을 누를 때만 정리된 교육과정 데이터가 서버에 저장되고, 원본 파일은 전송되지 않습니다.
      </p>
    </section>
  )
}
