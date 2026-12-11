<script setup lang="ts">
// 선택한 Agent 의 대화 이력. 삭제는 두 번 눌러 확인한다 (진행 중인 대화는 지울 수 없음)
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IconTrash } from '@tabler/icons-vue'
import { useAnalysisStore } from '@/stores/analysis'
import { useConfirmTap } from '@/composables/confirmTap'
import { errorMessage } from '@/lib/errors'
import { fmtRelative } from '@/lib/format'
import { agentPath, threadPath } from '@/lib/paths'
import { threadStatus } from '@/lib/status'
import type { HistoryItem } from '@/types/agent'

const props = defineProps<{ agentId?: string }>()
const emit = defineEmits<{ navigate: [] }>()
const store = useAnalysisStore()
const route = useRoute()
const router = useRouter()

const activeThread = computed(() => route.params.threadId as string | undefined)
const history = computed(() => (props.agentId ? store.history[props.agentId] : undefined) ?? [])
const deletable = computed(() => history.value.filter((h) => h.last_status !== 'running'))

const ALL = '*'
const { armed, confirm } = useConfirmTap()
const delErr = ref<string>()

async function remove(key: string, action: (agentId: string) => Promise<void>) {
  const aid = props.agentId
  if (!aid || !confirm(key)) return
  delErr.value = undefined
  try {
    await action(aid)
    // 보고 있던 대화가 지워졌으면 새 대화로
    if (activeThread.value && !store.history[aid]?.some((h) => h.thread_id === activeThread.value)) {
      await router.push(agentPath(aid))
    }
  } catch (e) {
    delErr.value = `삭제하지 못했습니다: ${errorMessage(e)}`
  }
}
const removeOne = (h: HistoryItem) => remove(h.thread_id, (aid) => store.deleteThread(aid, h.thread_id))
const removeAll = () => remove(ALL, (aid) => store.clearHistory(aid))
</script>

<template>
  <div class="list scroll-thin">
    <div class="lh">
      <h6 class="side-heading">대화 이력</h6>
      <button
        v-if="deletable.length"
        type="button"
        class="clear"
        :class="{ armed: armed === ALL }"
        :title="armed === ALL ? '한 번 더 누르면 지웁니다 (진행 중인 대화는 남음)' : '대화 이력 전체 삭제'"
        @click="removeAll"
      >
        {{ armed === ALL ? `${deletable.length}개 모두 삭제?` : '전체 삭제' }}
      </button>
    </div>
    <p v-if="delErr" class="side-note err" role="alert">{{ delErr }}</p>
    <p v-if="store.historyError" class="side-note err">이력을 불러오지 못했습니다: {{ store.historyError }}</p>
    <p v-else-if="!history.length" class="side-note">아직 대화가 없습니다.</p>
    <div v-for="h in history" :key="h.thread_id" class="row">
      <RouterLink
        :to="threadPath(agentId!, h.thread_id)"
        class="item"
        :class="{ active: activeThread === h.thread_id }"
        @click="emit('navigate')"
      >
        <span class="dot" :class="threadStatus(h).dot" />
        <span class="tx">
          <span class="title mono">{{ h.title }}</span>
          <span class="st">{{ threadStatus(h).label }} · {{ fmtRelative(h.created_at) }}</span>
        </span>
      </RouterLink>
      <button
        type="button"
        class="del"
        :class="{ armed: armed === h.thread_id }"
        :disabled="h.last_status === 'running'"
        :aria-label="armed === h.thread_id ? '한 번 더 누르면 이 대화를 지웁니다' : `대화 삭제: ${h.title}`"
        :title="h.last_status === 'running' ? '분석 중인 대화는 지울 수 없습니다' : armed === h.thread_id ? '한 번 더 누르면 지웁니다' : '대화 삭제'"
        @click="removeOne(h)"
      >
        <span v-if="armed === h.thread_id">삭제</span>
        <IconTrash v-else :size="14" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 1px;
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
@keyframes blink {
  50% {
    opacity: 0.3;
  }
}
</style>
