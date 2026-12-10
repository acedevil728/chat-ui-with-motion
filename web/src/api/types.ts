import type {
  AgentEvent,
  AgentInfo,
  AnalysisRecord,
  AnalyzeRequest,
  AnalyzeResponse,
  ExampleInput,
  Feedback,
  HistoryItem,
} from '@/types/agent'

export interface StreamHandlers {
  onEvent: (ev: AgentEvent) => void
  /** 연결이 끊겨 더 이상 이벤트가 오지 않음 (done/error 이벤트와 별개) */
  onDisconnect?: (reason: string) => void
}

/** 화면이 의존하는 API. live(UI 백엔드)와 mock(예시 재생)이 같은 형태를 구현한다. 모든 호출은 Agent 단위 */
export interface AgentApi {
  readonly mode: 'mock' | 'live'
  agents(): Promise<AgentInfo[]>
  analyze(agentId: string, req: AnalyzeRequest): Promise<AnalyzeResponse>
  /** SSE 구독. 반환 함수로 구독을 끊는다. */
  stream(agentId: string, analysisId: string, handlers: StreamHandlers): () => void
  history(agentId: string): Promise<HistoryItem[]>
  threadRecords(agentId: string, threadId: string): Promise<AnalysisRecord[]>
  /** 대화 하나 삭제. 분석이 진행 중이면 실패(409) */
  deleteThread(agentId: string, threadId: string): Promise<void>
  /** 대화 이력 전체 삭제. 진행 중인 대화는 남는다 */
  clearHistory(agentId: string): Promise<void>
  feedback(agentId: string, fb: Feedback): Promise<void>
  examples(agentId: string): Promise<ExampleInput[]>
}
