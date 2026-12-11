export interface AgentEntry {
  id: string
  name?: string
  url: string
  start?: { cwd?: string; command: string[] }
}

export interface UiConfig {
  path: string
  app: { title: string; subtitle: string; storagePrefix: string }
  motion: { defaultTheme: string }
  backend: 'node' | 'spring'
  ports: { web: number; api: number }
  agents: AgentEntry[]
  fakeAgents: { id: string; port: number; profile: string }[]
}

export interface WebConfig {
  title: string
  subtitle: string
  storagePrefix: string
  defaultTheme: string
}

export const UI_ROOT: string
export function configPath(): string
export function loadConfig(): UiConfig
export function webConfig(c?: UiConfig): WebConfig
