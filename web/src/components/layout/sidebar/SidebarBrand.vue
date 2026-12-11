<script setup lang="ts">
// 사이드바 머리: 로고 · 앱 이름(설정 파일 app.title·subtitle) · 접기 버튼
import { IconLayoutSidebarLeftCollapse } from '@tabler/icons-vue'
import { APP } from '@/config'

const emit = defineEmits<{ collapse: [] }>()
</script>

<template>
  <div class="brand">
    <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="8" fill="var(--text)" />
      <circle cx="16" cy="16" r="3.4" fill="var(--accent)" />
      <circle cx="9" cy="10" r="2.2" fill="var(--accent)" opacity=".8" />
      <circle cx="23" cy="10" r="2.2" fill="var(--accent)" opacity=".8" />
      <circle cx="16" cy="24" r="2.2" fill="var(--accent)" opacity=".8" />
      <path d="M10.6 11.4 14 14.4M21.4 11.4 18 14.4M16 19.4v2.6" stroke="var(--accent)" stroke-width="1.4" />
    </svg>
    <div class="titles">
      <strong>{{ APP.title }}</strong>
      <span>{{ APP.subtitle }}</span>
    </div>
    <button type="button" class="btn ghost icon" aria-label="사이드바 접기" @click="emit('collapse')">
      <IconLayoutSidebarLeftCollapse :size="18" />
    </button>
  </div>
</template>

<style scoped>
.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 4px;
}
.titles {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
  min-width: 0;
}
.titles strong {
  font-size: 13.5px;
}
.titles span {
  font-size: 11px;
  color: var(--text-3);
}
.btn {
  margin-left: auto;
  color: var(--text-3);
}
</style>
