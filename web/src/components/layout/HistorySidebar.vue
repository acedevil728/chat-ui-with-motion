<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IconPlus, IconSun, IconMoon, IconDeviceDesktop, IconLayoutSidebarLeftCollapse, IconTrash, IconSparkles } from '@tabler/icons-vue'
import MotionPicker from './MotionPicker.vue'
import { useAnalysisStore } from '@/stores/analysis'
import { useTheme } from '@/composables/theme'
import { fmtRelative } from '@/lib/format'
import type { HistoryItem } from '@/types/agent'
import { api } from '@/api'
import { useMotionTheme } from '@/motion/useMotionTheme'
import { APP } from '@/config'

const emit = defineEmits<{ collapse: []; navigate: [] }>()
const store = useAnalysisStore()
const route = useRoute()
const router = useRouter()
const theme = useTheme()
const motion = useMotionTheme()

// 모션 테마 선택 패널 (사이드바 오른쪽)
const pickerOpen = ref(false)
const pickerBtn = ref<HTMLButtonElement>()
function closePicker(refocus = true) {
  pickerOpen.value = false
  if (refocus) pickerBtn.value?.focus()
}

const APP_TITLE = APP.title
const APP_SUBTITLE = APP.subtitle

const agentId = computed(() => (route.params.agentId as string | undefined) ?? store.defaultAgentId)
const activeThread = computed(() => route.params.threadId as string | undefined)
const history = computed(() => (agentId.value ? store.history[agentId.value] : undefined) ?? [])

function dotClass(h: HistoryItem) {
  if (h.last_status === 'running') return 'running'
  if (h.last_status === 'input_required') return 'warn'
  if (h.last_status !== 'done') return 'muted'
  return h.badge?.tone ?? 'muted'
}
function statusText(h: HistoryItem) {
  if (h.last_status === 'running') return '진행 중'
  if (h.last_status === 'input_required') return '답변 대기'
  if (h.last_status === 'stopped') return '중지됨'
  if (h.last_status === 'error') return '실패'
  return h.badge?.label ?? '완료'
}
// ---- 대화 삭제: 한 번 누르면 "삭제?" 로 바뀌고, 3초 안에 한 번 더 누르면 지운다 (진행 중인 대화는 못 지움)
const ALL = '*'
const armed = ref<string>()
const delErr = ref<string>()
let disarm: ReturnType<typeof setTimeout> | undefined
function arm(key: string) {
  armed.value = key
  clearTimeout(disarm)
  disarm = setTimeout(() => (armed.value = undefined), 3000)
}
const deletable = computed(() => history.value.filter((h) => h.last_status !== 'running'))

async function afterDelete(aid: string) {
  if (activeThread.value && !store.history[aid]?.some((h) => h.thread_id === activeThread.value)) {
    await router.push(`/a/${aid}`)
  }
}
async function onDelete(h: HistoryItem) {
  const aid = agentId.value
  if (!aid) return
  if (armed.value !== h.thread_id) return arm(h.thread_id)
  armed.value = undefined
  delErr.value = undefined
  try {
    await store.deleteThread(aid, h.thread_id)
    await afterDelete(aid)
  } catch (e) {
    delErr.value = `삭제하지 못했습니다: ${(e as Error).message}`
  }
}
async function onClear() {
  const aid = agentId.value
  if (!aid) return
  if (armed.value !== ALL) return arm(ALL)
  armed.value = undefined
  delErr.value = undefined
  try {
    await store.clearHistory(aid)
    await afterDelete(aid)
  } catch (e) {
    delErr.value = `삭제하지 못했습니다: ${(e as Error).message}`
  }
}

const themeIcon = computed(() =>
  theme.store.value === 'auto' ? IconDeviceDesktop : theme.store.value === 'dark' ? IconMoon : IconSun,
)
const themeLabel = computed(() => ({ auto: '시스템', dark: '다크', light: '라이트' })[theme.store.value as string] ?? '')
</script>

