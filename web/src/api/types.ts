import type {
  AgentEvent,
  AnalysisRecord,
  AnalyzeRequest,
  AnalyzeResponse,
  ExampleAlarm,
  Feedback,
  HistoryItem,
} from '@/types/agent'

export interface StreamHandlers {
  onEvent: (ev: AgentEvent) => void
  /** 연결이 끊겨 더 이상 이벤트가 오지 않음 (done/error 이벤트와 별개) */
  onDisconnect?: (reason: string) => void
}

/** 화면이 의존하는 API. live(FastAPI)와 mock(예시 재생)이 같은 형태를 구현한다. */
export interface AgentApi {
  readonly mode: 'mock' | 'live'
  analyze(req: AnalyzeRequest): Promise<AnalyzeResponse>
  /** SSE 구독. 반환 함수로 구독을 끊는다. */
  stream(analysisId: string, handlers: StreamHandlers): () => void
  history(): Promise<HistoryItem[]>
  threadRecords(threadId: string): Promise<AnalysisRecord[]>
  feedback(fb: Feedback): Promise<void>
  examples(): Promise<ExampleAlarm[]>
}
