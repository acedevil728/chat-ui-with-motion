/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_API_MODE?: 'mock' | 'live'
}
/** vite.config.ts 가 설정 파일(template.config.json)에서 넣는 화면 설정 — src/config.ts 로 쓴다 */
declare const __APP_CONFIG__: { title: string; subtitle: string; storagePrefix: string; defaultTheme: string }
interface ImportMeta {
  readonly env: ImportMetaEnv
}
