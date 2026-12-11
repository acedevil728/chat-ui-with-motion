// 예시 Agent 묶음 (Photo 알람 분석 · 테스트 실패 분석) — 이 저장소 시연용 합성 데이터.
// 이 폴더(src/examples)가 있으면 mock 모드가 이 Agent 들을 보여 준다. 새 프로젝트에서는 init.ps1 이 지운다.
import type { StepDef, Tone } from '@/types/agent'
import type { MockAgent } from '@/api/mock/agent'
import { SCENARIOS, fallbackScript } from './scenarios'
import { TEST_EXAMPLES, TEST_TRIAGE_AGENT, testTriageScript } from './testTriage'

const ALARM_STEPS: StepDef[] = [
  { key: 'definition', title: '알람 정의 조회', hint: '마스터 등록 여부 · 코드 발생 위치', kind: 'lookup', short: '정의' },
  { key: 'code', title: '코드·문서 읽기', hint: '발생 조건 · 설정 키 · 운영 문서', kind: 'code', short: '코드' },
  { key: 'splunk', title: 'Splunk Lot 추적', hint: 'Lot ID 기준 모듈 간 로그 타임라인', kind: 'log', short: '로그' },
  { key: 'db', title: 'DB 이력 대조', hint: '기준정보 · 변경/처리 이력 · 송수신 대조', kind: 'db', short: 'DB' },
  { key: 'resource', title: '리소스·세션 확인', hint: 'CPU·메모리·swap · DB 세션·풀', kind: 'server', short: '서버' },
  { key: 'cases', title: '유사 사례 검색', hint: '과거 조치 이력 (RAG)', kind: 'search', short: '사례' },
  { key: 'report', title: '원인 추론·리포트', hint: '원인 후보 순위화 · 조치 가이드', kind: 'report', short: '리포트' },
]

const KIND_TONE: Record<string, Tone> = { 장애: 'fault', '정상 사유': 'info', '정상 범위': 'ok', DB: 'warn', 리소스: 'warn' }

export const MOCK_PACK: MockAgent[] = [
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
