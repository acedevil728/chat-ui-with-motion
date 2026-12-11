// 두 번째 예시 Agent: 테스트 실패 분석. 알람 분석 Agent 와 step 이 전혀 다르고,
// 로그 분석을 다른 Agent(로그 분석 Agent)에 위임하는 A2A 예시를 포함한다. 모두 가상 데이터.
import type { AgentInfo, ReportDisplay } from '@/types/agent'
import { Script } from '@/api/mock/script'

export const LOG_AGENT = { id: 'log-analyzer', name: '로그 분석 Agent' }

export const TEST_TRIAGE_AGENT: Omit<AgentInfo, 'status'> = {
  id: 'test-triage',
  name: '테스트 실패 분석 Agent',
  description: 'CI 테스트 실패를 flaky / 회귀 / 환경 문제로 분류하고 근거를 정리합니다.',
  version: '0.3.0',
  steps: [
    { key: 'ci_log', title: 'CI 로그 수집', hint: '실패 job 로그 · 테스트 리포트', kind: 'log', short: '로그' },
    { key: 'rerun', title: '실패 테스트 재실행', hint: '같은 커밋에서 3회 재실행', kind: 'test', short: '재실행' },
    { key: 'diff', title: '변경 코드 확인', hint: '직전 성공 빌드 이후 diff', kind: 'code', short: '코드' },
    { key: 'delegate_log', title: '로그 분석 위임', hint: '로그 분석 Agent 에 패턴 분석 요청 (A2A)', kind: 'delegate', short: '위임' },
    { key: 'report', title: '분류·리포트', hint: 'flaky / 회귀 / 환경 판정', kind: 'report', short: '리포트' },
  ],
  input: { placeholder: '실패한 테스트 이름이나 CI 로그 일부를 붙여 넣으세요', hint: '예: FAILED tests/test_x.py::test_y - AssertionError' },
  feedback: { correction_label: '실제 분류' },
  delegates: [LOG_AGENT],
}

export const TEST_EXAMPLES = [
  {
    id: 'T1',
    label: 'RV 수신 테스트 타임아웃 (flaky)',
    tag: 'T1',
    kind: { label: '정상 범위', tone: 'ok' as const },
    input: 'FAILED tests/integration/test_rv_listener.py::test_seq_gap_detect - TimeoutError: no message within 5.0s (job #4821)',
  },
  {
    id: 'T2',
    label: 'CSV 파서 필드 수 회귀',
    tag: 'T2',
    kind: { label: '회귀', tone: 'fault' as const },
    input: 'FAILED parser/src/test/java/com/pht/prs/parser/CsvSummaryParserTest.java::fieldCount24 - expected: <24> but was: <23> (job #4830)',
  },
]

function display(d: ReportDisplay): ReportDisplay {
  return d
}

export function testTriageScript(input: string): Script {
  const s = new Script()
  if (/test_seq_gap_detect|TimeoutError/.test(input)) return flaky(s)
  if (/fieldCount24|CsvSummaryParser/.test(input)) return regression(s)
  // 무엇이 실패했는지 모르면 사용자에게 되묻는다 (A2A input-required)
  s.step('ci_log', () => {
    s.tool('find_failed_tests', { query: input.slice(0, 60) })
    s.end('warn', '입력에서 실패 테스트를 찾지 못함', 600)
  })
  s.ask('어떤 테스트가 실패했나요? 테스트 이름(예: tests/test_x.py::test_y)이나 CI job 번호를 알려 주세요.')
  return s
}

