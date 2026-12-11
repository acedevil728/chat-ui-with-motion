// mock 모드의 Agent 정의 형식 + 도메인과 무관한 기본 예시 Agent 하나.
// src/examples/mock/pack.ts 가 있으면 그 예시 Agent 들을 대신 쓴다 (init.ps1 이 기본으로 지운다).
import type { AgentInfo, ExampleInput } from '@/types/agent'
import { Script } from './script'

export interface MockAgent {
  info: Omit<AgentInfo, 'status'>
  script: (analysisId: string, input: string) => Script
  examples: ExampleInput[]
  title: (input: string) => string
}

export const EXAMPLE_AGENT: MockAgent = {
  info: {
    id: 'example',
    name: '예시 Agent',
    description: '화면 흐름을 보여 주는 예시 재생입니다. 실제 분석이 아닙니다 (live 모드에서 실제 Agent 를 연결).',
    version: 'mock',
    steps: [
      { key: 'read', title: '입력 해석', hint: '질문에서 대상·시각을 뽑음', kind: 'lookup', short: '입력' },
      { key: 'search', title: '자료 검색', hint: '문서·로그에서 관련 내용 찾기', kind: 'search', short: '검색' },
      { key: 'think', title: '추론', hint: '근거를 모아 결론', kind: 'llm', short: '추론' },
      { key: 'report', title: '리포트', hint: '결론·근거·다음 할 일', kind: 'report', short: '리포트' },
    ],
    input: { placeholder: '질문이나 로그를 붙여 넣으세요 (Shift+Enter 줄바꿈)' },
    feedback: { correction_label: '실제 답' },
  },
  examples: [
    { id: 'E1', label: '오류 로그 한 줄', tag: 'E1', kind: { label: '오류', tone: 'fault' }, input: '2026-01-05 10:12:03 ERROR [worker-2] job=sync-42 timeout after 30s' },
    { id: 'E2', label: '일반 질문', tag: 'E2', kind: { label: '참고', tone: 'info' }, input: '어제 배포 이후 응답 시간이 느려졌는지 확인해 줘' },
  ],
  title: (input) => input.trim().slice(0, 28) || '새 분석',
  script: (_id, input) => {
    const s = new Script()
    const isError = /\bERROR\b|timeout|exception/i.test(input)
    s.step('read', () => {
      s.tool('parse_input', { text: input.slice(0, 80) }, 400)
      s.end('ok', isError ? '오류 로그 1줄' : '자유 질문', 500)
    })
    s.step('search', () => {
      s.tool('search_logs', { query: input.slice(0, 40) })
      s.evidence({
        id: 'E1',
        kind: 'log',
        title: '관련 로그',
        lines: [
          { ts: '10:11:30', level: 'INFO', source: 'worker-2', text: 'job=sync-42 started' },
          { ts: '10:12:03', level: isError ? 'ERROR' : 'WARN', source: 'worker-2', text: 'job=sync-42 timeout after 30s' },
        ],
      })
      s.end(isError ? 'warn' : 'ok', '관련 로그 2줄', 1200)
    })
    s.step('think', () => s.end('ok', '근거 1건으로 결론', 900))
    s.step('report', () => s.end('ok', '리포트 작성', 400, 200))
    s.report(`## 결론\n예시 재생입니다. 실제 Agent 를 연결하면 이 자리에 Agent 가 보낸 Markdown 이 나옵니다 [E1].\n\n## 다음 할 일\n- \`template.config.json\` 의 agents 에 실제 Agent 주소를 넣고 live 모드로 실행\n`)
    s.done({
      summary: {
        badge: { label: isError ? '확인 필요' : '참고', tone: isError ? 'warn' : 'info' },
        headline: '예시 재생 결과',
        tag: 'EXAMPLE',
        confidence: 'medium',
        evidence: ['E1'],
      },
      sections: [{ title: '추가 확인 사항', items: ['실제 Agent 연결'] }],
      trace: { model: 'mock', tool_calls: s.toolCalls, elapsed_sec: 3.2 },
    })
    return s
  },
}
