<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 층 막대 3개. 진행 중에는 신호 점이 아래에서 위로 지나간다
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <rect x="9" y="19.6" width="14" height="3.8" rx="1.3" class="bar" />
      <rect x="9" y="14.1" width="14" height="3.8" rx="1.3" class="bar" />
      <rect x="9" y="8.6" width="14" height="3.8" rx="1.3" class="bar" />
      <circle cx="16" cy="26" r="1.9" class="sig" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.bar { fill: var(--accent); }
.sig { fill: var(--surface); stroke: var(--accent-ink); stroke-width: 1; opacity: 0; }
.running .sig { animation: up 1.4s linear infinite; }
@keyframes up {
  0% { transform: translateY(0); opacity: 0; }
  15% { opacity: 1; }
  85% { opacity: 1; }
  100% { transform: translateY(-20px); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) { .running .sig { animation: none; opacity: 1; transform: translateY(-10px); } }
</style>
