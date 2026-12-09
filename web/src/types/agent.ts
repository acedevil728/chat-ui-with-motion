// 범용 Agent UI 계약 (여러 Agent 공용).
// 기준 문서: agent/API.md. UI 백엔드(Spring)는 이 형식을 해석하지 않고 그대로 중계한다.
//
// - Agent 는 manifest(이름·설명·기본 step 계획·입력 안내)를 제공하고, 분석마다 SSE 로 진행을 보낸다.
// - step 목록은 Agent 마다 다르다. 분석 시작 시 `plan` 이벤트로 받고, 계획에 없던 step 이 오면 그때 추가한다.
// - A2A: 사용자가 고른 Agent 가 다른 Agent 에 일을 맡길 수 있다. 위임받은 Agent 의 step·근거는
//   `agent`(수행 Agent)와 `parent`(상위 step)로 표시한다. UI 는 A2A 전송 자체는 모른다.
//   (A2A 대응: manifest ≈ Agent Card, 분석 ≈ Task, 상태 ≈ TaskState, 리포트 ≈ Artifact)

// ---------------------------------------------------------------- Agent
/** step 종류 — 아이콘·모션 선택에만 쓴다 (모르는 값이면 generic) */
export type StepKind =
  | 'lookup' // 정의·기준정보 조회
  | 'code' // 코드·문서 읽기
  | 'log' // 로그 검색
  | 'db' // DB 조회
  | 'server' // 리소스·인프라 확인
  | 'search' // 유사 사례·검색
  | 'test' // 테스트·검증 실행
  | 'llm' // 추론·요약
  | 'delegate' // 다른 Agent 에 위임 (A2A)
  | 'report' // 결과 정리
  | 'generic'

export interface AgentRef {
  id: string
  name: string
}

export interface StepDef {
  key: string
  title: string
  /** 진행 중 설명 */
  hint?: string
  /** 좁은 자리(모션 다이어그램)용 짧은 이름, 4자 내외 */
  short?: string
  kind?: StepKind
  /** 이 step 을 수행하는 Agent (A2A 위임 결과). 없으면 선택한 Agent */
  agent?: AgentRef
  /** 상위 step key (위임 step 아래의 하위 step) */
  parent?: string
}

export type StepStatus = 'pending' | 'running' | 'ok' | 'warn' | 'fail' | 'skipped'

/** GET /api/agents — UI 백엔드 설정의 Agent 목록 + 각 Agent manifest */
export interface AgentInfo {
  id: string
  name: string
  description?: string
  version?: string
  status: 'UP' | 'DOWN'
  /** 기본 step 계획 (분석마다 plan 이벤트로 바뀔 수 있음) */
  steps?: StepDef[]
  input?: { placeholder?: string; hint?: string }
  /** 입력창 아래 안내 문구 (예: 마스킹 안내) */
  notice?: string
  feedback?: { correction_label?: string }
  /** 이 Agent 가 위임할 수 있는 다른 Agent (A2A, 표시용) */
  delegates?: AgentRef[]
}

// ---------------------------------------------------------------- 근거(Evidence)
interface EvidenceBase {
  /** 리포트 본문에서 [E1] 형태로 인용하는 ID */
  id: string
  /** 근거를 만든 step key */
  step: string
  title: string
  summary?: string
  /** 근거를 만든 Agent (A2A 위임 결과일 때) */
  agent?: AgentRef
}

export interface CodeEvidence extends EvidenceBase {
  kind: 'code'
  file: string
  start_line: number
  lang: 'java' | 'csharp' | 'sql' | 'xml' | 'yaml' | 'json' | 'python' | 'typescript' | 'markdown' | 'plaintext'
  code: string
  /** 강조할 라인 번호(파일 기준) */
  highlight?: number[]
}

export interface QueryEvidence extends EvidenceBase {
  kind: 'query'
  /** 조회 대상 이름 (예: splunk, db) — 화면 라벨용 */
  source: string
  /** 쿼리 언어 (sql 이면 하이라이트) */
  language?: 'sql' | 'spl' | 'text'
  query: string
  columns: string[]
  rows: (string | number | null)[][]
  total_rows?: number
}

export interface SeriesEvidence extends EvidenceBase {
  kind: 'series'
  unit?: string
  series: { name: string; points: [string, number][] }[]
  threshold?: { value: number; label: string }
  markers?: { time: string; label: string }[]
}

export interface CaseEvidence extends EvidenceBase {
  kind: 'case'
  case_id: string
  similarity: number
  occurred: string
  root_cause: string
  action: string
}

export interface LogEvidence extends EvidenceBase {
  kind: 'log'
  lines: { ts: string; level: 'INFO' | 'WARN' | 'ERROR' | 'FATAL' | 'DEBUG'; source: string; text: string }[]
}

