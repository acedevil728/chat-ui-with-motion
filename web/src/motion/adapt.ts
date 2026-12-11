// 앱의 분석 상태 → 모션 슬롯 props. 테마는 앱 타입을 모르고 이 변환 결과(RunState·StepState)만 받는다.
import type { AnalysisStatus, StepDef } from '@/types/agent'
import type { RunState, StepState, StepStatus } from './types'

const RUN_STATE: Record<AnalysisStatus, RunState> = {
  running: 'running',
  done: 'done',
  input_required: 'idle',
  stopped: 'error',
  error: 'error',
}

export const toRunState = (status: AnalysisStatus): RunState => RUN_STATE[status]

/** 단계 정의 + 상태 → 슬롯이 받는 단계 (최상위 step 만 넘긴다: 하위 step 은 부모 진행으로 표현) */
export const toStepState = (d: StepDef, status: StepStatus): StepState => ({
  key: d.key,
  status,
  title: d.title,
  short: d.short,
  kind: d.kind,
  agent: d.agent,
})