<template>
  <nav class="side" aria-label="Agent 와 대화 이력">
    <div class="brand">
      <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
        <rect x="2" y="2" width="28" height="28" rx="8" fill="var(--text)" />
        <circle cx="16" cy="16" r="3.4" fill="var(--accent)" />
        <circle cx="9" cy="10" r="2.2" fill="var(--accent)" opacity=".8" />
        <circle cx="23" cy="10" r="2.2" fill="var(--accent)" opacity=".8" />
        <circle cx="16" cy="24" r="2.2" fill="var(--accent)" opacity=".8" />
        <path d="M10.6 11.4 14 14.4M21.4 11.4 18 14.4M16 19.4v2.6" stroke="var(--accent)" stroke-width="1.4" />
      </svg>
      <div class="bt">
        <strong>{{ APP_TITLE }}</strong>
        <span>{{ APP_SUBTITLE }}</span>
      </div>
      <button type="button" class="btn ghost icon" aria-label="사이드바 접기" @click="emit('collapse')">
        <IconLayoutSidebarLeftCollapse :size="18" />
      </button>
    </div>

    <div class="agents" role="list" aria-label="Agent">
      <h6>Agent</h6>
      <p v-if="store.agentsError" class="err">Agent 목록 오류: {{ store.agentsError }}</p>
      <RouterLink
        v-for="a in store.agents"
        :key="a.id"
        :to="`/a/${a.id}`"
        class="agent"
        :class="{ active: agentId === a.id, down: a.status !== 'UP' }"
        role="listitem"
        :title="a.description"
        @click="emit('navigate')"
      >
        <span class="adot" :class="a.status === 'UP' ? 'up' : 'down'" :aria-label="a.status === 'UP' ? '연결됨' : '연결 안 됨'" />
        <span class="aname">{{ a.name }}</span>
        <span v-if="a.version" class="aver mono">{{ a.version }}</span>
      </RouterLink>
    </div>

    <RouterLink v-if="agentId" :to="`/a/${agentId}`" class="btn new" @click="emit('navigate')">
      <IconPlus :size="16" /> 새 대화
    </RouterLink>

    <div class="list scroll-thin">
      <div class="lh">
        <h6>대화 이력</h6>
        <button
          v-if="deletable.length"
          type="button"
          class="clear"
          :class="{ armed: armed === ALL }"
          :title="armed === ALL ? '한 번 더 누르면 지웁니다 (진행 중인 대화는 남음)' : '대화 이력 전체 삭제'"
          @click="onClear"
        >
          {{ armed === ALL ? `${deletable.length}개 모두 삭제?` : '전체 삭제' }}
        </button>
      </div>
      <p v-if="delErr" class="err" role="alert">{{ delErr }}</p>
      <p v-if="store.historyError" class="err">이력을 불러오지 못했습니다: {{ store.historyError }}</p>
      <p v-else-if="!history.length" class="none">아직 대화가 없습니다.</p>
      <div v-for="h in history" :key="h.thread_id" class="row">
        <RouterLink
          :to="`/a/${agentId}/t/${h.thread_id}`"
          class="item"
          :class="{ active: activeThread === h.thread_id }"
          @click="emit('navigate')"
        >
          <span class="dot" :class="dotClass(h)" />
          <span class="tx">
            <span class="title mono">{{ h.title }}</span>
            <span class="st">{{ statusText(h) }} · {{ fmtRelative(h.created_at) }}</span>
          </span>
        </RouterLink>
        <button
          type="button"
          class="del"
          :class="{ armed: armed === h.thread_id }"
          :disabled="h.last_status === 'running'"
          :aria-label="armed === h.thread_id ? '한 번 더 누르면 이 대화를 지웁니다' : `대화 삭제: ${h.title}`"
          :title="h.last_status === 'running' ? '분석 중인 대화는 지울 수 없습니다' : armed === h.thread_id ? '한 번 더 누르면 지웁니다' : '대화 삭제'"
          @click="onDelete(h)"
        >
          <span v-if="armed === h.thread_id">삭제</span>
          <IconTrash v-else :size="14" />
        </button>
      </div>
    </div>

    <div class="foot">
      <button type="button" class="btn ghost" :title="`테마: ${themeLabel}`" @click="theme.cycle()">
        <component :is="themeIcon" :size="16" /> {{ themeLabel }}
      </button>
      <button
        ref="pickerBtn"
        data-motion-toggle
        type="button"
        class="btn ghost motion"
        :class="{ on: pickerOpen }"
        :title="`모션 테마: ${motion.theme.value.label}`"
        aria-haspopup="dialog"
        :aria-expanded="pickerOpen"
        @click="pickerOpen = !pickerOpen"
      >
        <IconSparkles :size="15" /> <span class="mlabel">{{ motion.theme.value.label }}</span>
      </button>
      <span class="mode chip" :class="api.mode === 'mock' ? 'accent' : 'ok'">
        {{ api.mode === 'mock' ? 'mock' : 'live' }}
      </span>
    </div>
    <Transition name="picker">
      <MotionPicker v-if="pickerOpen" @close="closePicker" />
    </Transition>
  </nav>