function flaky(s: Script) {
  s.step('ci_log', () => {
    s.tool('ci_fetch_log', { job: 4821, test: 'test_seq_gap_detect' })
    s.evidence({
      id: 'E1',
      kind: 'log',
      title: 'job #4821 실패 로그',
      summary: 'RV mock 수신 대기 5초 초과',
      lines: [
        { ts: '02:14:03.118', level: 'INFO', source: 'pytest', text: 'test_seq_gap_detect START (rv_mock pending_limit=200)' },
        { ts: '02:14:08.121', level: 'ERROR', source: 'pytest', text: 'TimeoutError: no message within 5.0s' },
        { ts: '02:14:08.122', level: 'WARN', source: 'runner', text: 'CI runner load avg 14.2 (cores 8)' },
      ],
    })
    s.end('ok', '실패 1건, 러너 부하 높음', 1400)
  })
  s.step('rerun', () => {
    s.tool('ci_rerun', { job: 4821, test: 'test_seq_gap_detect', times: 3 })
    s.end('ok', '같은 커밋에서 3/3 통과', 5200)
  })
  s.step('diff', () => {
    s.tool('git_diff', { from: 'build#4817', to: 'build#4821', path: 'sample_system/' })
    s.end('ok', '관련 코드 변경 없음 (문서만 수정)', 900)
  })
  s.step('delegate_log', () => {
    s.tool('a2a_send_task', { agent: LOG_AGENT.id, skill: 'pattern_search', input: 'TimeoutError test_seq_gap_detect 최근 30일' })
    // 위임받은 Agent 의 step 은 하위 step 으로 온다
    s.step('log_pattern', () => {
      s.tool('log_search', { query: 'test_seq_gap_detect TimeoutError', days: 30 })
      s.evidence({
        id: 'E2',
        kind: 'query',
        source: 'ci-log',
        language: 'text',
        title: '최근 30일 같은 실패',
        summary: '실패 7건 모두 야간 배치 시간대(02시) 러너 부하 높을 때',
        query: 'test=test_seq_gap_detect status=FAILED days=30 | stats count by hour, runner_load',
        columns: ['hour', 'failures', 'avg_runner_load'],
        rows: [['02', 6, 13.8], ['14', 1, 11.9]],
      })
      s.end('ok', '부하 높은 시간대에 반복', 2100)
    }, { title: '실패 패턴 검색', kind: 'log', short: '패턴', agent: LOG_AGENT, parent: 'delegate_log' })
    s.step('log_similar', () => {
      s.tool('similar_failures', { signature: 'TimeoutError@test_seq_gap_detect' })
      s.end('ok', '과거 flaky 판정 2건과 일치', 1100)
    }, { title: '유사 실패 조회', kind: 'search', short: '유사', agent: LOG_AGENT, parent: 'delegate_log' })
    s.end('ok', '로그 분석 Agent: 부하 의존 타임아웃 (flaky 가능성 높음)', 3600)
  })
  s.step('report', () => s.end('ok', 'flaky 로 분류', 900, 200))
  s.report(`## 결론
**flaky 테스트입니다.** CI 러너 부하가 높을 때 RV mock 수신 대기(5초)를 넘겨 실패했고, 같은 커밋에서 재실행하면 통과합니다.

## 근거
- 실패 시점 러너 load avg 14.2 (코어 8) [E1]
- 같은 커밋 재실행 3/3 통과, 관련 코드 변경 없음
- 로그 분석 Agent: 최근 30일 실패 7건 중 6건이 부하 높은 02시대 [E2]

## 조치
1. 테스트 대기 시간을 부하에 덜 민감하게 (5초 → 폴링 + 15초 상한)
2. 야간 배치 시간대에는 통합 테스트 러너 분리
`)
  s.done(display({
    summary: {
      badge: { label: 'Flaky', tone: 'ok' },
      headline: '러너 부하 때 수신 대기 시간 초과 (재실행 시 통과)',
      subject: 'test_seq_gap_detect',
      tag: 'FLAKY_TIMEOUT',
      confidence: 'high',
      evidence: ['E1', 'E2'],
      chips: [{ label: '코드 결함 아님', tone: 'ok' }],
    },
    sections: [{ title: '추가 확인 사항', items: ['다른 통합 테스트도 같은 시간대 타임아웃이 있는지'] }],
    contributors: [
      { id: 'test-triage', name: '테스트 실패 분석 Agent', role: '분류' },
      { ...LOG_AGENT, role: '로그 패턴 분석 (A2A)' },
    ],
    trace: { model: 'claude-opus-5-5', tool_calls: s.toolCalls, elapsed_sec: 16.4, input_tokens: 18200, output_tokens: 890 },
  }))
  return s
}

function regression(s: Script) {
  s.step('ci_log', () => {
    s.tool('ci_fetch_log', { job: 4830, test: 'CsvSummaryParserTest.fieldCount24' })
    s.end('fail', 'expected 24 but was 23', 1100)
  })
  s.step('rerun', () => {
    s.tool('ci_rerun', { job: 4830, test: 'fieldCount24', times: 3 })
    s.end('fail', '3/3 실패 (재현됨)', 4800)
  })
  s.step('diff', () => {
    s.tool('git_diff', { from: 'build#4826', to: 'build#4830', path: 'parser/' })
    s.evidence({
      id: 'E1',
      kind: 'code',
      title: '변경된 테스트 픽스처',
      summary: '샘플 CSV 에서 CUP_EXH_PRESSURE 열이 빠짐',
      file: 'parser/src/test/resources/fixtures/TRK03_SUM_sample.csv',
      start_line: 1,
      lang: 'plaintext',
      highlight: [1],
      code: 'LOT_ID,WAFER_ID,SLOT_NO,EQP_ID,RECIPE_ID,PRODUCT,LAYER,STEP_ID,COAT_START_DT,COAT_END_DT,SPIN_RPM,PR_DISPENSE_ML,SOFT_BAKE_TEMP,SOFT_BAKE_SEC,PEB_TEMP,PEB_SEC,DEV_TIME_SEC,HP_TEMP_MAX,CHAMBER_TEMP,CHAMBER_HUMIDITY,FILM_THICK,FILM_UNIFORMITY,RESULT_CODE',
    })
    s.end('fail', '픽스처 변경 커밋 a41f9c2 (TRK-03 SW 5.3.0 샘플로 교체)', 1500)
  })
  s.skip('delegate_log', '재현되는 실패라 로그 분석 불필요')
  s.step('report', () => s.end('ok', '회귀로 분류', 800, 200))
  s.report(`## 결론
**회귀입니다.** 커밋 a41f9c2 에서 테스트 픽스처를 TRK-03 SW 5.3.0 샘플(23필드)로 바꿨는데, 테스트는 여전히 24필드를 기대합니다.

## 근거
- 같은 커밋 재실행 3/3 실패 (재현됨)
- 픽스처 헤더에 CUP_EXH_PRESSURE 가 없음 [E1]

## 조치
1. 설비별 스펙 버전(TRK-SUM-2.3 / 2.4)을 나눠 테스트
2. 인터페이스 스펙(FIELD_COUNT) 변경과 픽스처 변경을 같은 커밋으로
`)
  s.done(display({
    summary: {
      badge: { label: '회귀', tone: 'fault' },
      headline: '픽스처를 23필드 샘플로 바꿨지만 테스트는 24필드를 기대',
      subject: 'CsvSummaryParserTest',
      tag: 'REGRESSION_FIXTURE',
      confidence: 'high',
      evidence: ['E1'],
    },
    contributors: [{ id: 'test-triage', name: '테스트 실패 분석 Agent', role: '분류' }],
    trace: { model: 'claude-opus-5-5', tool_calls: s.toolCalls, elapsed_sec: 11.2, input_tokens: 9400, output_tokens: 610 },
  }))
  return s
}
