// 모션 미리보기용 예시 진행 (/motion-lab 과 모션 선택 패널이 같이 쓴다)
import { computed, onBeforeUnmount, ref, type Ref } from 'vue'
import type { StepDef } from '@/types/agent'
import { toStepState } from './adapt'
import type { RunState, StepStatus } from './types'

/** step 수·종류가 다른 예시 계획 (Agent 마다 다르다는 것을 확인) */
export const DEMO_PLANS: { name: string; steps: StepDef[] }[] = [
  {
    name: '7단계 (예: 알람 분석)',
    steps: [
      { key: 'definition', title: '알람 정의 조회', short: '정의', kind: 'lookup' },
      { key: 'code', title: '코드·문서 읽기', short: '코드', kind: 'code' },
      { key: 'splunk', title: 'Splunk 추적', short: '로그', kind: 'log' },
      { key: 'db', title: 'DB 이력 대조', short: 'DB', kind: 'db' },
      { key: 'resource', title: '리소스 확인', short: '서버', kind: 'server' },
      { key: 'cases', title: '유사 사례', short: '사례', kind: 'search' },
      { key: 'report', title: '리포트', short: '리포트', kind: 'report' },
    ],
  },
  {
    name: '5단계 + A2A 위임 (테스트 실패 분석)',
    steps: [
      { key: 'ci_log', title: 'CI 로그 수집', short: '로그', kind: 'log' },
      { key: 'rerun', title: '재실행', short: '재실행', kind: 'test' },
      { key: 'diff', title: '변경 코드', short: '코드', kind: 'code' },
      { key: 'delegate_log', title: '로그 분석 위임', short: '위임', kind: 'delegate' },
      { key: 'report', title: '리포트', short: '리포트', kind: 'report' },
    ],
  },
  {
    name: '10단계 (긴 계획)',
    steps: [
      { key: 'intake', title: '요청 해석', short: '해석', kind: 'llm' },
      { key: 'definition', title: '정의 조회', short: '정의', kind: 'lookup' },
      { key: 'log', title: '로그 검색', short: '로그', kind: 'log' },
      { key: 'db', title: 'DB 조회', short: 'DB', kind: 'db' },
      { key: 'server', title: '서버 확인', short: '서버', kind: 'server' },
      { key: 'code', title: '코드 읽기', short: '코드', kind: 'code' },
      { key: 'delegate', title: '설비 Agent 위임', short: '위임', kind: 'delegate' },
      { key: 'test', title: '재현 테스트', short: '재현', kind: 'test' },
      { key: 'cases', title: '유사 사례', short: '사례', kind: 'search' },
      { key: 'report', title: '리포트', short: '리포트', kind: 'report' },
    ],
  },
  {
    name: '3단계 (요약)',
    steps: [
      { key: 'fetch', title: '자료 수집', short: '수집', kind: 'generic' },
      { key: 'think', title: 'LLM 요약', short: '요약', kind: 'llm' },
      { key: 'report', title: '정리', short: '정리', kind: 'report' },
    ],
  },
]

/** 모션 선택 패널 미리보기: 다른 Agent 위임(A2A)이 들어간 예시 */
export const A2A_DEMO_PLAN = DEMO_PLANS.find((p) => p.steps.some((s) => s.kind === 'delegate'))!.steps

const OUTCOME: StepStatus[] = ['ok', 'ok', 'warn', 'ok', 'skipped', 'ok', 'ok', 'ok', 'ok', 'ok']

/** 자동 재생: 단계를 차례로 진행 → 완료 → 다시 처음. 컴포넌트가 사라지면 멈춘다 */
export function useDemoRun(plan: Ref<StepDef[]>, intervalMs = 1600) {
  const tick = ref(0)
  const timer = setInterval(() => (tick.value = (tick.value + 1) % (plan.value.length + 3)), intervalMs)
  onBeforeUnmount(() => clearInterval(timer))
  const restart = () => (tick.value = 0)

  const live = computed(() => {
    const n = plan.value.length
    const k = Math.min(tick.value, n)
    const steps = plan.value.map((d, i) => toStepState(d, i < k ? OUTCOME[i]! : i === k ? 'running' : 'pending'))
    const state: RunState = k >= n ? 'done' : 'running'
    return { steps, state, progress: k / n, active: k < n ? plan.value[k]!.key : undefined }
  })
  return { live, restart }
}
