// 화면 설정 — 값은 설정 파일(agent-ui/template.config.json)에 있고 빌드 때 들어온다 (vite.config.ts 의 define).
// 이 파일은 고치지 않는다. 앱 이름·저장 키 접두어·기본 모션 테마를 바꾸려면 설정 파일을 고친다.
export const APP = __APP_CONFIG__

/** localStorage 키 (앱마다 접두어가 달라 같은 브라우저에서 여러 앱을 써도 섞이지 않음) */
export const storageKey = (name: string) => `${APP.storagePrefix}.${name}`
