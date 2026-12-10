// 백엔드 없이 동작하는 예시 재생 API (여러 Agent).
// Agent 마다 시나리오 스크립트를 실제 SSE 와 같은 순서·간격으로 내보내고, 이력은 localStorage 에 Agent 별로 둔다.
import type { AgentInfo, AnalysisRecord, ExampleInput, HistoryItem, ReportDisplay, StepDef, Tone } from '@/types/agent'
import type { AgentApi } from '../types'
import { SCENARIOS, fallbackScript } from './scenarios'
import type { Script } from './script'
import { TEST_EXAMPLES, TEST_TRIAGE_AGENT, testTriageScript } from './testTriage'

const KEY = 'pht-agent.mock.v2'

// ---------------------------------------------------------------- 예시 Agent 정의 (실제로는 각 Agent 의 manifest)
const ALARM_STEPS: StepDef[] = [
  { key: 'definition', title: '알람 정의 조회', hint: '마스터 등록 여부 · 코드 발생 위치', kind: 'lookup', short: '정의' },
  { key: 'code', title: '코드·문서 읽기', hint: '발생 조건 · 설정 키 · 운영 문서', kind: 'code', short: '코드' },
  { key: 'splunk', title: 'Splunk Lot 추적', hint: 'Lot ID 기준 모듈 간 로그 타임라인', kind: 'log', short: '로그' },
  { key: 'db', title: 'DB 이력 대조', hint: '기준정보 · 변경/처리 이력 · 송수신 대조', kind: 'db', short: 'DB' },
  { key: 'resource', title: '리소스·세션 확인', hint: 'CPU·메모리·swap · DB 세션·풀', kind: 'server', short: '서버' },
  { key: 'cases', title: '유사 사례 검색', hint: '과거 조치 이력 (RAG)', kind: 'search', short: '사례' },
  { key: 'report', title: '원인 추론·리포트', hint: '원인 후보 순위화 · 조치 가이드', kind: 'report', short: '리포트' },
]

interface MockAgent {
  info: Omit<AgentInfo, 'status'>
  script: (analysisId: string, input: string) => Script
  examples: ExampleInput[]
  title: (input: string) => string
}

const KIND_TONE: Record<string, Tone> = { 장애: 'fault', '정상 사유': 'info', '정상 범위': 'ok', DB: 'warn', 리소스: 'warn' }

const MOCK_AGENTS: MockAgent[] = [
  {
    info: {
      id: 'pht-alarm',
      name: 'Photo 알람 분석 Agent',
      description: '알람을 붙여 넣으면 코드 · Splunk 로그 · DB 이력 · 리소스 · 과거 사례를 따라가며 원인 후보와 근거, 조치 가이드를 정리합니다.',
      version: '0.1.0',
      steps: ALARM_STEPS,
      input: { placeholder: '알람 JSON 또는 로그 라인을 붙여 넣으세요 (Shift+Enter 줄바꿈)' },
      feedback: { correction_label: '실제 원인' },
      notice: 'Recipe ID는 LLM에 전달되기 전에 마스킹됩니다.',
    },
    script: (id, input) => SCENARIOS.find((s) => s.match(input))?.build(id) ?? fallbackScript(id, input),
    examples: SCENARIOS.map((s) => ({
      id: s.example.id,
      label: s.example.label,
      tag: s.example.scenario,
      kind: { label: s.example.kind, tone: KIND_TONE[s.example.kind] ?? 'neutral' },
      input: s.example.input,
    })),
    title: (input) => {
      const code = input.match(/[A-Z]{3}-[FEWI]-\d{4}/)?.[0]
      const lot = input.match(/L\d{7}[A-Z]/)?.[0]
      const server = input.match(/PHT-[A-Z]{3}-\d{2}/)?.[0]
      return code ? [code, lot ?? server].filter(Boolean).join(' · ') : input.trim().slice(0, 28) || '새 분석'
    },
  },
  {
    info: TEST_TRIAGE_AGENT,
    script: (_id, input) => testTriageScript(input),
    examples: TEST_EXAMPLES,
    title: (input) => input.match(/::(\w+)/)?.[1] ?? input.match(/(\w+Test)\b/)?.[1] ?? (input.trim().slice(0, 28) || '새 분석'),
  },
]

// ---------------------------------------------------------------- 저장소
interface ThreadStore {
  thread_id: string
  title: string
  created_at: string
  records: AnalysisRecord[]
}
type Store = Record<string, Record<string, ThreadStore>> // agentId → threadId → thread

function load(): Store {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as Store
  } catch {
    /* 손상된 저장본은 무시 */
  }
  return {}
}

function save(store: Store) {
  localStorage.setItem(KEY, JSON.stringify(store))
}

