import { useMemo, useState } from 'react'
import sampleCsv from '../data/sample-english.csv?raw'
import { parseCsvText, parseFile } from '../utils/excelParser'
import { buildCurriculum } from '../utils/validator'
import type { ParseResult } from '../types/curriculum'

/**
 * Studio 모드 (/studio). 1단계에서는 파서·진단 엔진을 확인하는 최소 화면이다.
 * 드래그앤드롭 업로더, 검증 대시보드, 출력 설정, JSON 내보내기는 2단계에서 구현한다.
 */
export default function StudioPage() {
  const [parsed, setParsed] = useState<ParseResult | null>(null)
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState('')
  const result = useMemo(() => (parsed ? buildCurriculum(parsed) : null), [parsed])

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setError('')
    try {
      setParsed(await parseFile(file))
      setFileName(file.name)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-extrabold">GNUBLOX Studio</h1>
      <p className="mt-1 text-sm text-gnu-grey/70">
        파일은 이 브라우저 안에서만 읽고 처리하며, 어떤 서버로도 전송되지 않습니다.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <label className="cursor-pointer rounded bg-gnu-blue px-4 py-2 text-sm font-bold text-white hover:opacity-90">
          .xlsx / .csv 파일 선택
          <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        <button
          type="button"
          className="rounded border border-gnu-blue px-4 py-2 text-sm font-bold text-gnu-blue hover:bg-gnu-blue-tint"
          onClick={() => {
            setParsed(parseCsvText(sampleCsv))
            setFileName('샘플: 영어영문학부 영어전공')
          }}
        >
          샘플 데이터로 체험
        </button>
        {fileName && <span className="text-sm">불러온 파일: <b>{fileName}</b></span>}
      </div>
      {error && <p className="mt-3 text-sm font-semibold text-red-600">{error}</p>}

      {result && parsed && (
        <section className="mt-8 space-y-6">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              ['단과대', result.summary.colleges],
              ['학부(과)', result.summary.departments],
              ['모듈', result.summary.modules],
              ['교과목', result.summary.courses],
              ['편성 건수', result.summary.placements],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border border-gnu-silver/70 bg-white p-3">
                <dt className="text-xs text-gnu-grey/70">{k}</dt>
                <dd className="text-2xl font-extrabold text-gnu-blue">{v}</dd>
              </div>
            ))}
          </dl>

          <div>
            <h2 className="font-bold">진단 결과 ({result.issues.length}건)</h2>
            {result.issues.length === 0 ? (
              <p className="mt-2 text-sm text-gnu-teal">발견된 문제가 없습니다.</p>
            ) : (
              <ul className="mt-2 space-y-1 text-sm">
                {result.issues.map((i, idx) => (
                  <li key={idx} className={i.severity === 'error' ? 'text-red-600' : 'text-amber-700'}>
                    [{i.severity === 'error' ? '오류' : '경고'}] {i.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </main>
  )
}
