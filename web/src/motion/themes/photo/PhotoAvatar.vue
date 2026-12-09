<script setup lang="ts">
// Agent 아바타: 노광된 웨이퍼 (진행 중이면 가장자리에 앰버 링)
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <circle cx="16" cy="16" r="11" class="wafer" />
      <g class="grid">
        <path d="M8 12.5h16M8 16h16M8 19.5h16M12.5 8v16M16 8v16M19.5 8v16" />
      </g>
      <circle cx="16" cy="16" r="11" class="rim" />
    </svg>
  </span>
</template>

<style scoped>
.avatar {
  display: block;
  width: 32px;
  height: 32px;
}
.bg {
  fill: var(--text);
}
.wafer {
  fill: var(--amber-400);
}
.grid path {
  stroke: var(--amber-800);
  stroke-width: 1;
}
.grid {
  clip-path: circle(11px at 16px 16px);
}
.rim {
  fill: none;
  stroke: var(--amber-200);
  stroke-width: 1.4;
  stroke-dasharray: 18 52;
  opacity: 0;
  transform-origin: 16px 16px;
}
.running .rim {
  opacity: 1;
  animation: spin 1.2s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
