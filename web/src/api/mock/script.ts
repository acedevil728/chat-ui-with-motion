// 예시 재생용 이벤트 스크립트 빌더.
// 실제 백엔드가 보낼 SSE 이벤트 순서를 그대로 흉내 낸다 (지연시간 포함).
import type { AgentEvent, Evidence, PhaseKey, Report, StepStatus } from '@/types/agent'

export interface ScriptItem {
  delay: number
  event: AgentEvent
}

type EvidenceInput = (Evidence extends infer T ? (T extends unknown ? Omit<T, 'phase'> : never) : never) & { phase?: PhaseKey }

export class Script {
  items: ScriptItem[] = []
  private phase: PhaseKey = 'definition'
  private callSeq = 0
  private clock: Date

  constructor(start = new Date()) {
    this.clock = new Date(start)
  }

  private ts(ms: number) {
    this.clock = new Date(this.clock.getTime() + ms)
    return this.clock.toISOString()
  }

  private push(delay: number, event: AgentEvent) {
    this.items.push({ delay, event })
  }

  step(phase: PhaseKey, body: () => void) {
    this.phase = phase
    this.push(350, { type: 'step_start', phase, ts: this.ts(350) })
    body()
    return this
  }

  tool(tool: string, input: Record<string, unknown>, delay = 700) {
    this.push(delay, {
      type: 'tool_call',
      phase: this.phase,
      call_id: `call_${++this.callSeq}`,
      tool,
      input,
      ts: this.ts(delay),
    })
    return this
  }

  evidence(ev: EvidenceInput, delay = 900) {
    this.push(delay, { type: 'evidence', evidence: { ...ev, phase: ev.phase ?? this.phase } as Evidence })
    return this
  }

  end(status: Exclude<StepStatus, 'pending' | 'running'>, summary: string, elapsed_ms = 1800, delay = 450) {
    this.push(delay, { type: 'step_end', phase: this.phase, status, summary, elapsed_ms })
    return this
  }

  skip(phase: PhaseKey, reason: string) {
    this.push(200, { type: 'step_end', phase, status: 'skipped', summary: reason, elapsed_ms: 0 })
    return this
  }

  /** 리포트 본문을 토큰 스트리밍처럼 잘라서 보낸다 */
  report(markdown: string) {
    const chunks = markdown.match(/[\s\S]{1,14}/g) ?? []
    chunks.forEach((text, i) => this.push(i === 0 ? 600 : 28, { type: 'report_delta', text }))
    return this
  }

  done(report: Report) {
    this.push(300, { type: 'done', report })
    return this
  }

  error(message: string) {
    this.push(300, { type: 'error', message })
    return this
  }

  get toolCalls() {
    return this.callSeq
  }
}

// ---------------------------------------------------------------- 데이터 생성 도우미

/** 결정적 의사난수 (시나리오마다 같은 그래프가 나오도록) */
export function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** start(ISO, +09:00) 부터 stepMin 간격 count개의 시각 */
export function times(start: string, count: number, stepMin: number): string[] {
  const t0 = new Date(start).getTime()
  return Array.from({ length: count }, (_, i) => toKst(new Date(t0 + i * stepMin * 60_000)))
}

/** KST(+09:00) ISO 문자열 */
export function toKst(d: Date): string {
  const k = new Date(d.getTime() + 9 * 3600_000)
  return k.toISOString().replace('Z', '+09:00').replace(/\.\d{3}/, '')
}

export function series(ts: string[], f: (i: number) => number): [string, number][] {
  return ts.map((t, i) => [t, Math.round(f(i) * 10) / 10])
}
