// 백엔드 없이 동작하는 예시 재생 API.
// 시나리오 스크립트를 실제 SSE와 같은 순서·간격으로 내보내고, 이력은 localStorage에 둔다.
import type { AnalysisRecord, HistoryItem, Report } from '@/types/agent'
import type { AgentApi } from '../types'
import { SCENARIOS, fallbackScript } from './scenarios'
import type { Script } from './script'

const KEY = 'pht-agent.mock.v1'

interface Store {
  threads: Record<string, { thread_id: string; title: string; created_at: string; records: AnalysisRecord[] }>
}

function load(): Store {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as Store
  } catch {
    /* 손상된 저장본은 무시 */
  }
  return { threads: {} }
}

function save(store: Store) {
  localStorage.setItem(KEY, JSON.stringify(store))
}

const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

function titleOf(input: string) {
  const code = input.match(/[A-Z]{3}-[FEWI]-\d{4}/)?.[0]
  const lot = input.match(/L\d{7}[A-Z]/)?.[0]
  const server = input.match(/PHT-[A-Z]{3}-\d{2}/)?.[0]
  if (code) return [code, lot ?? server].filter(Boolean).join(' · ')
  return input.trim().slice(0, 28) || '새 분석'
}

function scriptFor(id: string, input: string): Script {
  const sc = SCENARIOS.find((s) => s.match(input))
  return sc ? sc.build(id) : fallbackScript(id, input)
}

const pending = new Map<string, { input: string; thread_id: string }>()

function findRecord(store: Store, analysisId: string) {
  for (const th of Object.values(store.threads)) {
    const rec = th.records.find((r) => r.analysis_id === analysisId)
    if (rec) return rec
  }
  return undefined
}

export const mockApi: AgentApi = {
  mode: 'mock',

  async analyze({ input, thread_id }) {
    const store = load()
    const tid = thread_id && store.threads[thread_id] ? thread_id : uid('th')
    const analysis_id = uid('an')
    const now = new Date().toISOString()
    store.threads[tid] ??= { thread_id: tid, title: titleOf(input), created_at: now, records: [] }
    store.threads[tid].records.push({ analysis_id, thread_id: tid, input, created_at: now, status: 'running', events: [] })
    save(store)
    pending.set(analysis_id, { input, thread_id: tid })
    return { analysis_id, thread_id: tid }
  },

  stream(analysisId, { onEvent }) {
    const job = pending.get(analysisId)
    if (!job) {
      queueMicrotask(() => onEvent({ type: 'error', message: '분석 작업을 찾을 수 없습니다.' }))
      return () => {}
    }
    pending.delete(analysisId)
    const items = scriptFor(analysisId, job.input).items
    const events: AnalysisRecord['events'] = []
    let i = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    let closed = false

    const persist = (status: AnalysisRecord['status']) => {
      const store = load()
      const rec = findRecord(store, analysisId)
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
      if (item.event.type === 'done' || item.event.type === 'error') {
        persist(item.event.type)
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

  async history(): Promise<HistoryItem[]> {
    const store = load()
    return Object.values(store.threads)
      .map((th) => {
        const last = th.records[th.records.length - 1]
        const done = last?.events.find((e) => e.type === 'done') as { report: Report } | undefined
        return {
          thread_id: th.thread_id,
          title: th.title,
          created_at: th.created_at,
          last_status: last?.status ?? 'done',
          verdict: done?.report.verdict,
          turns: th.records.length,
        }
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
  },

  async threadRecords(threadId) {
    return load().threads[threadId]?.records ?? []
  },

  async feedback(fb) {
    const store = load()
    const rec = findRecord(store, fb.analysis_id)
    if (rec) {
      rec.feedback = fb
      save(store)
    }
  },

  async examples() {
    return SCENARIOS.map((s) => s.example)
  },
}

/** 데모 초기화용 */
export function clearMockHistory() {
  localStorage.removeItem(KEY)
}
