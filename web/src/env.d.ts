/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_API_MODE?: 'mock' | 'live'
  /** 사이드바 상단 제목 (기본 Agent Console) */
  readonly VITE_APP_TITLE?: string
  readonly VITE_APP_SUBTITLE?: string
}
interface ImportMeta {
  readonly env: ImportMetaEnv
}
