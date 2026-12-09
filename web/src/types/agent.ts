// Agent API 계약 (과제정의서 §7.9 / 부록 B)
// 백엔드(FastAPI)가 SSE로 보내는 이벤트와 리포트 형식을 정의한다.

/** 화면에 표시하는 분석 단계 (§7.3 워크플로우 10단계를 7개 표시 단계로 묶음) */
export type PhaseKey = 'definition' | 'code' | 'splunk' | 'db' | 'resource' | 'cases' | 'report'

export interface PhaseDef {
  key: PhaseKey
  title: string
  hint: string
}

export const PHASES: PhaseDef[] = [
  { key: 'definition', title: '알람 정의 조회', hint: '마스터 등록 여부 · 코드 발생 위치' },
  { key: 'code', title: '코드·문서 읽기', hint: '발생 조건 · 설정 키 · 운영 문서' },
  { key: 'splunk', title: 'Splunk Lot 추적', hint: 'Lot ID 기준 모듈 간 로그 타임라인' },
  { key: 'db', title: 'DB 이력 대조', hint: '기준정보 · 변경/처리 이력 · 송수신 대조' },
  { key: 'resource', title: '리소스·세션 확인', hint: 'CPU·메모리·swap · DB 세션·풀' },
  { key: 'cases', title: '유사 사례 검색', hint: '과거 조치 이력 (RAG)' },
  { key: 'report', title: '원인 추론·리포트', hint: '원인 후보 순위화 · 조치 가이드' },
]

export type StepStatus = 'pending' | 'running' | 'ok' | 'warn' | 'fail' | 'skipped'

// ---------------------------------------------------------------- 근거(Evidence)

interface EvidenceBase {
  /** 리포트 본문에서 [E1] 형태로 인용하는 ID */
  id: string
  phase: PhaseKey
  title: string
  summary?: string
}

export interface CodeEvidence extends EvidenceBase {
  kind: 'code'
  file: string
  start_line: number
  lang: 'java' | 'csharp' | 'sql' | 'xml' | 'yaml' | 'markdown' | 'plaintext'
  code: string
  /** 강조할 라인 번호(파일 기준) */
  highlight?: number[]
}

export interface QueryEvidence extends EvidenceBase {
  kind: 'query'
  source: 'splunk' | 'db'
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

// ---------------------------------------------------------------- 리포트 (부록 B)

export type Verdict = 'fault' | 'normal_reason' | 'noise' | 'pending'

export interface Report {
  analysis_id: string
  alarm: {
    alarm_id?: string
    code: string
    occur_time: string
    server?: string
    lot_id?: string
    eqp_id?: string
  }
  definition: {
    registered: boolean
    level?: string
    type?: string
    standard_action?: string
    code_locations: { file: string; line: number; condition?: string }[]
  }
  root_cause_candidates: {
    rank: number
    category: string
    cause: string
    confidence: 'high' | 'medium' | 'low'
    evidence: string[]
  }[]
  verdict: Verdict
  no_action_needed: boolean
  actions: string[]
  need_check: string[]
  /** 화면 표시용으로 로컬에서 복원한 마스킹 값. LLM에는 token만 전달됨 (§7.8) */
  masking: { token: string; value: string }[]
  trace: {
    provider: string
    model: string
    tool_calls: number
    elapsed_sec: number
    input_tokens: number
    output_tokens: number
  }
}

// ---------------------------------------------------------------- SSE 이벤트

export type AgentEvent =
  | { type: 'step_start'; phase: PhaseKey; ts: string }
  | { type: 'tool_call'; phase: PhaseKey; call_id: string; tool: string; input: Record<string, unknown>; ts: string }
  | { type: 'evidence'; evidence: Evidence }
  | { type: 'step_end'; phase: PhaseKey; status: Exclude<StepStatus, 'pending' | 'running'>; summary: string; elapsed_ms: number }
  | { type: 'report_delta'; text: string }
  | { type: 'done'; report: Report }
  | { type: 'error'; message: string }

export type AgentEventType = AgentEvent['type']

export const EVENT_TYPES: AgentEventType[] = [
  'step_start',
  'tool_call',
  'evidence',
  'step_end',
  'report_delta',
  'done',
  'error',
]

// ---------------------------------------------------------------- REST

export interface AnalyzeRequest {
  /** 알람 JSON 문자열 또는 로그 라인 */
  input: string
  thread_id?: string
}

export interface AnalyzeResponse {
  analysis_id: string
  thread_id: string
}

export interface HistoryItem {
  thread_id: string
  title: string
  created_at: string
  last_status: AnalysisStatus
  verdict?: Verdict
  turns: number
}

export type AnalysisStatus = 'running' | 'done' | 'error' | 'stopped'

/** GET /api/report/{id}: 저장된 이벤트를 그대로 돌려주고 화면이 재생해서 복원한다 */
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
  actual_cause?: string
  comment?: string
}

/** 데모용 예시 알람 */
export interface ExampleAlarm {
  id: string
  scenario: string
  label: string
  kind: '장애' | '정상 사유' | '정상 범위' | 'DB' | '리소스'
  input: string
}
