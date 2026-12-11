<script setup lang="ts">
// 아바타 (채팅 프로필, 32px): 작은 나무 모양. 진행 중이면 옆으로 가지 하나가 자란다
import type { AvatarProps } from '../../types'

defineProps<AvatarProps>()
</script>

<template>
  <span class="avatar" :class="{ running }" aria-hidden="true">
    <svg viewBox="0 0 32 32" width="32" height="32">
      <circle cx="16" cy="16" r="15" class="bg" />
      <path d="M16 26V16M16 17L10.5 11M16 17L21.5 11" class="tree" />
      <path d="M16 21.5L23 18" pathLength="1" class="grow" />
      <circle cx="10.5" cy="11" r="2" class="leaf" />
      <circle cx="21.5" cy="11" r="2" class="leaf" />
      <circle cx="23" cy="18" r="1.8" class="bud" />
      <circle cx="16" cy="26" r="1.8" class="leaf" />
    </svg>
  </span>
</template>

<style scoped>
.avatar { display: block; width: 32px; height: 32px; }
.bg { fill: var(--accent-soft); }
.tree { fill: none; stroke: var(--accent); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.leaf { fill: var(--accent); }
.grow { fill: none; stroke: var(--accent); stroke-width: 1.8; stroke-linecap: round; stroke-dasharray: 1 2; stroke-dashoffset: 1.1; opacity: 0; }
.bud { fill: var(--accent-ink); opacity: 0; }
.running .grow { opacity: 1; animation: grow 1.8s ease-out infinite; }
.running .bud { animation: bud 1.8s ease-out infinite; }
@keyframes grow { 0% { stroke-dashoffset: 1.1; opacity: 1; } 50%, 82% { stroke-dashoffset: 0; opacity: 1; } 100% { stroke-dashoffset: 0; opacity: 0; } }
@keyframes bud { 0%, 45% { opacity: 0; } 58%, 82% { opacity: 1; } 100% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .running .grow { animation: none; stroke-dashoffset: 0; }
  .running .bud { animation: none; opacity: 1; }
}
</style>
