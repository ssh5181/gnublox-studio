import type { CareerType, College } from '../../types/curriculum'
import { CAREER_HEX } from './printColors'
import type { PrintMeta } from './printTypes'

const CAREERS: CareerType[] = ['연구', '취업', '창업']

/** p.2 목차: 업로드 데이터에서 단과대 › 학과 목록과 학과별 모듈 수 요약을 자동 생성 */
export function TocPage({ colleges, meta }: { colleges: College[]; meta: PrintMeta }) {
  const deptCount = colleges.reduce((s, c) => s + c.departments.length, 0)
  const moduleCount = colleges.reduce((s, c) => s + c.departments.reduce((t, d) => t + d.modules.length, 0), 0)
  return (
    <section className="print-page p-section">
      <header className="p-section__head">
        <span>{meta.academicYear} GNUBLOX 교육과정</span>
        <h2>목차</h2>
      </header>
      <ol className="p-toc__fixed">
        <li><span>GNUBLOX 교육과정의 이해</span></li>
        <li><span>이수체계도 보는 법 · 자주 묻는 질문</span></li>
        <li><span>단과대학별 모듈 구성과 이수체계도</span><em>{colleges.length}개 대학 · {deptCount}개 학부(과) · {moduleCount}개 모듈</em></li>
      </ol>
      <div className="p-toc">
        {colleges.map((c) => (
          <div key={c.name} className="p-toc__college avoid-break">
            <h3>{c.name}</h3>
            <table>
              <thead>
                <tr>
                  <th>학부(과)</th>
                  <th>모듈</th>
                  {CAREERS.map((k) => (
                    <th key={k} style={{ color: CAREER_HEX[k] }}>{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {c.departments.map((d) => (
                  <tr key={d.id}>
                    <td>{d.name}</td>
                    <td><b>{d.modules.length}</b></td>
                    {CAREERS.map((k) => {
                      const n = d.modules.filter((m) => m.career === k).length
                      return <td key={k}>{n || '·'}</td>
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </section>
  )
}
