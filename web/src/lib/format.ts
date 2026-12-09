import type { AgentRef, Tone } from '@/types/agent'

/** Tone → 공용 칩 클래스 (styles/base.css 의 .chip.ok 등) */
export const TONE_CHIP: Record<Tone, string> = { fault: 'fail', warn: 'warn', ok: 'ok', info: 'info', neutral: 'muted' }

/** 이 step·근거를 수행한 Agent 가 선택한 Agent 와 다를 때만 이름을 돌려준다 (A2A 표시용) */
export function delegatedName(agent: AgentRef | undefined, selectedAgentId: string): string | undefined {
  return agent && agent.id !== selectedAgentId ? agent.name : undefined
}

export const CONFIDENCE_LABEL = { high: '높음', medium: '보통', low: '낮음' } as const

export function fmtElapsed(ms?: number): string {
  if (ms == null) return ''
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`
}

export function fmtRelative(iso: string, now = Date.now()): string {
  const diff = (now - new Date(iso).getTime()) / 1000
  if (diff < 60) return '방금'
  if (diff < 3600) return `${Math.floor(diff / 60)}분 전`
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`
  const d = new Date(iso)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

export function fmtClock(iso: string): string {
  const m = iso.match(/T(\d{2}:\d{2})/)
  return m ? m[1]! : iso
}

/** tool_call 입력을 한 줄로: splunk_trace(lot_id=L2612010A, …) */
export function fmtToolCall(tool: string, input: Record<string, unknown>, max = 140): string {
  const args = Object.entries(input)
    .map(([k, v]) => `${k}=${typeof v === 'string' ? v : JSON.stringify(v)}`)
    .join(', ')
  const s = `${tool}(${args})`
  return s.length > max ? `${s.slice(0, max - 1)}…)` : s
}

export function fmtTokens(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n)
}
