<script setup lang="ts">
// 본문 머리: (사이드바가 닫혔으면) 여는 버튼 · Agent 이름 · 대화 제목 · 오른쪽 동작 버튼(slot)
import { IconLayoutSidebarLeftExpand } from '@tabler/icons-vue'
import { useLayout } from '@/composables/layout'

defineProps<{ agentName?: string; title: string }>()
const { sideOpen } = useLayout()
</script>

<template>
  <header class="top">
    <button v-if="!sideOpen" type="button" class="btn ghost icon" aria-label="사이드바 열기" @click="sideOpen = true">
      <IconLayoutSidebarLeftExpand :size="18" />
    </button>
    <h2>
      <span v-if="agentName" class="agent-name">{{ agentName }}</span>
      <span class="mono">{{ title }}</span>
    </h2>
    <span class="spacer" />
    <slot />
  </header>
</template>

<style scoped>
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
h2 {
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
h2 .mono {
  overflow: hidden;
  text-overflow: ellipsis;
}
.agent-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--accent-ink);
}
.spacer {
  flex: 1;
}
:slotted(.btn) {
  color: var(--text-2);
}
:slotted(.count) {
  font-size: 11px;
  color: var(--text-3);
}
:slotted(.btn.on) {
  background: var(--accent-soft);
  color: var(--accent-ink);
}
</style>
