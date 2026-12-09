import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import { api } from '@/api'
import type { Feedback, HistoryItem, PhaseKey } from '@/types/agent'
import { type AnalysisView, applyEvent, emptyAnalysis, fromRecord } from './reduce'

export const useAnalysisStore = defineStore('analysis', () => {
  const history = ref<HistoryItem[]>([])
  /** thread_id → analysis_id 목록 */
  const threads = reactive<Record<string, string[]>>({})
  const analyses = reactive<Record<string, AnalysisView>>({})
  const streams = new Map<string, () => void>()
  const loadError = ref<string>()

  // 근거 패널 상태
  const panel = reactive<{ open: boolean; analysisId?: string; phase?: PhaseKey; focus?: string; tick: number }>({
    open: false,
    tick: 0,
  })

  const running = computed(() => Object.values(analyses).some((a) => a.status === 'running'))

  async function refreshHistory() {
    try {
      history.value = await api.history()
      loadError.value = undefined
    } catch (e) {
      loadError.value = (e as Error).message
    }
  }

  async function loadThread(threadId: string) {
    if (threads[threadId]?.some((id) => analyses[id]?.status === 'running')) return
    const records = await api.threadRecords(threadId)
    threads[threadId] = records.map((r) => r.analysis_id)
    for (const r of records) analyses[r.analysis_id] = fromRecord(r)
  }

  async function submit(input: string, threadId?: string): Promise<string> {
    const { analysis_id, thread_id } = await api.analyze({ input, thread_id: threadId })
    analyses[analysis_id] = emptyAnalysis({ analysis_id, thread_id, input, created_at: new Date().toISOString() })
    ;(threads[thread_id] ??= []).push(analysis_id)
    const view = analyses[analysis_id]!
    const close = api.stream(analysis_id, {
      onEvent(ev) {
        applyEvent(view, ev)
        if (ev.type === 'evidence' && panel.analysisId !== analysis_id) {
          panel.analysisId = analysis_id
        }
        if (ev.type === 'done' || ev.type === 'error') {
          streams.delete(analysis_id)
          void refreshHistory()
        }
      },
      onDisconnect(reason) {
        if (view.status === 'running') {
          view.status = 'error'
          view.error = reason
        }
        streams.delete(analysis_id)
      },
    })
    streams.set(analysis_id, close)
    panel.analysisId = analysis_id
    void refreshHistory()
    return thread_id
  }

  function stop(analysisId: string) {
    streams.get(analysisId)?.()
    streams.delete(analysisId)
    const a = analyses[analysisId]
    if (a && a.status === 'running') {
      a.status = 'stopped'
      for (const s of a.steps) if (s.status === 'running') s.status = 'skipped'
    }
    void refreshHistory()
  }

  async function sendFeedback(fb: Feedback) {
    await api.feedback(fb)
    const a = analyses[fb.analysis_id]
    if (a) a.feedback = fb
  }

  function openEvidence(analysisId: string, opts: { phase?: PhaseKey; focus?: string } = {}) {
    panel.open = true
    panel.analysisId = analysisId
    panel.phase = opts.phase
    panel.focus = opts.focus
    panel.tick++
  }

  return {
    history,
    threads,
    analyses,
    panel,
    running,
    loadError,
    refreshHistory,
    loadThread,
    submit,
    stop,
    sendFeedback,
    openEvidence,
  }
})
