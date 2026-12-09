// SSE 이벤트를 화면 상태로 접는 순수 함수. 실시간 수신과 저장본 재생이 같은 경로를 쓴다.
// step 목록은 Agent 마다 다르다: plan 이벤트 → 없으면 manifest 의 기본 계획 → 그래도 없으면 들어오는 대로 추가.
import type {
  AgentEvent,
  AgentRef,
  AnalysisRecord,
  AnalysisStatus,
  Evidence,
  Feedback,
  ReportDisplay,
  StepDef,
  StepStatus,
} from '@/types/agent'

export interface ToolCallView {
  call_id: string
  tool: string
  input: Record<string, unknown>
  ts: string
  agent?: AgentRef
}

export interface StepView extends StepDef {
  status: StepStatus
  tool_calls: ToolCallView[]
  summary?: string
  elapsed_ms?: number
  started_at?: string
}

export interface AnalysisView {
  /** 화면 내부 키 = `${agent_id}:${analysis_id}` (Agent 간 ID 충돌 방지) */
  key: string
  agent_id: string
  analysis_id: string
  thread_id: string
  input: string
  created_at: string
  status: AnalysisStatus
  steps: StepView[]
  evidence: Evidence[]
  reportText: string
  report?: ReportDisplay
  question?: string
  error?: string
  feedback?: Feedback
}

export const analysisKey = (agentId: string, analysisId: string) => `${agentId}:${analysisId}`

function toView(def: StepDef): StepView {
  return { ...def, status: 'pending', tool_calls: [] }
}

export function emptyAnalysis(
  base: Pick<AnalysisView, 'agent_id' | 'analysis_id' | 'thread_id' | 'input' | 'created_at'>,
  defaultPlan: StepDef[] = [],
): AnalysisView {
  return {
    ...base,
    key: analysisKey(base.agent_id, base.analysis_id),
    status: 'running',
    steps: defaultPlan.map(toView),
    evidence: [],
    reportText: '',
  }
}

/** step 을 찾고, 없으면 추가 (계획에 없던 step, A2A 하위 Agent 의 step) */
function ensureStep(a: AnalysisView, key: string, def?: Partial<StepDef>): StepView {
  let s = a.steps.find((x) => x.key === key)
  if (!s) {
    s = toView({ key, title: def?.title ?? key, kind: def?.kind, short: def?.short, agent: def?.agent, parent: def?.parent })
    // 하위 step 은 부모 바로 뒤(형제들 끝)에 끼운다
    const parentIdx = def?.parent ? a.steps.findIndex((x) => x.key === def.parent) : -1
    if (parentIdx >= 0) {
      let i = parentIdx + 1
      while (i < a.steps.length && a.steps[i]!.parent === def!.parent) i++
      a.steps.splice(i, 0, s)
    } else {
      a.steps.push(s)
    }
    s = a.steps.find((x) => x.key === key)!
  } else if (def) {
    // 이벤트에 실린 정의로 보강 (계획보다 구체적일 수 있음)
    if (def.title && s.title === s.key) s.title = def.title
    s.kind ??= def.kind
    s.short ??= def.short
    s.agent ??= def.agent
    s.parent ??= def.parent
  }
  return s
}

export function applyEvent(a: AnalysisView, ev: AgentEvent): void {
  switch (ev.type) {
    case 'plan': {
      // 이미 진행된 step 은 유지하고 계획 순서로 재배치
      const prev = new Map(a.steps.map((s) => [s.key, s]))
      const next = ev.steps.map((d) => {
        const p = prev.get(d.key)
        return p ? { ...p, ...d, status: p.status, tool_calls: p.tool_calls } : toView(d)
      })
      for (const s of a.steps) if (!ev.steps.some((d) => d.key === s.key)) next.push(s)
      a.steps = next
      break
    }
    case 'step_start': {
      const s = ensureStep(a, ev.step, ev)
      s.status = 'running'
      s.started_at = ev.ts
      break
    }
    case 'tool_call':
      ensureStep(a, ev.step).tool_calls.push({ call_id: ev.call_id, tool: ev.tool, input: ev.input, ts: ev.ts, agent: ev.agent })
      break
    case 'evidence':
      ensureStep(a, ev.evidence.step)
      if (!a.evidence.some((e) => e.id === ev.evidence.id)) a.evidence.push(ev.evidence)
      break
    case 'step_end': {
      const s = ensureStep(a, ev.step)
      s.status = ev.status
      s.summary = ev.summary
      s.elapsed_ms = ev.elapsed_ms
      break
    }
    case 'report_delta':
      a.reportText += ev.text
      break
    case 'input_required':
      a.question = ev.question
      a.status = 'input_required'
      for (const s of a.steps) if (s.status === 'running') s.status = 'skipped'
      break
    case 'done':
      a.report = ev.report
      a.status = 'done'
      for (const s of a.steps) if (s.status === 'pending' || s.status === 'running') s.status = 'skipped'
      break
    case 'error':
      a.error = ev.message
      a.status = 'error'
      for (const s of a.steps) if (s.status === 'running') s.status = 'fail'
      break
  }
}

export function fromRecord(agentId: string, rec: AnalysisRecord, defaultPlan: StepDef[] = []): AnalysisView {
  const a = emptyAnalysis({ ...rec, agent_id: agentId }, defaultPlan)
  for (const ev of rec.events) applyEvent(a, ev)
  // 재생이 끝났는데 done/error 가 없으면 중단된 분석
  if (a.status === 'running') a.status = rec.status === 'running' ? 'stopped' : rec.status
  if (a.status === 'stopped') for (const s of a.steps) if (s.status === 'running') s.status = 'skipped'
  a.feedback = rec.feedback
  return a
}

/** 진행률 계산 대상: 최상위 step 만 (하위 step 은 부모의 일부) */
export function topSteps(a: AnalysisView): StepView[] {
  return a.steps.filter((s) => !s.parent)
}

export function completedSteps(a: AnalysisView): number {
  return topSteps(a).filter((s) => s.status !== 'pending' && s.status !== 'running').length
}

export function progressOf(a: AnalysisView): number {
  if (a.status === 'done') return 1
  const n = topSteps(a).length
  return n ? completedSteps(a) / n : 0
}
