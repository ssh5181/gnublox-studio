import { useState } from 'react'

type Variant = 'signature' | 'signature-ko' | 'signature-en' | 'emblem-a' | 'emblem-b' | 'emblem-c'

/** 공식 CI PDF(BS07 시그니처, 원형 엠블럼)에서 추출한 벡터 원본. 인쇄 품질을 위해 SVG를 사용한다. */
const SRC: Record<Variant, string> = {
  signature: '/assets/gnu-signature-vertical.svg', // BS07 국영문 세로조합
  'signature-ko': '/assets/gnu-signature-vertical-ko.svg',
  'signature-en': '/assets/gnu-signature-vertical-en.svg',
  'emblem-a': '/assets/gnu-emblem-a.svg', // 선형
  'emblem-b': '/assets/gnu-emblem-b.svg', // 외곽 링 채움
  'emblem-c': '/assets/gnu-emblem-c.svg', // 내부 원 채움
}

const isSignature = (v: Variant) => v.startsWith('signature')

interface Props {
  variant?: Variant
  className?: string
  /** 흰색 배경 위가 아닌 컬러 배경 위에 쓸 때 */
  inverted?: boolean
}

/**
 * GNU CI 에셋. 파일이 없거나 로드에 실패하면 깨진 이미지 대신 SVG 텍스트 폴백을 보여준다.
 * 시그니처 비율 변형 금지 규정에 따라 항상 object-contain으로 표시한다.
 */
export function GNULogo({ variant = 'signature', className = '', inverted = false }: Props) {
  const [failed, setFailed] = useState(false)
  const color = inverted ? '#ffffff' : 'var(--gnu-blue)'
  const sub = inverted ? '#ffffff' : 'var(--gnu-grey)'

  if (failed) {
    if (isSignature(variant)) {
      return (
        <svg viewBox="0 0 120 64" className={className} role="img" aria-label="경상국립대학교">
          <circle cx="60" cy="16" r="13" fill="none" stroke={color} strokeWidth="2.5" />
          <text x="60" y="20.5" textAnchor="middle" fontSize="11" fontWeight="800" fill={color}>GNU</text>
          <text x="60" y="44" textAnchor="middle" fontSize="11" fontWeight="700" fill={sub}>경상국립대학교</text>
          <text x="60" y="57" textAnchor="middle" fontSize="6.4" letterSpacing="0.3" fill={sub}>
            GYEONGSANG NATIONAL UNIVERSITY
          </text>
        </svg>
      )
    }
    return (
      <svg viewBox="0 0 100 100" className={className} role="img" aria-label="GNU 엠블럼">
        <circle cx="50" cy="50" r="46" fill="none" stroke={color} strokeWidth="4" />
        <circle cx="50" cy="50" r="36" fill="none" stroke={color} strokeWidth="1.5" />
        <text x="50" y="58" textAnchor="middle" fontSize="24" fontWeight="800" fill={color}>GNU</text>
      </svg>
    )
  }

  return (
    <img
      src={SRC[variant]}
      alt={isSignature(variant) ? '경상국립대학교' : 'GNU 엠블럼'}
      className={`object-contain ${className}`}
      onError={() => setFailed(true)}
    />
  )
}
