// 상태 → 화면 문구·색. 여러 컴포넌트가 같은 이름을 쓰도록 한곳에 둔다.
import type { HistoryItem, StepStatus } from '@/types/agent'

export const STEP_STATUS_LABEL: Record<StepStatus, string> = {
  pending: '대기',
  running: '진행 중',
  ok: '완료',
  warn: '주의',
  fail: '문제 발견',
  skipped: '건너뜀',
}

/** 대화 이력 한 줄의 상태: 점 색(class) + 문구. 완료된 대화는 Agent 가 준 배지를 쓴다 */
export function threadStatus(h: HistoryItem): { dot: string; label: string } {
  switch (h.last_status) {
    case 'running':
      return { dot: 'running', label: '진행 중' }
    case 'input_required':
      return { dot: 'warn', label: '답변 대기' }
    case 'stopped':
      return { dot: 'muted', label: '중지됨' }
    case 'error':
      return { dot: 'muted', label: '실패' }
    default:
      return { dot: h.badge?.tone ?? 'muted', label: h.badge?.label ?? '완료' }
  }
}
