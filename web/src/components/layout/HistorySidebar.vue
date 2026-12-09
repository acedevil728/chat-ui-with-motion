<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { IconPlus, IconSun, IconMoon, IconDeviceDesktop, IconLayoutSidebarLeftCollapse } from '@tabler/icons-vue'
import { useAnalysisStore } from '@/stores/analysis'
import { useTheme } from '@/composables/theme'
import { VERDICT_LABEL, fmtRelative } from '@/lib/format'
import type { HistoryItem } from '@/types/agent'
import { api } from '@/api'
import { useMotionTheme } from '@/motion/useMotionTheme'

const emit = defineEmits<{ collapse: []; navigate: [] }>()
const store = useAnalysisStore()
const route = useRoute()
const theme = useTheme()
const motion = useMotionTheme()
const isDev = import.meta.env.DEV

const activeId = computed(() => route.params.threadId as string | undefined)

function dotClass(h: HistoryItem) {
  if (h.last_status === 'running') return 'running'
  if (h.last_status !== 'done') return 'muted'
  return h.verdict ?? 'muted'
}
function statusText(h: HistoryItem) {
  if (h.last_status === 'running') return '분석 중'
  if (h.last_status === 'stopped') return '중지됨'
  if (h.last_status === 'error') return '실패'
  return h.verdict ? VERDICT_LABEL[h.verdict] : '완료'
}
const themeIcon = computed(() =>
  theme.store.value === 'auto' ? IconDeviceDesktop : theme.store.value === 'dark' ? IconMoon : IconSun,
)
const themeLabel = computed(() => ({ auto: '시스템', dark: '다크', light: '라이트' })[theme.store.value as string] ?? '')
</script>

<template>
  <nav class="side" aria-label="분석 이력">
    <div class="brand">
      <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
        <circle cx="16" cy="16" r="14" fill="var(--text)" />
        <circle cx="16" cy="16" r="10.5" fill="#EF9F27" />
        <path d="M9 13h14M9 19h14M13 9v14M19 9v14" stroke="#854F0B" stroke-width="1.2" />
      </svg>
      <div class="bt">
        <strong>PHT Alarm Agent</strong>
        <span>Photo · Track / Scanner</span>
      </div>
      <button type="button" class="btn ghost icon" aria-label="사이드바 접기" @click="emit('collapse')">
        <IconLayoutSidebarLeftCollapse :size="18" />
      </button>
    </div>

    <RouterLink to="/" class="btn new" @click="emit('navigate')"><IconPlus :size="16" /> 새 분석</RouterLink>

    <div class="list scroll-thin">
      <h6>분석 이력</h6>
      <p v-if="store.loadError" class="err">이력을 불러오지 못했습니다: {{ store.loadError }}</p>
      <p v-else-if="!store.history.length" class="none">아직 분석한 알람이 없습니다.</p>
      <RouterLink
        v-for="h in store.history"
        :key="h.thread_id"
        :to="`/t/${h.thread_id}`"
        class="item"
        :class="{ active: activeId === h.thread_id }"
        @click="emit('navigate')"
      >
        <span class="dot" :class="dotClass(h)" />
        <span class="tx">
          <span class="title mono">{{ h.title }}</span>
          <span class="st">{{ statusText(h) }} · {{ fmtRelative(h.created_at) }}</span>
        </span>
      </RouterLink>
    </div>

    <div class="foot">
      <button type="button" class="btn ghost" :title="`테마: ${themeLabel}`" @click="theme.cycle()">
        <component :is="themeIcon" :size="16" /> {{ themeLabel }}
      </button>
      <label class="motion" :title="motion.theme.value.description">
        <span class="sr-only">모션 테마</span>
        <select v-model="motion.selected.value" aria-label="모션 테마">
          <option v-for="m in motion.themes" :key="m.id" :value="m.id">{{ m.label }}</option>
        </select>
      </label>
      <RouterLink v-if="isDev" to="/motion-lab" class="lab-link" title="모션 미리보기">모션</RouterLink>
      <span class="mode chip" :class="api.mode === 'mock' ? 'accent' : 'ok'">
        {{ api.mode === 'mock' ? 'mock' : 'live' }}
      </span>
    </div>
  </nav>
</template>

<style scoped>
.side {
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
.item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 7px 8px;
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
.dot.noise {
  background: var(--ok);
}
.dot.normal_reason {
  background: var(--info);
}
.dot.pending {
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
.lab-link {
  font-size: 11.5px;
  color: var(--text-3);
}
.motion select {
  height: 28px;
  max-width: 96px;
  padding: 0 6px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--text-2);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
</style>