export type Evidence = CodeEvidence | QueryEvidence | SeriesEvidence | CaseEvidence | LogEvidence

// ---------------------------------------------------------------- 리포트 (표시용)
/** 색 의미: fault=장애·오류, warn=주의, ok=정상, info=참고, neutral=중립 */
export type Tone = 'fault' | 'warn' | 'ok' | 'info' | 'neutral'

/**
 * 화면 표시용 리포트. 본문(Markdown)은 report_delta 로 오고, 여기에는 머리 요약·보조 섹션만 있다.
 * Agent 고유 결과(예: 알람 분석 부록 B 형식)는 data 에 그대로 둔다 (화면은 해석하지 않음).
 */
export interface ReportDisplay {
  summary?: {
    badge?: { label: string; tone: Tone }
    /** 한 줄 결론 */
    headline?: string
    /** 오른쪽 위 작은 글씨 (예: 알람 코드) */
    subject?: string
    /** 분류 태그 (예: 원인 카테고리) */
    tag?: string
    confidence?: 'high' | 'medium' | 'low'
    /** 결론을 뒷받침하는 근거 ID */
    evidence?: string[]
    chips?: { label: string; tone: Tone }[]
  }
  /** 보조 섹션 (예: 다른 원인 후보, 추가 확인 사항) */
  sections?: { title: string; items: string[] }[]
  /** 알림 줄 (예: 마스킹 안내) */
  notices?: { tone: Tone; text: string }[]
  /** 화면 표시용으로 로컬에서 복원한 마스킹 값. LLM 에는 token 만 전달됨 */
  masking?: { token: string; value: string }[]
  /** 이 결과에 기여한 Agent (A2A) */
  contributors?: (AgentRef & { role?: string })[]
  trace?: { model?: string; tool_calls?: number; elapsed_sec?: number; input_tokens?: number; output_tokens?: number }
  data?: unknown
}

// ---------------------------------------------------------------- SSE 이벤트
/** step_start 에 계획에 없던 step 의 정의를 같이 실을 수 있다 (A2A 하위 Agent 의 step 등) */
type StepRefFields = { step: string; title?: string; kind?: StepKind; short?: string; agent?: AgentRef; parent?: string }

export type AgentEvent =
  | { type: 'plan'; steps: StepDef[] }
  | ({ type: 'step_start'; ts: string } & StepRefFields)
  | { type: 'tool_call'; step: string; call_id: string; tool: string; input: Record<string, unknown>; ts: string; agent?: AgentRef }
  | { type: 'evidence'; evidence: Evidence }
  | { type: 'step_end'; step: string; status: Exclude<StepStatus, 'pending' | 'running'>; summary: string; elapsed_ms: number }
  | { type: 'report_delta'; text: string }
  /** Agent 가 사용자에게 추가 정보를 요청하고 멈춤 (A2A input-required). 사용자는 같은 대화에 답을 보낸다 */
  | { type: 'input_required'; question: string }
  | { type: 'done'; report: ReportDisplay }
  | { type: 'error'; message: string }

export type AgentEventType = AgentEvent['type']

export const EVENT_TYPES: AgentEventType[] = [
  'plan',
  'step_start',
  'tool_call',
  'evidence',
  'step_end',
  'report_delta',
  'input_required',
  'done',
  'error',
]

// ---------------------------------------------------------------- REST
export interface AnalyzeRequest {
  /** 사용자 입력 (알람 JSON, 로그 라인, 질문 등 Agent 가 정함) */
  input: string
  thread_id?: string
}

export interface AnalyzeResponse {
  analysis_id: string
  thread_id: string
}

export type AnalysisStatus = 'running' | 'done' | 'error' | 'stopped' | 'input_required'

export interface HistoryItem {
  thread_id: string
  title: string
  created_at: string
  last_status: AnalysisStatus
  badge?: { label: string; tone: Tone }
  turns: number
}

/** GET .../thread/{id}: 저장된 이벤트를 그대로 돌려주고 화면이 재생해서 복원한다 */
export interface AnalysisRecord {
  analysis_id: string
  thread_id: string
  input: string
  created_at: string
  status: AnalysisStatus
  events: AgentEvent[]
  feedback?: Feedback
}

export interface Feedback {
  analysis_id: string
  rating: 'correct' | 'partial' | 'incorrect'
  /** 사용자가 고친 정답 (예: 실제 원인). 라벨은 manifest.feedback.correction_label */
  correction?: string
  comment?: string
}

/** 데모용 예시 입력 */
export interface ExampleInput {
  id: string
  label: string
  /** 작은 라벨 (예: 시나리오 ID) */
  tag?: string
  /** 분류 칩 */
  kind?: { label: string; tone: Tone }
  input: string
}
