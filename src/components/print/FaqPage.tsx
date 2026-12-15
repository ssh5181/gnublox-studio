import { FAQ, FAQ_CONTACT } from '../../content/guidebook'
import { Jinu } from '../common/Jinu'
import { CAREER_HEX, CATEGORY_HEX } from './printColors'
import type { PrintMeta } from './printTypes'

/** p.4 이수체계도 보는 법(범례) + 자주 묻는 질문 5문항 */
export function FaqPage({ meta }: { meta: PrintMeta }) {
  return (
    <section className="print-page p-section">
      <header className="p-section__head">
        <span>{meta.academicYear} GNUBLOX 교육과정</span>
        <h2>이수체계도 보는 법 · 자주 묻는 질문</h2>
      </header>

      <div className="p-guide">
        <div className="p-guide__item">
          <h4>모듈 구분</h4>
          <p><span className="p-tag p-tag--required">필수</span> 학과가 정한 필수 이수 모듈</p>
          <p><span className="p-tag p-tag--outline">선택</span> 진로에 따라 골라 이수하는 모듈</p>
        </div>
        <div className="p-guide__item">
          <h4>진로 색</h4>
          {(['연구', '취업', '창업'] as const).map((k) => (
            <p key={k}><i className="p-dot" style={{ background: CAREER_HEX[k] }} /> {k} 맞춤형 모듈 (모듈코드 {k}A, {k}B)</p>
          ))}
        </div>
        <div className="p-guide__item">
          <h4>이수구분</h4>
          {([['전필', '전공필수'], ['전선', '전공선택']] as const).map(([k, label]) => (
            <p key={k}><i className="p-bar" style={{ background: CATEGORY_HEX[k] }} /> {k} · {label}</p>
          ))}
        </div>
        <div className="p-guide__item">
          <h4>표기</h4>
          <p><span className="p-tag p-tag--new">신설</span> 새로 개설되는 교과목</p>
          <p><span className="p-tag p-tag--core">핵심</span> 모듈 안에서 먼저 들으면 좋은 과목</p>
          <p><span className="p-shared">↔ 취업A</span> 다른 모듈에도 함께 편성된 과목</p>
          <p><b>9/12학점</b> 최소 인증 학점 / 편성 학점</p>
        </div>
      </div>

      <h3 className="p-subhead">자주 묻는 질문</h3>
      <dl className="p-faq">
        {FAQ.map((f, i) => (
          <div key={f.q} className="avoid-break">
            <dt><span>Q{i + 1}</span>{f.q}</dt>
            <dd>{f.a}</dd>
          </div>
        ))}
      </dl>

      {/* 지누(질문·찾기): 남은 질문은 어디에 묻는지 안내한다 */}
      <div className="p-faq-jinu avoid-break">
        <p>
          <b>{FAQ_CONTACT.title}</b>
          {FAQ_CONTACT.body}
        </p>
        <Jinu pose="search" className="p-faq-jinu__img" />
      </div>
    </section>
  )
}