</template>

<style scoped>
.side {
  position: relative;
  z-index: 20;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: var(--surface-2);
  border-right: 1px solid var(--border);
  padding: 12px 10px;
  gap: 10px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 4px;
}
.bt {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
  min-width: 0;
}
.bt strong {
  font-size: 13.5px;
}
.bt span {
  font-size: 11px;
  color: var(--text-3);
}
.brand .btn {
  margin-left: auto;
  color: var(--text-3);
}
.agents {
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.agent {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: var(--radius-sm);
  text-decoration: none;
  color: inherit;
  font-size: 13px;
}
.agent:hover {
  background: var(--surface-3);
}
.agent.active {
  background: var(--surface);
  box-shadow: inset 2px 0 0 var(--accent);
  font-weight: 600;
}
.agent.down {
  color: var(--text-3);
}
.adot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex: none;
}
.adot.up {
  background: var(--ok);
}
.adot.down {
  background: var(--fail);
}
.aname {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.aver {
  font-size: 10.5px;
  color: var(--text-3);
}
.new {
  justify-content: center;
  text-decoration: none;
  font-weight: 600;
}
.list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
h6 {
  margin: 6px 6px 4px;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-3);
}
.none,
.err {
  margin: 4px 6px;
  font-size: 12px;
  color: var(--text-3);
}
.err {
  color: var(--fail);
}
.lh {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.clear {
  margin: 6px 6px 4px;
  padding: 1px 6px;
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  color: var(--text-3);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}
.clear:hover {
  color: var(--fail);
}
.clear.armed {
  background: var(--fail);
  color: #fff;
}
.row {
  position: relative;
}
.del {
  position: absolute;
  top: 6px;
  right: 4px;
  display: grid;
  place-items: center;
  min-width: 24px;
  height: 24px;
  padding: 0 4px;
  border: 0;
  border-radius: var(--radius-sm);
  background: var(--surface-3);
  color: var(--text-3);
  font: inherit;
  font-size: 11.5px;
  cursor: pointer;
  opacity: 0;
}
.row:hover .del,
.del:focus-visible,
.del.armed {
  opacity: 1;
}
.del:hover {
  color: var(--fail);
}
.del.armed {
  background: var(--fail);
  color: #fff;
}
.del:disabled {
  cursor: not-allowed;
  color: var(--text-3);
  opacity: 0;
}
.row:hover .del:disabled {
  opacity: 0.4;
}
.item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 7px 32px 7px 8px;
  border-radius: var(--radius-sm);
  text-decoration: none;
  color: inherit;
}
.item:hover {
  background: var(--surface-3);
}
.item.active {
  background: var(--surface);
  box-shadow: inset 2px 0 0 var(--accent);
}
.dot {
  width: 8px;
  height: 8px;
  margin-top: 6px;
  border-radius: 50%;
  flex: none;
  background: var(--text-3);
}
.dot.fault {
  background: var(--fail);
}
.dot.ok {
  background: var(--ok);
}
.dot.info {
  background: var(--info);
}
.dot.warn {
  background: var(--warn);
}
.dot.running {
  background: var(--accent);
  animation: blink 1s ease-in-out infinite;
}
@keyframes blink {
  50% {
    opacity: 0.3;
  }
}
.tx {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.title {
  font-size: 12.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.st {
  font-size: 11.5px;
  color: var(--text-3);
}
.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-top: 1px solid var(--border);
  padding-top: 8px;
}
.foot .btn {
  font-size: 12.5px;
  color: var(--text-2);
}
.motion {
  min-width: 0;
  gap: 5px;
}
.motion.on {
  background: var(--surface-3);
  color: var(--text);
}
.mlabel {
  max-width: 84px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.picker-enter-active,
.picker-leave-active {
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}
.picker-enter-from,
.picker-leave-to {
  opacity: 0;
  transform: translateX(-8px);
}
@media (prefers-reduced-motion: reduce) {
  .picker-enter-active,
  .picker-leave-active {
    transition: none;
  }
}
</style>
