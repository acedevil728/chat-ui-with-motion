// 예시 재생용 이벤트 스크립트 빌더.
// 실제 Agent 가 보낼 SSE 이벤트 순서를 그대로 흉내 낸다 (지연시간 포함).
import type { AgentEvent, AgentRef, Evidence, ReportDisplay, StepKind, StepStatus } from '@/types/agent'

export interface ScriptItem {
  delay: number
  event: AgentEvent
}

type EvidenceInput = (Evidence extends infer T ? (T extends unknown ? Omit<T, 'step'> : never) : never) & { step?: string }

export interface StepOptions {
  title?: string
  kind?: StepKind
  short?: string
  agent?: AgentRef
  parent?: string
}

export class Script {
  items: ScriptItem[] = []
  private current = ''
  private currentAgent?: AgentRef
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

  /** step 하나. opts 는 계획에 없던 step(위임받은 Agent 의 하위 step 등)의 정의 */
  step(key: string, body: () => void, opts: StepOptions = {}) {
    const prev = this.current
    const prevAgent = this.currentAgent
    this.current = key
    this.currentAgent = opts.agent
    this.push(350, { type: 'step_start', step: key, ts: this.ts(350), ...opts })
    body()
    this.current = prev
    this.currentAgent = prevAgent
    return this
  }

  tool(tool: string, input: Record<string, unknown>, delay = 700) {
    this.push(delay, {
      type: 'tool_call',
      step: this.current,
      call_id: `call_${++this.callSeq}`,
      tool,
      input,
      ts: this.ts(delay),
      ...(this.currentAgent ? { agent: this.currentAgent } : {}),
    })
    return this
  }

  evidence(ev: EvidenceInput, delay = 900) {
    const e = { ...ev, step: ev.step ?? this.current } as Evidence
    if (this.currentAgent && !e.agent) e.agent = this.currentAgent
    if (e.kind === 'query' && !e.language) e.language = e.source === 'db' ? 'sql' : e.source === 'splunk' ? 'spl' : 'text'
    this.push(delay, { type: 'evidence', evidence: e })
    return this
  }

  /** 현재 step 종료 */
  end(status: Exclude<StepStatus, 'pending' | 'running'>, summary: string, elapsed_ms = 1800, delay = 450) {
    this.push(delay, { type: 'step_end', step: this.current, status, summary, elapsed_ms })
    return this
  }

  skip(key: string, reason: string) {
    this.push(200, { type: 'step_end', step: key, status: 'skipped', summary: reason, elapsed_ms: 0 })
    return this
  }

  /** 리포트 본문을 토큰 스트리밍처럼 잘라서 보낸다 */
  report(markdown: string) {
    const chunks = markdown.match(/[\s\S]{1,14}/g) ?? []
    chunks.forEach((text, i) => this.push(i === 0 ? 600 : 28, { type: 'report_delta', text }))
    return this
  }

  ask(question: string) {
    this.push(400, { type: 'input_required', question })
    return this
  }

  done(report: ReportDisplay) {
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
