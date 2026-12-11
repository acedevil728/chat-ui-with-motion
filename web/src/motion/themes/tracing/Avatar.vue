<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 엇갈려 쌓인 구간 막대 3개. 진행 중이면 가장 새 막대가 자라난다
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <rect x="7" y="9" width="14" height="3.6" rx="1.2" class="bar" />
      <rect x="11" y="14.2" width="12" height="3.6" rx="1.2" class="bar" />
      <rect x="15" y="19.4" width="10" height="3.6" rx="1.2" class="bar newest" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.bar { fill: var(--accent); }
.newest { fill: var(--accent-ink); transform-box: fill-box; transform-origin: left center; }
.running .newest { animation: grow 1.6s ease-out infinite; }
@keyframes grow {
  0% { transform: scaleX(0.1); }
  70%, 100% { transform: scaleX(1); }
}
@media (prefers-reduced-motion: reduce) { .running .newest { animation: none; } }
</style>
