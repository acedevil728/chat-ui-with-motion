<script setup lang="ts">
// Agent 목록: 연결 상태 점 · 이름 · 버전. 누르면 그 Agent 의 새 대화로
import { useAnalysisStore } from '@/stores/analysis'
import { agentPath } from '@/lib/paths'

defineProps<{ activeId?: string }>()
const emit = defineEmits<{ navigate: [] }>()
const store = useAnalysisStore()
</script>

<template>
  <div class="agents" role="list" aria-label="Agent">
    <h6 class="side-heading">Agent</h6>
    <p v-if="store.agentsError" class="side-note err">Agent 목록 오류: {{ store.agentsError }}</p>
    <RouterLink
      v-for="a in store.agents"
      :key="a.id"
      :to="agentPath(a.id)"
      class="agent"
      :class="{ active: activeId === a.id, down: a.status !== 'UP' }"
      role="listitem"
      :title="a.description"
      @click="emit('navigate')"
    >
      <span class="adot" :class="a.status === 'UP' ? 'up' : 'down'" :aria-label="a.status === 'UP' ? '연결됨' : '연결 안 됨'" />
      <span class="aname">{{ a.name }}</span>
      <span v-if="a.version" class="aver mono">{{ a.version }}</span>
    </RouterLink>
  </div>
</template>

<style scoped>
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
</style>
