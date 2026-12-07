/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 'false'이면 /studio 라우트를 비활성화 (기본: 활성) */
  readonly VITE_ENABLE_STUDIO?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
