// SSE 이벤트를 화면 상태로 접는 순수 함수. 실시간 수신과 저장본 재생이 같은 경로를 쓴다.
import type { AgentEvent, AnalysisRecord, AnalysisStatus, Evidence, Feedback, PhaseKey, Report, StepStatus } from '@/types/agent'
import { PHASES } from '@/types/agent'

export interface ToolCallView {
  call_id: string
  tool: string
  input: Record<string, unknown>
  ts: string
}

export interface StepView {
  phase: PhaseKey
  status: StepStatus
  tool_calls: ToolCallView[]
  summary?: string
  elapsed_ms?: number
  started_at?: string
}

export interface AnalysisView {
  analysis_id: string
  thread_id: string
  input: string
  created_at: string
  status: AnalysisStatus
  steps: StepView[]
  evidence: Evidence[]
  reportText: string
  report?: Report
  error?: string
  feedback?: Feedback
  /** 단계가 시작된 순서 (실행 순서가 표시 순서와 다를 수 있음) */
  order: PhaseKey[]
}

export function emptyAnalysis(base: Pick<AnalysisView, 'analysis_id' | 'thread_id' | 'input' | 'created_at'>): AnalysisView {
  return {
    ...base,
    status: 'running',
    steps: PHASES.map((p) => ({ phase: p.key, status: 'pending', tool_calls: [] })),
    evidence: [],
    reportText: '',
    order: [],
  }
}

export function applyEvent(a: AnalysisView, ev: AgentEvent): void {
  const step = (phase: PhaseKey) => a.steps.find((s) => s.phase === phase)!
  switch (ev.type) {
    case 'step_start': {
      const s = step(ev.phase)
      s.status = 'running'
      s.started_at = ev.ts
      if (!a.order.includes(ev.phase)) a.order.push(ev.phase)
      break
    }
    case 'tool_call':
      step(ev.phase).tool_calls.push({ call_id: ev.call_id, tool: ev.tool, input: ev.input, ts: ev.ts })
      break
    case 'evidence':
      if (!a.evidence.some((e) => e.id === ev.evidence.id)) a.evidence.push(ev.evidence)
      break
    case 'step_end': {
      const s = step(ev.phase)
      s.status = ev.status
      s.summary = ev.summary
      s.elapsed_ms = ev.elapsed_ms
      break
    }
    case 'report_delta':
      a.reportText += ev.text
      break
    case 'done':
      a.report = ev.report
      a.status = 'done'
      for (const s of a.steps) if (s.status === 'pending') s.status = 'skipped'
      break
    case 'error':
      a.error = ev.message
      a.status = 'error'
      for (const s of a.steps) if (s.status === 'running') s.status = 'fail'
      break
  }
}

export function fromRecord(rec: AnalysisRecord): AnalysisView {
  const a = emptyAnalysis(rec)
  for (const ev of rec.events) applyEvent(a, ev)
  // 재생이 끝났는데 done/error가 없으면 중단된 분석
  if (a.status === 'running') a.status = rec.status === 'running' ? 'stopped' : rec.status
  if (a.status === 'stopped') for (const s of a.steps) if (s.status === 'running') s.status = 'skipped'
  a.feedback = rec.feedback
  return a
}

export function completedSteps(a: AnalysisView): number {
  return a.steps.filter((s) => s.status !== 'pending' && s.status !== 'running').length
}
