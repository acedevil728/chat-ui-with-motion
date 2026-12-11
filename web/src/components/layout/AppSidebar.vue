<script setup lang="ts">
// 왼쪽 사이드바 (화면 틀의 한 칸): 머리 · Agent 목록 · 새 대화 · 대화 이력 · 바닥(색 모드 · 모션 테마 · 연결 모드).
// position: relative 인 이 요소가 모션 선택 패널의 기준이다 (패널은 사이드바 오른쪽에 뜬다).
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { IconPlus } from '@tabler/icons-vue'
import { MotionPickerButton } from '@/motion'
import { api } from '@/api'
import { useLayout } from '@/composables/layout'
import { agentPath } from '@/lib/paths'
import { useAnalysisStore } from '@/stores/analysis'
import SidebarBrand from './sidebar/SidebarBrand.vue'
import AgentList from './sidebar/AgentList.vue'
import ThreadHistory from './sidebar/ThreadHistory.vue'
import ColorModeButton from './sidebar/ColorModeButton.vue'

const emit = defineEmits<{ collapse: []; navigate: [] }>()
const store = useAnalysisStore()
const route = useRoute()
const { narrow } = useLayout()

const agentId = computed(() => (route.params.agentId as string | undefined) ?? store.defaultAgentId)
</script>

<template>
  <nav class="side" aria-label="Agent 와 대화 이력">
    <SidebarBrand @collapse="emit('collapse')" />
    <AgentList :active-id="agentId" @navigate="emit('navigate')" />
    <RouterLink v-if="agentId" :to="agentPath(agentId)" class="btn new" @click="emit('navigate')">
      <IconPlus :size="16" /> 새 대화
    </RouterLink>
    <ThreadHistory :agent-id="agentId" @navigate="emit('navigate')" />
    <footer class="foot">
      <ColorModeButton />
      <MotionPickerButton :cover="narrow" />
      <span class="chip" :class="api.mode === 'mock' ? 'accent' : 'ok'">{{ api.mode }}</span>
    </footer>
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
.new {
  justify-content: center;
  text-decoration: none;
  font-weight: 600;
}
.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-top: 1px solid var(--border);
  padding-top: 8px;
}
/* 사이드바 안 작은 제목·안내 (하위 컴포넌트가 같이 쓴다) */
.side :deep(.side-heading) {
  margin: 6px 6px 4px;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-3);
}
.side :deep(.side-note) {
  margin: 4px 6px;
  font-size: 12px;
  color: var(--text-3);
}
.side :deep(.side-note.err) {
  color: var(--fail);
}
</style>
