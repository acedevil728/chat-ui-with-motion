<script setup lang="ts">
// 채팅 화면 (화면 틀의 본문 칸): 머리 · 대화(첫 화면 또는 질문·답 차례) · 입력창.
// 주소가 곧 상태: /a/:agentId (새 대화) · /a/:agentId/t/:threadId (대화)
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { IconFiles, IconListSearch } from '@tabler/icons-vue'
import { api } from '@/api'
import { useStickToBottom } from '@/composables/stickToBottom'
import { errorMessage } from '@/lib/errors'
import { agentPath, threadPath } from '@/lib/paths'
import { useAnalysisStore } from '@/stores/analysis'
import type { ExampleInput } from '@/types/agent'
import ChatHeader from '@/components/chat/ChatHeader.vue'
import UserMessage from '@/components/chat/UserMessage.vue'
import AgentMessage from '@/components/chat/AgentMessage.vue'
import Composer from '@/components/chat/Composer.vue'
import EmptyState from '@/components/chat/EmptyState.vue'
import QuestionsDialog from '@/components/chat/QuestionsDialog.vue'

/** 첫 화면에 바로 보이는 예시 수 (나머지는 테스트 질문 팝업) */
const EXAMPLES_ON_EMPTY = 6

const props = defineProps<{ agentId?: string; threadId?: string }>()
const store = useAnalysisStore()
const router = useRouter()

const agent = computed(() => store.agentById(props.agentId))
const ready = computed(() => agent.value?.status === 'UP')
const turns = computed(() => (props.agentId && props.threadId ? store.threadAnalyses(props.agentId, props.threadId) : []))
const lastTurn = computed(() => turns.value.at(-1))
const running = computed(() => turns.value.some((a) => a.status === 'running'))
const waitingInput = computed(() => lastTurn.value?.status === 'input_required')
const title = computed(() => {
  if (!props.threadId) return '새 대화'
  const item = props.agentId ? store.history[props.agentId]?.find((h) => h.thread_id === props.threadId) : undefined
  return item?.title ?? '대화'
})
const placeholder = computed(() => {
  if (waitingInput.value) return 'Agent 의 질문에 답해 주세요'
  if (props.threadId) return '이어서 질문하거나 추가 입력을 붙여 넣으세요'
  return agent.value?.input?.placeholder
})

// ---------------------------------------------------------------- 주소가 바뀔 때
const examples = ref<ExampleInput[]>([])
const loadErr = ref<string>()

// "/" 로 들어오면 마지막에 쓴 Agent 로
watch(
  () => [props.agentId, store.defaultAgentId] as const,
  ([id, fallback]) => {
    if (!id && fallback) void router.replace(agentPath(fallback))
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
    examples.value = await api.examples(id).catch(() => [])
  },
  { immediate: true },
)

// 대화를 열면 저장본을 읽고 마지막 답의 근거를 패널 대상으로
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
      loadErr.value = errorMessage(e)
    }
  },
  { immediate: true },
)

// ---------------------------------------------------------------- 대화
const scroller = ref<HTMLElement>()
const thread = ref<HTMLElement>()
const { scrollToBottom } = useStickToBottom(scroller, thread, running)

const questionsOpen = ref(false)
const sendErr = ref<string>()

/** 분석 요청. 지금 대화에 이어 묻거나(기본) 새 대화로 시작해 그 주소로 이동한다 */
async function ask(text: string, { newThread = false } = {}) {
  if (!props.agentId) return
  sendErr.value = undefined
  try {
    const tid = await store.submit(props.agentId, text, newThread ? undefined : props.threadId)
    if (tid !== props.threadId) await router.push(threadPath(props.agentId, tid))
    await nextTick()
    scrollToBottom()
  } catch (e) {
    sendErr.value = `요청 실패: ${errorMessage(e)}`
  }
}
/** 테스트 질문 팝업에서 고른 질문은 새 대화로 */
const askExample = (ex: ExampleInput) => ask(ex.input, { newThread: true })

function stop() {
  const a = turns.value.find((x) => x.status === 'running')
  if (a) store.stop(a.key)
}

function toggleEvidence() {
  if (store.panel.open) store.panel.open = false
  else if (lastTurn.value) store.openEvidence(lastTurn.value.key)
}
</script>

<template>
  <div class="view">
    <ChatHeader :agent-name="agent?.name" :title="title">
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
        v-if="lastTurn?.evidence.length"
        type="button"
        class="btn ghost"
        :class="{ on: store.panel.open }"
        :aria-pressed="store.panel.open"
        @click="toggleEvidence"
      >
        <IconFiles :size="16" /> 근거
      </button>
    </ChatHeader>
    <QuestionsDialog
      v-model:open="questionsOpen"
      :examples="examples"
      :agent-name="agent?.name"
      :disabled="!ready || running"
      @pick="askExample"
    />

    <div ref="scroller" class="scroll scroll-thin">
      <div ref="thread" class="thread">
        <p v-if="agentId && store.agents.length && !agent" class="err">'{{ agentId }}' Agent 가 없습니다. 왼쪽에서 Agent 를 고르세요.</p>
        <template v-else-if="!threadId && agent">
          <EmptyState :agent="agent" :examples="examples.slice(0, EXAMPLES_ON_EMPTY)" :mode="api.mode" @pick="ask($event.input)" />
          <p v-if="examples.length > EXAMPLES_ON_EMPTY" class="more">
            질문 {{ examples.length - EXAMPLES_ON_EMPTY }}건 더 —
            <button type="button" class="link" @click="questionsOpen = true">테스트 질문 모두 보기</button>
          </p>
        </template>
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
      <Composer :running="running" :disabled="!ready" :placeholder="placeholder" @send="ask($event)" @stop="stop" />
      <p class="note">{{ agent?.notice ? `${agent.notice} ` : '' }}결과는 근거와 함께 검토한 뒤 조치하세요.</p>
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
