import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import { useStorage } from '@vueuse/core'
import { storageKey } from '@/config'
import { api } from '@/api'
import { errorMessage } from '@/lib/errors'
import type { AgentInfo, Feedback, HistoryItem } from '@/types/agent'
import { type AnalysisView, analysisKey, applyEvent, emptyAnalysis, fromRecord } from './reduce'

export const useAnalysisStore = defineStore('analysis', () => {
  // ---------------------------------------------------------------- Agent
  const agents = ref<AgentInfo[]>([])
  const agentsError = ref<string>()
  const lastAgentId = useStorage(storageKey('lastAgent'), '')

  async function loadAgents() {
    try {
      agents.value = await api.agents()
      agentsError.value = undefined
    } catch (e) {
      agentsError.value = errorMessage(e)
    }
  }

  function agentById(id: string | undefined): AgentInfo | undefined {
    return agents.value.find((a) => a.id === id)
  }

  /** 처음 열 Agent: 마지막 사용 → 첫 번째 UP → 첫 번째 */
  const defaultAgentId = computed(
    () =>
      agentById(lastAgentId.value)?.id ?? agents.value.find((a) => a.status === 'UP')?.id ?? agents.value[0]?.id,
  )

  // ---------------------------------------------------------------- 이력·분석
  /** agentId → 대화 목록 */
  const history = reactive<Record<string, HistoryItem[]>>({})
  const historyError = ref<string>()
  /** `${agentId}:${threadId}` → 분석 키 목록 */
  const threads = reactive<Record<string, string[]>>({})
  const analyses = reactive<Record<string, AnalysisView>>({})
  const streams = new Map<string, () => void>()

  // 근거 패널 상태
  const panel = reactive<{ open: boolean; key?: string; step?: string; focus?: string; tick: number }>({
    open: false,
    tick: 0,
  })

  const threadKey = (agentId: string, threadId: string) => `${agentId}:${threadId}`

  async function refreshHistory(agentId: string) {
    try {
      history[agentId] = await api.history(agentId)
      historyError.value = undefined
    } catch (e) {
      historyError.value = errorMessage(e)
    }
  }

  async function loadThread(agentId: string, threadId: string) {
    const tk = threadKey(agentId, threadId)
    if (threads[tk]?.some((k) => analyses[k]?.status === 'running')) return
    const records = await api.threadRecords(agentId, threadId)
    const plan = agentById(agentId)?.steps
    threads[tk] = records.map((r) => analysisKey(agentId, r.analysis_id))
    for (const r of records) analyses[analysisKey(agentId, r.analysis_id)] = fromRecord(agentId, r, plan)
  }

  function threadAnalyses(agentId: string, threadId: string): AnalysisView[] {
    return (threads[threadKey(agentId, threadId)] ?? []).map((k) => analyses[k]).filter((a): a is AnalysisView => !!a)
  }

  async function submit(agentId: string, input: string, threadId?: string): Promise<string> {
    lastAgentId.value = agentId
    const { analysis_id, thread_id } = await api.analyze(agentId, { input, thread_id: threadId })
    const view = emptyAnalysis(
      { agent_id: agentId, analysis_id, thread_id, input, created_at: new Date().toISOString() },
      agentById(agentId)?.steps,
    )
    analyses[view.key] = view
    ;(threads[threadKey(agentId, thread_id)] ??= []).push(view.key)
    const live = analyses[view.key]!
    const close = api.stream(agentId, analysis_id, {
      onEvent(ev) {
        applyEvent(live, ev)
        if (ev.type === 'done' || ev.type === 'error' || ev.type === 'input_required') {
          streams.delete(view.key)
          void refreshHistory(agentId)
        }
      },
      onDisconnect(reason) {
        if (live.status === 'running') {
          live.status = 'error'
          live.error = reason
        }
        streams.delete(view.key)
      },
    })
    streams.set(view.key, close)
    panel.key = view.key
    void refreshHistory(agentId)
    return thread_id
  }

  function stop(key: string) {
    streams.get(key)?.()
    streams.delete(key)
    const a = analyses[key]
    if (a && a.status === 'running') {
      a.status = 'stopped'
      for (const s of a.steps) if (s.status === 'running') s.status = 'skipped'
      void refreshHistory(a.agent_id)
    }
  }

  async function sendFeedback(key: string, fb: Feedback) {
    const a = analyses[key]
    if (!a) return
    await api.feedback(a.agent_id, fb)
    a.feedback = fb
  }

  /** 화면 상태에서 대화 하나를 뺀다 (근거 패널이 그 대화를 보고 있으면 닫음) */
  function forgetThread(agentId: string, threadId: string) {
    const tk = threadKey(agentId, threadId)
    for (const k of threads[tk] ?? []) {
      if (panel.key === k) {
        panel.open = false
        panel.key = undefined
      }
      delete analyses[k]
    }
    delete threads[tk]
    if (history[agentId]) history[agentId] = history[agentId].filter((h) => h.thread_id !== threadId)
  }

  /** 대화 하나 삭제 (Agent 가 기록·실행 기록을 지움). 진행 중이면 Agent 가 거절한다 */
  async function deleteThread(agentId: string, threadId: string) {
    await api.deleteThread(agentId, threadId)
    forgetThread(agentId, threadId)
  }

  /** 대화 이력 전체 삭제. 진행 중인 대화는 남는다 */
  async function clearHistory(agentId: string) {
    await api.clearHistory(agentId)
    const kept = new Set((await api.history(agentId)).map((h) => h.thread_id))
    for (const h of [...(history[agentId] ?? [])]) if (!kept.has(h.thread_id)) forgetThread(agentId, h.thread_id)
    await refreshHistory(agentId)
  }

  function openEvidence(key: string, opts: { step?: string; focus?: string } = {}) {
    panel.open = true
    panel.key = key
    panel.step = opts.step
    panel.focus = opts.focus
    panel.tick++
  }

  return {
    agents,
    agentsError,
    lastAgentId,
    defaultAgentId,
    loadAgents,
    agentById,
    history,
    historyError,
    analyses,
    panel,
    refreshHistory,
    loadThread,
    threadAnalyses,
    submit,
    stop,
    sendFeedback,
    deleteThread,
    clearHistory,
    openEvidence,
  }
})
