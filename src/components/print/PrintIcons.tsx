import type { CareerType } from '../../types/curriculum'

/**
 * 인쇄용 선 아이콘 (24×24). 투명도 없이 단색만 쓴다(미리캔버스 PDF 가져오기·인쇄 호환).
 * ring: 아이콘 뒤 원 색. 색 면 위에서는 그 면보다 조금 밝은 색을 준다.
 */
export function CareerIcon({ career, ring, className }: { career: CareerType; ring: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="12" r="12" fill={ring} />
      {career === '연구' && (
        <>
          <path
            d="M9.5 5h5M10.5 5v4.6L6.6 16.4A1.6 1.6 0 0 0 8 18.8h8a1.6 1.6 0 0 0 1.4-2.4L13.5 9.6V5"
            fill="none"
            stroke="#fff"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M8.2 14.5h7.6" stroke="#fff" strokeWidth="1.5" />
        </>
      )}
      {career === '취업' && (
        <>
          <rect x="5.5" y="8.5" width="13" height="9" rx="1.8" fill="none" stroke="#fff" strokeWidth="1.5" />
          <path d="M9.5 8.5V7a1.2 1.2 0 0 1 1.2-1.2h2.6A1.2 1.2 0 0 1 14.5 7v1.5M5.5 12.5h13" fill="none" stroke="#fff" strokeWidth="1.5" />
        </>
      )}
      {career === '창업' && (
        <>
          <path d="M12 4.5c3 1.8 4.2 5 3.6 9l-1.8 2h-3.6l-1.8-2c-.6-4 .6-7.2 3.6-9z" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="12" cy="10" r="1.4" fill="#fff" />
          <path
            d="M10.4 17.5l1.6 2.2 1.6-2.2M8.4 13.4l-1.9 2.4 2.4.3M15.6 13.4l1.9 2.4-2.4.3"
            fill="none"
            stroke="#fff"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  )
}

/** 3쪽 핵심 3가지 아이콘 */
export function PointIcon({ index }: { index: number }) {
  if (index === 0)
    return (
      <svg viewBox="0 0 24 24" aria-hidden>
        <rect x="3" y="11" width="18" height="9" rx="1.6" fill="#009EDB" />
        <rect x="6" y="8.6" width="4" height="2.4" rx=".8" fill="#009EDB" />
        <rect x="14" y="8.6" width="4" height="2.4" rx=".8" fill="#009EDB" />
        <rect x="6" y="3" width="12" height="5" rx="1.2" fill="#7DD3FC" />
      </svg>
    )
  if (index === 1)
    return (
      <svg viewBox="0 0 24 24" aria-hidden>
        <circle cx="12" cy="12" r="8.5" fill="none" stroke="#0D9488" strokeWidth="2" />
        <path d="M8 12.3l2.7 2.7L16.2 9.5" fill="none" stroke="#0D9488" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <circle cx="5.5" cy="18" r="2.3" fill="#B3A177" />
      <circle cx="18.5" cy="6" r="2.3" fill="#B3A177" />
      <path d="M7.5 17c5 0 2-6 7-7.5 1.4-.4 2.4-1.4 2.8-2.4" fill="none" stroke="#B3A177" strokeWidth="1.8" strokeDasharray="2 1.6" strokeLinecap="round" />
    </svg>
  )
}

/** 유연학사제도 아이콘 (FLEX_PROGRAMS 순서) */
export function FlexIcon({ index }: { index: number }) {
  const bg = ['#EBF7FC', '#E6F5F3', '#F5F1E8', '#EEF0F1'][index % 4]
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="11" fill={bg} />
      {index === 0 && (
        <>
          <path d="M7 9.5l5-2.5 5 2.5-5 2.5z" fill="#009EDB" />
          <path d="M9 11v3c0 1 1.4 2 3 2s3-1 3-2v-3" fill="none" stroke="#009EDB" strokeWidth="1.3" />
        </>
      )}
      {index === 1 && (
        <>
          <circle cx="9.5" cy="12" r="3.6" fill="none" stroke="#0D9488" strokeWidth="1.4" />
          <circle cx="14.5" cy="12" r="3.6" fill="none" stroke="#0D9488" strokeWidth="1.4" />
        </>
      )}
      {index === 2 && <path d="M7 16h3v-3h3v-3h4" fill="none" stroke="#B3A177" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />}
      {index === 3 && <path d="M8 16.5l1-3.5 6-6 2.5 2.5-6 6z" fill="none" stroke="#43525A" strokeWidth="1.4" strokeLinejoin="round" />}
    </svg>
  )
}
