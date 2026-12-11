// 설정 파일 하나(template.config.json)를 웹 UI(vite)·중계 서버(relay.mjs)가 같이 읽는다. start.ps1 도 같은 규칙으로 찾는다.
// 찾는 순서: 환경 변수 AGENT_UI_CONFIG → 상위 폴더의 agent-ui.config.json (템플릿을 서브모듈로 쓸 때) → template.config.json
import { existsSync, readFileSync } from 'node:fs'
import { dirname, isAbsolute, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const UI_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const DEFAULTS = {
  app: { title: 'Agent Console', subtitle: '공용 Agent 분석 화면', storagePrefix: 'agent-ui' },
  motion: { defaultTheme: 'dev' },
  backend: 'node',
  ports: { web: 5173, api: 8080 },
  agents: [],
  fakeAgents: [],
}

export function configPath() {
  const env = process.env.AGENT_UI_CONFIG
  if (env) return isAbsolute(env) ? env : resolve(process.cwd(), env)
  const host = resolve(UI_ROOT, '..', 'agent-ui.config.json')
  return existsSync(host) ? host : resolve(UI_ROOT, 'template.config.json')
}

export function loadConfig() {
  const path = configPath()
  // PowerShell 5.1 이 쓴 UTF-8 BOM 은 떼고 읽는다
  const raw = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, '')) : {}
  return {
    path,
    app: { ...DEFAULTS.app, ...raw.app },
    motion: { ...DEFAULTS.motion, ...raw.motion },
    backend: raw.backend ?? DEFAULTS.backend,
    ports: { ...DEFAULTS.ports, ...raw.ports },
    agents: raw.agents ?? DEFAULTS.agents,
    fakeAgents: raw.fakeAgents ?? DEFAULTS.fakeAgents,
  }
}

/** 웹 화면에 넣는 값만 (주소·실행 명령은 화면에 보내지 않는다) */
export function webConfig(c = loadConfig()) {
  return { title: c.app.title, subtitle: c.app.subtitle, storagePrefix: c.app.storagePrefix, defaultTheme: c.motion.defaultTheme }
}
