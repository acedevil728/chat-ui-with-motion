import type { AgentEvent, AgentEventType, AgentInfo, AnalysisRecord, ExampleInput, HistoryItem } from '@/types/agent'
import { EVENT_TYPES } from '@/types/agent'
import type { AgentApi } from './types'

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    let msg = body
    try {
      msg = (JSON.parse(body) as { message?: string }).message ?? body
    } catch {
      /* JSON 아님 */
    }
    throw new Error(`HTTP ${res.status}${msg ? ` — ${msg.slice(0, 200)}` : ''}`)
  }
  return (await res.json()) as T
}

const enc = encodeURIComponent
const agentBase = (agentId: string) => `/api/agents/${enc(agentId)}`

/** UI 백엔드(agent-ui/api) 연결. 백엔드는 /api/agents/{id}/* 를 해당 Agent 의 /v1/* 로 중계한다 */
export const liveApi: AgentApi = {
  mode: 'live',

  async agents() {
    return json<AgentInfo[]>(await fetch('/api/agents'))
  },

  async analyze(agentId, req) {
    return json(
      await fetch(`${agentBase(agentId)}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      }),
    )
  },

  stream(agentId, analysisId, { onEvent, onDisconnect }) {
    const es = new EventSource(`${agentBase(agentId)}/analyze/${enc(analysisId)}/stream`)
    let finished = false

    const finish = () => {
      finished = true
      es.close()
    }

    for (const type of EVENT_TYPES) {
      es.addEventListener(type, (e: Event) => {
        // 'error'는 서버가 보낸 이벤트(MessageEvent+data)와 EventSource 연결 오류가 같은 이름을 쓴다.
        if (!(e instanceof MessageEvent) || typeof e.data !== 'string' || e.data === '') {
          if (type === 'error' && !finished && es.readyState === EventSource.CLOSED) {
            finished = true
            onDisconnect?.('스트림 연결이 끊어졌습니다.')
          }
          return
        }
        let payload: Record<string, unknown>
        try {
          payload = JSON.parse(e.data)
        } catch {
          return
        }
        onEvent({ ...payload, type: type as AgentEventType } as AgentEvent)
        if (type === 'done' || type === 'error' || type === 'input_required') finish()
      })
    }
    return finish
  },

  async history(agentId) {
    return json<HistoryItem[]>(await fetch(`${agentBase(agentId)}/history`))
  },

  async threadRecords(agentId, threadId) {
    return json<AnalysisRecord[]>(await fetch(`${agentBase(agentId)}/thread/${enc(threadId)}`))
  },

  async deleteThread(agentId, threadId) {
    await json(await fetch(`${agentBase(agentId)}/thread/${enc(threadId)}`, { method: 'DELETE' }))
  },

  async clearHistory(agentId) {
    await json(await fetch(`${agentBase(agentId)}/history`, { method: 'DELETE' }))
  },

  async feedback(agentId, fb) {
    await json(
      await fetch(`${agentBase(agentId)}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fb),
      }),
    )
  },

  async examples(agentId) {
    return json<ExampleInput[]>(await fetch(`${agentBase(agentId)}/examples`))
  },
}
