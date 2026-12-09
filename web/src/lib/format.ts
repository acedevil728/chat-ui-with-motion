import type { Verdict } from '@/types/agent'

export const VERDICT_LABEL: Record<Verdict, string> = {
  fault: '실제 장애',
  normal_reason: '정상 사유',
  noise: '정상 범위 노이즈',
  pending: '판단 보류',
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
