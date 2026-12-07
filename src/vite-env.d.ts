/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 'true'일 때만 /studio 라우트를 포함한다 (.env.development, .env.internal에서 켬. 기본: 제외) */
  readonly VITE_ENABLE_STUDIO?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
