// 알람 분석 Agent 고유 리포트(과제정의서 부록 B) → 범용 화면 표시 형식(ReportDisplay) 변환.
// 실제 환경에서는 알람 분석 Agent 가 이 변환을 해서 done 이벤트로 보낸다. 원본은 data 에 그대로 둔다.
import type { ReportDisplay, Tone } from '@/types/agent'

export interface AlarmReport {
  analysis_id: string
  alarm: { alarm_id?: string; code: string; occur_time: string; server?: string; lot_id?: string; eqp_id?: string }
  definition: {
    registered: boolean
    level?: string
    type?: string
    standard_action?: string
    code_locations: { file: string; line: number; condition?: string }[]
  }
  root_cause_candidates: { rank: number; category: string; cause: string; confidence: 'high' | 'medium' | 'low'; evidence: string[] }[]
  verdict: 'fault' | 'normal_reason' | 'noise' | 'pending'
  no_action_needed: boolean
  actions: string[]
  need_check: string[]
  masking: { token: string; value: string }[]
  trace: { provider: string; model: string; tool_calls: number; elapsed_sec: number; input_tokens: number; output_tokens: number }
}

const VERDICT: Record<AlarmReport['verdict'], { label: string; tone: Tone }> = {
  fault: { label: '실제 장애', tone: 'fault' },
  normal_reason: { label: '정상 사유', tone: 'info' },
  noise: { label: '정상 범위 노이즈', tone: 'ok' },
  pending: { label: '판단 보류', tone: 'warn' },
}
const CONF = { high: '높음', medium: '보통', low: '낮음' }

export function alarmDisplay(r: AlarmReport): ReportDisplay {
  const top = r.root_cause_candidates[0]
  const chips: { label: string; tone: Tone }[] = []
  if (r.no_action_needed) chips.push({ label: '조치 불필요', tone: 'ok' })
  if (!r.definition.registered) chips.push({ label: '마스터 미등록', tone: 'warn' })
  const sections = []
  const others = r.root_cause_candidates.slice(1)
  if (others.length) sections.push({ title: '다른 원인 후보', items: others.map((c) => `${c.cause} (신뢰도 ${CONF[c.confidence]})`) })
  if (r.need_check.length) sections.push({ title: '추가 확인 사항', items: r.need_check })
  return {
    summary: {
      badge: VERDICT[r.verdict],
      headline: top?.cause,
      subject: r.alarm.code,
      tag: top?.category,
      confidence: top?.confidence,
      evidence: top?.evidence,
      chips,
    },
    sections,
    notices: r.masking.length
      ? [{ tone: 'warn', text: `Recipe ID ${r.masking.length}건은 LLM에 ${r.masking.map((m) => m.token).join(', ')} 토큰으로만 전달됐고, 화면에서만 원래 값으로 복원했습니다.` }]
      : [],
    masking: r.masking,
    trace: r.trace,
    data: r,
  }
}

export const VERDICT_BADGE = VERDICT
