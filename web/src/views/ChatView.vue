<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useScroll, useResizeObserver } from '@vueuse/core'
import { IconLayoutSidebarLeftExpand, IconFiles, IconListSearch } from '@tabler/icons-vue'
import { useAnalysisStore } from '@/stores/analysis'
import { useLayout } from '@/composables/layout'
import { api } from '@/api'
import type { ExampleInput } from '@/types/agent'
import UserMessage from '@/components/chat/UserMessage.vue'
import AgentMessage from '@/components/chat/AgentMessage.vue'
import Composer from '@/components/chat/Composer.vue'
import EmptyState from '@/components/chat/EmptyState.vue'
import QuestionsDialog from '@/components/chat/QuestionsDialog.vue'

const props = defineProps<{ agentId?: string; threadId?: string }>()
const store = useAnalysisStore()
const router = useRouter()
const { sideOpen } = useLayout()

const examples = ref<ExampleInput[]>([])
const loadErr = ref<string>()
const questionsOpen = ref(false)
const sendErr = ref<string>()
const scroller = ref<HTMLElement>()
const inner = ref<HTMLElement>()

const agent = computed(() => store.agentById(props.agentId))

// "/" 로 들어오면 마지막에 쓴 Agent 로 이동
watch(
  () => [props.agentId, store.defaultAgentId] as const,
  ([id, def]) => {
    if (!id && def) void router.replace(`/a/${def}`)
  },
  { immediate: true },
)

// Agent 가 바뀌면 예시·이력 다시 읽기
watch(
  () => props.agentId,
  async (id) => {
    examples.value = []
    if (!id) return
    store.lastAgentId = id
    void store.refreshHistory(id)
    try {
      examples.value = await api.examples(id)
    } catch {
      examples.value = []
    }
  },
  { immediate: true },
)

watch(
  () => [props.agentId, props.threadId] as const,
  async ([agentId, threadId]) => {
    loadErr.value = undefined
    if (!agentId || !threadId) return
    try {
      await store.loadThread(agentId, threadId)
      const last = store.threadAnalyses(agentId, threadId).at(-1)
      if (last) store.panel.key = last.key
      await nextTick()
      scrollToBottom(false)
    } catch (e) {
      loadErr.value = (e as Error).message
    }
  },
  { immediate: true },
)

const turns = computed(() => (props.agentId && props.threadId ? store.threadAnalyses(props.agentId, props.threadId) : []))
const running = computed(() => turns.value.some((a) => a.status === 'running'))
const waitingInput = computed(() => turns.value.at(-1)?.status === 'input_required')
const title = computed(
  () => (props.agentId ? store.history[props.agentId] : [])?.find((h) => h.thread_id === props.threadId)?.title,
)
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
  if (!props.agentId) return
  sendErr.value = undefined
  try {
    const tid = await store.submit(props.agentId, text, props.threadId)
    if (tid !== props.threadId) await router.push(`/a/${props.agentId}/t/${tid}`)
    await nextTick()
    scrollToBottom()
  } catch (e) {
    sendErr.value = `요청 실패: ${(e as Error).message}`
  }
}

// 테스트 질문 팝업에서 고른 질문은 새 대화로 분석한다
async function pickQuestion(ex: ExampleInput) {
  if (!props.agentId) return
  sendErr.value = undefined
  try {
    const tid = await store.submit(props.agentId, ex.input)
    await router.push(`/a/${props.agentId}/t/${tid}`)
  } catch (e) {
    sendErr.value = `요청 실패: ${(e as Error).message}`
  }
}

function stop() {
  const a = turns.value.find((x) => x.status === 'running')
  if (a) store.stop(a.key)
}

function togglePanel() {
  if (store.panel.open) store.panel.open = false
  else if (lastAnalysis.value) store.openEvidence(lastAnalysis.value.key)
}
</script>

<template>
  <div class="view">
    <header class="top">
      <button v-if="!sideOpen" type="button" class="btn ghost icon" aria-label="사이드바 열기" @click="sideOpen = true">
        <IconLayoutSidebarLeftExpand :size="18" />
      </button>
      <h2>
        <span v-if="agent" class="agent-name">{{ agent.name }}</span>
        <span class="mono">{{ threadId ? (title ?? '대화') : '새 대화' }}</span>
      </h2>
      <span class="spacer" />
      <button
        v-if="examples.length"
        type="button"
        class="btn ghost"
        :class="{ on: questionsOpen }"
        aria-haspopup="dialog"
        @click="questionsOpen = true"
      >
        <IconListSearch :size="16" /> 테스트 질문 <span class="count">{{ examples.length }}</span>
      </button>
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
    <QuestionsDialog
      v-model:open="questionsOpen"
      :examples="examples"
      :agent-name="agent?.name"
      :disabled="!agent || agent.status !== 'UP' || running"
      @pick="pickQuestion"
    />

    <div ref="scroller" class="scroll scroll-thin">
      <div ref="inner" class="thread">
        <p v-if="agentId && store.agents.length && !agent" class="err">'{{ agentId }}' Agent 가 없습니다. 왼쪽에서 Agent 를 고르세요.</p>
        <EmptyState v-else-if="!threadId && agent" :agent="agent" :examples="examples.slice(0, 6)" :mode="api.mode" @pick="send($event.input)" />
        <p v-if="!threadId && agent && examples.length > 6" class="more">
          질문 {{ examples.length - 6 }}건 더 —
          <button type="button" class="link" @click="questionsOpen = true">테스트 질문 모두 보기</button>
        </p>
        <p v-if="store.agentsError" class="err">Agent 목록을 불러오지 못했습니다: {{ store.agentsError }}</p>
        <p v-if="loadErr" class="err">대화를 불러오지 못했습니다: {{ loadErr }}</p>
        <template v-for="a in turns" :key="a.key">
          <UserMessage :input="a.input" :at="a.created_at" />
          <AgentMessage :analysis="a" />
        </template>
      </div>
    </div>

    <div class="dock">
      <p v-if="sendErr" class="err">{{ sendErr }}</p>
      <Composer
        :running="running"
        :disabled="!agent || agent.status !== 'UP'"
        :placeholder="waitingInput ? 'Agent 의 질문에 답해 주세요' : threadId ? '이어서 질문하거나 추가 입력을 붙여 넣으세요' : agent?.input?.placeholder"
        @send="send"
        @stop="stop"
      />
      <p class="note">
        {{ agent?.notice ? `${agent.notice} ` : '' }}결과는 근거와 함께 검토한 뒤 조치하세요.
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
  display: flex;
  align-items: baseline;
  gap: 10px;
  min-width: 0;
  margin: 0;
  font-size: 13.5px;
  font-weight: 600;
  overflow: hidden;
  white-space: nowrap;
}
.top h2 .mono {
  overflow: hidden;
  text-overflow: ellipsis;
}
.agent-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--accent-ink);
}
.top .spacer {
  flex: 1;
}
.top .btn {
  color: var(--text-2);
}
.top .btn .count {
  font-size: 11px;
  color: var(--text-3);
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
.more {
  margin: -8px 0 0;
  text-align: center;
  font-size: 12.5px;
  color: var(--text-3);
}
.more .link {
  border: 0;
  padding: 0;
  background: none;
  color: var(--accent-ink);
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}
.err {
  margin: 0 0 6px;
  font-size: 12.5px;
  color: var(--fail);
}
</style>
