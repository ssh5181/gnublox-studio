/** /studio 활성 여부. 빌드 시점 상수라 false면 Studio 코드가 번들에서 제거된다. */
export const STUDIO_ENABLED = import.meta.env.VITE_ENABLE_STUDIO !== 'false'