const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

function agent(id: string): MockAgent {
  const a = MOCK_AGENTS.find((m) => m.info.id === id)
  if (!a) throw new Error(`HTTP 404 — Agent '${id}' 없음`)
  return a
}

function findRecord(store: Store, agentId: string, analysisId: string) {
  for (const th of Object.values(store[agentId] ?? {})) {
    const rec = th.records.find((r) => r.analysis_id === analysisId)
    if (rec) return rec
  }
  return undefined
}

const pending = new Map<string, { agentId: string; input: string }>()

export const mockApi: AgentApi = {
  mode: 'mock',

  async agents() {
    return MOCK_AGENTS.map((m) => ({ ...m.info, status: 'UP' as const }))
  },

  async analyze(agentId, { input, thread_id }) {
    const m = agent(agentId)
    const store = load()
    const threads = (store[agentId] ??= {})
    const tid = thread_id && threads[thread_id] ? thread_id : uid('th')
    const analysis_id = uid('an')
    const now = new Date().toISOString()
    threads[tid] ??= { thread_id: tid, title: m.title(input), created_at: now, records: [] }
    threads[tid].records.push({ analysis_id, thread_id: tid, input, created_at: now, status: 'running', events: [] })
    save(store)
    pending.set(`${agentId}:${analysis_id}`, { agentId, input })
    return { analysis_id, thread_id: tid }
  },

  stream(agentId, analysisId, { onEvent }) {
    const key = `${agentId}:${analysisId}`
    const job = pending.get(key)
    if (!job) {
      queueMicrotask(() => onEvent({ type: 'error', message: '분석 작업을 찾을 수 없습니다.' }))
      return () => {}
    }
    pending.delete(key)
    const m = agent(agentId)
    // 실제 Agent 처럼 시작할 때 계획(plan)을 먼저 보낸다
    const items = [{ delay: 150, event: { type: 'plan' as const, steps: m.info.steps ?? [] } }, ...m.script(analysisId, job.input).items]
    const events: AnalysisRecord['events'] = []
    let i = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    let closed = false

    const persist = (status: AnalysisRecord['status']) => {
      const store = load()
      const rec = findRecord(store, agentId, analysisId)
      if (rec) {
        rec.events = events
        rec.status = status
        save(store)
      }
    }

    const tick = () => {
      if (closed) return
      const item = items[i++]
      if (!item) return
      events.push(item.event)
      // 종료 이벤트는 저장 먼저 (화면이 이력을 다시 읽을 때 완료 상태가 보이도록)
      const t = item.event.type
      if (t === 'done' || t === 'error' || t === 'input_required') {
        persist(t === 'input_required' ? 'input_required' : t)
        onEvent(item.event)
        return
      }
      onEvent(item.event)
      timer = setTimeout(tick, items[i]?.delay ?? 0)
    }
    timer = setTimeout(tick, items[0]?.delay ?? 0)

    return () => {
      if (closed) return
      closed = true
      clearTimeout(timer)
      if (i < items.length) persist('stopped')
    }
  },

  async history(agentId): Promise<HistoryItem[]> {
    return Object.values(load()[agentId] ?? {})
      .map((th) => {
        const last = th.records[th.records.length - 1]
        const done = last?.events.find((e) => e.type === 'done') as { report: ReportDisplay } | undefined
        return {
          thread_id: th.thread_id,
          title: th.title,
          created_at: th.created_at,
          last_status: last?.status ?? 'done',
          badge: done?.report.summary?.badge,
          turns: th.records.length,
        }
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
  },

  async threadRecords(agentId, threadId) {
    return load()[agentId]?.[threadId]?.records ?? []
  },

  async deleteThread(agentId, threadId) {
    const store = load()
    const th = store[agentId]?.[threadId]
    if (!th) throw new Error('HTTP 404 — 대화 없음')
    if (th.records.some((r) => r.status === 'running')) throw new Error('HTTP 409 — 분석이 진행 중인 대화는 지울 수 없습니다')
    delete store[agentId][threadId]
    save(store)
  },

  async clearHistory(agentId) {
    const store = load()
    for (const [tid, th] of Object.entries(store[agentId] ?? {})) {
      if (!th.records.some((r) => r.status === 'running')) delete store[agentId][tid]
    }
    save(store)
  },

  async feedback(agentId, fb) {
    const store = load()
    const rec = findRecord(store, agentId, fb.analysis_id)
    if (rec) {
      rec.feedback = fb
      save(store)
    }
  },

  async examples(agentId) {
    return agent(agentId).examples
  },
}

/** 데모 초기화용 */
export function clearMockHistory() {
  localStorage.removeItem(KEY)
}
