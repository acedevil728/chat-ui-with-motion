<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useScroll, useResizeObserver } from '@vueuse/core'
import { IconLayoutSidebarLeftExpand, IconFiles } from '@tabler/icons-vue'
import { useAnalysisStore } from '@/stores/analysis'
import { useLayout } from '@/composables/layout'
import { api } from '@/api'
import type { ExampleAlarm } from '@/types/agent'
import UserMessage from '@/components/chat/UserMessage.vue'
import AgentMessage from '@/components/chat/AgentMessage.vue'
import Composer from '@/components/chat/Composer.vue'
import EmptyState from '@/components/chat/EmptyState.vue'

const props = defineProps<{ threadId?: string }>()
const store = useAnalysisStore()
const router = useRouter()
const { sideOpen } = useLayout()

const examples = ref<ExampleAlarm[]>([])
const loadErr = ref<string>()
const sendErr = ref<string>()
const scroller = ref<HTMLElement>()
const inner = ref<HTMLElement>()

onMounted(async () => {
  try {
    examples.value = await api.examples()
  } catch {
    examples.value = []
  }
})

watch(
  () => props.threadId,
  async (id) => {
    loadErr.value = undefined
    if (!id) return
    try {
      await store.loadThread(id)
      const last = store.threads[id]?.at(-1)
      if (last) store.panel.analysisId = last
      await nextTick()
      scrollToBottom(false)
    } catch (e) {
      loadErr.value = (e as Error).message
    }
  },
  { immediate: true },
)

const turns = computed(() =>
  props.threadId ? (store.threads[props.threadId] ?? []).map((id) => store.analyses[id]).filter((a) => !!a) : [],
)
const running = computed(() => turns.value.some((a) => a.status === 'running'))
const title = computed(() => store.history.find((h) => h.thread_id === props.threadId)?.title)
const lastAnalysis = computed(() => turns.value.at(-1))

// 새 내용이 생기면 맨 아래를 보고 있을 때만 따라 내려간다
const { arrivedState } = useScroll(scroller, { offset: { bottom: 80 } })
function scrollToBottom(smooth = true) {
  scroller.value?.scrollTo({ top: scroller.value.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
}
useResizeObserver(inner, () => {
  if (running.value && arrivedState.bottom) scrollToBottom(false)
})

async function send(text: string) {
  sendErr.value = undefined
  try {
    const tid = await store.submit(text, props.threadId)
    if (tid !== props.threadId) await router.push(`/t/${tid}`)
    await nextTick()
    scrollToBottom()
  } catch (e) {
    sendErr.value = `분석 요청 실패: ${(e as Error).message}`
  }
}

function stop() {
  const a = turns.value.find((x) => x.status === 'running')
  if (a) store.stop(a.analysis_id)
}

function togglePanel() {
  if (store.panel.open) store.panel.open = false
  else if (lastAnalysis.value) store.openEvidence(lastAnalysis.value.analysis_id)
}
</script>

<template>
  <div class="view">
    <header class="top">
      <button v-if="!sideOpen" type="button" class="btn ghost icon" aria-label="사이드바 열기" @click="sideOpen = true">
        <IconLayoutSidebarLeftExpand :size="18" />
      </button>
      <h2 class="mono">{{ threadId ? (title ?? '분석') : '새 분석' }}</h2>
      <button
        v-if="lastAnalysis?.evidence.length"
        type="button"
        class="btn ghost"
        :class="{ on: store.panel.open }"
        :aria-pressed="store.panel.open"
        @click="togglePanel"
      >
        <IconFiles :size="16" /> 근거
      </button>
    </header>

    <div ref="scroller" class="scroll scroll-thin">
      <div ref="inner" class="thread">
        <EmptyState v-if="!threadId" :examples="examples" :mode="api.mode" @pick="send($event.input)" />
        <p v-if="loadErr" class="err">대화를 불러오지 못했습니다: {{ loadErr }}</p>
        <template v-for="a in turns" :key="a.analysis_id">
          <UserMessage :input="a.input" :at="a.created_at" />
          <AgentMessage :analysis="a" />
        </template>
      </div>
    </div>

    <div class="dock">
      <p v-if="sendErr" class="err">{{ sendErr }}</p>
      <Composer

        :running="running"
        :examples="examples"
        :follow-up="!!threadId"
        @send="send"
        @stop="stop"
      />
      <p class="note">
        Recipe ID는 LLM에 전달되기 전에 마스킹됩니다. 분석 결과는 근거와 함께 검토 후 조치하세요.
      </p>
    </div>
  </div>
</template>

<style scoped>
.view {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}
.top {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 52px;
  padding: 0 16px;
  border-bottom: 1px solid var(--border);
  background: var(--bg);
  flex: none;
}
.top h2 {
  margin: 0;
  font-size: 13.5px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.top .btn:last-child {
  margin-left: auto;
  color: var(--text-2);
}
.top .btn.on {
  background: var(--accent-soft);
  color: var(--accent-ink);
}
.scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}
.thread {
  max-width: 860px;
  margin: 0 auto;
  padding: 24px 20px 32px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.dock {
  flex: none;
  width: 100%;
  max-width: 860px;
  margin: 0 auto;
  padding: 0 20px 10px;
}
.note {
  margin: 6px 0 0;
  font-size: 11px;
  color: var(--text-3);
  text-align: center;
}
.err {
  margin: 0 0 6px;
  font-size: 12.5px;
  color: var(--fail);
}
</style>
