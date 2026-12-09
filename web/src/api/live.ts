import type { AgentEvent, AgentEventType, AnalysisRecord, ExampleAlarm, HistoryItem } from '@/types/agent'
import { EVENT_TYPES } from '@/types/agent'
import type { AgentApi } from './types'

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`HTTP ${res.status} ${res.statusText}${body ? ` — ${body.slice(0, 200)}` : ''}`)
  }
  return (await res.json()) as T
}

const base = '/api'

/** FastAPI 백엔드(§7.9) 연결 */
export const liveApi: AgentApi = {
  mode: 'live',

  async analyze(req) {
    return json(
      await fetch(`${base}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      }),
    )
  },

  stream(analysisId, { onEvent, onDisconnect }) {
    const es = new EventSource(`${base}/analyze/${encodeURIComponent(analysisId)}/stream`)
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
        if (type === 'done' || type === 'error') finish()
      })
    }
    return finish
  },

  async history() {
    return json<HistoryItem[]>(await fetch(`${base}/history`))
  },

  async threadRecords(threadId) {
    return json<AnalysisRecord[]>(await fetch(`${base}/thread/${encodeURIComponent(threadId)}`))
  },

  async feedback(fb) {
    await json(
      await fetch(`${base}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fb),
      }),
    )
  },

  async examples() {
    return json<ExampleAlarm[]>(await fetch(`${base}/examples`))
  },
}
